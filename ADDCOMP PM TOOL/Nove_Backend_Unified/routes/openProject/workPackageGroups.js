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
    if (/^\d{4}-\d{2}-\d{2}/.test(date)) {
      return date.split('T')[0];
    }
    const d = new Date(date);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }
  }
  return null;
};

const formatGroupDates = (group) => ({
  ...group,
  start_date: formatDateForResponse(group.start_date),
  due_date: formatDateForResponse(group.due_date),
  create_ts: group.create_ts,
  update_ts: group.update_ts
});

router.get('/', authenticateToken, async (req, res) => {
  const pool = getPool();
  const {
    project_uuid,
    status,
    search,
    limit = 100,
    offset = 0,
    sort_by = 'position',
    sort_order = 'asc'
  } = req.query;

  try {
    const conditions = [];
    const params = [];
    let paramIndex = 1;

    if (project_uuid) {
      conditions.push(`wpg.project_id = (SELECT id FROM op_projects WHERE project_uuid = $${paramIndex})`);
      params.push(project_uuid);
      paramIndex++;
    }

    if (status) {
      conditions.push(`wpg.status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }

    if (search) {
      conditions.push(`(wpg.name ILIKE $${paramIndex} OR wpg.description ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const allowedSortColumns = ['id', 'name', 'status', 'position', 'start_date', 'due_date', 'progress', 'create_ts', 'update_ts'];
    const sortColumn = allowedSortColumns.includes(sort_by) ? sort_by : 'position';
    const sortDir = sort_order.toLowerCase() === 'desc' ? 'DESC' : 'ASC';
    const orderClause = `ORDER BY wpg.${sortColumn} ${sortDir}`;

    const countQuery = `
      SELECT COUNT(*) as total
      FROM op_work_package_groups wpg
      ${whereClause}
    `;
    const countResult = await pool.query(countQuery, params);
    const totalRecords = parseInt(countResult.rows[0].total, 10);

    const dataQuery = `
      SELECT 
        wpg.*,
        p.project_uuid,
        p.name as project_name,
        (SELECT COUNT(*) FROM op_work_packages wp WHERE wp.work_package_group_id = wpg.id) as task_count,
        cb.first_name as created_by_first_name,
        cb.last_name as created_by_last_name,
        mb.first_name as modified_by_first_name,
        mb.last_name as modified_by_last_name,
        ao.first_name as assigned_to_first_name,
        ao.last_name as assigned_to_last_name,
        ao.email as assigned_to_email,
        ao.photo as assigned_to_photo,
        CONCAT(ao.first_name, ' ', ao.last_name) as assigned_to_name
      FROM op_work_package_groups wpg
      LEFT JOIN op_projects p ON wpg.project_id = p.id
      LEFT JOIN users cb ON wpg.created_by_uuid = cb.user_uuid
      LEFT JOIN users mb ON wpg.modified_by_uuid = mb.user_uuid
      LEFT JOIN users ao ON wpg.assigned_to_uuid = ao.user_uuid
      ${whereClause}
      ${orderClause}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `;
    params.push(limit, offset);

    const result = await pool.query(dataQuery, params);
    const groups = result.rows.map(formatGroupDates);

    res.json(formatPaginatedResponse({
      items: groups,
      total: totalRecords,
      limit: parseInt(limit),
      offset: parseInt(offset),
      meta: { sort_by: sortColumn, sort_order: sortDir }
    }));
  } catch (error) {
    console.error('Error fetching work package groups:', error);
    res.status(500).json(createApiError('Failed to fetch work package groups', 500, error.message));
  }
});

router.get('/:group_uuid', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { group_uuid } = req.params;

  try {
    const query = `
      SELECT 
        wpg.*,
        p.project_uuid,
        p.name as project_name,
        cb.first_name as created_by_first_name,
        cb.last_name as created_by_last_name,
        mb.first_name as modified_by_first_name,
        mb.last_name as modified_by_last_name
      FROM op_work_package_groups wpg
      LEFT JOIN op_projects p ON wpg.project_id = p.id
      LEFT JOIN users cb ON wpg.created_by_uuid = cb.user_uuid
      LEFT JOIN users mb ON wpg.modified_by_uuid = mb.user_uuid
      WHERE wpg.group_uuid = $1
    `;
    const result = await pool.query(query, [group_uuid]);

    if (result.rows.length === 0) {
      return res.status(404).json(createApiError('Work package group not found', 404));
    }

    const tasksQuery = `
      SELECT 
        wp.id, wp.wp_uuid, wp.subject, wp.status_id,
        s.name as status_name, s.color as status_color,
        wp.assigned_to_uuid,
        u.first_name as assignee_first_name,
        u.last_name as assignee_last_name,
        wp.start_date, wp.due_date, wp.done_ratio
      FROM op_work_packages wp
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
      WHERE wp.work_package_group_id = $1
      ORDER BY wp.id
    `;
    const tasksResult = await pool.query(tasksQuery, [result.rows[0].id]);

    const group = formatGroupDates(result.rows[0]);
    group.tasks = tasksResult.rows;

    res.json(createApiResponse(group, 'Work package group retrieved successfully'));
  } catch (error) {
    console.error('Error fetching work package group:', error);
    res.status(500).json(createApiError('Failed to fetch work package group', 500, error.message));
  }
});

router.post('/', authenticateToken, async (req, res) => {
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const user_name = `${req.user.first_name || ''} ${req.user.last_name || ''}`.trim();

  const {
    project_uuid,
    name,
    description,
    status = 'On Track',
    start_date,
    due_date,
    position,
    color
  } = req.body;

  if (!project_uuid || !name) {
    return res.status(400).json(createApiError('project_uuid and name are required', 400));
  }

  try {
    const projectResult = await pool.query(
      'SELECT id FROM op_projects WHERE project_uuid = $1',
      [project_uuid]
    );

    if (projectResult.rows.length === 0) {
      return res.status(404).json(createApiError('Project not found', 404));
    }

    const project_id = projectResult.rows[0].id;

    let finalPosition = position;
    if (finalPosition === undefined || finalPosition === null) {
      const maxPosResult = await pool.query(
        'SELECT COALESCE(MAX(position), 0) + 1 as next_position FROM op_work_package_groups WHERE project_id = $1',
        [project_id]
      );
      finalPosition = maxPosResult.rows[0].next_position;
    }

    const insertQuery = `
      INSERT INTO op_work_package_groups (
        project_id, name, description, status, start_date, due_date,
        position, color, created_by_uuid, modified_by_uuid, created_by_name, modified_by_name,
        assigned_to_uuid
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *
    `;

    const result = await pool.query(insertQuery, [
      project_id,
      name,
      description || null,
      status,
      start_date || null,
      due_date || null,
      finalPosition,
      color || null,
      user_uuid,
      user_uuid,
      user_name,
      user_name,
      user_uuid  // Default assigned_to_uuid to current user
    ]);

    const group = formatGroupDates(result.rows[0]);
    res.status(201).json(createApiResponse(group, 'Work package group created successfully'));
  } catch (error) {
    console.error('Error creating work package group:', error);
    res.status(500).json(createApiError('Failed to create work package group', 500, error.message));
  }
});

router.put('/:group_uuid', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { group_uuid } = req.params;
  const user_uuid = req.user.user_uuid;
  const user_name = `${req.user.first_name || ''} ${req.user.last_name || ''}`.trim();

  const {
    name,
    description,
    status,
    start_date,
    due_date,
    position,
    progress,
    color,
    assigned_to_uuid
  } = req.body;

  try {
    const existingResult = await pool.query(
      'SELECT * FROM op_work_package_groups WHERE group_uuid = $1',
      [group_uuid]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json(createApiError('Work package group not found', 404));
    }

    const existing = existingResult.rows[0];

    const updateQuery = `
      UPDATE op_work_package_groups
      SET 
        name = $1,
        description = $2,
        status = $3,
        start_date = $4,
        due_date = $5,
        position = $6,
        progress = $7,
        color = $8,
        assigned_to_uuid = $9,
        modified_by_uuid = $10,
        modified_by_name = $11,
        update_ts = NOW()
      WHERE group_uuid = $12
      RETURNING *
    `;

    const result = await pool.query(updateQuery, [
      name !== undefined ? name : existing.name,
      description !== undefined ? description : existing.description,
      status !== undefined ? status : existing.status,
      start_date !== undefined ? start_date : existing.start_date,
      due_date !== undefined ? due_date : existing.due_date,
      position !== undefined ? position : existing.position,
      progress !== undefined ? progress : existing.progress,
      color !== undefined ? color : existing.color,
      assigned_to_uuid !== undefined ? assigned_to_uuid : existing.assigned_to_uuid,
      user_uuid,
      user_name,
      group_uuid
    ]);

    const group = formatGroupDates(result.rows[0]);
    res.json(createApiResponse(group, 'Work package group updated successfully'));
  } catch (error) {
    console.error('Error updating work package group:', error);
    res.status(500).json(createApiError('Failed to update work package group', 500, error.message));
  }
});

router.get('/:group_uuid/deletion-preview', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { group_uuid } = req.params;

  try {
    const groupResult = await pool.query(
      'SELECT id, name FROM op_work_package_groups WHERE group_uuid = $1',
      [group_uuid]
    );

    if (groupResult.rows.length === 0) {
      return res.status(404).json(createApiError('Work package group not found', 404));
    }

    const groupId = groupResult.rows[0].id;
    const groupName = groupResult.rows[0].name;

    // Count tasks that will be deleted
    const taskCountResult = await pool.query(
      'SELECT COUNT(*) as count FROM op_work_packages WHERE work_package_group_id = $1',
      [groupId]
    );

    const taskCount = parseInt(taskCountResult.rows[0].count, 10);

    res.json(createApiResponse({
      group_uuid,
      group_name: groupName,
      tasks_count: taskCount
    }, 'Deletion preview retrieved successfully'));
  } catch (error) {
    console.error('Error getting deletion preview:', error);
    res.status(500).json(createApiError('Failed to get deletion preview', 500, error.message));
  }
});

router.delete('/:group_uuid', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { group_uuid } = req.params;

  try {
    const existingResult = await pool.query(
      'SELECT id FROM op_work_package_groups WHERE group_uuid = $1',
      [group_uuid]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json(createApiError('Work package group not found', 404));
    }

    const groupId = existingResult.rows[0].id;

    // Cascade delete: Delete all tasks belonging to this work package group
    const deleteTasksResult = await pool.query(
      'DELETE FROM op_work_packages WHERE work_package_group_id = $1 RETURNING wp_uuid',
      [groupId]
    );

    // Delete the work package group itself
    await pool.query('DELETE FROM op_work_package_groups WHERE group_uuid = $1', [group_uuid]);

    res.json(createApiResponse({
      deleted_tasks_count: deleteTasksResult.rowCount,
      deleted_task_uuids: deleteTasksResult.rows.map(r => r.wp_uuid)
    }, 'Work package group and its tasks deleted successfully'));
  } catch (error) {
    console.error('Error deleting work package group:', error);
    res.status(500).json(createApiError('Failed to delete work package group', 500, error.message));
  }
});

router.get('/:group_uuid/tasks', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { group_uuid } = req.params;

  try {
    const groupResult = await pool.query(
      'SELECT id FROM op_work_package_groups WHERE group_uuid = $1',
      [group_uuid]
    );

    if (groupResult.rows.length === 0) {
      return res.status(404).json(createApiError('Work package group not found', 404));
    }

    const tasksQuery = `
      SELECT 
        wp.*,
        t.name as type_name,
        t.color as type_color,
        s.name as status_name,
        s.color as status_color,
        s.is_closed as status_is_closed,
        pr.name as priority_name,
        pr.color as priority_color,
        u.first_name as assignee_first_name,
        u.last_name as assignee_last_name,
        u.email as assignee_email,
        a.first_name as author_first_name,
        a.last_name as author_last_name
      FROM op_work_packages wp
      LEFT JOIN op_types t ON wp.type_id = t.id
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      LEFT JOIN op_priorities pr ON wp.priority_id = pr.id
      LEFT JOIN users u ON wp.assigned_to_uuid = u.user_uuid
      LEFT JOIN users a ON wp.author_uuid = a.user_uuid
      WHERE wp.work_package_group_id = $1
      ORDER BY wp.id
    `;

    const result = await pool.query(tasksQuery, [groupResult.rows[0].id]);
    res.json(createApiResponse(result.rows, 'Tasks retrieved successfully'));
  } catch (error) {
    console.error('Error fetching tasks for work package group:', error);
    res.status(500).json(createApiError('Failed to fetch tasks', 500, error.message));
  }
});

router.post('/:group_uuid/tasks', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { group_uuid } = req.params;
  const { task_uuids } = req.body;

  if (!task_uuids || !Array.isArray(task_uuids)) {
    return res.status(400).json(createApiError('task_uuids array is required', 400));
  }

  try {
    const groupResult = await pool.query(
      'SELECT id FROM op_work_package_groups WHERE group_uuid = $1',
      [group_uuid]
    );

    if (groupResult.rows.length === 0) {
      return res.status(404).json(createApiError('Work package group not found', 404));
    }

    const group_id = groupResult.rows[0].id;

    const result = await pool.query(
      `UPDATE op_work_packages 
       SET work_package_group_id = $1 
       WHERE wp_uuid = ANY($2::text[])
       RETURNING wp_uuid`,
      [group_id, task_uuids]
    );

    res.json(createApiResponse({
      updated_count: result.rowCount,
      updated_uuids: result.rows.map(r => r.wp_uuid)
    }, 'Tasks assigned to work package group successfully'));
  } catch (error) {
    console.error('Error assigning tasks to work package group:', error);
    res.status(500).json(createApiError('Failed to assign tasks', 500, error.message));
  }
});

router.delete('/:group_uuid/tasks', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { group_uuid } = req.params;
  const { task_uuids } = req.body;

  if (!task_uuids || !Array.isArray(task_uuids)) {
    return res.status(400).json(createApiError('task_uuids array is required', 400));
  }

  try {
    const result = await pool.query(
      `UPDATE op_work_packages 
       SET work_package_group_id = NULL 
       WHERE wp_uuid = ANY($1::text[])
       AND work_package_group_id = (SELECT id FROM op_work_package_groups WHERE group_uuid = $2)
       RETURNING wp_uuid`,
      [task_uuids, group_uuid]
    );

    res.json(createApiResponse({
      updated_count: result.rowCount,
      updated_uuids: result.rows.map(r => r.wp_uuid)
    }, 'Tasks removed from work package group successfully'));
  } catch (error) {
    console.error('Error removing tasks from work package group:', error);
    res.status(500).json(createApiError('Failed to remove tasks', 500, error.message));
  }
});

module.exports = router;
