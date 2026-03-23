const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { authenticateToken } = require('../../middleware/auth');
const { createApiResponse, createApiError } = require('../../utils/apiResponse');
const GoogleSyncService = require('../../services/googleSyncService');
const userGoogleChatService = require('../../services/userGoogleChatService');

router.get('/:project_uuid/members', authenticateToken, async (req, res) => {
  console.log('👥 [OPENPROJECT] Get project members request received');
  console.log('👥 [OPENPROJECT] Project UUID:', req.params.project_uuid);
  
  const pool = getPool();
  const { project_uuid } = req.params;
  
  try {
    const result = await pool.query(`
      SELECT 
        m.id,
        m.project_id,
        m.user_uuid,
        m.created_at,
        u.full_name,
        u.email,
        u.photo,
        u.job_title,
        u.department,
        u.role_value,
        COALESCE(
          json_agg(
            json_build_object(
              'role_id', mr.role_id,
              'role_name', r.name
            )
          ) FILTER (WHERE mr.role_id IS NOT NULL),
          '[]'
        ) as roles
      FROM op_members m
      LEFT JOIN users u ON m.user_uuid = u.user_uuid
      LEFT JOIN op_member_roles mr ON m.id = mr.member_id
      LEFT JOIN op_roles r ON mr.role_id = r.id
      WHERE m.project_id = (SELECT id FROM op_projects WHERE project_uuid = $1)
      GROUP BY m.id, m.project_id, m.user_uuid, m.created_at, u.full_name, u.email, u.photo, u.job_title, u.department, u.role_value
      ORDER BY m.created_at DESC
    `, [project_uuid]);
    
    console.log(`✅ [OPENPROJECT] Retrieved ${result.rows.length} project members`);
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error fetching project members:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('FETCH_ERROR', error.message)));
  }
});

router.post('/:project_uuid/members', authenticateToken, async (req, res) => {
  console.log('👥 [OPENPROJECT] Add project member request received');
  console.log('👥 [OPENPROJECT] Project UUID:', req.params.project_uuid);
  console.log('👥 [OPENPROJECT] Request body:', req.body);
  
  const pool = getPool();
  const { project_uuid } = req.params;
  let { user_uuid, email, role_ids = [] } = req.body;
  const requestingUserUuid = req.user.user_uuid;

  if (!user_uuid && !email) {
    console.log('❌ [OPENPROJECT] Validation error: user_uuid or email is required');
    return res.status(400).json(createApiResponse(false, null, createApiError('VALIDATION_ERROR', 'user_uuid or email is required')));
  }

  try {
    // Email fallback: look up user_uuid from users table by email
    if (!user_uuid && email) {
      const emailLookup = await pool.query('SELECT user_uuid FROM users WHERE LOWER(email) = LOWER($1)', [email]);
      if (emailLookup.rows.length === 0) {
        return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', `No user found with email: ${email}`)));
      }
      user_uuid = emailLookup.rows[0].user_uuid;
      console.log(`👥 [OPENPROJECT] Resolved email ${email} to user_uuid ${user_uuid}`);
    }
    const projectResult = await pool.query(
      `SELECT id, name, google_chat_space_id, google_task_list_id, google_sync_enabled 
       FROM op_projects WHERE project_uuid = $1`, 
      [project_uuid]
    );
    if (projectResult.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Project not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found')));
    }
    const project = projectResult.rows[0];
    const project_id = project.id;
    
    const existingMember = await pool.query(
      'SELECT id FROM op_members WHERE project_id = $1 AND user_uuid = $2',
      [project_id, user_uuid]
    );
    
    if (existingMember.rows.length > 0) {
      console.log('❌ [OPENPROJECT] Member already exists in project');
      return res.status(400).json(createApiResponse(false, null, createApiError('DUPLICATE_MEMBER', 'User is already a member of this project')));
    }
    
    const memberResult = await pool.query(`
      INSERT INTO op_members (project_id, user_uuid)
      VALUES ($1, $2)
      RETURNING *
    `, [project_id, user_uuid]);
    
    const member = memberResult.rows[0];
    
    if (Array.isArray(role_ids) && role_ids.length > 0) {
      for (const role_id of role_ids) {
        await pool.query(`
          INSERT INTO op_member_roles (member_id, role_id)
          VALUES ($1, $2)
        `, [member.id, role_id]);
      }
    }
    
    const userResult = await pool.query(
      'SELECT user_uuid, full_name, email, google_access_token, google_refresh_token FROM users WHERE user_uuid = $1', 
      [user_uuid]
    );
    const newMemberUser = userResult.rows[0];
    
    const googleSyncResults = {
      chatSpaceAdded: false,
      taskListCreated: false,
      chatSpaceError: null,
      taskListError: null
    };
    
    if (project.google_sync_enabled) {
      console.log(`🔄 [OPENPROJECT] Project has Google sync enabled, setting up Google resources for new member`);
      
      let chatAuthUser = null;
      let chatAuthUserUuid = null;
      
      const requestingUserResult = await pool.query(
        `SELECT user_uuid, email, google_access_token, google_refresh_token
         FROM users WHERE user_uuid = $1 AND status = 'ACTIVE'`,
        [requestingUserUuid]
      );
      const requestingUser = requestingUserResult.rows[0];
      
      if (requestingUser?.google_access_token) {
        chatAuthUser = requestingUser;
        chatAuthUserUuid = requestingUserUuid;
      } else {
        console.log(`⚠️ [OPENPROJECT] Requesting user has no Google credentials, trying project creator`);
        const projectCreatorResult = await pool.query(
          `SELECT u.user_uuid, u.email, u.google_access_token, u.google_refresh_token
           FROM op_projects p
           JOIN users u ON p.created_by_uuid = u.user_uuid
           WHERE p.project_uuid = $1 AND u.status = 'ACTIVE' AND u.google_access_token IS NOT NULL`,
          [project_uuid]
        );
        if (projectCreatorResult.rows.length > 0) {
          chatAuthUser = projectCreatorResult.rows[0];
          chatAuthUserUuid = projectCreatorResult.rows[0].user_uuid;
          console.log(`✅ [OPENPROJECT] Using project creator's credentials for Chat Space: ${chatAuthUser.email}`);
        }
      }
      
      if (project.google_chat_space_id && chatAuthUser && newMemberUser?.email) {
        try {
          console.log(`👥 [OPENPROJECT] Adding member ${newMemberUser.email} to Google Chat Space: ${project.google_chat_space_id}`);
          
          const auth = userGoogleChatService.createUserClient(
            chatAuthUser.google_access_token,
            chatAuthUser.google_refresh_token,
            null,
            chatAuthUserUuid,
            async (uuid, tokens) => await userGoogleChatService.persistTokens(pool, uuid, tokens)
          );
          
          await userGoogleChatService.addMemberToSpace(auth, project.google_chat_space_id, newMemberUser.email);
          googleSyncResults.chatSpaceAdded = true;
          console.log(`✅ [OPENPROJECT] Member added to Google Chat Space: ${newMemberUser.email}`);
        } catch (chatError) {
          console.warn(`⚠️ [OPENPROJECT] Failed to add member to Chat Space:`, chatError.message);
          googleSyncResults.chatSpaceError = chatError.message;
        }
      } else if (project.google_chat_space_id && !chatAuthUser) {
        console.log(`⏭️ [OPENPROJECT] No user with Google credentials available to add member to Chat Space`);
        googleSyncResults.chatSpaceError = 'No authorized user available to add member to Chat Space';
      }
      
      if (newMemberUser?.google_access_token) {
        try {
          console.log(`📋 [OPENPROJECT] Creating task list for member: ${newMemberUser.email}`);
          
          const googleSyncService = require('../../services/googleSyncService');
          const memberAuth = googleSyncService.createOAuthClient(newMemberUser);
          const GoogleTasksService = require('../../services/googleTasksService');
          const tasksService = new GoogleTasksService(memberAuth);
          
          const taskListTitle = project.name;
          const taskList = await tasksService.createTaskList(taskListTitle);
          const taskListUrl = `https://tasks.google.com/embed/list/${encodeURIComponent(taskList.id)}`;
          
          await pool.query(
            `INSERT INTO op_member_task_lists (project_id, user_uuid, google_task_list_id, google_task_list_url)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (project_id, user_uuid) DO UPDATE SET 
               google_task_list_id = EXCLUDED.google_task_list_id,
               google_task_list_url = EXCLUDED.google_task_list_url,
               updated_at = NOW()`,
            [project_id, user_uuid, taskList.id, taskListUrl]
          );
          
          googleSyncResults.taskListCreated = true;
          console.log(`✅ [OPENPROJECT] Task list created for member: ${newMemberUser.email}`);
          
          const existingTasks = await pool.query(
            `SELECT wp.id, wp.subject, wp.description, wp.due_date, wp.priority, s.name as status_name
             FROM op_work_packages wp
             LEFT JOIN op_statuses s ON wp.status_id = s.id
             WHERE wp.project_id = $1 AND wp.assigned_to_uuid = $2`,
            [project_id, user_uuid]
          );
          
          if (existingTasks.rows.length > 0) {
            console.log(`📋 [OPENPROJECT] Syncing ${existingTasks.rows.length} existing work packages to member's task list`);
            
            for (const wp of existingTasks.rows) {
              try {
                const taskDetails = {
                  title: `[${project.name}] ${wp.subject}`,
                  notes: wp.description || '',
                  due: wp.due_date ? new Date(wp.due_date).toISOString() : null
                };
                
                const task = await tasksService.createTask(taskList.id, taskDetails);
                
                await pool.query(
                  `UPDATE op_work_packages 
                   SET google_task_id = $1 
                   WHERE id = $2 AND (google_task_id IS NULL OR google_task_id = '')`,
                  [task.id, wp.id]
                );
                
                console.log(`✅ [OPENPROJECT] Synced work package #${wp.id} to member's task list`);
              } catch (syncError) {
                console.warn(`⚠️ [OPENPROJECT] Failed to sync work package #${wp.id}:`, syncError.message);
              }
            }
          }
          
        } catch (taskError) {
          console.warn(`⚠️ [OPENPROJECT] Failed to create task list for member:`, taskError.message);
          googleSyncResults.taskListError = taskError.message;
        }
      } else {
        console.log(`⏭️ [OPENPROJECT] Member ${newMemberUser?.email} has no Google credentials, skipping task list creation`);
      }
    }
    
    console.log(`✅ [OPENPROJECT] Member added successfully: ${newMemberUser?.full_name || user_uuid}`);
    res.status(201).json({
      success: true,
      data: { 
        ...member, 
        user: { full_name: newMemberUser?.full_name, email: newMemberUser?.email },
        googleSync: googleSyncResults
      },
      message: 'Member added successfully'
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error adding project member:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('CREATE_ERROR', error.message)));
  }
});

router.put('/:project_uuid/members/:member_id/roles', authenticateToken, async (req, res) => {
  console.log('👥 [OPENPROJECT] Update member roles request received');
  console.log('👥 [OPENPROJECT] Project UUID:', req.params.project_uuid);
  console.log('👥 [OPENPROJECT] Member ID:', req.params.member_id);
  console.log('👥 [OPENPROJECT] Request body:', req.body);
  
  const pool = getPool();
  const { project_uuid, member_id } = req.params;
  const { role_ids = [] } = req.body;
  
  try {
    const projectResult = await pool.query('SELECT id FROM op_projects WHERE project_uuid = $1', [project_uuid]);
    if (projectResult.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Project not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found')));
    }
    
    const memberResult = await pool.query('SELECT id FROM op_members WHERE id = $1', [member_id]);
    if (memberResult.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Member not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Member not found')));
    }
    
    await pool.query('DELETE FROM op_member_roles WHERE member_id = $1', [member_id]);
    
    if (Array.isArray(role_ids) && role_ids.length > 0) {
      for (const role_id of role_ids) {
        await pool.query(`
          INSERT INTO op_member_roles (member_id, role_id)
          VALUES ($1, $2)
        `, [member_id, role_id]);
      }
    }
    
    console.log(`✅ [OPENPROJECT] Member roles updated successfully`);
    res.json({
      success: true,
      message: 'Member roles updated successfully',
      data: { member_id, role_ids }
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error updating member roles:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('UPDATE_ERROR', error.message)));
  }
});

router.delete('/:project_uuid/members/:member_id', authenticateToken, async (req, res) => {
  console.log('👥 [OPENPROJECT] Remove project member request received');
  console.log('👥 [OPENPROJECT] Project UUID:', req.params.project_uuid);
  console.log('👥 [OPENPROJECT] Member ID:', req.params.member_id);
  
  const pool = getPool();
  const { project_uuid, member_id } = req.params;
  const requestingUserUuid = req.user?.user_uuid;
  
  const googleSyncResults = {
    chatSpaceRemoved: false,
    chatSpaceError: null
  };
  
  try {
    // Get project with Google sync info
    const projectResult = await pool.query(
      `SELECT id, name, google_sync_enabled, google_chat_space_id, created_by_uuid 
       FROM op_projects WHERE project_uuid = $1`, 
      [project_uuid]
    );
    if (projectResult.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Project not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found')));
    }
    const project = projectResult.rows[0];
    
    // Get member info before deleting
    const memberResult = await pool.query(
      `SELECT m.*, u.email, u.full_name 
       FROM op_members m
       JOIN users u ON m.user_uuid = u.user_uuid
       WHERE m.id = $1`,
      [member_id]
    );
    
    if (memberResult.rows.length === 0) {
      console.log('❌ [OPENPROJECT] Member not found');
      return res.status(404).json(createApiResponse(false, null, createApiError('NOT_FOUND', 'Member not found')));
    }
    const memberToRemove = memberResult.rows[0];
    
    // Remove from Google Chat Space if project has sync enabled
    if (project.google_sync_enabled && project.google_chat_space_id && memberToRemove.email) {
      console.log(`🔄 [OPENPROJECT] Project has Google sync, removing member from Chat Space`);
      
      // Get credentials for Chat API (try requesting user, fallback to project creator)
      let chatAuthUser = null;
      let chatAuthUserUuid = null;
      
      const requestingUserResult = await pool.query(
        `SELECT user_uuid, email, google_access_token, google_refresh_token
         FROM users WHERE user_uuid = $1 AND status = 'ACTIVE'`,
        [requestingUserUuid]
      );
      const requestingUser = requestingUserResult.rows[0];
      
      if (requestingUser?.google_access_token) {
        chatAuthUser = requestingUser;
        chatAuthUserUuid = requestingUserUuid;
      } else {
        console.log(`⚠️ [OPENPROJECT] Requesting user has no Google credentials, trying project creator`);
        const projectCreatorResult = await pool.query(
          `SELECT u.user_uuid, u.email, u.google_access_token, u.google_refresh_token
           FROM users u
           WHERE u.user_uuid = $1 AND u.status = 'ACTIVE' AND u.google_access_token IS NOT NULL`,
          [project.created_by_uuid]
        );
        if (projectCreatorResult.rows.length > 0) {
          chatAuthUser = projectCreatorResult.rows[0];
          chatAuthUserUuid = projectCreatorResult.rows[0].user_uuid;
          console.log(`✅ [OPENPROJECT] Using project creator's credentials: ${chatAuthUser.email}`);
        }
      }
      
      if (chatAuthUser) {
        try {
          console.log(`👥 [OPENPROJECT] Removing ${memberToRemove.email} from Google Chat Space: ${project.google_chat_space_id}`);
          
          const auth = userGoogleChatService.createUserClient(
            chatAuthUser.google_access_token,
            chatAuthUser.google_refresh_token,
            null,
            chatAuthUserUuid,
            async (uuid, tokens) => await userGoogleChatService.persistTokens(pool, uuid, tokens)
          );
          
          await userGoogleChatService.removeMemberFromSpace(auth, project.google_chat_space_id, memberToRemove.email);
          googleSyncResults.chatSpaceRemoved = true;
          console.log(`✅ [OPENPROJECT] Member removed from Google Chat Space: ${memberToRemove.email}`);
        } catch (chatError) {
          console.warn(`⚠️ [OPENPROJECT] Failed to remove member from Chat Space:`, chatError.message);
          googleSyncResults.chatSpaceError = chatError.message;
        }
      } else {
        console.log(`⏭️ [OPENPROJECT] No user with Google credentials available to remove from Chat Space`);
        googleSyncResults.chatSpaceError = 'No authorized user available';
      }
    }
    
    // Delete the member from database
    const result = await pool.query(`
      DELETE FROM op_members
      WHERE id = $1
      RETURNING *
    `, [member_id]);
    
    console.log(`✅ [OPENPROJECT] Member removed successfully: ${memberToRemove.full_name}`);
    res.json({
      success: true,
      message: 'Member removed successfully',
      data: result.rows[0],
      googleSync: googleSyncResults
    });
  } catch (error) {
    console.error('❌ [OPENPROJECT] Error removing project member:', error);
    res.status(500).json(createApiResponse(false, null, createApiError('DELETE_ERROR', error.message)));
  }
});

module.exports = router;
