const express = require('express');
const router = express.Router();
const { google } = require('googleapis');
const { createOAuth2ClientWithTokens, getServiceAccountAuth } = require('../utils/google-auth');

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

router.post('/command', async (req, res) => {
  try {
    const event = req.body;
    console.log('📨 Chat command received:', JSON.stringify(event, null, 2));

    res.json({
      text: `Command received: ${JSON.stringify(event.message?.slashCommand || 'unknown')}`
    });
  } catch (error) {
    console.error('❌ Error handling chat command:', error);
    res.status(500).json({ text: 'Error processing command' });
  }
});

router.post('/added-to-space', async (req, res) => {
  try {
    const event = req.body;
    console.log('✅ Bot added to space:', JSON.stringify(event, null, 2));

    const spaceName = event.space?.displayName || 'Unknown Space';
    
    res.json({
      text: `Hello! I'm the NOVE PM Bot. Thanks for adding me to ${spaceName}! 🎉`
    });
  } catch (error) {
    console.error('❌ Error handling added-to-space:', error);
    res.status(500).json({ text: 'Error processing event' });
  }
});

router.post('/message', async (req, res) => {
  try {
    const event = req.body;
    console.log('💬 Message received:', JSON.stringify(event, null, 2));

    const messageText = event.message?.text || '';
    const senderName = event.message?.sender?.displayName || 'User';

    res.json({
      text: `Hi ${senderName}! You said: "${messageText}"`
    });
  } catch (error) {
    console.error('❌ Error handling message:', error);
    res.status(500).json({ text: 'Error processing message' });
  }
});

router.post('/removed-from-space', async (req, res) => {
  try {
    const event = req.body;
    console.log('❌ Bot removed from space:', JSON.stringify(event, null, 2));

    res.json({
      text: 'Goodbye! 👋'
    });
  } catch (error) {
    console.error('❌ Error handling removed-from-space:', error);
    res.status(500).json({ text: 'Error processing event' });
  }
});

router.post('/send-message', async (req, res) => {
  try {
    const { user_uuid, space_name, message_text, use_service_account } = req.body;

    if (!space_name || !message_text) {
      return res.status(400).json({
        success: false,
        message: 'space_name and message_text are required'
      });
    }

    let auth;
    
    if (use_service_account) {
      auth = getServiceAccountAuth();
    } else {
      if (!user_uuid) {
        return res.status(400).json({
          success: false,
          message: 'user_uuid is required when not using service account'
        });
      }
      
      const tokens = await getUserTokens(req.db, user_uuid);
      auth = createOAuth2ClientWithTokens(tokens);
    }

    const chat = google.chat({ version: 'v1', auth });

    const response = await chat.spaces.messages.create({
      parent: space_name,
      requestBody: {
        text: message_text
      }
    });

    res.json({
      success: true,
      message: 'Message sent successfully',
      data: response.data
    });
  } catch (error) {
    console.error('❌ Error sending message:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
      error: error.message
    });
  }
});

router.get('/list-spaces', async (req, res) => {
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

    const chat = google.chat({ version: 'v1', auth });

    const response = await chat.spaces.list({
      filter: 'space_type = "SPACE"'
    });

    res.json({
      success: true,
      message: 'Spaces retrieved successfully',
      data: response.data.spaces || []
    });
  } catch (error) {
    console.error('❌ Error listing spaces:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to list spaces',
      error: error.message
    });
  }
});

router.post('/create-space', async (req, res) => {
  try {
    const { user_uuid, display_name, description } = req.body;

    if (!user_uuid || !display_name) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid and display_name are required'
      });
    }

    const tokens = await getUserTokens(req.db, user_uuid);
    const auth = createOAuth2ClientWithTokens(tokens);

    const chat = google.chat({ version: 'v1', auth });

    const response = await chat.spaces.create({
      requestBody: {
        displayName: display_name,
        spaceType: 'SPACE',
        description: description || ''
      }
    });

    res.json({
      success: true,
      message: 'Space created successfully',
      data: response.data
    });
  } catch (error) {
    console.error('❌ Error creating space:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create space',
      error: error.message
    });
  }
});

module.exports = router;
