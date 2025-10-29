const express = require('express');
const router = express.Router();
const { google } = require('googleapis');
const { createOAuth2ClientWithTokens } = require('../utils/google-auth');

async function getUserTokens(db, user_uuid) {
  const result = await db.query(
    'SELECT access_token, refresh_token, token_type, expiry_date FROM google_oauth_tokens WHERE user_uuid = $1',
    [user_uuid]
  );

  if (result.rows.length === 0) {
    throw new Error('No Google account connected for this user');
  }

  return {
    access_token: result.rows[0].access_token,
    refresh_token: result.rows[0].refresh_token,
    token_type: result.rows[0].token_type,
    expiry_date: result.rows[0].expiry_date
  };
}

router.get('/list-events', async (req, res) => {
  try {
    const { user_uuid, calendar_id, time_min, time_max, max_results } = req.query;

    if (!user_uuid) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid is required'
      });
    }

    const tokens = await getUserTokens(req.db, user_uuid);
    const auth = createOAuth2ClientWithTokens(tokens);

    const calendar = google.calendar({ version: 'v3', auth });

    const response = await calendar.events.list({
      calendarId: calendar_id || 'primary',
      timeMin: time_min || new Date().toISOString(),
      timeMax: time_max,
      maxResults: max_results ? parseInt(max_results) : 100,
      singleEvents: true,
      orderBy: 'startTime'
    });

    res.json({
      success: true,
      message: 'Events retrieved successfully',
      data: response.data.items || []
    });
  } catch (error) {
    console.error('❌ Error listing calendar events:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to list calendar events',
      error: error.message
    });
  }
});

router.post('/create-event', async (req, res) => {
  try {
    const { user_uuid, calendar_id, summary, description, start_time, end_time, attendees, location } = req.body;

    if (!user_uuid || !summary || !start_time || !end_time) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid, summary, start_time, and end_time are required'
      });
    }

    const tokens = await getUserTokens(req.db, user_uuid);
    const auth = createOAuth2ClientWithTokens(tokens);

    const calendar = google.calendar({ version: 'v3', auth });

    const event = {
      summary,
      description: description || '',
      location: location || '',
      start: {
        dateTime: start_time,
        timeZone: 'UTC'
      },
      end: {
        dateTime: end_time,
        timeZone: 'UTC'
      }
    };

    if (attendees && Array.isArray(attendees)) {
      event.attendees = attendees.map(email => ({ email }));
    }

    const response = await calendar.events.insert({
      calendarId: calendar_id || 'primary',
      requestBody: event,
      sendUpdates: 'all'
    });

    res.json({
      success: true,
      message: 'Event created successfully',
      data: response.data
    });
  } catch (error) {
    console.error('❌ Error creating calendar event:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create calendar event',
      error: error.message
    });
  }
});

router.put('/update-event', async (req, res) => {
  try {
    const { user_uuid, calendar_id, event_id, summary, description, start_time, end_time, attendees, location } = req.body;

    if (!user_uuid || !event_id) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid and event_id are required'
      });
    }

    const tokens = await getUserTokens(req.db, user_uuid);
    const auth = createOAuth2ClientWithTokens(tokens);

    const calendar = google.calendar({ version: 'v3', auth });

    const existingEvent = await calendar.events.get({
      calendarId: calendar_id || 'primary',
      eventId: event_id
    });

    const updatedEvent = {
      summary: summary || existingEvent.data.summary,
      description: description !== undefined ? description : existingEvent.data.description,
      location: location !== undefined ? location : existingEvent.data.location,
      start: start_time ? { dateTime: start_time, timeZone: 'UTC' } : existingEvent.data.start,
      end: end_time ? { dateTime: end_time, timeZone: 'UTC' } : existingEvent.data.end
    };

    if (attendees && Array.isArray(attendees)) {
      updatedEvent.attendees = attendees.map(email => ({ email }));
    }

    const response = await calendar.events.update({
      calendarId: calendar_id || 'primary',
      eventId: event_id,
      requestBody: updatedEvent,
      sendUpdates: 'all'
    });

    res.json({
      success: true,
      message: 'Event updated successfully',
      data: response.data
    });
  } catch (error) {
    console.error('❌ Error updating calendar event:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update calendar event',
      error: error.message
    });
  }
});

router.delete('/delete-event', async (req, res) => {
  try {
    const { user_uuid, calendar_id, event_id } = req.query;

    if (!user_uuid || !event_id) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid and event_id are required'
      });
    }

    const tokens = await getUserTokens(req.db, user_uuid);
    const auth = createOAuth2ClientWithTokens(tokens);

    const calendar = google.calendar({ version: 'v3', auth });

    await calendar.events.delete({
      calendarId: calendar_id || 'primary',
      eventId: event_id,
      sendUpdates: 'all'
    });

    res.json({
      success: true,
      message: 'Event deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error deleting calendar event:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete calendar event',
      error: error.message
    });
  }
});

router.get('/check-availability', async (req, res) => {
  try {
    const { user_uuid, calendar_id, time_min, time_max } = req.query;

    if (!user_uuid || !time_min || !time_max) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid, time_min, and time_max are required'
      });
    }

    const tokens = await getUserTokens(req.db, user_uuid);
    const auth = createOAuth2ClientWithTokens(tokens);

    const calendar = google.calendar({ version: 'v3', auth });

    const response = await calendar.freebusy.query({
      requestBody: {
        timeMin: time_min,
        timeMax: time_max,
        items: [{ id: calendar_id || 'primary' }]
      }
    });

    res.json({
      success: true,
      message: 'Availability checked successfully',
      data: response.data.calendars
    });
  } catch (error) {
    console.error('❌ Error checking availability:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check availability',
      error: error.message
    });
  }
});

router.get('/list-calendars', async (req, res) => {
  try {
    const { user_uuid } = req.query;

    if (!user_uuid) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid is required'
      });
    }

    const tokens = await getUserTokens(req.db, user_uuid);
    const auth = createOAuth2ClientWithTokens(tokens);

    const calendar = google.calendar({ version: 'v3', auth });

    const response = await calendar.calendarList.list();

    res.json({
      success: true,
      message: 'Calendars retrieved successfully',
      data: response.data.items || []
    });
  } catch (error) {
    console.error('❌ Error listing calendars:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to list calendars',
      error: error.message
    });
  }
});

module.exports = router;
