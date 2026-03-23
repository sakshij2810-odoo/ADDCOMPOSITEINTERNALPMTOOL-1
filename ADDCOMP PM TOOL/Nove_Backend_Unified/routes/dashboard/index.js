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

router.get('/today-summary', authenticateToken, async (req, res) => {
  console.log('📊 [DASHBOARD] Get today summary request received');
  
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const today = new Date().toISOString().split('T')[0];
  
  try {
    const todaysTasksResult = await pool.query(`
      SELECT 
        wp.id,
        wp.wp_uuid,
        wp.project_id,
        wp.subject,
        wp.description,
        wp.start_date,
        wp.due_date,
        wp.estimated_hours,
        wp.done_ratio,
        wp.create_ts,
        wp.update_ts,
        t.id as type_id,
        t.name as type_name,
        t.color as type_color,
        s.id as status_id,
        s.name as status_name,
        s.color as status_color,
        s.is_closed as status_is_closed,
        p.id as priority_id,
        p.name as priority_name,
        p.color as priority_color,
        wp.assigned_to_uuid,
        u_assigned.full_name as assigned_to_name,
        u_assigned.photo as assigned_to_photo,
        proj.project_uuid,
        proj.name as project_name,
        proj.identifier as project_identifier
      FROM op_work_packages wp
      LEFT JOIN op_types t ON wp.type_id = t.id
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      LEFT JOIN op_priorities p ON wp.priority_id = p.id
      LEFT JOIN users u_assigned ON wp.assigned_to_uuid = u_assigned.user_uuid
      LEFT JOIN op_projects proj ON wp.project_id = proj.id
      WHERE wp.assigned_to_uuid = $1
        AND (s.is_closed = false OR s.is_closed IS NULL)
        AND (
          (wp.start_date IS NOT NULL AND wp.due_date IS NOT NULL AND wp.start_date <= $2::date AND wp.due_date >= $2::date)
          OR (wp.start_date IS NULL AND wp.due_date = $2::date)
          OR (wp.start_date <= $2::date AND wp.due_date IS NULL)
          OR (wp.start_date = $2::date)
        )
      ORDER BY 
        CASE WHEN p.name = 'Immediate' THEN 1
             WHEN p.name = 'High' THEN 2
             WHEN p.name = 'Normal' THEN 3
             WHEN p.name = 'Low' THEN 4
             ELSE 5 END ASC,
        wp.due_date ASC NULLS LAST
    `, [user_uuid, today]);

    const todaysTasks = todaysTasksResult.rows.map(wp => ({
      ...wp,
      start_date: formatDateForResponse(wp.start_date),
      due_date: formatDateForResponse(wp.due_date)
    }));

    const topPriorityTasks = todaysTasks.slice(0, 3);

    const statsResult = await pool.query(`
      SELECT 
        COUNT(*) FILTER (WHERE 
          (wp.start_date IS NOT NULL AND wp.due_date IS NOT NULL AND wp.start_date <= $2::date AND wp.due_date >= $2::date)
          OR (wp.start_date IS NULL AND wp.due_date = $2::date)
          OR (wp.start_date <= $2::date AND wp.due_date IS NULL)
          OR (wp.start_date = $2::date)
        ) as total,
        COUNT(*) FILTER (WHERE 
          (s.is_closed = true OR LOWER(s.name) = 'done') AND (
            (wp.start_date IS NOT NULL AND wp.due_date IS NOT NULL AND wp.start_date <= $2::date AND wp.due_date >= $2::date)
            OR (wp.start_date IS NULL AND wp.due_date = $2::date)
            OR (wp.start_date <= $2::date AND wp.due_date IS NULL)
            OR (wp.start_date = $2::date)
          )
        ) as completed,
        COUNT(*) FILTER (WHERE 
          (s.is_closed = false OR s.is_closed IS NULL) AND LOWER(s.name) != 'done' AND (
            (wp.start_date IS NOT NULL AND wp.due_date IS NOT NULL AND wp.start_date <= $2::date AND wp.due_date >= $2::date)
            OR (wp.start_date IS NULL AND wp.due_date = $2::date)
            OR (wp.start_date <= $2::date AND wp.due_date IS NULL)
            OR (wp.start_date = $2::date)
          )
        ) as pending,
        COUNT(*) FILTER (WHERE wp.due_date < $2::date AND (s.is_closed = false OR s.is_closed IS NULL) AND LOWER(s.name) != 'done') as overdue
      FROM op_work_packages wp
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      WHERE wp.assigned_to_uuid = $1
    `, [user_uuid, today]);

    const stats = statsResult.rows[0];
    const total = parseInt(stats.total) || 0;
    const completed = parseInt(stats.completed) || 0;
    const percentComplete = total > 0 ? Math.round((completed / total) * 100) : 0;

    const activitiesResult = await pool.query(`
      (
        SELECT 
          'work_package' as activity_type,
          wp.wp_uuid as entity_uuid,
          wp.subject as title,
          'created' as action,
          wp.create_ts as timestamp,
          u.full_name as user_name,
          u.photo as user_photo,
          proj.name as project_name
        FROM op_work_packages wp
        LEFT JOIN users u ON wp.author_uuid = u.user_uuid
        LEFT JOIN op_projects proj ON wp.project_id = proj.id
        WHERE DATE(wp.create_ts) = $1::date
      )
      UNION ALL
      (
        SELECT 
          'work_package' as activity_type,
          wp.wp_uuid as entity_uuid,
          wp.subject as title,
          'updated' as action,
          wp.update_ts as timestamp,
          u.full_name as user_name,
          u.photo as user_photo,
          proj.name as project_name
        FROM op_work_packages wp
        LEFT JOIN users u ON wp.modified_by_uuid = u.user_uuid
        LEFT JOIN op_projects proj ON wp.project_id = proj.id
        WHERE DATE(wp.update_ts) = $1::date
          AND wp.update_ts != wp.create_ts
      )
      UNION ALL
      (
        SELECT 
          'time_entry' as activity_type,
          te.entry_uuid as entity_uuid,
          COALESCE(wp.subject, 'Direct project time') as title,
          'logged' as action,
          te.created_on as timestamp,
          u.full_name as user_name,
          u.photo as user_photo,
          proj.name as project_name
        FROM op_time_entries te
        LEFT JOIN users u ON te.user_uuid = u.user_uuid
        LEFT JOIN op_work_packages wp ON te.work_package_id = wp.id
        LEFT JOIN op_projects proj ON te.project_id = proj.id
        WHERE te.spent_on = $1::date
      )
      ORDER BY timestamp DESC
      LIMIT 20
    `, [today]);

    const timeLoggedResult = await pool.query(`
      SELECT COALESCE(SUM(hours), 0) as total_hours
      FROM op_time_entries
      WHERE user_uuid = $1
        AND spent_on = $2::date
    `, [user_uuid, today]);

    const timeLoggedToday = parseFloat(timeLoggedResult.rows[0].total_hours) || 0;

    const streakResult = await pool.query(`
      WITH daily_completions AS (
        SELECT DISTINCT DATE(closed_on) as completion_date
        FROM op_work_packages
        WHERE assigned_to_uuid = $1
          AND closed_on IS NOT NULL
        ORDER BY completion_date DESC
      ),
      streak_calc AS (
        SELECT 
          completion_date,
          completion_date - (ROW_NUMBER() OVER (ORDER BY completion_date DESC))::integer as streak_group
        FROM daily_completions
        WHERE completion_date >= CURRENT_DATE - INTERVAL '30 days'
      )
      SELECT COUNT(*) as streak
      FROM streak_calc
      WHERE streak_group = (
        SELECT streak_group 
        FROM streak_calc 
        WHERE completion_date >= CURRENT_DATE - INTERVAL '1 day'
        LIMIT 1
      )
    `, [user_uuid]);

    const streak = parseInt(streakResult.rows[0]?.streak) || 0;

    const statusDistributionResult = await pool.query(`
      SELECT 
        s.name as status_name,
        s.color as status_color,
        COUNT(*) as count
      FROM op_work_packages wp
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      WHERE wp.assigned_to_uuid = $1
        AND (s.is_closed = false OR s.is_closed IS NULL)
        AND (
          (wp.start_date IS NOT NULL AND wp.due_date IS NOT NULL AND wp.start_date <= $2::date AND wp.due_date >= $2::date)
          OR (wp.start_date IS NULL AND wp.due_date = $2::date)
          OR (wp.start_date <= $2::date AND wp.due_date IS NULL)
          OR (wp.start_date = $2::date)
        )
      GROUP BY s.name, s.color
      ORDER BY count DESC
    `, [user_uuid, today]);

    const weeklyHoursResult = await pool.query(`
      SELECT 
        spent_on::date as date,
        SUM(hours) as total_hours
      FROM op_time_entries
      WHERE user_uuid = $1
        AND spent_on >= CURRENT_DATE - INTERVAL '7 days'
      GROUP BY spent_on::date
      ORDER BY spent_on::date ASC
    `, [user_uuid]);

    const weeklyHours = weeklyHoursResult.rows.map(row => ({
      date: formatDateForResponse(row.date),
      hours: parseFloat(row.total_hours)
    }));

    const upcomingDeadlinesResult = await pool.query(`
      SELECT 
        wp.id,
        wp.wp_uuid,
        wp.subject,
        wp.due_date,
        p.name as priority_name,
        p.color as priority_color,
        proj.name as project_name
      FROM op_work_packages wp
      LEFT JOIN op_priorities p ON wp.priority_id = p.id
      LEFT JOIN op_projects proj ON wp.project_id = proj.id
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      WHERE wp.assigned_to_uuid = $1
        AND wp.due_date > $2::date
        AND wp.due_date <= ($2::date + INTERVAL '7 days')
        AND (s.is_closed = false OR s.is_closed IS NULL)
      ORDER BY wp.due_date ASC, p.position ASC
      LIMIT 5
    `, [user_uuid, today]);

    const upcomingDeadlines = upcomingDeadlinesResult.rows.map(wp => ({
      ...wp,
      due_date: formatDateForResponse(wp.due_date)
    }));

    // Fetch overdue tasks for the OverdueDeadlinesCard widget
    const overdueTasksResult = await pool.query(`
      SELECT
        wp.id,
        wp.wp_uuid,
        wp.subject,
        wp.due_date,
        s.name as status_name,
        s.color as status_color,
        s.is_closed as status_is_closed,
        p.name as priority_name,
        p.color as priority_color,
        proj.name as project_name,
        proj.project_uuid
      FROM op_work_packages wp
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      LEFT JOIN op_priorities p ON wp.priority_id = p.id
      LEFT JOIN op_projects proj ON wp.project_id = proj.id
      WHERE wp.assigned_to_uuid = $1
        AND wp.due_date < $2::date
        AND (s.is_closed = false OR s.is_closed IS NULL)
      ORDER BY wp.due_date ASC
      LIMIT 10
    `, [user_uuid, today]);

    const overdueTasks = overdueTasksResult.rows.map(wp => ({
      ...wp,
      due_date: formatDateForResponse(wp.due_date)
    }));

    console.log(`✅ [DASHBOARD] Today summary retrieved for user ${user_uuid}`);

    res.json(createApiResponse(true, {
      todaysTasks,
      topPriorityTasks,
      overdueTasks,
      stats: {
        total,
        completed,
        pending: parseInt(stats.pending) || 0,
        overdue: parseInt(stats.overdue) || 0,
        percentComplete
      },
      todaysActivities: activitiesResult.rows,
      timeLoggedToday,
      streak,
      statusDistribution: statusDistributionResult.rows,
      weeklyHours,
      upcomingDeadlines,
      currentDate: today
    }));
    
  } catch (error) {
    console.error('❌ [DASHBOARD] Error fetching today summary:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('FETCH_ERROR', error.message)));
  }
});

router.get('/quick-stats', authenticateToken, async (req, res) => {
  console.log('📊 [DASHBOARD] Get quick stats request received');
  
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const today = new Date().toISOString().split('T')[0];
  
  try {
    const statsResult = await pool.query(`
      SELECT 
        COUNT(*) FILTER (WHERE s.is_closed = false OR s.is_closed IS NULL) as active_tasks,
        COUNT(*) FILTER (WHERE wp.due_date = $2::date AND (s.is_closed = false OR s.is_closed IS NULL)) as due_today,
        COUNT(*) FILTER (WHERE wp.due_date < $2::date AND (s.is_closed = false OR s.is_closed IS NULL)) as overdue,
        COUNT(*) FILTER (WHERE s.is_closed = true AND DATE(wp.closed_on) = $2::date) as completed_today
      FROM op_work_packages wp
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      WHERE wp.assigned_to_uuid = $1
    `, [user_uuid, today]);

    const projectCountResult = await pool.query(`
      SELECT COUNT(DISTINCT wp.project_id) as active_projects
      FROM op_work_packages wp
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      WHERE wp.assigned_to_uuid = $1
        AND (s.is_closed = false OR s.is_closed IS NULL)
    `, [user_uuid]);

    const timeThisWeekResult = await pool.query(`
      SELECT COALESCE(SUM(hours), 0) as hours_this_week
      FROM op_time_entries
      WHERE user_uuid = $1
        AND spent_on >= DATE_TRUNC('week', CURRENT_DATE)
    `, [user_uuid]);

    const stats = statsResult.rows[0];
    
    res.json(createApiResponse(true, {
      activeTasks: parseInt(stats.active_tasks) || 0,
      dueToday: parseInt(stats.due_today) || 0,
      overdue: parseInt(stats.overdue) || 0,
      completedToday: parseInt(stats.completed_today) || 0,
      activeProjects: parseInt(projectCountResult.rows[0]?.active_projects) || 0,
      hoursThisWeek: parseFloat(timeThisWeekResult.rows[0]?.hours_this_week) || 0
    }));
    
  } catch (error) {
    console.error('❌ [DASHBOARD] Error fetching quick stats:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('FETCH_ERROR', error.message)));
  }
});

module.exports = router;
