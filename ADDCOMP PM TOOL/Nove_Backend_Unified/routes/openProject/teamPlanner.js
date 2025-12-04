const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateToken } = require('../../middleware/auth');
const { createApiResponse, createApiError } = require('../../utils/apiResponse');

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

const getDateRange = (view, startDate) => {
  const start = new Date(startDate);
  const end = new Date(start);
  
  switch (view) {
    case '1week':
      end.setDate(start.getDate() + 7);
      break;
    case '2weeks':
      end.setDate(start.getDate() + 14);
      break;
    case '4weeks':
      end.setDate(start.getDate() + 28);
      break;
    case '8weeks':
      end.setDate(start.getDate() + 56);
      break;
    default:
      end.setDate(start.getDate() + 14);
  }
  
  return { start, end };
};

router.get('/team-members', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { project_uuid, include_all = 'false' } = req.query;
  
  console.log('📋 [TEAM PLANNER] Get team members request received');
  console.log('📋 [TEAM PLANNER] Query params:', { project_uuid, include_all });
  
  try {
    let query;
    let params = [];
    
    if (project_uuid && include_all !== 'true') {
      query = `
        SELECT DISTINCT
          u.user_uuid,
          u.full_name,
          u.email,
          u.photo,
          u.job_title,
          u.department,
          m.id as member_id,
          p.project_uuid,
          p.name as project_name
        FROM users u
        INNER JOIN op_members m ON u.user_uuid = m.user_uuid
        INNER JOIN op_projects p ON m.project_id = p.id
        WHERE p.project_uuid = $1
          AND u.status = 'ACTIVE'
        ORDER BY u.full_name ASC
      `;
      params = [project_uuid];
    } else {
      query = `
        SELECT DISTINCT
          u.user_uuid,
          u.full_name,
          u.email,
          u.photo,
          u.job_title,
          u.department,
          (
            SELECT COUNT(DISTINCT m.project_id)
            FROM op_members m
            WHERE m.user_uuid = u.user_uuid
          ) as project_count
        FROM users u
        WHERE u.status = 'ACTIVE'
        ORDER BY u.full_name ASC
      `;
    }
    
    const result = await pool.query(query, params);
    
    console.log(`✅ [TEAM PLANNER] Team members fetched: ${result.rows.length} users`);
    res.json(createApiResponse(true, result.rows));
  } catch (error) {
    console.error('❌ [TEAM PLANNER] Error fetching team members:', error);
    res.status(500).json(createApiError('Failed to fetch team members', error.message));
  }
});

router.get('/workload', authenticateToken, async (req, res) => {
  const pool = getPool();
  const {
    user_uuids,
    project_uuid,
    start_date,
    view = '2weeks',
    include_projects
  } = req.query;
  
  try {
    const today = new Date();
    const mondayOffset = today.getDay() === 0 ? -6 : 1 - today.getDay();
    const defaultStart = new Date(today);
    defaultStart.setDate(today.getDate() + mondayOffset);
    
    const startDateObj = start_date ? new Date(start_date) : defaultStart;
    const { start, end } = getDateRange(view, startDateObj);
    
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    
    conditions.push(`(
      (wp.start_date IS NOT NULL AND wp.start_date <= $${paramIndex + 1} AND (wp.due_date IS NULL OR wp.due_date >= $${paramIndex}))
      OR (wp.due_date IS NOT NULL AND wp.due_date >= $${paramIndex} AND wp.due_date <= $${paramIndex + 1})
      OR (wp.start_date IS NULL AND wp.due_date IS NULL)
    )`);
    params.push(formatDateForResponse(start), formatDateForResponse(end));
    paramIndex += 2;
    
    conditions.push(`s.is_closed = false`);
    
    if (user_uuids) {
      const uuids = user_uuids.split(',');
      conditions.push(`wp.assigned_to_uuid = ANY($${paramIndex})`);
      params.push(uuids);
      paramIndex++;
    }
    
    if (project_uuid) {
      conditions.push(`p.project_uuid = $${paramIndex}`);
      params.push(project_uuid);
      paramIndex++;
    } else if (include_projects) {
      const projectUuids = include_projects.split(',');
      conditions.push(`p.project_uuid = ANY($${paramIndex})`);
      params.push(projectUuids);
      paramIndex++;
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const workPackagesQuery = `
      SELECT 
        wp.id,
        wp.wp_uuid,
        wp.subject,
        wp.id as wp_number,
        wp.start_date,
        wp.due_date,
        wp.estimated_hours,
        COALESCE(wp.estimated_hours, 0) - COALESCE(wp.remaining_hours, 0) as spent_hours,
        wp.remaining_hours,
        wp.done_ratio,
        wp.assigned_to_uuid,
        wp.type_id,
        wp.status_id,
        wp.priority_id,
        t.name as type_name,
        t.color as type_color,
        s.name as status_name,
        s.color as status_color,
        s.is_closed as status_is_closed,
        pr.name as priority_name,
        pr.color as priority_color,
        p.id as project_id,
        p.project_uuid,
        p.name as project_name,
        p.identifier as project_identifier,
        u.full_name as assigned_to_name,
        u.photo as assigned_to_photo,
        u.email as assigned_to_email
      FROM op_work_packages wp
      LEFT JOIN op_types t ON wp.type_id = t.id
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      LEFT JOIN op_priorities pr ON wp.priority_id = pr.id
      LEFT JOIN op_projects p ON wp.project_id = p.id
      LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
      ${whereClause}
      ORDER BY wp.assigned_to_uuid, wp.start_date, wp.due_date, wp.id
    `;
    
    const result = await pool.query(workPackagesQuery, params);
    
    const workloadByAssignee = {};
    
    result.rows.forEach(wp => {
      const assigneeId = wp.assigned_to_uuid || 'unassigned';
      
      if (!workloadByAssignee[assigneeId]) {
        workloadByAssignee[assigneeId] = {
          user_uuid: wp.assigned_to_uuid,
          user_name: wp.assigned_to_name || 'Unassigned',
          user_photo: wp.assigned_to_photo,
          user_email: wp.assigned_to_email,
          work_packages: [],
          total_estimated_hours: 0,
          total_spent_hours: 0,
          work_package_count: 0
        };
      }
      
      const formattedWp = {
        ...wp,
        start_date: formatDateForResponse(wp.start_date),
        due_date: formatDateForResponse(wp.due_date)
      };
      
      workloadByAssignee[assigneeId].work_packages.push(formattedWp);
      workloadByAssignee[assigneeId].total_estimated_hours += parseFloat(wp.estimated_hours || 0);
      workloadByAssignee[assigneeId].total_spent_hours += parseFloat(wp.spent_hours || 0);
      workloadByAssignee[assigneeId].work_package_count++;
    });
    
    const days = [];
    const currentDate = new Date(start);
    while (currentDate < end) {
      days.push({
        date: formatDateForResponse(currentDate),
        dayName: currentDate.toLocaleDateString('en-US', { weekday: 'long' }),
        dayShort: currentDate.toLocaleDateString('en-US', { weekday: 'short' }),
        isWeekend: currentDate.getDay() === 0 || currentDate.getDay() === 6
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    res.json(createApiResponse(true, {
      view,
      start_date: formatDateForResponse(start),
      end_date: formatDateForResponse(new Date(end.getTime() - 86400000)),
      days,
      assignees: Object.values(workloadByAssignee),
      total_work_packages: result.rows.length
    }));
  } catch (error) {
    console.error('Error fetching workload:', error);
    res.status(500).json(createApiError('Failed to fetch workload', error.message));
  }
});

router.get('/calendar-data', authenticateToken, async (req, res) => {
  const pool = getPool();
  const {
    assignee_uuids,
    project_uuid,
    start_date,
    end_date,
    include_projects
  } = req.query;
  
  try {
    const conditions = [];
    const params = [];
    let paramIndex = 1;
    
    if (start_date && end_date) {
      conditions.push(`(
        (wp.start_date IS NOT NULL AND wp.start_date <= $${paramIndex + 1} AND (wp.due_date IS NULL OR wp.due_date >= $${paramIndex}))
        OR (wp.due_date IS NOT NULL AND wp.due_date >= $${paramIndex} AND wp.due_date <= $${paramIndex + 1})
      )`);
      params.push(start_date, end_date);
      paramIndex += 2;
    }
    
    conditions.push(`s.is_closed = false`);
    
    if (assignee_uuids) {
      const uuids = assignee_uuids.split(',');
      conditions.push(`wp.assigned_to_uuid = ANY($${paramIndex})`);
      params.push(uuids);
      paramIndex++;
    }
    
    if (project_uuid) {
      conditions.push(`p.project_uuid = $${paramIndex}`);
      params.push(project_uuid);
      paramIndex++;
    } else if (include_projects) {
      const projectUuids = include_projects.split(',');
      conditions.push(`p.project_uuid = ANY($${paramIndex})`);
      params.push(projectUuids);
      paramIndex++;
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    const query = `
      SELECT 
        wp.id,
        wp.wp_uuid,
        wp.subject,
        wp.id as wp_number,
        wp.start_date,
        wp.due_date,
        wp.estimated_hours,
        wp.done_ratio,
        wp.assigned_to_uuid,
        t.name as type_name,
        t.color as type_color,
        s.name as status_name,
        s.color as status_color,
        pr.name as priority_name,
        pr.color as priority_color,
        p.project_uuid,
        p.name as project_name,
        u.full_name as assigned_to_name,
        u.photo as assigned_to_photo
      FROM op_work_packages wp
      LEFT JOIN op_types t ON wp.type_id = t.id
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      LEFT JOIN op_priorities pr ON wp.priority_id = pr.id
      LEFT JOIN op_projects p ON wp.project_id = p.id
      LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
      ${whereClause}
      ORDER BY wp.assigned_to_uuid, wp.start_date
    `;
    
    const result = await pool.query(query, params);
    
    const calendarEvents = result.rows.map(wp => ({
      id: wp.wp_uuid,
      title: wp.subject,
      wp_number: wp.id,
      start: formatDateForResponse(wp.start_date) || formatDateForResponse(wp.due_date),
      end: formatDateForResponse(wp.due_date) || formatDateForResponse(wp.start_date),
      resourceId: wp.assigned_to_uuid || 'unassigned',
      extendedProps: {
        type: wp.type_name,
        typeColor: wp.type_color,
        status: wp.status_name,
        statusColor: wp.status_color,
        priority: wp.priority_name,
        priorityColor: wp.priority_color,
        project: wp.project_name,
        projectUuid: wp.project_uuid,
        estimatedHours: wp.estimated_hours,
        doneRatio: wp.done_ratio,
        assigneeName: wp.assigned_to_name,
        assigneePhoto: wp.assigned_to_photo
      }
    }));
    
    res.json(createApiResponse(true, calendarEvents));
  } catch (error) {
    console.error('Error fetching calendar data:', error);
    res.status(500).json(createApiError('Failed to fetch calendar data', error.message));
  }
});

router.put('/work-packages/:wp_uuid/schedule', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { wp_uuid } = req.params;
  const { start_date, due_date, assigned_to_uuid } = req.body;
  
  try {
    const existingResult = await pool.query(
      'SELECT * FROM op_work_packages WHERE wp_uuid = $1',
      [wp_uuid]
    );
    
    if (existingResult.rows.length === 0) {
      return res.status(404).json(createApiError('Work package not found'));
    }
    
    const updates = [];
    const params = [];
    let paramIndex = 1;
    
    if (start_date !== undefined) {
      updates.push(`start_date = $${paramIndex}`);
      params.push(start_date);
      paramIndex++;
    }
    
    if (due_date !== undefined) {
      updates.push(`due_date = $${paramIndex}`);
      params.push(due_date);
      paramIndex++;
    }
    
    if (assigned_to_uuid !== undefined) {
      updates.push(`assigned_to_uuid = $${paramIndex}`);
      params.push(assigned_to_uuid);
      paramIndex++;
      
      if (assigned_to_uuid) {
        const existing = existingResult.rows[0];
        await pool.query(`
          INSERT INTO op_members (project_id, user_uuid)
          VALUES ($1, $2)
          ON CONFLICT (project_id, user_uuid) DO NOTHING
        `, [existing.project_id, assigned_to_uuid]);
      }
    }
    
    if (updates.length === 0) {
      return res.status(400).json(createApiError('No fields to update'));
    }
    
    updates.push(`update_ts = NOW()`);
    params.push(wp_uuid);
    
    const result = await pool.query(`
      UPDATE op_work_packages
      SET ${updates.join(', ')}
      WHERE wp_uuid = $${paramIndex}
      RETURNING *
    `, params);
    
    const wp = result.rows[0];
    const formattedWp = {
      ...wp,
      start_date: formatDateForResponse(wp.start_date),
      due_date: formatDateForResponse(wp.due_date)
    };
    
    res.json(createApiResponse(true, formattedWp));
  } catch (error) {
    console.error('Error scheduling work package:', error);
    res.status(500).json(createApiError('Failed to schedule work package', error.message));
  }
});

router.get('/capacity', authenticateToken, async (req, res) => {
  const pool = getPool();
  const {
    user_uuids,
    start_date,
    end_date,
    hours_per_day = 8
  } = req.query;
  
  try {
    if (!start_date || !end_date) {
      return res.status(400).json(createApiError('Start date and end date are required'));
    }
    
    const users = user_uuids ? user_uuids.split(',') : [];
    
    let usersQuery;
    let usersParams = [];
    
    if (users.length > 0) {
      usersQuery = `
        SELECT user_uuid, full_name, photo, email
        FROM users
        WHERE user_uuid = ANY($1) AND status = 'ACTIVE'
      `;
      usersParams = [users];
    } else {
      usersQuery = `
        SELECT DISTINCT u.user_uuid, u.full_name, u.photo, u.email
        FROM users u
        INNER JOIN op_members m ON u.user_uuid = m.user_uuid
        WHERE u.status = 'ACTIVE'
        LIMIT 50
      `;
    }
    
    const usersResult = await pool.query(usersQuery, usersParams);
    
    const capacityData = [];
    
    for (const user of usersResult.rows) {
      const workloadResult = await pool.query(`
        SELECT 
          wp.start_date,
          wp.due_date,
          wp.estimated_hours,
          wp.remaining_hours
        FROM op_work_packages wp
        INNER JOIN op_statuses s ON wp.status_id = s.id
        WHERE wp.assigned_to_uuid = $1
          AND s.is_closed = false
          AND (
            (wp.start_date IS NOT NULL AND wp.start_date <= $3 AND (wp.due_date IS NULL OR wp.due_date >= $2))
            OR (wp.due_date IS NOT NULL AND wp.due_date >= $2 AND wp.due_date <= $3)
          )
      `, [user.user_uuid, start_date, end_date]);
      
      const startD = new Date(start_date);
      const endD = new Date(end_date);
      let totalWorkDays = 0;
      const currentD = new Date(startD);
      while (currentD <= endD) {
        if (currentD.getDay() !== 0 && currentD.getDay() !== 6) {
          totalWorkDays++;
        }
        currentD.setDate(currentD.getDate() + 1);
      }
      
      const totalCapacity = totalWorkDays * parseFloat(hours_per_day);
      
      let allocatedHours = 0;
      workloadResult.rows.forEach(wp => {
        const remaining = parseFloat(wp.remaining_hours || wp.estimated_hours || 0);
        allocatedHours += remaining;
      });
      
      const availableHours = Math.max(0, totalCapacity - allocatedHours);
      const utilizationPercent = totalCapacity > 0 ? (allocatedHours / totalCapacity) * 100 : 0;
      
      capacityData.push({
        user_uuid: user.user_uuid,
        user_name: user.full_name,
        user_photo: user.photo,
        user_email: user.email,
        total_work_days: totalWorkDays,
        hours_per_day: parseFloat(hours_per_day),
        total_capacity: totalCapacity,
        allocated_hours: allocatedHours,
        available_hours: availableHours,
        utilization_percent: Math.round(utilizationPercent * 10) / 10,
        work_package_count: workloadResult.rows.length,
        is_overallocated: utilizationPercent > 100
      });
    }
    
    res.json(createApiResponse(true, {
      start_date,
      end_date,
      hours_per_day: parseFloat(hours_per_day),
      capacity: capacityData,
      summary: {
        total_users: capacityData.length,
        overallocated_count: capacityData.filter(c => c.is_overallocated).length,
        average_utilization: capacityData.length > 0
          ? Math.round(capacityData.reduce((sum, c) => sum + c.utilization_percent, 0) / capacityData.length * 10) / 10
          : 0
      }
    }));
  } catch (error) {
    console.error('Error fetching capacity:', error);
    res.status(500).json(createApiError('Failed to fetch capacity', error.message));
  }
});

router.get('/views', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const { project_uuid } = req.query;
  
  try {
    const conditions = ['(q.user_uuid = $1 OR q.is_public = true)'];
    const params = [user_uuid];
    let paramIndex = 2;
    
    if (project_uuid) {
      conditions.push(`q.project_id = (SELECT id FROM op_projects WHERE project_uuid = $${paramIndex})`);
      params.push(project_uuid);
      paramIndex++;
    }
    
    conditions.push(`q.query_type = 'team_planner'`);
    
    const result = await pool.query(`
      SELECT 
        q.id,
        q.query_uuid,
        q.name,
        q.filters,
        q.columns,
        q.sort_by,
        q.is_public,
        q.is_starred,
        q.query_type,
        q.user_uuid as owner_uuid,
        u.full_name as owner_name,
        p.project_uuid,
        p.name as project_name
      FROM op_queries q
      LEFT JOIN users u ON q.user_uuid = u.user_uuid
      LEFT JOIN op_projects p ON q.project_id = p.id
      WHERE ${conditions.join(' AND ')}
      ORDER BY q.is_starred DESC, q.name ASC
    `, params);
    
    res.json(createApiResponse(true, result.rows));
  } catch (error) {
    console.error('Error fetching team planner views:', error);
    res.status(500).json(createApiError('Failed to fetch team planner views', error.message));
  }
});

router.post('/views', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const {
    name,
    project_uuid,
    filters = {},
    columns = [],
    sort_by,
    is_public = false
  } = req.body;
  
  if (!name) {
    return res.status(400).json(createApiError('View name is required'));
  }
  
  try {
    let projectId = null;
    if (project_uuid) {
      const projResult = await pool.query(
        'SELECT id FROM op_projects WHERE project_uuid = $1',
        [project_uuid]
      );
      if (projResult.rows.length > 0) {
        projectId = projResult.rows[0].id;
      }
    }
    
    const result = await pool.query(`
      INSERT INTO op_queries (
        name, project_id, user_uuid, filters, columns, sort_by, is_public, query_type
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, 'team_planner')
      RETURNING *
    `, [
      name,
      projectId,
      user_uuid,
      JSON.stringify(filters),
      JSON.stringify(columns),
      sort_by || null,
      is_public
    ]);
    
    res.status(201).json(createApiResponse(true, result.rows[0]));
  } catch (error) {
    console.error('Error creating team planner view:', error);
    res.status(500).json(createApiError('Failed to create team planner view', error.message));
  }
});

module.exports = router;
