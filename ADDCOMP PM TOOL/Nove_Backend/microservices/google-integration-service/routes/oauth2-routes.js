const express = require('express');
const router = express.Router();
const {
  generateAuthUrl,
  getTokensFromCode,
  getUserInfo,
  refreshAccessToken
} = require('../utils/google-auth');

router.get('/authorize', async (req, res) => {
  try {
    const { user_uuid, redirect_path } = req.query;
    
    if (!user_uuid) {
      return res.status(400).json({
        success: false,
        message: 'user_uuid is required'
      });
    }

    const state = {
      user_uuid,
      redirect_path: redirect_path || '/dashboard'
    };

    const authUrl = generateAuthUrl(state);
    
    res.json({
      success: true,
      message: 'Authorization URL generated',
      data: { authUrl, state }
    });
  } catch (error) {
    console.error('❌ Error generating auth URL:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate authorization URL',
      error: error.message
    });
  }
});

router.post('/callback', async (req, res) => {
  try {
    const { code, state } = req.body;
    
    if (!code) {
      return res.status(400).json({
        success: false,
        message: 'Authorization code is required'
      });
    }

    const tokens = await getTokensFromCode(code);
    
    const userInfo = await getUserInfo(tokens.access_token);
    
    const parsedState = state ? JSON.parse(state) : {};
    const { user_uuid } = parsedState;

    if (user_uuid) {
      const existingToken = await req.db.query(
        'SELECT * FROM google_oauth_tokens WHERE user_uuid = $1',
        [user_uuid]
      );

      if (existingToken.rows.length > 0) {
        if (tokens.refresh_token) {
          await req.db.query(
            `UPDATE google_oauth_tokens 
             SET access_token = $1, refresh_token = $2, token_type = $3, 
                 expiry_date = $4, scope = $5, google_user_info = $6, updated_at = CURRENT_TIMESTAMP
             WHERE user_uuid = $7`,
            [
              tokens.access_token,
              tokens.refresh_token,
              tokens.token_type,
              tokens.expiry_date,
              tokens.scope,
              JSON.stringify(userInfo),
              user_uuid
            ]
          );
        } else {
          await req.db.query(
            `UPDATE google_oauth_tokens 
             SET access_token = $1, token_type = $2, 
                 expiry_date = $3, scope = $4, google_user_info = $5, updated_at = CURRENT_TIMESTAMP
             WHERE user_uuid = $6`,
            [
              tokens.access_token,
              tokens.token_type,
              tokens.expiry_date,
              tokens.scope,
              JSON.stringify(userInfo),
              user_uuid
            ]
          );
        }
      } else {
        await req.db.query(
          `INSERT INTO google_oauth_tokens 
           (user_uuid, access_token, refresh_token, token_type, expiry_date, scope, google_user_info)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            user_uuid,
            tokens.access_token,
            tokens.refresh_token,
            tokens.token_type,
            tokens.expiry_date,
            tokens.scope,
            JSON.stringify(userInfo)
          ]
        );
      }
    }

    res.json({
      success: true,
      message: 'OAuth tokens saved successfully',
      data: {
        userInfo,
        hasRefreshToken: !!tokens.refresh_token,
        expiryDate: tokens.expiry_date
      }
    });
  } catch (error) {
    console.error('❌ Error in OAuth callback:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to process OAuth callback',
      error: error.message
    });
  }
});

router.get('/status/:user_uuid', async (req, res) => {
  try {
    const { user_uuid } = req.params;

    const result = await req.db.query(
      `SELECT user_uuid, token_type, expiry_date, scope, google_user_info, created_at, updated_at
       FROM google_oauth_tokens WHERE user_uuid = $1`,
      [user_uuid]
    );

    if (result.rows.length === 0) {
      return res.json({
        success: true,
        message: 'No Google account connected',
        data: { connected: false }
      });
    }

    const tokenData = result.rows[0];
    const isExpired = tokenData.expiry_date && new Date(tokenData.expiry_date) < new Date();

    res.json({
      success: true,
      message: 'Google account status',
      data: {
        connected: true,
        expired: isExpired,
        googleUserInfo: tokenData.google_user_info,
        scope: tokenData.scope,
        lastUpdated: tokenData.updated_at
      }
    });
  } catch (error) {
    console.error('❌ Error checking OAuth status:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check OAuth status',
      error: error.message
    });
  }
});

router.post('/refresh/:user_uuid', async (req, res) => {
  try {
    const { user_uuid } = req.params;

    const result = await req.db.query(
      'SELECT refresh_token FROM google_oauth_tokens WHERE user_uuid = $1',
      [user_uuid]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No refresh token found for user'
      });
    }

    const { refresh_token } = result.rows[0];
    const newTokens = await refreshAccessToken(refresh_token);

    await req.db.query(
      `UPDATE google_oauth_tokens 
       SET access_token = $1, expiry_date = $2, updated_at = CURRENT_TIMESTAMP
       WHERE user_uuid = $3`,
      [newTokens.access_token, newTokens.expiry_date, user_uuid]
    );

    res.json({
      success: true,
      message: 'Access token refreshed successfully',
      data: {
        expiryDate: newTokens.expiry_date
      }
    });
  } catch (error) {
    console.error('❌ Error refreshing token:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to refresh access token',
      error: error.message
    });
  }
});

router.delete('/revoke/:user_uuid', async (req, res) => {
  try {
    const { user_uuid } = req.params;

    await req.db.query(
      'DELETE FROM google_oauth_tokens WHERE user_uuid = $1',
      [user_uuid]
    );

    res.json({
      success: true,
      message: 'Google account disconnected successfully'
    });
  } catch (error) {
    console.error('❌ Error revoking token:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to disconnect Google account',
      error: error.message
    });
  }
});

// Global counter for tracking exchange-code API calls
let exchangeCodeCallCounter = 0;
let exchangeCodeCallHistory = [];

router.post('/exchange-code', async (req, res) => {
  try {
    const { code, redirectUri } = req.body;
    
    // Increment and track call
    exchangeCodeCallCounter++;
    const currentCallNumber = exchangeCodeCallCounter;
    const callTimestamp = new Date().toISOString();
    
    exchangeCodeCallHistory.push({
      callNumber: currentCallNumber,
      timestamp: callTimestamp,
      code: code ? `${code.substring(0, 20)}...` : 'missing',
      redirectUri: redirectUri
    });
    
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🔐 [GOOGLE INTEGRATION - EXCHANGE CODE]');
    console.log(`📊 Call #${currentCallNumber} (Total calls: ${exchangeCodeCallCounter})`);
    console.log(`⏰ Timestamp: ${callTimestamp}`);
    console.log('📋 [GOOGLE OAUTH] Request body:', { 
      code: code ? `${code.substring(0, 20)}...` : 'missing',
      redirectUri 
    });
    
    // Log call history if multiple calls
    if (exchangeCodeCallCounter > 1) {
      console.log('⚠️ WARNING: Multiple exchange-code calls detected!');
      console.log('📜 Call History:');
      exchangeCodeCallHistory.forEach((call) => {
        console.log(`  Call #${call.callNumber} at ${call.timestamp}`);
        console.log(`    Code: ${call.code}`);
        console.log(`    RedirectUri: ${call.redirectUri}`);
      });
    }
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    if (!code) {
      console.log('❌ [GOOGLE OAUTH] Missing authorization code');
      return res.status(400).json({
        success: false,
        message: 'Authorization code is required'
      });
    }

    console.log(`🔄 [GOOGLE OAUTH Call #${currentCallNumber}] Calling getTokensFromCode...`);
    const tokens = await getTokensFromCode(code, redirectUri);
    console.log(`✅ [GOOGLE OAUTH Call #${currentCallNumber}] Successfully got tokens from code`);
    console.log('📋 [GOOGLE OAUTH] Token info:', {
      hasAccessToken: !!tokens.access_token,
      hasRefreshToken: !!tokens.refresh_token,
      expiryDate: tokens.expiry_date,
      scope: tokens.scope
    });
    
    console.log(`🔄 [GOOGLE OAUTH Call #${currentCallNumber}] Calling getUserInfo...`);
    const userInfo = await getUserInfo(tokens.access_token);
    console.log(`✅ [GOOGLE OAUTH Call #${currentCallNumber}] Successfully got user info:`, {
      email: userInfo.email,
      name: userInfo.name,
      id: userInfo.id
    });

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`✅ [GOOGLE OAUTH Call #${currentCallNumber}] SUCCESS - Returning response`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    res.json({
      success: true,
      message: 'Successfully exchanged authorization code',
      data: {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expiry_date: tokens.expiry_date,
        token_type: tokens.token_type,
        scope: tokens.scope,
        userInfo
      }
    });
  } catch (error) {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error(`❌ [GOOGLE OAUTH Call #${currentCallNumber}] FAILED`);
    console.error('❌ [GOOGLE OAUTH] Error exchanging code:', error.message);
    console.error('❌ [GOOGLE OAUTH] Error details:', {
      name: error.name,
      message: error.message,
      code: error.code,
      status: error.status
    });
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    res.status(500).json({
      success: false,
      message: 'Failed to exchange authorization code',
      error: error.message
    });
  }
});

module.exports = router;
