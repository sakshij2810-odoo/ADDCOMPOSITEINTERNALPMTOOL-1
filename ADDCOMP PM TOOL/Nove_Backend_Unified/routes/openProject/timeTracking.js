const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateToken } = require('../../middleware/auth');
const { createApiResponse, createApiError, formatPaginatedResponse } = require('../../utils/apiResponse');

const formatDateForResponse = (date) => {
  if (!date) return null;
  if (date instanceof Date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  if (typeof date === 'string') {
    return date.split('T')[0];
  }
  return null;
};

const formatTimeEntry = (entry) => ({
  ...entry,
  spent_on: formatDateForResponse(entry.spent_on),
  created_on: entry.created_on,
  updated_on: entry.updated_on
});

router.get('/activities', authenticateToken, async (req, res) => {
  const pool = getPool();
  try {
    const result = await pool.query(`
      SELECT id, name, position, is_default, is_active, created_at
      FROM op_time_entry_activities
      WHERE is_active = true
      ORDER BY position ASC, name ASC
    `);
    res.json(createApiResponse(result.rows, 'Activities fetched successfully'));
  } catch (error) {
    console.error('Error fetching activities:', error);
    res.status(500).json(createApiError('Failed to fetch activities', error.message));
  }
});

router.post('/activities', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { name, position = 0, is_default = false } = req.body;
  
  if (!name) {
    return res.status(400).json(createApiError('Activity name is required'));
  }
  
  try {
    const result = await pool.query(`
      INSERT INTO op_time_entry_activities (name, position, is_default, is_active)
      VALUES ($1, $2, $3, true)
      RETURNING *
    `, [name, position, is_default]);
    
    res.status(201).json(createApiResponse(result.rows[0], 'Activity created successfully'));
  } catch (error) {
    console.error('Error creating activity:', error);
    res.status(500).json(createApiError('Failed to create activity', error.message));
  }
});

router.get('/time-entries', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const {
    project_uuid,
    work_package_id,
    wp_uuid,
    activity_id,
    user_uuid: filter_user_uuid,
    from_date,
    to_date,
    limit = 100,
    offset = 0,
    sort_by = 'spent_on',
    sort_order = 'desc',
    my_entries_only = 'false'
  } = req.query;
  
  try {
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    
    if (my_entries_only === 'true') {
      conditions.push(`te.user_uuid = $${paramIndex}`);
      params.push(user_uuid);
      paramIndex++;
    } else if (filter_user_uuid) {
      conditions.push(`te.user_uuid = $${paramIndex}`);
      params.push(filter_user_uuid);
      paramIndex++;
    }
    
    if (project_uuid) {
      conditions.push(`te.project_id = (SELECT id FROM op_projects WHERE project_uuid = $${paramIndex})`);
      params.push(project_uuid);
      paramIndex++;
    }
    
    if (work_package_id) {
      conditions.push(`te.work_package_id = $${paramIndex}`);
      params.push(work_package_id);
      paramIndex++;
    }
    
    if (wp_uuid) {
      conditions.push(`te.work_package_id = (SELECT id FROM op_work_packages WHERE wp_uuid = $${paramIndex})`);
      params.push(wp_uuid);
      paramIndex++;
    }
    
    if (activity_id) {
      conditions.push(`te.activity_id = $${paramIndex}`);
      params.push(activity_id);
      paramIndex++;
    }
    
    if (from_date) {
      conditions.push(`te.spent_on >= $${paramIndex}`);
      params.push(from_date);
      paramIndex++;
    }
    
    if (to_date) {
      conditions.push(`te.spent_on <= $${paramIndex}`);
      params.push(to_date);
      paramIndex++;
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const allowedSortColumns = ['spent_on', 'hours', 'created_on', 'updated_on', 'id'];
    const sortColumn = allowedSortColumns.includes(sort_by) ? sort_by : 'spent_on';
    const order = sort_order.toLowerCase() === 'asc' ? 'ASC' : 'DESC';
    
    const countQuery = `
      SELECT COUNT(*) as total
      FROM op_time_entries te
      ${whereClause}
    `;
    const countResult = await pool.query(countQuery, params);
    const total = parseInt(countResult.rows[0].total);
    
    const dataQuery = `
      SELECT 
        te.id,
        te.entry_uuid,
        te.work_package_id,
        te.project_id,
        te.user_uuid,
        te.activity_id,
        te.hours,
        te.comments,
        te.spent_on,
        te.created_on,
        te.updated_on,
        wp.wp_uuid,
        wp.subject as work_package_subject,
        wp.id as wp_number,
        p.project_uuid,
        p.name as project_name,
        p.identifier as project_identifier,
        a.name as activity_name,
        u.full_name as user_name,
        u.photo as user_photo,
        u.email as user_email
      FROM op_time_entries te
      LEFT JOIN op_work_packages wp ON te.work_package_id = wp.id
      LEFT JOIN op_projects p ON te.project_id = p.id
      LEFT JOIN op_time_entry_activities a ON te.activity_id = a.id
      LEFT JOIN users u ON te.user_uuid = u.user_uuid
      ${whereClause}
      ORDER BY te.${sortColumn} ${order}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    
    params.push(parseInt(limit), parseInt(offset));
    const result = await pool.query(dataQuery, params);
    
    const formattedEntries = result.rows.map(formatTimeEntry);
    
    res.json(formatPaginatedResponse(
      formattedEntries,
      total,
      parseInt(limit),
      parseInt(offset),
      { sortBy: sortColumn, sortOrder: order }
    ));
  } catch (error) {
    console.error('Error fetching time entries:', error);
    res.status(500).json(createApiError('Failed to fetch time entries', error.message));
  }
});

router.get('/time-entries/:entry_uuid', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { entry_uuid } = req.params;
  
  try {
    const result = await pool.query(`
      SELECT 
        te.id,
        te.entry_uuid,
        te.work_package_id,
        te.project_id,
        te.user_uuid,
        te.activity_id,
        te.hours,
        te.comments,
        te.spent_on,
        te.created_on,
        te.updated_on,
        wp.wp_uuid,
        wp.subject as work_package_subject,
        wp.id as wp_number,
        p.project_uuid,
        p.name as project_name,
        p.identifier as project_identifier,
        a.name as activity_name,
        u.full_name as user_name,
        u.photo as user_photo
      FROM op_time_entries te
      LEFT JOIN op_work_packages wp ON te.work_package_id = wp.id
      LEFT JOIN op_projects p ON te.project_id = p.id
      LEFT JOIN op_time_entry_activities a ON te.activity_id = a.id
      LEFT JOIN users u ON te.user_uuid = u.user_uuid
      WHERE te.entry_uuid = $1
    `, [entry_uuid]);
    
    if (result.rows.length === 0) {
      return res.status(404).json(createApiError('Time entry not found'));
    }
    
    res.json(createApiResponse(formatTimeEntry(result.rows[0]), 'Time entry fetched successfully'));
  } catch (error) {
    console.error('Error fetching time entry:', error);
    res.status(500).json(createApiError('Failed to fetch time entry', error.message));
  }
});

router.post('/time-entries', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const {
    work_package_id,
    wp_uuid,
    project_id,
    project_uuid,
    activity_id,
    hours,
    comments,
    spent_on,
    log_for_user_uuid
  } = req.body;
  
  if (!hours || hours <= 0) {
    return res.status(400).json(createApiError('Hours must be greater than 0'));
  }
  
  if (!spent_on) {
    return res.status(400).json(createApiError('Spent on date is required'));
  }
  
  try {
    let resolvedWorkPackageId = work_package_id;
    let resolvedProjectId = project_id;
    
    if (wp_uuid && !work_package_id) {
      const wpResult = await pool.query(
        'SELECT id, project_id FROM op_work_packages WHERE wp_uuid = $1',
        [wp_uuid]
      );
      if (wpResult.rows.length > 0) {
        resolvedWorkPackageId = wpResult.rows[0].id;
        resolvedProjectId = wpResult.rows[0].project_id;
      }
    }
    
    if (project_uuid && !resolvedProjectId) {
      const projResult = await pool.query(
        'SELECT id FROM op_projects WHERE project_uuid = $1',
        [project_uuid]
      );
      if (projResult.rows.length > 0) {
        resolvedProjectId = projResult.rows[0].id;
      }
    }
    
    if (!resolvedProjectId && !resolvedWorkPackageId) {
      return res.status(400).json(createApiError('Either work package or project is required'));
    }
    
    const entryUserUuid = log_for_user_uuid || user_uuid;
    
    const result = await pool.query(`
      INSERT INTO op_time_entries (
        work_package_id, project_id, user_uuid, activity_id, 
        hours, comments, spent_on
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `, [
      resolvedWorkPackageId,
      resolvedProjectId,
      entryUserUuid,
      activity_id || null,
      hours,
      comments || null,
      spent_on
    ]);
    
    if (resolvedWorkPackageId) {
      await pool.query(`
        UPDATE op_work_packages
        SET spent_hours = COALESCE(spent_hours, 0) + $1,
            remaining_hours = GREATEST(0, COALESCE(estimated_hours, 0) - (COALESCE(spent_hours, 0) + $1))
        WHERE id = $2
      `, [hours, resolvedWorkPackageId]);
    }
    
    res.status(201).json(createApiResponse(
      formatTimeEntry(result.rows[0]),
      'Time entry created successfully'
    ));
  } catch (error) {
    console.error('Error creating time entry:', error);
    res.status(500).json(createApiError('Failed to create time entry', error.message));
  }
});

router.put('/time-entries/:entry_uuid', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const { entry_uuid } = req.params;
  const { activity_id, hours, comments, spent_on } = req.body;
  
  try {
    const existingResult = await pool.query(
      'SELECT * FROM op_time_entries WHERE entry_uuid = $1',
      [entry_uuid]
    );
    
    if (existingResult.rows.length === 0) {
      return res.status(404).json(createApiError('Time entry not found'));
    }
    
    const existing = existingResult.rows[0];
    const hoursDiff = hours !== undefined ? (hours - existing.hours) : 0;
    
    const updates = [];
    const params = [];
    let paramIndex = 1;
    
    if (activity_id !== undefined) {
      updates.push(`activity_id = $${paramIndex}`);
      params.push(activity_id);
      paramIndex++;
    }
    
    if (hours !== undefined) {
      if (hours <= 0) {
        return res.status(400).json(createApiError('Hours must be greater than 0'));
      }
      updates.push(`hours = $${paramIndex}`);
      params.push(hours);
      paramIndex++;
    }
    
    if (comments !== undefined) {
      updates.push(`comments = $${paramIndex}`);
      params.push(comments);
      paramIndex++;
    }
    
    if (spent_on !== undefined) {
      updates.push(`spent_on = $${paramIndex}`);
      params.push(spent_on);
      paramIndex++;
    }
    
    if (updates.length === 0) {
      return res.status(400).json(createApiError('No fields to update'));
    }
    
    updates.push(`updated_on = NOW()`);
    params.push(entry_uuid);
    
    const result = await pool.query(`
      UPDATE op_time_entries
      SET ${updates.join(', ')}
      WHERE entry_uuid = $${paramIndex}
      RETURNING *
    `, params);
    
    if (hoursDiff !== 0 && existing.work_package_id) {
      await pool.query(`
        UPDATE op_work_packages
        SET spent_hours = GREATEST(0, COALESCE(spent_hours, 0) + $1),
            remaining_hours = GREATEST(0, COALESCE(estimated_hours, 0) - (COALESCE(spent_hours, 0) + $1))
        WHERE id = $2
      `, [hoursDiff, existing.work_package_id]);
    }
    
    res.json(createApiResponse(
      formatTimeEntry(result.rows[0]),
      'Time entry updated successfully'
    ));
  } catch (error) {
    console.error('Error updating time entry:', error);
    res.status(500).json(createApiError('Failed to update time entry', error.message));
  }
});

router.delete('/time-entries/:entry_uuid', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { entry_uuid } = req.params;
  
  try {
    const existingResult = await pool.query(
      'SELECT * FROM op_time_entries WHERE entry_uuid = $1',
      [entry_uuid]
    );
    
    if (existingResult.rows.length === 0) {
      return res.status(404).json(createApiError('Time entry not found'));
    }
    
    const existing = existingResult.rows[0];
    
    await pool.query('DELETE FROM op_time_entries WHERE entry_uuid = $1', [entry_uuid]);
    
    if (existing.work_package_id) {
      await pool.query(`
        UPDATE op_work_packages
        SET spent_hours = GREATEST(0, COALESCE(spent_hours, 0) - $1),
            remaining_hours = COALESCE(estimated_hours, 0) - GREATEST(0, COALESCE(spent_hours, 0) - $1)
        WHERE id = $2
      `, [existing.hours, existing.work_package_id]);
    }
    
    res.json(createApiResponse(null, 'Time entry deleted successfully'));
  } catch (error) {
    console.error('Error deleting time entry:', error);
    res.status(500).json(createApiError('Failed to delete time entry', error.message));
  }
});

router.get('/time-entries/summary/by-date', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const { from_date, to_date, my_entries_only = 'true' } = req.query;
  
  try {
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    
    if (my_entries_only === 'true') {
      conditions.push(`te.user_uuid = $${paramIndex}`);
      params.push(user_uuid);
      paramIndex++;
    }
    
    if (from_date) {
      conditions.push(`te.spent_on >= $${paramIndex}`);
      params.push(from_date);
      paramIndex++;
    }
    
    if (to_date) {
      conditions.push(`te.spent_on <= $${paramIndex}`);
      params.push(to_date);
      paramIndex++;
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const result = await pool.query(`
      SELECT 
        te.spent_on::date as date,
        SUM(te.hours) as total_hours,
        COUNT(*) as entry_count,
        array_agg(DISTINCT p.name) as projects
      FROM op_time_entries te
      LEFT JOIN op_projects p ON te.project_id = p.id
      ${whereClause}
      GROUP BY te.spent_on::date
      ORDER BY te.spent_on::date DESC
    `, params);
    
    const formattedResults = result.rows.map(row => ({
      ...row,
      date: formatDateForResponse(row.date)
    }));
    
    res.json(createApiResponse(formattedResults, 'Time summary fetched successfully'));
  } catch (error) {
    console.error('Error fetching time summary:', error);
    res.status(500).json(createApiError('Failed to fetch time summary', error.message));
  }
});

router.get('/time-entries/summary/by-project', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const { from_date, to_date, my_entries_only = 'true' } = req.query;
  
  try {
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    
    if (my_entries_only === 'true') {
      conditions.push(`te.user_uuid = $${paramIndex}`);
      params.push(user_uuid);
      paramIndex++;
    }
    
    if (from_date) {
      conditions.push(`te.spent_on >= $${paramIndex}`);
      params.push(from_date);
      paramIndex++;
    }
    
    if (to_date) {
      conditions.push(`te.spent_on <= $${paramIndex}`);
      params.push(to_date);
      paramIndex++;
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const result = await pool.query(`
      SELECT 
        p.id as project_id,
        p.project_uuid,
        p.name as project_name,
        p.identifier as project_identifier,
        SUM(te.hours) as total_hours,
        COUNT(*) as entry_count,
        MIN(te.spent_on) as first_entry,
        MAX(te.spent_on) as last_entry
      FROM op_time_entries te
      LEFT JOIN op_projects p ON te.project_id = p.id
      ${whereClause}
      GROUP BY p.id, p.project_uuid, p.name, p.identifier
      ORDER BY total_hours DESC
    `, params);
    
    res.json(createApiResponse(result.rows, 'Project time summary fetched successfully'));
  } catch (error) {
    console.error('Error fetching project time summary:', error);
    res.status(500).json(createApiError('Failed to fetch project time summary', error.message));
  }
});

router.get('/time-entries/summary/by-work-package', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const { project_uuid, from_date, to_date, my_entries_only = 'true' } = req.query;
  
  try {
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    
    if (my_entries_only === 'true') {
      conditions.push(`te.user_uuid = $${paramIndex}`);
      params.push(user_uuid);
      paramIndex++;
    }
    
    if (project_uuid) {
      conditions.push(`p.project_uuid = $${paramIndex}`);
      params.push(project_uuid);
      paramIndex++;
    }
    
    if (from_date) {
      conditions.push(`te.spent_on >= $${paramIndex}`);
      params.push(from_date);
      paramIndex++;
    }
    
    if (to_date) {
      conditions.push(`te.spent_on <= $${paramIndex}`);
      params.push(to_date);
      paramIndex++;
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const result = await pool.query(`
      SELECT 
        wp.id as work_package_id,
        wp.wp_uuid,
        wp.subject as work_package_subject,
        wp.id as wp_number,
        wp.estimated_hours,
        wp.spent_hours as total_spent,
        wp.remaining_hours,
        p.project_uuid,
        p.name as project_name,
        SUM(te.hours) as my_hours,
        COUNT(*) as entry_count
      FROM op_time_entries te
      LEFT JOIN op_work_packages wp ON te.work_package_id = wp.id
      LEFT JOIN op_projects p ON te.project_id = p.id
      ${whereClause}
      GROUP BY wp.id, wp.wp_uuid, wp.subject, wp.estimated_hours, 
               wp.spent_hours, wp.remaining_hours, p.project_uuid, p.name
      ORDER BY my_hours DESC
    `, params);
    
    res.json(createApiResponse(result.rows, 'Work package time summary fetched successfully'));
  } catch (error) {
    console.error('Error fetching work package time summary:', error);
    res.status(500).json(createApiError('Failed to fetch work package time summary', error.message));
  }
});

router.get('/time-entries/calendar/:year/:month', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const { year, month } = req.params;
  
  try {
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const nextMonth = parseInt(month) === 12 ? 1 : parseInt(month) + 1;
    const nextYear = parseInt(month) === 12 ? parseInt(year) + 1 : parseInt(year);
    const endDate = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`;
    
    const entriesResult = await pool.query(`
      SELECT 
        te.id,
        te.entry_uuid,
        te.work_package_id,
        te.project_id,
        te.activity_id,
        te.hours,
        te.comments,
        te.spent_on,
        wp.wp_uuid,
        wp.subject as work_package_subject,
        wp.id as wp_number,
        p.project_uuid,
        p.name as project_name,
        a.name as activity_name
      FROM op_time_entries te
      LEFT JOIN op_work_packages wp ON te.work_package_id = wp.id
      LEFT JOIN op_projects p ON te.project_id = p.id
      LEFT JOIN op_time_entry_activities a ON te.activity_id = a.id
      WHERE te.user_uuid = $1
        AND te.spent_on >= $2
        AND te.spent_on < $3
      ORDER BY te.spent_on ASC, te.id ASC
    `, [user_uuid, startDate, endDate]);
    
    const summaryResult = await pool.query(`
      SELECT 
        te.spent_on::date as date,
        SUM(te.hours) as total_hours,
        COUNT(*) as entry_count
      FROM op_time_entries te
      WHERE te.user_uuid = $1
        AND te.spent_on >= $2
        AND te.spent_on < $3
      GROUP BY te.spent_on::date
      ORDER BY te.spent_on::date
    `, [user_uuid, startDate, endDate]);
    
    const entriesByDate = {};
    entriesResult.rows.forEach(entry => {
      const dateKey = formatDateForResponse(entry.spent_on);
      if (!entriesByDate[dateKey]) {
        entriesByDate[dateKey] = [];
      }
      entriesByDate[dateKey].push(formatTimeEntry(entry));
    });
    
    const dailySummary = {};
    summaryResult.rows.forEach(row => {
      const dateKey = formatDateForResponse(row.date);
      dailySummary[dateKey] = {
        total_hours: parseFloat(row.total_hours),
        entry_count: parseInt(row.entry_count)
      };
    });
    
    const totalHours = summaryResult.rows.reduce((sum, row) => sum + parseFloat(row.total_hours), 0);
    const totalEntries = summaryResult.rows.reduce((sum, row) => sum + parseInt(row.entry_count), 0);
    const workingDays = summaryResult.rows.length;
    
    res.json(createApiResponse({
      year: parseInt(year),
      month: parseInt(month),
      entries_by_date: entriesByDate,
      daily_summary: dailySummary,
      month_summary: {
        total_hours: totalHours,
        total_entries: totalEntries,
        working_days: workingDays,
        average_hours_per_day: workingDays > 0 ? (totalHours / workingDays).toFixed(2) : 0
      }
    }, 'Calendar data fetched successfully'));
  } catch (error) {
    console.error('Error fetching calendar data:', error);
    res.status(500).json(createApiError('Failed to fetch calendar data', error.message));
  }
});

router.get('/time-entries/week/:year/:week', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const { year, week } = req.params;
  
  try {
    const jan1 = new Date(parseInt(year), 0, 1);
    const dayOfWeek = jan1.getDay();
    const daysToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const firstMonday = new Date(jan1);
    firstMonday.setDate(jan1.getDate() + daysToMonday);
    
    const weekStart = new Date(firstMonday);
    weekStart.setDate(firstMonday.getDate() + (parseInt(week) - 1) * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);
    
    const startDate = formatDateForResponse(weekStart);
    const endDate = formatDateForResponse(weekEnd);
    
    const entriesResult = await pool.query(`
      SELECT 
        te.id,
        te.entry_uuid,
        te.work_package_id,
        te.project_id,
        te.activity_id,
        te.hours,
        te.comments,
        te.spent_on,
        wp.wp_uuid,
        wp.subject as work_package_subject,
        wp.id as wp_number,
        p.project_uuid,
        p.name as project_name,
        a.name as activity_name
      FROM op_time_entries te
      LEFT JOIN op_work_packages wp ON te.work_package_id = wp.id
      LEFT JOIN op_projects p ON te.project_id = p.id
      LEFT JOIN op_time_entry_activities a ON te.activity_id = a.id
      WHERE te.user_uuid = $1
        AND te.spent_on >= $2
        AND te.spent_on < $3
      ORDER BY te.spent_on ASC, te.id ASC
    `, [user_uuid, startDate, endDate]);
    
    const entriesByDate = {};
    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date(weekStart);
      date.setDate(weekStart.getDate() + i);
      const dateKey = formatDateForResponse(date);
      entriesByDate[dateKey] = [];
      days.push({
        date: dateKey,
        dayName: date.toLocaleDateString('en-US', { weekday: 'long' }),
        dayShort: date.toLocaleDateString('en-US', { weekday: 'short' })
      });
    }
    
    entriesResult.rows.forEach(entry => {
      const dateKey = formatDateForResponse(entry.spent_on);
      if (entriesByDate[dateKey]) {
        entriesByDate[dateKey].push(formatTimeEntry(entry));
      }
    });
    
    const dailyTotals = {};
    let weekTotal = 0;
    days.forEach(day => {
      const dayHours = entriesByDate[day.date].reduce((sum, entry) => sum + parseFloat(entry.hours), 0);
      dailyTotals[day.date] = dayHours;
      weekTotal += dayHours;
    });
    
    res.json(createApiResponse({
      year: parseInt(year),
      week: parseInt(week),
      week_start: startDate,
      week_end: formatDateForResponse(new Date(weekEnd.getTime() - 86400000)),
      days,
      entries_by_date: entriesByDate,
      daily_totals: dailyTotals,
      week_total: weekTotal
    }, 'Week data fetched successfully'));
  } catch (error) {
    console.error('Error fetching week data:', error);
    res.status(500).json(createApiError('Failed to fetch week data', error.message));
  }
});

module.exports = router;
