const express = require('express');
const router = express.Router();
const { getPool } = require('../../config/pgPool');
const { createApiResponse, createApiError } = require('../../utils/apiResponse');
const GoogleCalendarService = require('../../services/googleCalendarService');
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
    throw new AuthError('Google account not connected. Please re-authenticate with Google to grant Calendar permissions.', 403);
  }

  return user;
};

const handleRouteError = (res, error, context) => {
  console.error(`❌ [GOOGLE CALENDAR API] ${context}:`, error.message);
  
  if (error instanceof AuthError) {
    return res.status(error.statusCode).json(
      createApiResponse(false, null, createApiError(error.statusCode === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN', error.message))
    );
  }
  
  return res.status(500).json(
    createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
  );
};

router.get('/calendars', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const calendarService = new GoogleCalendarService(auth);

    const { pageSize, pageToken } = req.query;
    const result = await calendarService.listCalendars(
      pageSize ? parseInt(pageSize) : 100,
      pageToken
    );

    console.log(`✅ [GOOGLE CALENDAR API] Listed ${result.calendars.length} calendars for user ${user.user_uuid}`);
    res.json(createApiResponse(true, result));
  } catch (error) {
    handleRouteError(res, error, 'Error listing calendars'); return;
    
  }
});

router.get('/calendars/:calendarId', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const calendarService = new GoogleCalendarService(auth);

    const { calendarId } = req.params;
    const calendar = await calendarService.getCalendar(decodeURIComponent(calendarId));

    res.json(createApiResponse(true, calendar));
  } catch (error) {
    handleRouteError(res, error, 'Error getting calendar'); return;
    
  }
});

router.get('/calendars/:calendarId/events', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const calendarService = new GoogleCalendarService(auth);

    const { calendarId } = req.params;
    const { timeMin, timeMax, maxResults, pageToken, q, orderBy, singleEvents } = req.query;

    const result = await calendarService.listEvents(decodeURIComponent(calendarId), {
      timeMin,
      timeMax,
      maxResults: maxResults ? parseInt(maxResults) : 100,
      pageToken,
      q,
      orderBy: orderBy || 'startTime',
      singleEvents: singleEvents !== 'false'
    });

    console.log(`✅ [GOOGLE CALENDAR API] Listed ${result.events.length} events for user ${user.user_uuid}`);
    res.json(createApiResponse(true, result));
  } catch (error) {
    handleRouteError(res, error, 'Error listing events'); return;
    
  }
});

router.get('/calendars/:calendarId/events/:eventId', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const calendarService = new GoogleCalendarService(auth);

    const { calendarId, eventId } = req.params;
    const event = await calendarService.getEvent(decodeURIComponent(calendarId), eventId);

    res.json(createApiResponse(true, event));
  } catch (error) {
    handleRouteError(res, error, 'Error getting event'); return;
    
  }
});

router.post('/calendars/:calendarId/events', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const calendarService = new GoogleCalendarService(auth);

    const { calendarId } = req.params;
    const {
      summary, description, location, colorId,
      startDate, endDate, startDateTime, endDateTime, timeZone,
      attendees, reminders, recurrence, extendedProperties,
      sendUpdates
    } = req.body;

    if (!summary) {
      return res.status(400).json(createApiResponse(false, null, createApiError('BAD_REQUEST', 'summary is required')));
    }

    const event = await calendarService.createEvent(decodeURIComponent(calendarId), {
      summary,
      description,
      location,
      colorId,
      startDate,
      endDate,
      startDateTime,
      endDateTime,
      timeZone,
      attendees,
      reminders,
      recurrence,
      extendedProperties,
      sendUpdates
    });

    res.json(createApiResponse(true, event));
  } catch (error) {
    handleRouteError(res, error, 'Error creating event'); return;
    
  }
});

router.put('/calendars/:calendarId/events/:eventId', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const calendarService = new GoogleCalendarService(auth);

    const { calendarId, eventId } = req.params;
    const updates = req.body;

    const event = await calendarService.updateEvent(
      decodeURIComponent(calendarId),
      eventId,
      updates
    );

    res.json(createApiResponse(true, event));
  } catch (error) {
    handleRouteError(res, error, 'Error updating event'); return;
    
  }
});

router.patch('/calendars/:calendarId/events/:eventId', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const calendarService = new GoogleCalendarService(auth);

    const { calendarId, eventId } = req.params;
    const patch = req.body;

    const event = await calendarService.patchEvent(
      decodeURIComponent(calendarId),
      eventId,
      patch
    );

    res.json(createApiResponse(true, event));
  } catch (error) {
    handleRouteError(res, error, 'Error patching event'); return;
    
  }
});

router.delete('/calendars/:calendarId/events/:eventId', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const calendarService = new GoogleCalendarService(auth);

    const { calendarId, eventId } = req.params;
    const { sendUpdates } = req.query;

    await calendarService.deleteEvent(
      decodeURIComponent(calendarId),
      eventId,
      sendUpdates || 'none'
    );

    res.json(createApiResponse(true, { deleted: true }));
  } catch (error) {
    handleRouteError(res, error, 'Error deleting event'); return;
    
  }
});

router.post('/calendars/:calendarId/events/:eventId/move', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const calendarService = new GoogleCalendarService(auth);

    const { calendarId, eventId } = req.params;
    const { destinationCalendarId, sendUpdates } = req.body;

    if (!destinationCalendarId) {
      return res.status(400).json(createApiResponse(false, null, createApiError('BAD_REQUEST', 'destinationCalendarId is required')));
    }

    const event = await calendarService.moveEvent(
      decodeURIComponent(calendarId),
      eventId,
      destinationCalendarId,
      sendUpdates || 'none'
    );

    res.json(createApiResponse(true, event));
  } catch (error) {
    handleRouteError(res, error, 'Error moving event'); return;
    
  }
});

router.post('/calendars/:calendarId/quick-add', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const calendarService = new GoogleCalendarService(auth);

    const { calendarId } = req.params;
    const { text, sendUpdates } = req.body;

    if (!text) {
      return res.status(400).json(createApiResponse(false, null, createApiError('BAD_REQUEST', 'text is required')));
    }

    const event = await calendarService.quickAddEvent(
      decodeURIComponent(calendarId),
      text,
      sendUpdates || 'none'
    );

    res.json(createApiResponse(true, event));
  } catch (error) {
    handleRouteError(res, error, 'Error quick adding event'); return;
    
  }
});

router.post('/freebusy', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const calendarService = new GoogleCalendarService(auth);

    const { timeMin, timeMax, items } = req.body;

    if (!timeMin || !timeMax || !items) {
      return res.status(400).json(createApiResponse(false, null, createApiError('BAD_REQUEST', 'timeMin, timeMax, and items are required')));
    }

    const result = await calendarService.getFreeBusy(timeMin, timeMax, items);
    res.json(createApiResponse(true, result));
  } catch (error) {
    handleRouteError(res, error, 'Error getting free/busy'); return;
    
  }
});

router.post('/watch', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const calendarService = new GoogleCalendarService(auth);

    const { calendarId, webhookUrl, channelId, expiration } = req.body;

    if (!calendarId || !webhookUrl || !channelId) {
      return res.status(400).json(createApiResponse(false, null, createApiError('BAD_REQUEST', 'calendarId, webhookUrl, and channelId are required')));
    }

    const result = await calendarService.watchEvents(calendarId, webhookUrl, channelId, expiration);
    res.json(createApiResponse(true, result));
  } catch (error) {
    handleRouteError(res, error, 'Error setting up watch'); return;
    
  }
});

router.post('/stop-watch', async (req, res) => {
  try {
    const user = await getUserFromRequest(req);
    const auth = createUserAuth(user);
    const calendarService = new GoogleCalendarService(auth);

    const { channelId, resourceId } = req.body;

    if (!channelId || !resourceId) {
      return res.status(400).json(createApiResponse(false, null, createApiError('BAD_REQUEST', 'channelId and resourceId are required')));
    }

    await calendarService.stopWatch(channelId, resourceId);
    res.json(createApiResponse(true, { stopped: true }));
  } catch (error) {
    handleRouteError(res, error, 'Error stopping watch'); return;
    
  }
});

router.post('/webhook', async (req, res) => {
  try {
    const channelId = req.headers['x-goog-channel-id'];
    const resourceId = req.headers['x-goog-resource-id'];
    const resourceState = req.headers['x-goog-resource-state'];
    const messageNumber = req.headers['x-goog-message-number'];

    console.log(`📨 [GOOGLE CALENDAR WEBHOOK] Received notification:`, {
      channelId,
      resourceId,
      resourceState,
      messageNumber
    });

    if (resourceState === 'sync') {
      console.log(`✅ [GOOGLE CALENDAR WEBHOOK] Sync notification received`);
      return res.status(200).send();
    }

    console.log(`📅 [GOOGLE CALENDAR WEBHOOK] Calendar changed, state: ${resourceState}`);

    res.status(200).send();
  } catch (error) {
    console.error('❌ [GOOGLE CALENDAR WEBHOOK] Error processing webhook:', error);
    res.status(200).send();
  }
});

module.exports = router;
