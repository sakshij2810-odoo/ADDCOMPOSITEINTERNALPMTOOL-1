const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { createApiResponse, createApiError } = require('../../utils/apiResponse');
const GoogleTasksService = require('../../services/googleTasksService');
const { authenticateToken, authorizeUser } = require('../../middleware/auth');

router.use(authenticateToken);
router.use(authorizeUser);

router.use((req, res, next) => {
  if (!req.user?.user_uuid) {
    return res.status(401).json(
      createApiResponse(false, null, createApiError('UNAUTHORIZED', 'Valid user authentication required. API key access is not allowed for this endpoint.'))
    );
  }
  next();
});

const createUserAuth = (user) => {
  const { google } = require('googleapis');
  const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );

  oauth2Client.setCredentials({
    access_token: user.google_access_token,
    refresh_token: user.google_refresh_token,
    expiry_date: user.google_token_expiry ? new Date(user.google_token_expiry).getTime() : null
  });

  return oauth2Client;
};

class AuthError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AuthError';
  }
}

const getUserFromRequest = async (req) => {
  const user_uuid = req.user?.user_uuid;
  
  if (!user_uuid) {
    throw new AuthError('Authentication required. Please log in with a valid user account.', 401);
  }

  const pool = getPool();
  const userResult = await pool.query(
    `SELECT user_uuid, email, google_access_token, google_refresh_token, google_token_expiry
     FROM users 
     WHERE user_uuid = $1 AND status = 'ACTIVE'`,
    [user_uuid]
  );

  if (userResult.rows.length === 0) {
    throw new AuthError('User not found or inactive.', 401);
  }

  const user = userResult.rows[0];
  if (!user.google_access_token) {
    throw new AuthError('Google account not connected. Please re-authenticate with Google to grant Tasks permissions.', 403);
  }

  return user;
};

const handleRouteError = (res, error, context) => {
  console.error(`❌ [GOOGLE TASKS API] ${context}:`, error.message);
  
  if (error instanceof AuthError) {
    return res.status(error.statusCode).json(
      createApiResponse(false, null, createApiError(error.statusCode === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN', error.message))
    );
  }
  
  return res.status(500).json(
    createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
  );
};

router.get('/task-lists', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const { pageSize, pageToken } = req.query;
    const result = await tasksService.listTaskLists(
      pageSize ? parseInt(pageSize) : 100,
      pageToken
    );

    console.log(`✅ [GOOGLE TASKS API] Listed ${result.taskLists.length} task lists for user ${user.user_uuid}`);
    res.json(createApiResponse(true, result));
  } catch (error) {
    handleRouteError(res, error, 'Error listing task lists');
  }
});

router.get('/task-lists/:taskListId', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const { taskListId } = req.params;
    const taskList = await tasksService.getTaskList(taskListId);

    res.json(createApiResponse(true, taskList));
  } catch (error) {
    handleRouteError(res, error, 'Error getting task list');
  }
});

router.post('/task-lists', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const { title } = req.body;
    if (!title) {
      return res.status(400).json(createApiResponse(false, null, createApiError('BAD_REQUEST', 'title is required')));
    }

    const taskList = await tasksService.createTaskList(title);
    res.json(createApiResponse(true, taskList));
  } catch (error) {
    handleRouteError(res, error, 'Error creating task list');
  }
});

router.put('/task-lists/:taskListId', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const { taskListId } = req.params;
    const { title } = req.body;

    if (!title) {
      return res.status(400).json(createApiResponse(false, null, createApiError('BAD_REQUEST', 'title is required')));
    }

    const taskList = await tasksService.updateTaskList(taskListId, title);
    res.json(createApiResponse(true, taskList));
  } catch (error) {
    handleRouteError(res, error, 'Error updating task list');
  }
});

router.delete('/task-lists/:taskListId', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const { taskListId } = req.params;
    await tasksService.deleteTaskList(taskListId);

    res.json(createApiResponse(true, { deleted: true }));
  } catch (error) {
    handleRouteError(res, error, 'Error deleting task list'); return;
    
  }
});

router.get('/task-lists/:taskListId/tasks', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const { taskListId } = req.params;
    const { showCompleted, showHidden, maxResults, pageToken, dueMin, dueMax } = req.query;

    const result = await tasksService.listTasks(taskListId, {
      showCompleted: showCompleted === 'true',
      showHidden: showHidden === 'true',
      maxResults: maxResults ? parseInt(maxResults) : 100,
      pageToken,
      dueMin,
      dueMax
    });

    console.log(`✅ [GOOGLE TASKS API] Listed ${result.tasks.length} tasks for user ${user.user_uuid}`);
    res.json(createApiResponse(true, result));
  } catch (error) {
    handleRouteError(res, error, 'Error listing tasks'); return;
    
  }
});

router.get('/task-lists/:taskListId/tasks/:taskId', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const { taskListId, taskId } = req.params;
    const task = await tasksService.getTask(taskListId, taskId);

    res.json(createApiResponse(true, task));
  } catch (error) {
    handleRouteError(res, error, 'Error getting task'); return;
    
  }
});

router.post('/task-lists/:taskListId/tasks', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const { taskListId } = req.params;
    const { title, notes, dueDate, parent, previousTaskId } = req.body;

    if (!title) {
      return res.status(400).json(createApiResponse(false, null, createApiError('BAD_REQUEST', 'title is required')));
    }

    const task = await tasksService.createTask(taskListId, {
      title,
      notes,
      dueDate,
      parent,
      previousTaskId
    });

    res.json(createApiResponse(true, task));
  } catch (error) {
    handleRouteError(res, error, 'Error creating task'); return;
    
  }
});

router.put('/task-lists/:taskListId/tasks/:taskId', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const { taskListId, taskId } = req.params;
    const { title, notes, dueDate, status, completed } = req.body;

    const task = await tasksService.updateTask(taskListId, taskId, {
      title,
      notes,
      dueDate,
      status,
      completed
    });

    res.json(createApiResponse(true, task));
  } catch (error) {
    handleRouteError(res, error, 'Error updating task'); return;
    
  }
});

router.post('/task-lists/:taskListId/tasks/:taskId/complete', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const { taskListId, taskId } = req.params;
    const task = await tasksService.completeTask(taskListId, taskId);

    res.json(createApiResponse(true, task));
  } catch (error) {
    handleRouteError(res, error, 'Error completing task'); return;
    
  }
});

router.post('/task-lists/:taskListId/tasks/:taskId/uncomplete', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const { taskListId, taskId } = req.params;
    const task = await tasksService.uncompleteTask(taskListId, taskId);

    res.json(createApiResponse(true, task));
  } catch (error) {
    handleRouteError(res, error, 'Error uncompleting task'); return;
    
  }
});

router.delete('/task-lists/:taskListId/tasks/:taskId', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const { taskListId, taskId } = req.params;
    await tasksService.deleteTask(taskListId, taskId);

    res.json(createApiResponse(true, { deleted: true }));
  } catch (error) {
    handleRouteError(res, error, 'Error deleting task'); return;
    
  }
});

router.post('/task-lists/:taskListId/tasks/:taskId/move', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const { taskListId, taskId } = req.params;
    const { parent, previous } = req.body;

    const task = await tasksService.moveTask(taskListId, taskId, { parent, previous });
    res.json(createApiResponse(true, task));
  } catch (error) {
    handleRouteError(res, error, 'Error moving task'); return;
    
  }
});

router.post('/task-lists/:taskListId/clear-completed', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const { taskListId } = req.params;
    await tasksService.clearCompletedTasks(taskListId);

    res.json(createApiResponse(true, { cleared: true }));
  } catch (error) {
    handleRouteError(res, error, 'Error clearing completed tasks'); return;
    
  }
});

router.get('/default-list', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const tasksService = new GoogleTasksService(auth);

    const taskList = await tasksService.getOrCreateDefaultTaskList();
    res.json(createApiResponse(true, taskList));
  } catch (error) {
    handleRouteError(res, error, 'Error getting default list'); return;
    
  }
});

module.exports = router;
