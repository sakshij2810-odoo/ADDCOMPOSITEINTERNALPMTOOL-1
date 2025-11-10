const express = require("express");
const { createApiResponse, createApiError } = require("../../utils/apiResponse");
const { getTokensFromCode, getUserInfo } = require("../../utils/google-auth");

const router = express.Router();

let exchangeCodeCallCounter = 0;
let exchangeCodeCallHistory = [];

router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Google integration service is running",
    timestamp: new Date().toISOString(),
  });
});

router.post("/oauth2/exchange-code", async (req, res) => {
  try {
    const { code, redirectUri } = req.body;
    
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
      return res.status(400).json(
        createApiResponse(
          false,
          null,
          createApiError("MISSING_CODE", "Authorization code is required")
        )
      );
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
    
    res.json(
      createApiResponse(true, {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expiry_date: tokens.expiry_date,
        token_type: tokens.token_type,
        scope: tokens.scope,
        userInfo
      })
    );
  } catch (error) {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error(`❌ [GOOGLE OAUTH Call #${exchangeCodeCallCounter}] FAILED`);
    console.error('❌ [GOOGLE OAUTH] Error exchanging code:', error.message);
    console.error('❌ [GOOGLE OAUTH] Error details:', {
      name: error.name,
      message: error.message,
      code: error.code,
      status: error.status
    });
    
    if (error.response) {
      console.error('❌ [GOOGLE OAUTH] HTTP Response Error:', {
        status: error.response.status,
        statusText: error.response.statusText,
        data: error.response.data
      });
    }
    
    if (error.config) {
      console.error('❌ [GOOGLE OAUTH] Request Config:', {
        url: error.config.url,
        method: error.config.method,
        data: error.config.data ? 'present' : 'missing'
      });
    }
    
    console.error('❌ [GOOGLE OAUTH] Full error stack:', error.stack);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    res.status(500).json(
      createApiResponse(
        false,
        null,
        createApiError("EXCHANGE_CODE_FAILED", "Failed to exchange authorization code", error.message)
      )
    );
  }
});

module.exports = router;
