const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { createApiResponse, createApiError } = require('../../utils/apiResponse');
const googleSyncService = require('../../services/googleSyncService');
const { authenticateToken } = require('../../middleware/auth');

router.use(authenticateToken);

router.get('/projects/:projectUuid/sync-status', async (req, res) => {
  try {
    const { projectUuid } = req.params;
    const syncStatus = await googleSyncService.getSyncStatus(projectUuid);

    if (!syncStatus) {
      return res.status(404).json(
        createApiResponse(false, null, createApiError('NOT_FOUND', 'Project not found'))
      );
    }

    res.json(createApiResponse(true, syncStatus));
  } catch (error) {
    console.error('❌ [GOOGLE SYNC API] Error getting sync status:', error.message);
    res.status(500).json(
      createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
    );
  }
});

router.post('/projects/:projectUuid/link-space', async (req, res) => {
  try {
    const { projectUuid } = req.params;
    const { google_space_id, google_space_name, google_task_list_id } = req.body;
    const userUuid = req.user.user_uuid;

    if (!google_space_id) {
      return res.status(400).json(
        createApiResponse(false, null, createApiError('VALIDATION_ERROR', 'google_space_id is required'))
      );
    }

    const setupResult = await googleSyncService.setupProjectGoogleSync(
      projectUuid,
      google_space_id,
      google_space_name || null,
      userUuid
    );

    if (!setupResult.success) {
      console.error(`❌ [GOOGLE SYNC API] Failed to setup sync for project ${projectUuid}:`, setupResult.error);
      return res.status(400).json(
        createApiResponse(false, null, createApiError('SYNC_SETUP_FAILED', setupResult.error))
      );
    }

    const syncStatus = await googleSyncService.getSyncStatus(projectUuid);

    console.log(`✅ [GOOGLE SYNC API] Full Google sync setup for project ${projectUuid}:`, {
      spaceId: google_space_id,
      taskListId: setupResult.taskListId
    });

    res.json(createApiResponse(true, { 
      message: 'Project linked to Google Space with Task List created',
      taskListId: setupResult.taskListId,
      taskListUrl: setupResult.taskListUrl,
      syncStatus 
    }));
  } catch (error) {
    console.error('❌ [GOOGLE SYNC API] Error linking project to space:', error.message);
    res.status(500).json(
      createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
    );
  }
});

router.post('/projects/:projectUuid/unlink-space', async (req, res) => {
  try {
    const { projectUuid } = req.params;

    await googleSyncService.unlinkProjectFromGoogleSpace(projectUuid);

    console.log(`✅ [GOOGLE SYNC API] Unlinked project ${projectUuid} from Google Space`);
    res.json(createApiResponse(true, { message: 'Project unlinked from Google Space successfully' }));
  } catch (error) {
    console.error('❌ [GOOGLE SYNC API] Error unlinking project from space:', error.message);
    res.status(500).json(
      createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
    );
  }
});

router.post('/projects/:projectUuid/toggle-sync', async (req, res) => {
  try {
    const { projectUuid } = req.params;
    const { enabled } = req.body;

    if (typeof enabled !== 'boolean') {
      return res.status(400).json(
        createApiResponse(false, null, createApiError('VALIDATION_ERROR', 'enabled must be a boolean'))
      );
    }

    await googleSyncService.toggleProjectSync(projectUuid, enabled);

    console.log(`✅ [GOOGLE SYNC API] Toggled sync for project ${projectUuid}: ${enabled}`);
    res.json(createApiResponse(true, { 
      message: `Google sync ${enabled ? 'enabled' : 'disabled'} for project`,
      syncEnabled: enabled 
    }));
  } catch (error) {
    console.error('❌ [GOOGLE SYNC API] Error toggling project sync:', error.message);
    res.status(500).json(
      createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
    );
  }
});

router.post('/work-packages/:wpId/sync-to-google', async (req, res) => {
  try {
    const { wpId } = req.params;
    const { force_create } = req.body;
    const userUuid = req.user.user_uuid;

    const pool = getPool();
    const wpResult = await pool.query(
      'SELECT id, google_task_id, google_calendar_event_id FROM op_work_packages WHERE id = $1 OR wp_uuid = $1',
      [wpId]
    );

    if (wpResult.rows.length === 0) {
      return res.status(404).json(
        createApiResponse(false, null, createApiError('NOT_FOUND', 'Work package not found'))
      );
    }

    const workPackage = wpResult.rows[0];
    let operation = (workPackage.google_task_id || workPackage.google_calendar_event_id) ? 'update' : 'create';
    
    if (force_create) {
      await pool.query(
        `UPDATE op_work_packages 
         SET google_task_id = NULL, google_task_list_id = NULL, google_calendar_event_id = NULL
         WHERE id = $1`,
        [workPackage.id]
      );
      operation = 'create';
    }
    
    let result = await googleSyncService.syncWorkPackageToGoogle(workPackage.id, userUuid, operation);

    if (!result.success && result.error?.includes('404')) {
      console.log(`⚠️ [GOOGLE SYNC API] Remote resource missing, recreating...`);
      await pool.query(
        `UPDATE op_work_packages 
         SET google_task_id = NULL, google_task_list_id = NULL, google_calendar_event_id = NULL
         WHERE id = $1`,
        [workPackage.id]
      );
      result = await googleSyncService.syncWorkPackageToGoogle(workPackage.id, userUuid, 'create');
      operation = 'recreate';
    }

    if (result.success) {
      console.log(`✅ [GOOGLE SYNC API] Work package ${wpId} synced to Google (${operation})`);
      res.json(createApiResponse(true, { ...result, operation }));
    } else {
      res.status(500).json(
        createApiResponse(false, null, createApiError('SYNC_FAILED', result.error))
      );
    }
  } catch (error) {
    console.error('❌ [GOOGLE SYNC API] Error syncing work package to Google:', error.message);
    res.status(500).json(
      createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
    );
  }
});

router.post('/sync-task-to-nove', async (req, res) => {
  try {
    const { google_task, project_id } = req.body;
    const userUuid = req.user.user_uuid;

    if (!google_task || !project_id) {
      return res.status(400).json(
        createApiResponse(false, null, createApiError('VALIDATION_ERROR', 'google_task and project_id are required'))
      );
    }

    const result = await googleSyncService.syncGoogleTaskToWorkPackage(google_task, project_id, userUuid);

    if (result.success) {
      console.log(`✅ [GOOGLE SYNC API] Google Task synced to NOVE`);
      res.json(createApiResponse(true, result));
    } else {
      res.status(500).json(
        createApiResponse(false, null, createApiError('SYNC_FAILED', result.error))
      );
    }
  } catch (error) {
    console.error('❌ [GOOGLE SYNC API] Error syncing Google Task to NOVE:', error.message);
    res.status(500).json(
      createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
    );
  }
});

router.get('/sync-log', async (req, res) => {
  try {
    const { entity_type, entity_id, limit = 50 } = req.query;
    const pool = getPool();

    let query = 'SELECT * FROM google_sync_log';
    const params = [];
    const conditions = [];

    if (entity_type) {
      params.push(entity_type);
      conditions.push(`entity_type = $${params.length}`);
    }

    if (entity_id) {
      params.push(parseInt(entity_id));
      conditions.push(`entity_id = $${params.length}`);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1}`;
    params.push(parseInt(limit));

    const result = await pool.query(query, params);

    res.json(createApiResponse(true, { logs: result.rows }));
  } catch (error) {
    console.error('❌ [GOOGLE SYNC API] Error getting sync log:', error.message);
    res.status(500).json(
      createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
    );
  }
});

router.get('/linked-projects', async (req, res) => {
  try {
    const pool = getPool();
    const result = await pool.query(
      `SELECT project_uuid, name, identifier, google_chat_space_id, google_chat_space_name, 
              google_task_list_id, google_sync_enabled
       FROM op_projects 
       WHERE google_chat_space_id IS NOT NULL
       ORDER BY name`
    );

    res.json(createApiResponse(true, { projects: result.rows }));
  } catch (error) {
    console.error('❌ [GOOGLE SYNC API] Error getting linked projects:', error.message);
    res.status(500).json(
      createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
    );
  }
});

router.get('/user/spaces', async (req, res) => {
  try {
    const userUuid = req.user.user_uuid;
    console.log(`📋 [GOOGLE SYNC API] Fetching spaces for user: ${userUuid}`);
    
    const pool = getPool();
    
    const userResult = await pool.query(
      `SELECT google_access_token, google_refresh_token, google_token_expiry 
       FROM users WHERE user_uuid = $1`,
      [userUuid]
    );

    console.log(`📋 [GOOGLE SYNC API] User query result: ${userResult.rows.length} rows`);

    if (userResult.rows.length === 0) {
      console.log('❌ [GOOGLE SYNC API] User not found in database');
      return res.status(401).json(
        createApiResponse(false, null, createApiError('NOT_AUTHORIZED', 'User not found. Please log in again.'))
      );
    }

    const { google_access_token, google_refresh_token, google_token_expiry } = userResult.rows[0];
    
    console.log(`📋 [GOOGLE SYNC API] Token status:`, {
      hasAccessToken: !!google_access_token,
      hasRefreshToken: !!google_refresh_token,
      tokenExpiry: google_token_expiry,
      accessTokenLength: google_access_token?.length || 0
    });

    if (!google_access_token) {
      console.log('❌ [GOOGLE SYNC API] No Google access token - user needs to re-authenticate');
      return res.status(401).json(
        createApiResponse(false, null, createApiError('NOT_AUTHORIZED', 'Google account not linked. Please re-authenticate with Google.'))
      );
    }
    
    const userChatService = require('../../services/userGoogleChatService');
    
    const auth = userChatService.createUserClient(
      google_access_token,
      google_refresh_token,
      google_token_expiry,
      userUuid,
      async (uuid, tokens) => {
        await userChatService.persistTokens(pool, uuid, tokens);
      }
    );

    console.log('📋 [GOOGLE SYNC API] OAuth client created, fetching spaces...');

    const chat = userChatService.getChatClient(auth);
    const response = await chat.spaces.list({ 
      filter: 'spaceType = "SPACE"',
      pageSize: 100 
    });
    
    const spaces = (response.data.spaces || []).map(space => ({
      space_id: space.name?.replace('spaces/', ''),
      space_name: space.displayName || space.name,
      space_type: space.spaceType,
      space_full_name: space.name,
      member_count: space.memberCount || 0
    }));

    console.log(`✅ [GOOGLE SYNC API] Found ${spaces.length} user spaces`);
    res.json(createApiResponse(true, { spaces }));
  } catch (error) {
    console.error('❌ [GOOGLE SYNC API] Error listing user spaces:', error.message);
    console.error('❌ [GOOGLE SYNC API] Full error:', error);
    
    let errorMessage = 'Failed to fetch Google Chat Spaces. Please try again.';
    let statusCode = 500;
    
    if (error.code === 401 || error.code === 403 || error.message?.includes('invalid_grant')) {
      errorMessage = 'Google authentication expired. Please re-authenticate with Google.';
      statusCode = 401;
    } else if (error.message?.includes('chat.spaces')) {
      errorMessage = 'Google Chat API access not granted. Please ensure Chat scope is enabled.';
    }
    
    res.status(statusCode).json(
      createApiResponse(false, null, createApiError('GOOGLE_API_ERROR', errorMessage))
    );
  }
});

router.post('/webhook', async (req, res) => {
  res.status(200).send('OK');
  
  try {
    const channelId = req.headers['x-goog-channel-id'];
    const resourceState = req.headers['x-goog-resource-state'];
    const resourceId = req.headers['x-goog-resource-id'];
    const resourceUri = req.headers['x-goog-resource-uri'];
    
    console.log(`📥 [GOOGLE WEBHOOK] Channel: ${channelId}, State: ${resourceState}, Resource: ${resourceId}`);

    if (resourceState === 'sync') {
      console.log('✅ [GOOGLE WEBHOOK] Sync confirmation - channel registered');
      return;
    }

    if (resourceState === 'exists' || resourceState === 'update') {
      const pool = getPool();
      await pool.query(
        `INSERT INTO google_sync_log (entity_type, entity_id, google_resource_type, google_resource_id, sync_direction, sync_status, sync_details)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        ['webhook', 0, 'notification', resourceId || 'unknown', 'pull', 'received', 
         JSON.stringify({ channelId, resourceState, resourceUri, receivedAt: new Date().toISOString() })]
      );
      console.log('📋 [GOOGLE WEBHOOK] Notification logged for processing');
    }
  } catch (error) {
    console.error('❌ [GOOGLE WEBHOOK] Error processing webhook:', error.message);
  }
});

router.post('/webhook/calendar', async (req, res) => {
  res.status(200).send('OK');
  
  try {
    const channelId = req.headers['x-goog-channel-id'];
    const resourceState = req.headers['x-goog-resource-state'];
    const resourceId = req.headers['x-goog-resource-id'];
    
    console.log(`📥 [GOOGLE WEBHOOK] Calendar - Channel: ${channelId}, State: ${resourceState}`);
    
    if (resourceState === 'sync') return;
    
    const pool = getPool();
    await pool.query(
      `INSERT INTO google_sync_log (entity_type, entity_id, google_resource_type, google_resource_id, sync_direction, sync_status, sync_details)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      ['webhook', 0, 'calendar', resourceId || 'unknown', 'pull', 'received',
       JSON.stringify({ channelId, resourceState, receivedAt: new Date().toISOString() })]
    );
  } catch (error) {
    console.error('❌ [GOOGLE WEBHOOK] Calendar error:', error.message);
  }
});

router.post('/webhook/tasks', async (req, res) => {
  res.status(200).send('OK');
  
  try {
    const channelId = req.headers['x-goog-channel-id'];
    const resourceState = req.headers['x-goog-resource-state'];
    const resourceId = req.headers['x-goog-resource-id'];
    
    console.log(`📥 [GOOGLE WEBHOOK] Tasks - Channel: ${channelId}, State: ${resourceState}`);
    
    if (resourceState === 'sync') return;
    
    const pool = getPool();
    await pool.query(
      `INSERT INTO google_sync_log (entity_type, entity_id, google_resource_type, google_resource_id, sync_direction, sync_status, sync_details)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      ['webhook', 0, 'tasks', resourceId || 'unknown', 'pull', 'received',
       JSON.stringify({ channelId, resourceState, receivedAt: new Date().toISOString() })]
    );
  } catch (error) {
    console.error('❌ [GOOGLE WEBHOOK] Tasks error:', error.message);
  }
});

module.exports = router;
