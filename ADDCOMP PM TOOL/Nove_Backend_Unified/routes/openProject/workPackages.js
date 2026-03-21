const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateToken } = require('../../middleware/auth');
const { createApiResponse, createApiError, formatPaginatedResponse } = require('../../utils/apiResponse');
const googleSyncService = require('../../services/googleSyncService');

/**
 * Normalize date to ISO format (YYYY-MM-DD)
 * Handles both ISO and MM/DD/YYYY formats
 */
const normalizeDateToISO = (dateStr) => {
  if (!dateStr) return null;
  
  // Already ISO format
  if (/^\d{4}-\d{2}-\d{2}/.test(dateStr)) {
    return dateStr.split('T')[0]; // Remove time if present
  }
  
  // MM/DD/YYYY format
  if (/^\d{1,2}\/\d{1,2}\/\d{4}/.test(dateStr)) {
    const parts = dateStr.split('/');
    const month = String(parseInt(parts[0], 10)).padStart(2, '0');
    const day = String(parseInt(parts[1], 10)).padStart(2, '0');
    const year = parts[2];
    return `${year}-${month}-${day}`;
  }
  
  // Try parsing as Date and format as ISO
  const date = new Date(dateStr);
  if (!isNaN(date.getTime())) {
    return date.toISOString().split('T')[0];
  }
  
  return null;
};

/**
 * Format a Date object or date string to YYYY-MM-DD format
 * CRITICAL: This prevents timezone issues by extracting just the date components
 * The pg driver converts PostgreSQL DATE to JavaScript Date at midnight LOCAL time
 * This function ensures we always return the LOCAL date as intended
 */
const formatDateForResponse = (date) => {
  if (!date) return null;
  
  if (date instanceof Date) {
    // Use LOCAL date components, not UTC
    // This is critical because pg converts DATE to Date at midnight local time
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  
  // If it's already a string, normalize it
  if (typeof date === 'string') {
    return normalizeDateToISO(date);
  }
  
  return null;
};

/**
 * Format TIME string to HH:MM format (strips seconds if present)
 * PostgreSQL TIME comes back as HH:MM:SS but UI expects HH:MM
 */
const formatTimeForResponse = (time) => {
  if (!time) return null;
  if (typeof time === 'string') {
    // Handle HH:MM:SS format from PostgreSQL
    return time.substring(0, 5);
  }
  return null;
};

/**
 * Format work package dates before sending in API response
 * This ensures all dates are returned as clean YYYY-MM-DD strings
 * and times are returned as HH:MM format
 */
const formatWorkPackageDates = (wp) => {
  return {
    ...wp,
    start_date: formatDateForResponse(wp.start_date),
    due_date: formatDateForResponse(wp.due_date),
    start_time: formatTimeForResponse(wp.start_time),
    end_time: formatTimeForResponse(wp.end_time),
    closed_on: formatDateForResponse(wp.closed_on),
    create_ts: wp.create_ts, // Keep timestamps as-is
    update_ts: wp.update_ts
  };
};

// Get all work packages across all projects (global view)
router.get('/work-packages', authenticateToken, async (req, res) => {
  console.log('📋 [WORK PACKAGES] Get all work packages request received');
  console.log('📋 [WORK PACKAGES] Query params:', req.query);
  
  const pool = getPool();
  const user_uuid = req.user.user_uuid;
  const {
    type_id,
    status_id,
    priority_id,
    assigned_to_uuid,
    project_uuid,
    work_package_group_uuid,
    search,
    limit = 100,
    offset = 0,
    sort_by = 'id',
    sort_order = 'desc',
    // New view-based filters
    view_type,         // 'all_open', 'overdue', 'recently_created', 'created_by_me', 'assigned_to_me'
    created_by_me,     // 'true' to filter by current user as creator
    assigned_to_me,    // 'true' to filter by current user as assignee
    overdue,           // 'true' to filter overdue items
    open_only          // 'true' to filter only non-closed items
  } = req.query;
  
  try {
    // Build WHERE clause
    const conditions = ['wp.parent_id IS NULL'];
    const params = [];
    let paramIndex = 1;
    
    if (project_uuid) {
      conditions.push(`wp.project_id = (SELECT id FROM op_projects WHERE project_uuid = $${paramIndex})`);
      params.push(project_uuid);
      paramIndex++;
    }
    
    if (type_id) {
      conditions.push(`wp.type_id = $${paramIndex}`);
      params.push(type_id);
      paramIndex++;
    }
    
    if (status_id) {
      conditions.push(`wp.status_id = $${paramIndex}`);
      params.push(status_id);
      paramIndex++;
    }
    
    if (priority_id) {
      conditions.push(`wp.priority_id = $${paramIndex}`);
      params.push(priority_id);
      paramIndex++;
    }
    
    if (assigned_to_uuid) {
      conditions.push(`wp.assigned_to_uuid = $${paramIndex}`);
      params.push(assigned_to_uuid);
      paramIndex++;
    }
    
    if (search) {
      conditions.push(`(wp.subject ILIKE $${paramIndex} OR wp.description ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }
    
    if (work_package_group_uuid) {
      conditions.push(`wp.work_package_group_id = (SELECT id FROM op_work_package_groups WHERE group_uuid = $${paramIndex})`);
      params.push(work_package_group_uuid);
      paramIndex++;
    }
    
    // View-type based filters
    if (view_type === 'all_open' || open_only === 'true') {
      // Filter only non-closed items
      conditions.push(`(s.is_closed = false OR s.is_closed IS NULL)`);
    }
    
    if (view_type === 'overdue' || overdue === 'true') {
      // Overdue: due_date < today AND not closed
      conditions.push(`wp.due_date < CURRENT_DATE`);
      conditions.push(`(s.is_closed = false OR s.is_closed IS NULL)`);
    }
    
    if (view_type === 'created_by_me' || created_by_me === 'true') {
      // Created by current user
      conditions.push(`wp.author_uuid = $${paramIndex}`);
      params.push(user_uuid);
      paramIndex++;
    }
    
    if (view_type === 'assigned_to_me' || assigned_to_me === 'true') {
      // Assigned to current user
      conditions.push(`wp.assigned_to_uuid = $${paramIndex}`);
      params.push(user_uuid);
      paramIndex++;
    }
    
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    
    // Build ORDER BY clause
    const sortColumns = {
      'id': 'wp.id',
      'created': 'wp.create_ts',
      'updated': 'wp.update_ts',
      'subject': 'wp.subject',
      'priority': 'p.position',
      'status': 's.position',
      'due_date': 'wp.due_date',
      'project': 'proj.name'
    };
    
    const sortColumn = sortColumns[sort_by] || 'wp.id';
    const sortDirection = sort_order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    
    // Get work packages with all relations including project info
    const result = await pool.query(`
      SELECT 
        wp.id,
        wp.wp_uuid,
        wp.project_id,
        wp.subject,
        wp.description,
        wp.start_date,
        wp.due_date,
        wp.start_time,
        wp.end_time,
        wp.estimated_hours,
        wp.remaining_hours,
        wp.done_ratio,
        wp.closed_on,
        wp.parent_id,
        wp.parent_task_uuid,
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
        wp.author_uuid,
        u_author.full_name as author_name,
        wp.created_by_name,
        wp.modified_by_name,
        parent_wp.subject as parent_subject,
        proj.project_uuid,
        proj.name as project_name,
        proj.identifier as project_identifier,
        wp.work_package_group_id,
        wpg.group_uuid as work_package_group_uuid,
        wpg.name as work_package_group_name,
        wpg.color as work_package_group_color,
        ARRAY(SELECT m.user_uuid FROM op_members m WHERE m.project_id = wp.project_id) as member_uuids
      FROM op_work_packages wp
      LEFT JOIN op_types t ON wp.type_id = t.id
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      LEFT JOIN op_priorities p ON wp.priority_id = p.id
      LEFT JOIN users u_assigned ON wp.assigned_to_uuid = u_assigned.user_uuid
      LEFT JOIN users u_author ON wp.author_uuid = u_author.user_uuid
      LEFT JOIN op_work_packages parent_wp ON wp.parent_id = parent_wp.id
      LEFT JOIN op_projects proj ON wp.project_id = proj.id
      LEFT JOIN op_work_package_groups wpg ON wp.work_package_group_id = wpg.id
      ${whereClause}
      ORDER BY ${sortColumn} ${sortDirection}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `, [...params, parseInt(limit), parseInt(offset)]);
    
    // Get total count - include JOINs needed for filtering (e.g., status for open_only/overdue)
    const countResult = await pool.query(`
      SELECT COUNT(*) as total
      FROM op_work_packages wp
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      ${whereClause}
    `, params);
    
    const workPackagesRaw = result.rows;
    const total = parseInt(countResult.rows[0].total);
    
    // Format dates to prevent timezone issues - CRITICAL for Gantt display
    const workPackages = workPackagesRaw.map(formatWorkPackageDates);
    
    console.log(`✅ [WORK PACKAGES] Retrieved ${workPackages.length} work packages (total: ${total})`);
    
    // DEBUG: Log date formats for work1 specifically
    const work1 = workPackages.find(wp => wp.subject === 'work1' || wp.id === 7);
    if (work1) {
      console.log(`📅 [DEBUG DATES] work1 after formatting:`, {
        id: work1.id,
        subject: work1.subject,
        start_date: work1.start_date,
        due_date: work1.due_date
      });
    }
    
    res.json(formatPaginatedResponse({
      items: workPackages,
      total,
      limit,
      offset,
      meta: {
        sortBy: sort_by,
        sortOrder: sort_order,
        filters: {
          type_id,
          status_id,
          priority_id,
          assigned_to_uuid,
          project_uuid,
          search
        }
      }
    }));
    
  } catch (error) {
    console.error('❌ [WORK PACKAGES] Error:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('FETCH_ERROR', error.message)));
  }
});

// Get all work packages for a project with filtering
router.get('/projects/:project_uuid/work-packages', authenticateToken, async (req, res) => {
  console.log('📋 [WORK PACKAGES] Get work packages request received');
  console.log('📋 [WORK PACKAGES] Project UUID:', req.params.project_uuid);
  console.log('📋 [WORK PACKAGES] Query params:', req.query);
  
  const pool = getPool();
  const { project_uuid } = req.params;
  const {
    type_id,
    status_id,
    priority_id,
    assigned_to_uuid,
    work_package_group_uuid,
    search,
    limit = 100,
    offset = 0,
    sort_by = 'created',
    sort_order = 'desc'
  } = req.query;
  
  try {
    // Build WHERE clause - exclude sub-tasks (those with parent_id set)
    const conditions = [
      'wp.project_id = (SELECT id FROM op_projects WHERE project_uuid = $1)',
      'wp.parent_id IS NULL'
    ];
    const params = [project_uuid];
    let paramIndex = 2;
    
    if (type_id) {
      conditions.push(`wp.type_id = $${paramIndex}`);
      params.push(type_id);
      paramIndex++;
    }
    
    if (status_id) {
      conditions.push(`wp.status_id = $${paramIndex}`);
      params.push(status_id);
      paramIndex++;
    }
    
    if (priority_id) {
      conditions.push(`wp.priority_id = $${paramIndex}`);
      params.push(priority_id);
      paramIndex++;
    }
    
    if (assigned_to_uuid) {
      conditions.push(`wp.assigned_to_uuid = $${paramIndex}`);
      params.push(assigned_to_uuid);
      paramIndex++;
    }
    
    if (work_package_group_uuid) {
      conditions.push(`wp.work_package_group_id = (SELECT id FROM op_work_package_groups WHERE group_uuid = $${paramIndex})`);
      params.push(work_package_group_uuid);
      paramIndex++;
    }
    
    if (search) {
      conditions.push(`(wp.subject ILIKE $${paramIndex} OR wp.description ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }
    
    const whereClause = conditions.join(' AND ');
    
    // Build ORDER BY clause
    const sortColumns = {
      'created': 'wp.create_ts',
      'updated': 'wp.update_ts',
      'subject': 'wp.subject',
      'priority': 'p.position',
      'status': 's.position',
      'due_date': 'wp.due_date'
    };
    
    const sortColumn = sortColumns[sort_by] || 'wp.create_ts';
    const sortDirection = sort_order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    
    // Get work packages with all relations
    const result = await pool.query(`
      SELECT 
        wp.id,
        wp.wp_uuid,
        wp.project_id,
        wp.subject,
        wp.description,
        wp.start_date,
        wp.due_date,
        wp.start_time,
        wp.end_time,
        wp.estimated_hours,
        wp.remaining_hours,
        wp.done_ratio,
        wp.closed_on,
        wp.parent_id,
        wp.parent_task_uuid,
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
        wp.author_uuid,
        u_author.full_name as author_name,
        wp.created_by_name,
        wp.modified_by_name,
        parent_wp.subject as parent_subject,
        wp.work_package_group_id,
        wpg.group_uuid as work_package_group_uuid,
        wpg.name as work_package_group_name,
        wpg.color as work_package_group_color,
        ARRAY(SELECT m.user_uuid FROM op_members m WHERE m.project_id = wp.project_id) as member_uuids
      FROM op_work_packages wp
      LEFT JOIN op_types t ON wp.type_id = t.id
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      LEFT JOIN op_priorities p ON wp.priority_id = p.id
      LEFT JOIN users u_assigned ON wp.assigned_to_uuid = u_assigned.user_uuid
      LEFT JOIN users u_author ON wp.author_uuid = u_author.user_uuid
      LEFT JOIN op_work_packages parent_wp ON wp.parent_id = parent_wp.id
      LEFT JOIN op_work_package_groups wpg ON wp.work_package_group_id = wpg.id
      WHERE ${whereClause}
      ORDER BY ${sortColumn} ${sortDirection}
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `, [...params, parseInt(limit), parseInt(offset)]);
    
    // Get total count
    const countResult = await pool.query(`
      SELECT COUNT(*) as total
      FROM op_work_packages wp
      WHERE ${whereClause}
    `, params);
    
    const workPackagesRaw = result.rows;
    const total = parseInt(countResult.rows[0].total);
    
    // Format dates to prevent timezone issues - CRITICAL for Gantt display
    const workPackages = workPackagesRaw.map(formatWorkPackageDates);
    
    console.log(`✅ [WORK PACKAGES] Retrieved ${workPackages.length} work packages (total: ${total})`);
    
    res.json(formatPaginatedResponse({
      items: workPackages,
      total,
      limit,
      offset,
      meta: {
        projectUuid: project_uuid,
        sortBy: sort_by,
        sortOrder: sort_order,
        filters: {
          type_id,
          status_id,
          priority_id,
          assigned_to_uuid,
          search
        }
      }
    }));
  } catch (error) {
    console.error('❌ [WORK PACKAGES] Error fetching work packages:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('FETCH_ERROR', error.message)));
  }
});

// Get single work package by ID (numeric) or UUID
router.get('/work-packages/:identifier', authenticateToken, async (req, res) => {
  console.log('📋 [WORK PACKAGES] Get work package request received');
  console.log('📋 [WORK PACKAGES] Identifier:', req.params.identifier);
  
  const pool = getPool();
  const { identifier } = req.params;
  
  // Check if identifier is numeric (ID) or UUID
  const isNumeric = /^\d+$/.test(identifier);
  
  try {
    const query = isNumeric ? `
      SELECT 
        wp.id,
        wp.wp_uuid,
        wp.project_id,
        wp.subject,
        wp.description,
        wp.start_date,
        wp.due_date,
        wp.start_time,
        wp.end_time,
        wp.estimated_hours,
        wp.remaining_hours,
        wp.done_ratio,
        wp.closed_on,
        wp.parent_id,
        wp.parent_task_uuid,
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
        wp.author_uuid,
        u_author.full_name as author_name,
        wp.created_by_name,
        wp.modified_by_name,
        parent_wp.subject as parent_subject,
        proj.project_uuid,
        proj.name as project_name,
        proj.identifier as project_identifier,
        wp.work_package_group_id,
        wpg.group_uuid as work_package_group_uuid,
        wpg.name as work_package_group_name,
        wpg.color as work_package_group_color,
        ARRAY(SELECT m.user_uuid FROM op_members m WHERE m.project_id = wp.project_id) as member_uuids
      FROM op_work_packages wp
      LEFT JOIN op_types t ON wp.type_id = t.id
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      LEFT JOIN op_priorities p ON wp.priority_id = p.id
      LEFT JOIN users u_assigned ON wp.assigned_to_uuid = u_assigned.user_uuid
      LEFT JOIN users u_author ON wp.author_uuid = u_author.user_uuid
      LEFT JOIN op_work_packages parent_wp ON wp.parent_id = parent_wp.id
      LEFT JOIN op_projects proj ON wp.project_id = proj.id
      LEFT JOIN op_work_package_groups wpg ON wp.work_package_group_id = wpg.id
      WHERE wp.id = $1
    ` : `
      SELECT 
        wp.id,
        wp.wp_uuid,
        wp.project_id,
        wp.subject,
        wp.description,
        wp.start_date,
        wp.due_date,
        wp.start_time,
        wp.end_time,
        wp.estimated_hours,
        wp.remaining_hours,
        wp.done_ratio,
        wp.closed_on,
        wp.parent_id,
        wp.parent_task_uuid,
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
        wp.author_uuid,
        u_author.full_name as author_name,
        wp.created_by_name,
        wp.modified_by_name,
        parent_wp.subject as parent_subject,
        proj.project_uuid,
        proj.name as project_name,
        proj.identifier as project_identifier,
        wp.work_package_group_id,
        wpg.group_uuid as work_package_group_uuid,
        wpg.name as work_package_group_name,
        wpg.color as work_package_group_color,
        ARRAY(SELECT m.user_uuid FROM op_members m WHERE m.project_id = wp.project_id) as member_uuids
      FROM op_work_packages wp
      LEFT JOIN op_types t ON wp.type_id = t.id
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      LEFT JOIN op_priorities p ON wp.priority_id = p.id
      LEFT JOIN users u_assigned ON wp.assigned_to_uuid = u_assigned.user_uuid
      LEFT JOIN users u_author ON wp.author_uuid = u_author.user_uuid
      LEFT JOIN op_work_packages parent_wp ON wp.parent_id = parent_wp.id
      LEFT JOIN op_projects proj ON wp.project_id = proj.id
      LEFT JOIN op_work_package_groups wpg ON wp.work_package_group_id = wpg.id
      WHERE wp.wp_uuid = $1
    `;
    
    const result = await pool.query(query, [identifier]);
    
    if (result.rows.length === 0) {
      console.log('❌ [WORK PACKAGES] Work package not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Work package not found')));
    }
    
    // Format dates to prevent timezone issues
    const workPackage = formatWorkPackageDates(result.rows[0]);
    
    console.log(`✅ [WORK PACKAGES] Work package found: ${workPackage.subject}`);
    res.json({
      success: true,
      data: workPackage
    });
  } catch (error) {
    console.error('❌ [WORK PACKAGES] Error fetching work package:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('FETCH_ERROR', error.message)));
  }
});

// Create new work package
router.post('/projects/:project_uuid/work-packages', authenticateToken, async (req, res) => {
  console.log('📋 [WORK PACKAGES] Create work package request received');
  console.log('📋 [WORK PACKAGES] Project UUID:', req.params.project_uuid);
  console.log('📋 [WORK PACKAGES] Request body:', req.body);
  
  const pool = getPool();
  const { project_uuid } = req.params;
  const {
    subject,
    description,
    type_id,
    status_id,
    priority_id,
    assigned_to_uuid,
    parent_id,
    parent_task_uuid, // For sub-tasks: links to parent task's wp_uuid
    work_package_group_id,
    work_package_group_uuid, // Also accept UUID and convert to ID
    start_date,
    due_date,
    start_time,  // Time-based scheduling (HH:MM format)
    end_time,    // Time-based scheduling (HH:MM format)
    estimated_hours,
    remaining_hours,
    done_ratio = 0
  } = req.body;
  
  if (!subject) {
    console.log('❌ [WORK PACKAGES] Validation error: subject is required');
    return res.status(400).json(createApiResponse(false, null, createApiError('VALIDATION_ERROR', 'Subject is required')));
  }
  
  try {
    // Get project ID
    const projectResult = await pool.query('SELECT id FROM op_projects WHERE project_uuid = $1', [project_uuid]);
    if (projectResult.rows.length === 0) {
      console.log('❌ [WORK PACKAGES] Project not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found')));
    }
    const project_id = projectResult.rows[0].id;
    
    // Resolve work_package_group_id from UUID if provided
    let finalWorkPackageGroupId = work_package_group_id || null;
    if (!finalWorkPackageGroupId && work_package_group_uuid) {
      const wpGroupResult = await pool.query(
        'SELECT id FROM op_work_package_groups WHERE group_uuid = $1',
        [work_package_group_uuid]
      );
      if (wpGroupResult.rows.length > 0) {
        finalWorkPackageGroupId = wpGroupResult.rows[0].id;
        console.log(`📋 [WORK PACKAGES] Resolved work package group UUID ${work_package_group_uuid} to ID ${finalWorkPackageGroupId}`);
      }
    }
    
    // Get user info for created_by_name
    const user_uuid = req.user.user_uuid;
    const userResult = await pool.query('SELECT full_name FROM users WHERE user_uuid = $1', [user_uuid]);
    const created_by_name = userResult.rows[0]?.full_name || 'Unknown';
    
    // Normalize dates to ISO format before insertion
    const normalizedStartDate = normalizeDateToISO(start_date);
    const normalizedDueDate = normalizeDateToISO(due_date);
    
    console.log(`📅 [WORK PACKAGES] Date normalization:`, { 
      start_date, 
      normalizedStartDate, 
      due_date, 
      normalizedDueDate 
    });
    
    // Debug: Log parent_task_uuid value
    console.log(`📋 [WORK PACKAGES] parent_task_uuid from request:`, parent_task_uuid, `type:`, typeof parent_task_uuid);
    
    // Auto-determine status based on assignee if no status provided
    // Only set "Assigned" if an explicit assignee is provided, otherwise default to "Not Assigned"
    let finalStatusId = status_id;
    if (!status_id) {
      const statusName = assigned_to_uuid ? 'Assigned' : 'Not Assigned';
      const statusResult = await pool.query('SELECT id FROM op_statuses WHERE name = $1', [statusName]);
      if (statusResult.rows.length > 0) {
        finalStatusId = statusResult.rows[0].id;
        console.log(`📋 [WORK PACKAGES] Auto-set status to "${statusName}" (id: ${finalStatusId})`);
      }
    }
    
    // Prepare parent_task_uuid value - ensure it's properly captured
    const finalParentTaskUuid = parent_task_uuid || null;
    console.log(`📋 [WORK PACKAGES] Final parent_task_uuid for INSERT:`, finalParentTaskUuid);
    
    // Insert work package
    const insertParams = [
      project_id,
      subject,
      description || null,
      type_id || null,
      finalStatusId || null,
      priority_id || null,
      assigned_to_uuid || null,  // Only set owner if explicitly provided
      parent_id || null,
      finalParentTaskUuid,  // For sub-tasks - position $9
      finalWorkPackageGroupId,
      normalizedStartDate,
      normalizedDueDate,
      start_time || null,
      end_time || null,
      estimated_hours || null,
      remaining_hours || null,
      done_ratio,
      user_uuid,
      user_uuid,
      created_by_name
    ];
    
    console.log(`📋 [WORK PACKAGES] INSERT params[8] (parent_task_uuid):`, insertParams[8]);
    
    const result = await pool.query(`
      INSERT INTO op_work_packages (
        project_id,
        subject,
        description,
        type_id,
        status_id,
        priority_id,
        assigned_to_uuid,
        parent_id,
        parent_task_uuid,
        work_package_group_id,
        start_date,
        due_date,
        start_time,
        end_time,
        estimated_hours,
        remaining_hours,
        done_ratio,
        author_uuid,
        created_by_uuid,
        created_by_name
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)
      RETURNING *
    `, insertParams);
    
    // Auto-add assignee to project members if not already a member
    if (assigned_to_uuid) {
      const existingMember = await pool.query(
        'SELECT id FROM op_members WHERE project_id = $1 AND user_uuid = $2',
        [project_id, assigned_to_uuid]
      );
      if (existingMember.rows.length === 0) {
        await pool.query(
          'INSERT INTO op_members (project_id, user_uuid) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [project_id, assigned_to_uuid]
        );
        console.log(`✅ [WORK PACKAGES] Auto-added assignee ${assigned_to_uuid} to project members`);
      }
    }
    
    console.log(`✅ [WORK PACKAGES] Work package created: ${result.rows[0].subject}`);
    
    googleSyncService.syncWorkPackageToGoogle(result.rows[0].id, user_uuid, 'create')
      .then(syncResult => {
        if (syncResult.success) {
          console.log(`🔄 [WORK PACKAGES] Google sync completed for WP ${result.rows[0].id}`);
        } else if (syncResult.skipped) {
          console.log(`⏭️ [WORK PACKAGES] Google sync skipped: ${syncResult.reason}`);
        }
      })
      .catch(err => console.error(`❌ [WORK PACKAGES] Google sync failed:`, err.message));
    
    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Work package created successfully'
    });
  } catch (error) {
    console.error('❌ [WORK PACKAGES] Error creating work package:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('CREATE_ERROR', error.message)));
  }
});

// Update work package
router.put('/work-packages/:wp_uuid', authenticateToken, async (req, res) => {
  console.log('📋 [WORK PACKAGES] Update work package request received');
  console.log('📋 [WORK PACKAGES] WP UUID:', req.params.wp_uuid);
  console.log('📋 [WORK PACKAGES] Request body:', req.body);
  
  const pool = getPool();
  const { wp_uuid } = req.params;
  const {
    subject,
    description,
    type_id,
    status_id,
    status,       // Status by name (e.g., "Assigned", "Working on It", "Done")
    status_name,  // Alias for status — same lookup by name
    priority_id,
    assigned_to_uuid,
    parent_id,
    parent_task_uuid, // For sub-tasks: links to parent task's wp_uuid
    work_package_group_id,
    start_date,
    due_date,
    start_time,  // Time-based scheduling (HH:MM format)
    end_time,    // Time-based scheduling (HH:MM format)
    estimated_hours,
    remaining_hours,
    done_ratio
  } = req.body;
  
  try {
    // Get user info for modified_by_name
    const user_uuid = req.user.user_uuid;
    const userResult = await pool.query('SELECT full_name FROM users WHERE user_uuid = $1', [user_uuid]);
    const modified_by_name = userResult.rows[0]?.full_name || 'Unknown';
    
    // Build dynamic UPDATE query - only update fields that are provided
    const updates = [];
    const params = [];
    let paramIndex = 1;
    
    if (subject !== undefined) {
      updates.push(`subject = $${paramIndex}`);
      params.push(subject);
      paramIndex++;
    }
    
    if (description !== undefined) {
      updates.push(`description = $${paramIndex}`);
      params.push(description);
      paramIndex++;
    }
    
    if (type_id !== undefined) {
      updates.push(`type_id = $${paramIndex}`);
      params.push(type_id);
      paramIndex++;
    }
    
    // Handle status update - either by status_id or by status name (status or status_name)
    let effectiveStatusId = status_id;
    const statusByName = status_name !== undefined ? status_name : status;
    if (statusByName !== undefined && status_id === undefined) {
      const statusLookup = await pool.query('SELECT id, is_closed FROM op_statuses WHERE LOWER(name) = LOWER($1)', [statusByName]);
      if (statusLookup.rows.length > 0) {
        effectiveStatusId = statusLookup.rows[0].id;
        console.log(`📋 [WORK PACKAGES] Resolved status name "${statusByName}" to id ${effectiveStatusId}`);
      } else {
        console.warn(`⚠️ [WORK PACKAGES] Status name "${statusByName}" not found in op_statuses`);
      }
    }
    
    if (effectiveStatusId !== undefined) {
      updates.push(`status_id = $${paramIndex}`);
      params.push(effectiveStatusId);
      paramIndex++;
      
      // Check if status is closed and set closed_on
      const statusResult = await pool.query('SELECT is_closed FROM op_statuses WHERE id = $1', [effectiveStatusId]);
      if (statusResult.rows.length > 0 && statusResult.rows[0].is_closed) {
        updates.push(`closed_on = NOW()`);
      }
    }
    
    if (priority_id !== undefined) {
      updates.push(`priority_id = $${paramIndex}`);
      params.push(priority_id);
      paramIndex++;
    }
    
    if (assigned_to_uuid !== undefined) {
      updates.push(`assigned_to_uuid = $${paramIndex}`);
      params.push(assigned_to_uuid);
      paramIndex++;
      
      // Auto-add assignee to project members if not already a member
      if (assigned_to_uuid) {
        const wpResult = await pool.query('SELECT project_id, status_id FROM op_work_packages WHERE wp_uuid = $1', [wp_uuid]);
        if (wpResult.rows.length > 0) {
          const project_id = wpResult.rows[0].project_id;
          const currentStatusId = wpResult.rows[0].status_id;
          
          const existingMember = await pool.query(
            'SELECT id FROM op_members WHERE project_id = $1 AND user_uuid = $2',
            [project_id, assigned_to_uuid]
          );
          if (existingMember.rows.length === 0) {
            await pool.query(
              'INSERT INTO op_members (project_id, user_uuid) VALUES ($1, $2) ON CONFLICT DO NOTHING',
              [project_id, assigned_to_uuid]
            );
            console.log(`✅ [WORK PACKAGES] Auto-added assignee ${assigned_to_uuid} to project members`);
          }
          
          // Auto-change status to "Assigned" if no status was explicitly provided in the update
          // and the current status is "Not Assigned"
          if (effectiveStatusId === undefined) {
            const notAssignedStatus = await pool.query('SELECT id FROM op_statuses WHERE LOWER(name) = $1', ['not assigned']);
            if (notAssignedStatus.rows.length > 0 && currentStatusId === notAssignedStatus.rows[0].id) {
              const assignedStatus = await pool.query('SELECT id FROM op_statuses WHERE LOWER(name) = $1', ['assigned']);
              if (assignedStatus.rows.length > 0) {
                updates.push(`status_id = $${paramIndex}`);
                params.push(assignedStatus.rows[0].id);
                paramIndex++;
                console.log(`📋 [WORK PACKAGES] Auto-changed status from "Not Assigned" to "Assigned"`);
              }
            }
          }
        }
      }
    }
    
    if (parent_id !== undefined) {
      updates.push(`parent_id = $${paramIndex}`);
      params.push(parent_id);
      paramIndex++;
    }
    
    if (parent_task_uuid !== undefined) {
      updates.push(`parent_task_uuid = $${paramIndex}`);
      params.push(parent_task_uuid);
      paramIndex++;
    }
    
    if (work_package_group_id !== undefined) {
      updates.push(`work_package_group_id = $${paramIndex}`);
      params.push(work_package_group_id);
      paramIndex++;
    }
    
    if (start_date !== undefined) {
      updates.push(`start_date = $${paramIndex}`);
      params.push(normalizeDateToISO(start_date));
      paramIndex++;
    }
    
    if (due_date !== undefined) {
      updates.push(`due_date = $${paramIndex}`);
      params.push(normalizeDateToISO(due_date));
      paramIndex++;
    }
    
    if (start_time !== undefined) {
      updates.push(`start_time = $${paramIndex}`);
      params.push(start_time);
      paramIndex++;
    }
    
    if (end_time !== undefined) {
      updates.push(`end_time = $${paramIndex}`);
      params.push(end_time);
      paramIndex++;
    }
    
    if (estimated_hours !== undefined) {
      updates.push(`estimated_hours = $${paramIndex}`);
      params.push(estimated_hours);
      paramIndex++;
    }
    
    if (remaining_hours !== undefined) {
      updates.push(`remaining_hours = $${paramIndex}`);
      params.push(remaining_hours);
      paramIndex++;
    }
    
    if (done_ratio !== undefined) {
      updates.push(`done_ratio = $${paramIndex}`);
      params.push(done_ratio);
      paramIndex++;
    }
    
    // Always update modified_by fields
    updates.push(`modified_by_uuid = $${paramIndex}`);
    params.push(user_uuid);
    paramIndex++;
    
    updates.push(`modified_by_name = $${paramIndex}`);
    params.push(modified_by_name);
    paramIndex++;
    
    updates.push(`update_ts = NOW()`);
    
    if (updates.length === 3) { // Only modified_by fields
      console.log('⚠️  [WORK PACKAGES] No fields to update');
      return res.status(400).json(createApiResponse(false, null, createApiError('VALIDATION_ERROR', 'No fields to update')));
    }
    
    // Add wp_uuid for WHERE clause
    params.push(wp_uuid);
    
    const result = await pool.query(`
      UPDATE op_work_packages
      SET ${updates.join(', ')}
      WHERE wp_uuid = $${paramIndex}
      RETURNING *
    `, params);
    
    if (result.rows.length === 0) {
      console.log('❌ [WORK PACKAGES] Work package not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Work package not found')));
    }
    
    console.log(`✅ [WORK PACKAGES] Work package updated: ${result.rows[0].subject}`);
    
    googleSyncService.syncWorkPackageToGoogle(result.rows[0].id, user_uuid, 'update')
      .then(syncResult => {
        if (syncResult.success) {
          console.log(`🔄 [WORK PACKAGES] Google sync (update) completed for WP ${result.rows[0].id}`);
        } else if (syncResult.skipped) {
          console.log(`⏭️ [WORK PACKAGES] Google sync skipped: ${syncResult.reason}`);
        }
      })
      .catch(err => console.error(`❌ [WORK PACKAGES] Google sync failed:`, err.message));
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'Work package updated successfully'
    });
  } catch (error) {
    console.error('❌ [WORK PACKAGES] Error updating work package:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('UPDATE_ERROR', error.message)));
  }
});

// Delete work package
router.delete('/work-packages/:wp_uuid', authenticateToken, async (req, res) => {
  console.log('📋 [WORK PACKAGES] Delete work package request received');
  console.log('📋 [WORK PACKAGES] WP UUID:', req.params.wp_uuid);
  
  const pool = getPool();
  const { wp_uuid } = req.params;
  const user_uuid = req.user.user_uuid;
  
  try {
    const wpResult = await pool.query(`SELECT * FROM op_work_packages WHERE wp_uuid = $1`, [wp_uuid]);
    if (wpResult.rows.length === 0) {
      console.log('❌ [WORK PACKAGES] Work package not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Work package not found')));
    }
    const workPackage = wpResult.rows[0];
    
    googleSyncService.syncWorkPackageToGoogle(workPackage.id, user_uuid, 'delete')
      .catch(err => console.error(`❌ [WORK PACKAGES] Google sync (delete) failed:`, err.message));
    
    const result = await pool.query(`
      DELETE FROM op_work_packages
      WHERE wp_uuid = $1
      RETURNING *
    `, [wp_uuid]);
    
    console.log(`✅ [WORK PACKAGES] Work package deleted: ${result.rows[0].subject}`);
    res.json({
      success: true,
      message: 'Work package deleted successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ [WORK PACKAGES] Error deleting work package:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('DELETE_ERROR', error.message)));
  }
});

// Get sub-tasks for a specific task
router.get('/work-packages/:wp_uuid/sub-tasks', authenticateToken, async (req, res) => {
  console.log('📋 [SUB-TASKS] Get sub-tasks request received');
  console.log('📋 [SUB-TASKS] Parent task UUID:', req.params.wp_uuid);
  
  const pool = getPool();
  const { wp_uuid } = req.params;
  const { limit = 100, offset = 0 } = req.query;
  
  try {
    // Get sub-tasks for this parent task
    const result = await pool.query(`
      SELECT 
        wp.id,
        wp.wp_uuid,
        wp.project_id,
        wp.subject,
        wp.description,
        wp.start_date,
        wp.due_date,
        wp.start_time,
        wp.end_time,
        wp.estimated_hours,
        wp.remaining_hours,
        wp.done_ratio,
        wp.closed_on,
        wp.parent_id,
        wp.parent_task_uuid,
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
        wp.author_uuid,
        u_author.full_name as author_name,
        wp.created_by_name,
        wp.modified_by_name,
        proj.project_uuid,
        proj.name as project_name,
        proj.identifier as project_identifier,
        wp.work_package_group_id,
        wpg.group_uuid as work_package_group_uuid,
        wpg.name as work_package_group_name
      FROM op_work_packages wp
      LEFT JOIN op_types t ON wp.type_id = t.id
      LEFT JOIN op_statuses s ON wp.status_id = s.id
      LEFT JOIN op_priorities p ON wp.priority_id = p.id
      LEFT JOIN users u_assigned ON wp.assigned_to_uuid = u_assigned.user_uuid
      LEFT JOIN users u_author ON wp.author_uuid = u_author.user_uuid
      LEFT JOIN op_projects proj ON wp.project_id = proj.id
      LEFT JOIN op_work_package_groups wpg ON wp.work_package_group_id = wpg.id
      WHERE wp.parent_task_uuid = $1
      ORDER BY wp.create_ts DESC
      LIMIT $2 OFFSET $3
    `, [wp_uuid, parseInt(limit), parseInt(offset)]);
    
    const countResult = await pool.query(
      'SELECT COUNT(*) as total FROM op_work_packages WHERE parent_task_uuid = $1',
      [wp_uuid]
    );
    
    const subTasks = result.rows.map(formatWorkPackageDates);
    const total = parseInt(countResult.rows[0].total);
    
    console.log(`✅ [SUB-TASKS] Retrieved ${subTasks.length} sub-tasks (total: ${total})`);
    
    res.json(formatPaginatedResponse({
      items: subTasks,
      total,
      limit,
      offset
    }));
  } catch (error) {
    console.error('❌ [SUB-TASKS] Error fetching sub-tasks:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('FETCH_ERROR', error.message)));
  }
});

// ===========================================
// SUB-TASKS CRUD API (4th tier hierarchy)
// ===========================================

// Create new sub-task under a parent task
router.post('/tasks/:parent_task_uuid/sub-tasks', authenticateToken, async (req, res) => {
  console.log('📋 [SUB-TASKS] Create sub-task request received');
  console.log('📋 [SUB-TASKS] Parent task UUID:', req.params.parent_task_uuid);
  console.log('📋 [SUB-TASKS] Request body:', req.body);
  
  const pool = getPool();
  const { parent_task_uuid } = req.params;
  const {
    subject,
    description,
    type_id,
    status_id,
    priority_id,
    assigned_to_uuid,
    start_date,
    due_date,
    start_time,
    end_time,
    estimated_hours,
    remaining_hours,
    done_ratio = 0
  } = req.body;
  
  if (!subject) {
    console.log('❌ [SUB-TASKS] Validation error: subject is required');
    return res.status(400).json(createApiResponse(false, null, createApiError('VALIDATION_ERROR', 'Subject is required')));
  }
  
  try {
    // Verify parent task exists and get its project_id
    const parentResult = await pool.query(
      'SELECT id, project_id, wp_uuid, subject FROM op_work_packages WHERE wp_uuid = $1',
      [parent_task_uuid]
    );
    
    if (parentResult.rows.length === 0) {
      console.log('❌ [SUB-TASKS] Parent task not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Parent task not found')));
    }
    
    const parentTask = parentResult.rows[0];
    const project_id = parentTask.project_id;
    
    console.log(`📋 [SUB-TASKS] Parent task found: ${parentTask.subject} (project_id: ${project_id})`);
    
    // Get user info
    const user_uuid = req.user.user_uuid;
    const userResult = await pool.query('SELECT full_name FROM users WHERE user_uuid = $1', [user_uuid]);
    const created_by_name = userResult.rows[0]?.full_name || 'Unknown';
    
    // Normalize dates
    const normalizedStartDate = normalizeDateToISO(start_date);
    const normalizedDueDate = normalizeDateToISO(due_date);
    
    // Auto-determine status
    let finalStatusId = status_id;
    if (!status_id) {
      const statusName = assigned_to_uuid ? 'Assigned' : 'Not Assigned';
      const statusResult = await pool.query('SELECT id FROM op_statuses WHERE name = $1', [statusName]);
      if (statusResult.rows.length > 0) {
        finalStatusId = statusResult.rows[0].id;
        console.log(`📋 [SUB-TASKS] Auto-set status to "${statusName}" (id: ${finalStatusId})`);
      }
    }
    
    console.log(`📋 [SUB-TASKS] Inserting with parent_task_uuid: ${parent_task_uuid}`);
    
    // Insert sub-task with parent_task_uuid explicitly set
    const result = await pool.query(`
      INSERT INTO op_work_packages (
        project_id,
        subject,
        description,
        type_id,
        status_id,
        priority_id,
        assigned_to_uuid,
        parent_task_uuid,
        start_date,
        due_date,
        start_time,
        end_time,
        estimated_hours,
        remaining_hours,
        done_ratio,
        author_uuid,
        created_by_uuid,
        created_by_name
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
      RETURNING *
    `, [
      project_id,
      subject,
      description || null,
      type_id || null,
      finalStatusId || null,
      priority_id || null,
      assigned_to_uuid || null,
      parent_task_uuid,  // Explicitly set parent_task_uuid
      normalizedStartDate,
      normalizedDueDate,
      start_time || null,
      end_time || null,
      estimated_hours || null,
      remaining_hours || null,
      done_ratio,
      user_uuid,
      user_uuid,
      created_by_name
    ]);
    
    console.log(`✅ [SUB-TASKS] Sub-task created: ${result.rows[0].subject} with parent_task_uuid: ${result.rows[0].parent_task_uuid}`);
    
    // Google sync for sub-tasks
    googleSyncService.syncWorkPackageToGoogle(result.rows[0].id, user_uuid, 'create')
      .then(syncResult => {
        if (syncResult.success) {
          console.log(`🔄 [SUB-TASKS] Google sync completed for sub-task ${result.rows[0].id}`);
        } else if (syncResult.skipped) {
          console.log(`⏭️ [SUB-TASKS] Google sync skipped: ${syncResult.reason}`);
        }
      })
      .catch(err => console.error(`❌ [SUB-TASKS] Google sync failed:`, err.message));
    
    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Sub-task created successfully'
    });
  } catch (error) {
    console.error('❌ [SUB-TASKS] Error creating sub-task:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('CREATE_ERROR', error.message)));
  }
});

// Update sub-task
router.put('/sub-tasks/:sub_task_uuid', authenticateToken, async (req, res) => {
  console.log('📋 [SUB-TASKS] Update sub-task request received');
  console.log('📋 [SUB-TASKS] Sub-task UUID:', req.params.sub_task_uuid);
  
  const pool = getPool();
  const { sub_task_uuid } = req.params;
  const user_uuid = req.user.user_uuid;
  const {
    subject,
    description,
    type_id,
    status_id,
    priority_id,
    assigned_to_uuid,
    start_date,
    due_date,
    start_time,
    end_time,
    estimated_hours,
    remaining_hours,
    done_ratio
  } = req.body;
  
  try {
    // Verify sub-task exists (must have parent_task_uuid)
    const existingResult = await pool.query(
      'SELECT * FROM op_work_packages WHERE wp_uuid = $1 AND parent_task_uuid IS NOT NULL',
      [sub_task_uuid]
    );
    
    if (existingResult.rows.length === 0) {
      console.log('❌ [SUB-TASKS] Sub-task not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Sub-task not found')));
    }
    
    // Build update query dynamically
    const updates = [];
    const params = [];
    let paramIndex = 1;
    
    if (subject !== undefined) {
      updates.push(`subject = $${paramIndex}`);
      params.push(subject);
      paramIndex++;
    }
    if (description !== undefined) {
      updates.push(`description = $${paramIndex}`);
      params.push(description);
      paramIndex++;
    }
    if (type_id !== undefined) {
      updates.push(`type_id = $${paramIndex}`);
      params.push(type_id);
      paramIndex++;
    }
    if (status_id !== undefined) {
      updates.push(`status_id = $${paramIndex}`);
      params.push(status_id);
      paramIndex++;
    }
    if (priority_id !== undefined) {
      updates.push(`priority_id = $${paramIndex}`);
      params.push(priority_id);
      paramIndex++;
    }
    if (assigned_to_uuid !== undefined) {
      updates.push(`assigned_to_uuid = $${paramIndex}`);
      params.push(assigned_to_uuid);
      paramIndex++;
    }
    if (start_date !== undefined) {
      updates.push(`start_date = $${paramIndex}`);
      params.push(normalizeDateToISO(start_date));
      paramIndex++;
    }
    if (due_date !== undefined) {
      updates.push(`due_date = $${paramIndex}`);
      params.push(normalizeDateToISO(due_date));
      paramIndex++;
    }
    if (start_time !== undefined) {
      updates.push(`start_time = $${paramIndex}`);
      params.push(start_time);
      paramIndex++;
    }
    if (end_time !== undefined) {
      updates.push(`end_time = $${paramIndex}`);
      params.push(end_time);
      paramIndex++;
    }
    if (estimated_hours !== undefined) {
      updates.push(`estimated_hours = $${paramIndex}`);
      params.push(estimated_hours);
      paramIndex++;
    }
    if (remaining_hours !== undefined) {
      updates.push(`remaining_hours = $${paramIndex}`);
      params.push(remaining_hours);
      paramIndex++;
    }
    if (done_ratio !== undefined) {
      updates.push(`done_ratio = $${paramIndex}`);
      params.push(done_ratio);
      paramIndex++;
    }
    
    // Get user name for modified_by
    const userResult = await pool.query('SELECT full_name FROM users WHERE user_uuid = $1', [user_uuid]);
    const modified_by_name = userResult.rows[0]?.full_name || 'Unknown';
    updates.push(`modified_by_uuid = $${paramIndex}`);
    params.push(user_uuid);
    paramIndex++;
    updates.push(`modified_by_name = $${paramIndex}`);
    params.push(modified_by_name);
    paramIndex++;
    updates.push(`update_ts = NOW()`);
    
    params.push(sub_task_uuid);
    
    const result = await pool.query(`
      UPDATE op_work_packages 
      SET ${updates.join(', ')}
      WHERE wp_uuid = $${paramIndex}
      RETURNING *
    `, params);
    
    console.log(`✅ [SUB-TASKS] Sub-task updated: ${result.rows[0].subject}`);
    
    // Google sync
    googleSyncService.syncWorkPackageToGoogle(result.rows[0].id, user_uuid, 'update')
      .catch(err => console.error(`❌ [SUB-TASKS] Google sync failed:`, err.message));
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'Sub-task updated successfully'
    });
  } catch (error) {
    console.error('❌ [SUB-TASKS] Error updating sub-task:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('UPDATE_ERROR', error.message)));
  }
});

// Delete sub-task
router.delete('/sub-tasks/:sub_task_uuid', authenticateToken, async (req, res) => {
  console.log('📋 [SUB-TASKS] Delete sub-task request received');
  console.log('📋 [SUB-TASKS] Sub-task UUID:', req.params.sub_task_uuid);
  
  const pool = getPool();
  const { sub_task_uuid } = req.params;
  const user_uuid = req.user.user_uuid;
  
  try {
    // Verify sub-task exists (must have parent_task_uuid)
    const existingResult = await pool.query(
      'SELECT * FROM op_work_packages WHERE wp_uuid = $1 AND parent_task_uuid IS NOT NULL',
      [sub_task_uuid]
    );
    
    if (existingResult.rows.length === 0) {
      console.log('❌ [SUB-TASKS] Sub-task not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Sub-task not found')));
    }
    
    const subTask = existingResult.rows[0];
    
    // Google sync delete
    googleSyncService.syncWorkPackageToGoogle(subTask.id, user_uuid, 'delete')
      .catch(err => console.error(`❌ [SUB-TASKS] Google sync (delete) failed:`, err.message));
    
    const result = await pool.query(`
      DELETE FROM op_work_packages
      WHERE wp_uuid = $1
      RETURNING *
    `, [sub_task_uuid]);
    
    console.log(`✅ [SUB-TASKS] Sub-task deleted: ${result.rows[0].subject}`);
    res.json({
      success: true,
      message: 'Sub-task deleted successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ [SUB-TASKS] Error deleting sub-task:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('DELETE_ERROR', error.message)));
  }
});

// Alias: PUT /projects/:project_uuid/work-packages/:wp_uuid
router.put('/projects/:project_uuid/work-packages/:wp_uuid', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { wp_uuid } = req.params;
  const { subject, description, type_id, status_id, status_name, status, priority_id,
    assigned_to_uuid, due_date, start_date, done_ratio, estimated_hours, remaining_hours,
    work_package_group_id, parent_id, parent_task_uuid, start_time, end_time } = req.body;

  try {
    const user_uuid = req.user.user_uuid;
    const userResult = await pool.query('SELECT full_name FROM users WHERE user_uuid = $1', [user_uuid]);
    const modified_by_name = userResult.rows[0]?.full_name || 'Unknown';

    const updates = [];
    const params = [];
    let paramIndex = 1;

    if (subject !== undefined) { updates.push(`subject = $${paramIndex++}`); params.push(subject); }
    if (description !== undefined) { updates.push(`description = $${paramIndex++}`); params.push(description); }
    if (type_id !== undefined) { updates.push(`type_id = $${paramIndex++}`); params.push(type_id); }

    let effectiveStatusId = status_id;
    const statusByName = status_name !== undefined ? status_name : status;
    if (statusByName !== undefined && status_id === undefined) {
      const sl = await pool.query('SELECT id FROM op_statuses WHERE LOWER(name) = LOWER($1)', [statusByName]);
      if (sl.rows.length > 0) effectiveStatusId = sl.rows[0].id;
    }
    if (effectiveStatusId !== undefined) { updates.push(`status_id = $${paramIndex++}`); params.push(effectiveStatusId); }

    if (priority_id !== undefined) { updates.push(`priority_id = $${paramIndex++}`); params.push(priority_id); }
    if (assigned_to_uuid !== undefined) { updates.push(`assigned_to_uuid = $${paramIndex++}`); params.push(assigned_to_uuid); }
    if (start_date !== undefined) { updates.push(`start_date = $${paramIndex++}`); params.push(normalizeDateToISO(start_date)); }
    if (due_date !== undefined) { updates.push(`due_date = $${paramIndex++}`); params.push(normalizeDateToISO(due_date)); }
    if (start_time !== undefined) { updates.push(`start_time = $${paramIndex++}`); params.push(start_time); }
    if (end_time !== undefined) { updates.push(`end_time = $${paramIndex++}`); params.push(end_time); }
    if (estimated_hours !== undefined) { updates.push(`estimated_hours = $${paramIndex++}`); params.push(estimated_hours); }
    if (remaining_hours !== undefined) { updates.push(`remaining_hours = $${paramIndex++}`); params.push(remaining_hours); }
    if (done_ratio !== undefined) { updates.push(`done_ratio = $${paramIndex++}`); params.push(done_ratio); }
    if (work_package_group_id !== undefined) { updates.push(`work_package_group_id = $${paramIndex++}`); params.push(work_package_group_id); }
    if (parent_id !== undefined) { updates.push(`parent_id = $${paramIndex++}`); params.push(parent_id); }
    if (parent_task_uuid !== undefined) { updates.push(`parent_task_uuid = $${paramIndex++}`); params.push(parent_task_uuid); }

    updates.push(`modified_by_uuid = $${paramIndex++}`); params.push(user_uuid);
    updates.push(`modified_by_name = $${paramIndex++}`); params.push(modified_by_name);
    updates.push(`update_ts = NOW()`);

    if (updates.length === 3) {
      return res.status(400).json(createApiResponse(false, null, createApiError('VALIDATION_ERROR', 'No fields to update')));
    }

    params.push(wp_uuid);
    const result = await pool.query(
      `UPDATE op_work_packages SET ${updates.join(', ')} WHERE wp_uuid = $${paramIndex} RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Work package not found')));
    }

    googleSyncService.syncWorkPackageToGoogle(result.rows[0].id, user_uuid, 'update')
      .catch(err => console.error(`❌ [WP] Google sync failed:`, err.message));

    return res.json({ success: true, data: result.rows[0], message: 'Work package updated successfully' });
  } catch (error) {
    console.error('❌ [WORK PACKAGES] Error updating work package (project alias):', error);
    return res.status(500).json(createApiResponse(false, null, createApiError('UPDATE_ERROR', error.message)));
  }
});

// Alias: DELETE /projects/:project_uuid/work-packages/:wp_uuid
router.delete('/projects/:project_uuid/work-packages/:wp_uuid', authenticateToken, async (req, res) => {
  const pool = getPool();
  const { wp_uuid } = req.params;
  const user_uuid = req.user.user_uuid;

  try {
    const wpResult = await pool.query('SELECT * FROM op_work_packages WHERE wp_uuid = $1', [wp_uuid]);
    if (wpResult.rows.length === 0) {
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Work package not found')));
    }

    googleSyncService.syncWorkPackageToGoogle(wpResult.rows[0].id, user_uuid, 'delete')
      .catch(err => console.error(`❌ [WP] Google sync (delete) failed:`, err.message));

    const result = await pool.query('DELETE FROM op_work_packages WHERE wp_uuid = $1 RETURNING *', [wp_uuid]);
    return res.json({ success: true, message: 'Work package deleted successfully', data: result.rows[0] });
  } catch (error) {
    console.error('❌ [WORK PACKAGES] Error deleting work package (project alias):', error);
    return res.status(500).json(createApiResponse(false, null, createApiError('DELETE_ERROR', error.message)));
  }
});

module.exports = router;
