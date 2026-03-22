const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateToken } = require('../../middleware/auth');
const { createApiResponse, createApiError, formatPaginatedResponse } = require('../../utils/apiResponse');

const membersRouter = require('./members');

router.get('/status-counts', authenticateToken, async (req, res) => {
  console.log('📊 [OPENPROJECT] Get project status counts request received');
  console.log('📊 [OPENPROJECT] Query params:', req.query);
  const pool = getPool();
  const { my_projects, search } = req.query;
  const user_uuid = req.user.user_uuid;
  
  try {
    let whereClause = 'WHERE 1=1';
    const params = [];
    
    if (my_projects === 'true') {
      params.push(user_uuid);
      whereClause += ` AND (p.created_by_uuid = $${params.length} OR EXISTS (
        SELECT 1 FROM op_members m WHERE m.project_id = p.id AND m.user_uuid = $${params.length}
      ))`;
    }
    
    if (search) {
      params.push(`%${search}%`);
      whereClause += ` AND (p.name ILIKE $${params.length} OR p.identifier ILIKE $${params.length} OR p.description ILIKE $${params.length})`;
    }
    
    const query = `
      SELECT 
        status,
        COUNT(*)::integer as count
      FROM op_projects p
      ${whereClause}
      GROUP BY status
      ORDER BY status
    `;
    
    const result = await pool.query(query, params);
    
    console.log(`✅ [OPENPROJECT] Retrieved status counts (my_projects: ${my_projects}, search: ${search}): ${JSON.stringify(result.rows)}`);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error fetching status counts:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('FETCH_ERROR', error.message)));
  }
});

router.get('/', authenticateToken, async (req, res) => {
  console.log('📁 [OPENPROJECT] Get projects list request received');
  console.log('📁 [OPENPROJECT] Query params:', req.query);
  const pool = getPool();
  const { status, search, limit = 50, offset = 0, my_projects, favourite, sort_by = 'created_desc' } = req.query;
  const user_uuid = req.user.user_uuid;
  
  try {
    let query = `
      SELECT 
        p.project_uuid,
        p.name,
        p.identifier,
        p.description,
        p.status,
        p.is_public,
        p.start_date,
        p.due_date,
        p.progress,
        p.color,
        p.parent_id,
        p.assigned_to_uuid,
        parent.name as parent_name,
        p.create_ts,
        p.update_ts,
        COALESCE(u_created.full_name, p.created_by_name) as created_by_name,
        p.project_manager_name,
        u_modified.full_name as modified_by_name,
        u_assigned.first_name as assigned_to_first_name,
        u_assigned.last_name as assigned_to_last_name,
        u_assigned.email as assigned_to_email,
        u_assigned.photo as assigned_to_photo,
        CONCAT(u_assigned.first_name, ' ', u_assigned.last_name) as assigned_to_name,
        (SELECT COUNT(*) FROM op_members m WHERE m.project_id = p.id) as members_count,
        (SELECT COUNT(*) FROM op_work_packages wp WHERE wp.project_id = p.id) as work_packages_count,
        EXISTS (SELECT 1 FROM op_project_favourites f WHERE f.project_id = p.id AND f.user_uuid = $1) as is_favourite,
        (SELECT COALESCE(json_agg(member_data), '[]'::json)
         FROM (
           SELECT json_build_object(
             'user_uuid', u_mem.user_uuid,
             'full_name', u_mem.full_name,
             'email', u_mem.email,
             'photo', u_mem.photo
           ) as member_data
           FROM op_members mem
           LEFT JOIN users u_mem ON mem.user_uuid = u_mem.user_uuid
           WHERE mem.project_id = p.id
           ORDER BY mem.created_at ASC
           LIMIT 5
         ) subq
        ) as members_preview
      FROM op_projects p
      LEFT JOIN op_projects parent ON p.parent_id = parent.id
      LEFT JOIN users u_created ON p.created_by_uuid = u_created.user_uuid
      LEFT JOIN users u_modified ON p.modified_by_uuid = u_modified.user_uuid
      LEFT JOIN users u_assigned ON p.assigned_to_uuid = u_assigned.user_uuid
      WHERE 1=1
    `;
    
    const params = [user_uuid]; // Always pass user_uuid first for is_favourite check
    let countWhere = 'WHERE 1=1';
    const countParams = [];
    
    if (my_projects === 'true') {
      params.push(user_uuid);
      query += ` AND (p.created_by_uuid = $${params.length} OR EXISTS (
        SELECT 1 FROM op_members m WHERE m.project_id = p.id AND m.user_uuid = $${params.length}
      ))`;
      countParams.push(user_uuid);
      countWhere += ` AND (p.created_by_uuid = $${countParams.length} OR EXISTS (
        SELECT 1 FROM op_members m WHERE m.project_id = p.id AND m.user_uuid = $${countParams.length}
      ))`;
    }
    
    if (favourite === 'true') {
      params.push(user_uuid);
      query += ` AND EXISTS (SELECT 1 FROM op_project_favourites f WHERE f.project_id = p.id AND f.user_uuid = $${params.length})`;
      countParams.push(user_uuid);
      countWhere += ` AND EXISTS (SELECT 1 FROM op_project_favourites f WHERE f.project_id = p.id AND f.user_uuid = $${countParams.length})`;
    }
    
    if (status && status !== 'all') {
      const normalizedStatus = status.toLowerCase();
      params.push(normalizedStatus);
      query += ` AND LOWER(p.status) = $${params.length}`;
      countParams.push(normalizedStatus);
      countWhere += ` AND LOWER(p.status) = $${countParams.length}`;
    }
    
    if (search) {
      params.push(`%${search}%`);
      query += ` AND (p.name ILIKE $${params.length} OR p.identifier ILIKE $${params.length} OR p.description ILIKE $${params.length})`;
      countParams.push(`%${search}%`);
      countWhere += ` AND (p.name ILIKE $${countParams.length} OR p.identifier ILIKE $${countParams.length} OR p.description ILIKE $${countParams.length})`;
    }
    
    const sortMap = {
      'name_asc': 'p.name ASC',
      'name_desc': 'p.name DESC',
      'identifier_asc': 'COALESCE(p.identifier, p.name) ASC',
      'identifier_desc': 'COALESCE(p.identifier, p.name) DESC',
      'created_asc': 'p.create_ts ASC',
      'created_desc': 'p.create_ts DESC',
      'updated_asc': 'p.update_ts ASC',
      'updated_desc': 'p.update_ts DESC'
    };
    
    const orderBy = sortMap[sort_by] || 'p.create_ts DESC';
    query += ` ORDER BY ${orderBy} LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);
    
    const result = await pool.query(query, params);
    
    const countQuery = `SELECT COUNT(*) FROM op_projects p ${countWhere}`;
    const countResult = await pool.query(countQuery, countParams);
    
    const projects = result.rows;
    const total = parseInt(countResult.rows[0].count);
    
    // Extract sortOrder from sort_by (e.g., 'created_desc' -> 'desc')
    const sortOrder = sort_by.endsWith('_asc') ? 'asc' : sort_by.endsWith('_desc') ? 'desc' : 'desc';
    
    console.log(`✅ [OPENPROJECT] Retrieved ${projects.length} projects (total: ${total}, my_projects: ${my_projects}, status: ${status}, sort: ${sort_by})`);
    
    res.json(formatPaginatedResponse({
      items: projects,
      total,
      limit,
      offset,
      meta: {
        sortBy: sort_by,
        sortOrder: sortOrder,
        filters: {
          status,
          search,
          my_projects
        }
      }
    }));
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error fetching projects:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('FETCH_ERROR', error.message)));
  }
});

router.get('/:uuid', authenticateToken, async (req, res) => {
  console.log('📁 [OPENPROJECT] Get project by UUID request received');
  console.log('📁 [OPENPROJECT] Project UUID:', req.params.uuid);
  
  const pool = getPool();
  const { uuid } = req.params;
  
  try {
    const result = await pool.query(`
      SELECT 
        p.*,
        parent.name as parent_name,
        COALESCE(u_created.full_name, p.created_by_name) as created_by_name,
        p.project_manager_name,
        u_modified.full_name as modified_by_name,
        u_assigned.first_name as assigned_to_first_name,
        u_assigned.last_name as assigned_to_last_name,
        u_assigned.email as assigned_to_email,
        u_assigned.photo as assigned_to_photo,
        CONCAT(u_assigned.first_name, ' ', u_assigned.last_name) as assigned_to_name,
        (SELECT COUNT(*) FROM op_members m WHERE m.project_id = p.id) as members_count,
        (SELECT COUNT(*) FROM op_work_packages wp WHERE wp.project_id = p.id AND wp.parent_task_uuid IS NULL) as work_packages_count
      FROM op_projects p
      LEFT JOIN op_projects parent ON p.parent_id = parent.id
      LEFT JOIN users u_created ON p.created_by_uuid = u_created.user_uuid
      LEFT JOIN users u_modified ON p.modified_by_uuid = u_modified.user_uuid
      LEFT JOIN users u_assigned ON p.assigned_to_uuid = u_assigned.user_uuid
      WHERE p.project_uuid = $1
    `, [uuid]);
    
    if (result.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Project not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found')));
    }
    
    console.log(`✅ [OPENPROJECT] Project found: ${result.rows[0].name}`);
    res.json({
      success: true,
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error fetching project:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('FETCH_ERROR', error.message)));
  }
});

router.post('/', authenticateToken, async (req, res) => {
  console.log('📁 [OPENPROJECT] Create project request received');
  console.log('📁 [OPENPROJECT] Request body:', req.body);
  
  const pool = getPool();
  const { name, identifier, description, status, is_public, start_date, due_date, parent_id, member_emails, member_uuids, skip_google_sync, color } = req.body;
  const user_uuid = req.user.user_uuid;
  const user_name = req.user.full_name;
  const user_email = req.user.email;
  
  if (!name || !identifier) {
    console.log('❌ [OPENPROJECT] Validation error: name and identifier are required');
    return res.status(400).json(createApiResponse(false, null, createApiError('VALIDATION_ERROR', 'Project name and identifier are required')));
  }
  
  try {
    const result = await pool.query(`
      INSERT INTO op_projects (
        name, identifier, description, status, is_public, start_date, due_date, parent_id,
        created_by_uuid, modified_by_uuid, created_by_name, modified_by_name, color, assigned_to_uuid
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $9, $10, $10, $11, $9)
      RETURNING *
    `, [name, identifier, description, status || 'active', is_public || false, start_date || null, due_date || null, parent_id || null, user_uuid, user_name, color || null]);
    
    const project = result.rows[0];
    console.log(`✅ [OPENPROJECT] Project created successfully: ${project.name} (${project.identifier})`);
    
    await pool.query(`
      INSERT INTO op_members (project_id, user_uuid)
      VALUES ($1, $2)
      ON CONFLICT (project_id, user_uuid) DO NOTHING
    `, [project.id, user_uuid]);
    console.log(`✅ [OPENPROJECT] Project creator added as member: ${user_name}`);
    
    const addedMembers = [];
    if (Array.isArray(member_uuids) && member_uuids.length > 0) {
      const uniqueMemberUuids = [...new Set(member_uuids)].filter(uuid => uuid && uuid !== user_uuid);
      
      if (uniqueMemberUuids.length > 0) {
        const validUsersResult = await pool.query(
          `SELECT user_uuid, email FROM users WHERE user_uuid = ANY($1) AND status = 'ACTIVE'`,
          [uniqueMemberUuids]
        );
        const validUserUuids = new Set(validUsersResult.rows.map(u => u.user_uuid));
        
        for (const memberUuid of uniqueMemberUuids) {
          if (validUserUuids.has(memberUuid)) {
            try {
              await pool.query(`
                INSERT INTO op_members (project_id, user_uuid)
                VALUES ($1, $2)
                ON CONFLICT (project_id, user_uuid) DO NOTHING
              `, [project.id, memberUuid]);
              addedMembers.push(memberUuid);
            } catch (memberError) {
              console.warn(`⚠️ [OPENPROJECT] Failed to add member ${memberUuid}:`, memberError.message);
            }
          } else {
            console.warn(`⚠️ [OPENPROJECT] Skipping invalid member UUID: ${memberUuid}`);
          }
        }
        console.log(`✅ [OPENPROJECT] Added ${addedMembers.length} additional members to project`);
      }
    }
    
    let googleSyncResult = null;
    if (!skip_google_sync) {
      try {
        const googleSyncService = require('../../services/googleSyncService');
        
        const allMemberEmails = member_emails || [];
        if (user_email && !allMemberEmails.includes(user_email)) {
          allMemberEmails.unshift(user_email);
        }
        
        googleSyncResult = await googleSyncService.autoSetupProjectGoogleSync(
          project.id,
          project.name,
          project.identifier,
          project.project_uuid,
          user_uuid,
          allMemberEmails
        );
        
        if (googleSyncResult.success && !googleSyncResult.skipped) {
          console.log(`✅ [OPENPROJECT] Google sync auto-setup complete for project: ${project.name}`);
          
          const updatedResult = await pool.query(
            `SELECT * FROM op_projects WHERE id = $1`,
            [project.id]
          );
          if (updatedResult.rows.length > 0) {
            Object.assign(project, updatedResult.rows[0]);
          }
        }
      } catch (syncError) {
        console.error('⚠️ [OPENPROJECT] Google sync auto-setup failed (non-blocking):', syncError.message);
        googleSyncResult = { success: false, error: syncError.message };
      }
    }
    
    res.status(201).json({
      success: true,
      data: project,
      message: 'Project created successfully',
      googleSync: googleSyncResult,
      membersAdded: addedMembers.length + 1
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error creating project:', error);
    if (error.constraint === 'op_projects_identifier_key') {
      return res.status(400).json(createApiResponse(false, null, createApiError('DUPLICATE_IDENTIFIER', 'Project identifier already exists')));
    }
    res.status(500).json(createApiResponse(false, null, createApiError('CREATE_ERROR', error.message)));
  }
});

router.put('/:uuid', authenticateToken, async (req, res) => {
  console.log('📁 [OPENPROJECT] Update project request received');
  console.log('📁 [OPENPROJECT] Project UUID:', req.params.uuid);
  console.log('📁 [OPENPROJECT] Request body:', req.body);
  
  const pool = getPool();
  const { uuid } = req.params;
  const { name, identifier, description, guidelines, status, is_public, start_date, due_date, parent_id, progress, color, assigned_to_uuid, google_sync_enabled } = req.body;
  const user_uuid = req.user.user_uuid;
  const user_name = req.user.full_name;
  
  try{
    // Fetch old project values BEFORE updating (for change detection)
    const oldProjectResult = await pool.query(
      `SELECT name, description, guidelines, status, is_public, start_date, due_date 
       FROM op_projects WHERE project_uuid = $1`,
      [uuid]
    );
    const oldProject = oldProjectResult.rows[0] || {};
    console.log('📋 [OPENPROJECT] Old project values:', oldProject);

    const result = await pool.query(`
      UPDATE op_projects
      SET 
        name = COALESCE($1, name),
        identifier = COALESCE($2, identifier),
        description = COALESCE($3, description),
        guidelines = COALESCE($4, guidelines),
        status = COALESCE($5, status),
        is_public = COALESCE($6, is_public),
        start_date = COALESCE($7, start_date),
        due_date = COALESCE($8, due_date),
        parent_id = COALESCE($9, parent_id),
        progress = COALESCE($10, progress),
        color = COALESCE($11, color),
        assigned_to_uuid = COALESCE($12, assigned_to_uuid),
        google_sync_enabled = COALESCE($13, google_sync_enabled),
        modified_by_uuid = $14,
        modified_by_name = $15
      WHERE project_uuid = $16
      RETURNING *
    `, [name, identifier, description, guidelines, status, is_public, start_date || null, due_date || null, parent_id || null, progress, color, assigned_to_uuid, google_sync_enabled, user_uuid, user_name, uuid]);
    
    if (result.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Project not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found')));
    }
    
    console.log(`✅ [OPENPROJECT] Project updated successfully: ${result.rows[0].name}`);

    const updatedProject = result.rows[0];
    let googleSyncResult = null;

    if (updatedProject.google_sync_enabled && updatedProject.google_chat_space_id) {
      try {
        console.log('🔄 [OPENPROJECT] Starting Google Chat sync for project update...');
        console.log('📋 [OPENPROJECT] Sync conditions met:', {
          google_sync_enabled: updatedProject.google_sync_enabled,
          google_chat_space_id: updatedProject.google_chat_space_id
        });
        
        const googleSyncService = require('../../services/googleSyncService');
        console.log('📦 [OPENPROJECT] GoogleSyncService loaded:', typeof googleSyncService);
        console.log('📦 [OPENPROJECT] syncProjectUpdateToGoogleChat method exists:', typeof googleSyncService.syncProjectUpdateToGoogleChat);

        // Build updatedFields with new values and oldValues for comparison
        const updatedFields = {};
        const oldValues = {};
        
        if (name !== undefined) {
          updatedFields.name = name;
          oldValues.name = oldProject.name;
        }
        if (description !== undefined) {
          updatedFields.description = description;
          oldValues.description = oldProject.description;
        }
        if (guidelines !== undefined) {
          updatedFields.guidelines = guidelines;
          oldValues.guidelines = oldProject.guidelines;
        }
        if (status !== undefined) {
          updatedFields.status = status;
          oldValues.status = oldProject.status;
        }
        if (is_public !== undefined) {
          updatedFields.is_public = is_public;
          oldValues.is_public = oldProject.is_public;
        }
        if (start_date !== undefined) {
          updatedFields.start_date = start_date;
          oldValues.start_date = oldProject.start_date;
        }
        if (due_date !== undefined) {
          updatedFields.due_date = due_date;
          oldValues.due_date = oldProject.due_date;
        }
        
        console.log('📝 [OPENPROJECT] Updated fields to sync:', updatedFields);
        console.log('📝 [OPENPROJECT] Old values for comparison:', oldValues);

        googleSyncResult = await googleSyncService.syncProjectUpdateToGoogleChat(uuid, user_uuid, updatedFields, oldValues);
        console.log('✅ [OPENPROJECT] Google Chat sync completed:', JSON.stringify(googleSyncResult, null, 2));
      } catch (syncError) {
        console.error('⚠️ [OPENPROJECT] Google sync failed (non-blocking):', syncError.message);
        console.error('⚠️ [OPENPROJECT] Sync error stack:', syncError.stack);
        googleSyncResult = { success: false, error: syncError.message };
      }
    } else {
      console.log('ℹ️ [OPENPROJECT] Skipping Google Chat sync:', {
        google_sync_enabled: updatedProject.google_sync_enabled,
        google_chat_space_id: updatedProject.google_chat_space_id,
        reason: !updatedProject.google_sync_enabled ? 'Sync not enabled' : 'No Chat space linked'
      });
    }
    
    res.json({
      success: true,
      data: updatedProject,
      message: 'Project updated successfully',
      googleSync: googleSyncResult
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error updating project:', error);
    if (error.constraint === 'op_projects_identifier_key') {
      return res.status(400).json(createApiResponse(false, null, createApiError('DUPLICATE_IDENTIFIER', 'Project identifier already exists')));
    }
    res.status(500).json(createApiResponse(false, null, createApiError('UPDATE_ERROR', error.message)));
  }
});

router.patch('/:uuid/archive', authenticateToken, async (req, res) => {
  console.log('📁 [OPENPROJECT] Archive project request received');
  console.log('📁 [OPENPROJECT] Project UUID:', req.params.uuid);
  
  const pool = getPool();
  const { uuid } = req.params;
  const user_uuid = req.user.user_uuid;
  const user_name = req.user.full_name;
  
  try {
    const result = await pool.query(`
      UPDATE op_projects
      SET 
        status = 'archived',
        modified_by_uuid = $1,
        modified_by_name = $2
      WHERE project_uuid = $3
      RETURNING *
    `, [user_uuid, user_name, uuid]);
    
    if (result.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Project not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found')));
    }
    
    console.log(`✅ [OPENPROJECT] Project archived successfully: ${result.rows[0].name}`);
    res.json({
      success: true,
      message: 'Project archived successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error archiving project:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('ARCHIVE_ERROR', error.message)));
  }
});

// Get project's Google sync info (for delete confirmation dialog)
router.get('/:uuid/google-sync-info', authenticateToken, async (req, res) => {
  console.log('📁 [OPENPROJECT] Get project Google sync info request');
  console.log('📁 [OPENPROJECT] Project UUID:', req.params.uuid);
  
  const { uuid } = req.params;
  
  try {
    const googleSyncService = require('../../services/googleSyncService');
    const syncInfo = await googleSyncService.getProjectGoogleSyncInfo(uuid);
    
    res.json({
      success: true,
      data: syncInfo
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error getting sync info:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('SYNC_INFO_ERROR', error.message)));
  }
});

router.get('/:uuid/deletion-preview', authenticateToken, async (req, res) => {
  console.log('📁 [OPENPROJECT] Get project deletion preview request');
  console.log('📁 [OPENPROJECT] Project UUID:', req.params.uuid);
  
  const pool = getPool();
  const { uuid } = req.params;
  
  try {
    const projectResult = await pool.query(
      'SELECT id, name FROM op_projects WHERE project_uuid = $1',
      [uuid]
    );
    
    if (projectResult.rows.length === 0) {
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found')));
    }
    
    const projectId = projectResult.rows[0].id;
    const projectName = projectResult.rows[0].name;

    // Count work package groups that will be deleted
    const groupCountResult = await pool.query(
      'SELECT COUNT(*) as count FROM op_work_package_groups WHERE project_id = $1',
      [projectId]
    );

    // Count tasks that will be deleted
    const taskCountResult = await pool.query(
      'SELECT COUNT(*) as count FROM op_work_packages WHERE project_id = $1',
      [projectId]
    );

    const groupsCount = parseInt(groupCountResult.rows[0].count, 10);
    const tasksCount = parseInt(taskCountResult.rows[0].count, 10);

    res.json({
      success: true,
      data: {
        project_uuid: uuid,
        project_name: projectName,
        work_package_groups_count: groupsCount,
        tasks_count: tasksCount
      }
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error getting deletion preview:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('PREVIEW_ERROR', error.message)));
  }
});

router.delete('/:uuid', authenticateToken, async (req, res) => {
  console.log('📁 [OPENPROJECT] Delete project request received');
  console.log('📁 [OPENPROJECT] Project UUID:', req.params.uuid);
  
  const pool = getPool();
  const { uuid } = req.params;
  const user_uuid = req.user.user_uuid;
  const { deleteGoogleResources } = req.query; // Optional: "true" to delete Google resources
  
  try {
    // Check if project exists and get its ID
    const projectResult = await pool.query(
      'SELECT id, name FROM op_projects WHERE project_uuid = $1',
      [uuid]
    );
    
    if (projectResult.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Project not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found')));
    }
    
    const projectId = projectResult.rows[0].id;
    const projectName = projectResult.rows[0].name;

    // First, delete Google resources if requested
    if (deleteGoogleResources === 'true') {
      try {
        console.log('🗑️ [OPENPROJECT] Deleting Google resources before project deletion...');
        const googleSyncService = require('../../services/googleSyncService');
        const googleResult = await googleSyncService.deleteProjectGoogleResources(uuid, user_uuid);
        console.log('✅ [OPENPROJECT] Google resources deletion result:', googleResult);
      } catch (googleError) {
        console.error('⚠️ [OPENPROJECT] Google resources deletion failed (continuing with project deletion):', googleError.message);
      }
    }

    // Cascade delete: Delete all tasks (work packages) belonging to this project
    const deleteTasksResult = await pool.query(
      'DELETE FROM op_work_packages WHERE project_id = $1 RETURNING wp_uuid',
      [projectId]
    );
    console.log(`🗑️ [OPENPROJECT] Deleted ${deleteTasksResult.rowCount} tasks`);

    // Cascade delete: Delete all work package groups belonging to this project
    const deleteGroupsResult = await pool.query(
      'DELETE FROM op_work_package_groups WHERE project_id = $1 RETURNING group_uuid',
      [projectId]
    );
    console.log(`🗑️ [OPENPROJECT] Deleted ${deleteGroupsResult.rowCount} work package groups`);

    // Finally, delete the project itself
    const result = await pool.query(`
      DELETE FROM op_projects
      WHERE project_uuid = $1
      RETURNING *
    `, [uuid]);
    
    console.log(`✅ [OPENPROJECT] Project deleted successfully: ${projectName}`);
    res.json({
      success: true,
      message: 'Project and all related items deleted successfully',
      data: {
        ...result.rows[0],
        deleted_tasks_count: deleteTasksResult.rowCount,
        deleted_groups_count: deleteGroupsResult.rowCount
      }
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error deleting project:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('DELETE_ERROR', error.message)));
  }
});

// =====================================================
// FAVOURITES ROUTES
// =====================================================

// Add project to favourites
router.post('/:uuid/favourite', authenticateToken, async (req, res) => {
  console.log('⭐ [OPENPROJECT] Add project to favourites request received');
  console.log('⭐ [OPENPROJECT] Project UUID:', req.params.uuid);
  
  const pool = getPool();
  const { uuid } = req.params;
  const user_uuid = req.user.user_uuid;
  
  try {
    // First get the project id from uuid
    const projectResult = await pool.query(
      'SELECT id FROM op_projects WHERE project_uuid = $1',
      [uuid]
    );
    
    if (projectResult.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Project not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found')));
    }
    
    const project_id = projectResult.rows[0].id;
    
    // Insert into favourites (ON CONFLICT DO NOTHING to handle duplicates)
    await pool.query(`
      INSERT INTO op_project_favourites (user_uuid, project_id)
      VALUES ($1, $2)
      ON CONFLICT (user_uuid, project_id) DO NOTHING
    `, [user_uuid, project_id]);
    
    console.log(`✅ [OPENPROJECT] Project added to favourites for user: ${user_uuid}`);
    res.json({
      success: true,
      message: 'Project added to favourites',
      data: { project_uuid: uuid, is_favourite: true }
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error adding project to favourites:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('FAVOURITE_ERROR', error.message)));
  }
});

// Remove project from favourites
router.delete('/:uuid/favourite', authenticateToken, async (req, res) => {
  console.log('⭐ [OPENPROJECT] Remove project from favourites request received');
  console.log('⭐ [OPENPROJECT] Project UUID:', req.params.uuid);
  
  const pool = getPool();
  const { uuid } = req.params;
  const user_uuid = req.user.user_uuid;
  
  try {
    // First get the project id from uuid
    const projectResult = await pool.query(
      'SELECT id FROM op_projects WHERE project_uuid = $1',
      [uuid]
    );
    
    if (projectResult.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Project not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found')));
    }
    
    const project_id = projectResult.rows[0].id;
    
    // Delete from favourites
    await pool.query(`
      DELETE FROM op_project_favourites
      WHERE user_uuid = $1 AND project_id = $2
    `, [user_uuid, project_id]);
    
    console.log(`✅ [OPENPROJECT] Project removed from favourites for user: ${user_uuid}`);
    res.json({
      success: true,
      message: 'Project removed from favourites',
      data: { project_uuid: uuid, is_favourite: false }
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error removing project from favourites:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('FAVOURITE_ERROR', error.message)));
  }
});

router.use('/', membersRouter);

module.exports = router;
