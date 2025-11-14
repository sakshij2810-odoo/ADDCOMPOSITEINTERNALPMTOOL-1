const express = require('express');
const adminDirectoryService = require('../../services/adminDirectoryService');
const { createApiResponse, createApiError } = require('../../utils/apiResponse');

const router = express.Router();

/**
 * TEST ENDPOINT: Verify Admin SDK domain-wide delegation is working
 * GET /api/v1/user-google-chat/test-admin-sdk?email=XXX&admin_email=YYY
 * GET /api/v1/user-google-chat/test-admin-sdk?list=true&admin_email=YYY
 */
router.get('/test-admin-sdk', async (req, res) => {
  try {
    const { 
      email, 
      google_id, 
      list = 'false',
      admin_email = 'pravin.luthada@addcomposites.com' 
    } = req.query;

    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🧪 [TEST ADMIN SDK] Starting test...');
    console.log(`👤 Impersonating: ${admin_email}`);

    // Test 1: List all users
    if (list === 'true') {
      console.log('📋 Test Type: List all users in domain');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      
      const users = await adminDirectoryService.listUsers(admin_email, 20);
      
      console.log('✅ [TEST ADMIN SDK] Successfully fetched users list');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      
      return res.json(
        createApiResponse(true, {
          success: true,
          message: 'Admin SDK is working correctly!',
          userCount: users.length,
          users: users
        })
      );
    }

    // Test 2: Get user by email
    if (email) {
      console.log(`📧 Test Type: Get user by email`);
      console.log(`📋 Email: ${email}`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      
      const userInfo = await adminDirectoryService.getUserByEmail(email, admin_email);
      
      if (!userInfo) {
        console.log('❌ [TEST ADMIN SDK] User not found or error occurred');
        return res.status(404).json(
          createApiResponse(false, null, createApiError('USER_NOT_FOUND', 'User not found in directory'))
        );
      }

      console.log('✅ [TEST ADMIN SDK] Successfully fetched user info:');
      console.log(`   Name: ${userInfo.displayName}`);
      console.log(`   Email: ${userInfo.email}`);
      console.log(`   Google ID: ${userInfo.googleId}`);
      console.log(`   Photo: ${userInfo.photoUrl || 'N/A'}`);
      console.log(`   Admin: ${userInfo.isAdmin}`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

      return res.json(
        createApiResponse(true, {
          success: true,
          message: 'Admin SDK is working correctly!',
          userInfo
        })
      );
    }

    // Test 3: Get user by Google ID
    if (google_id) {
      console.log(`📋 Test Type: Get user by Google ID`);
      console.log(`📋 Google ID: ${google_id}`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      
      const userInfo = await adminDirectoryService.getUserByGoogleId(google_id, admin_email);

      if (!userInfo) {
        console.log('❌ [TEST ADMIN SDK] User not found or error occurred');
        return res.status(404).json(
          createApiResponse(false, null, createApiError('USER_NOT_FOUND', 'User not found in directory'))
        );
      }

      console.log('✅ [TEST ADMIN SDK] Successfully fetched user info:');
      console.log(`   Name: ${userInfo.displayName}`);
      console.log(`   Email: ${userInfo.email}`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

      return res.json(
        createApiResponse(true, {
          success: true,
          message: 'Admin SDK is working correctly!',
          userInfo
        })
      );
    }

    // No test type specified
    return res.status(400).json(
      createApiResponse(false, null, createApiError('MISSING_PARAMS', 'Please provide email, google_id, or list=true'))
    );

  } catch (error) {
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.error('❌ [TEST ADMIN SDK] Test failed:', error.message);
    console.error('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    
    let errorMessage = error.message;
    let errorDetails = {};

    if (error.code === 404) {
      errorMessage = 'User not found in Google Workspace directory';
    } else if (error.code === 403) {
      errorMessage = 'Permission denied - Check domain-wide delegation setup in Google Admin Console';
      errorDetails = {
        requiredScope: 'https://www.googleapis.com/auth/admin.directory.user.readonly',
        clientId: 'Should match service account Client ID',
        adminEmail: admin_email
      };
    } else if (error.code === 401) {
      errorMessage = 'Authentication failed - Check service account credentials';
      errorDetails = {
        serviceAccountEmail: 'Verify GOOGLE_SERVICE_ACCOUNT_EMAIL is set',
        privateKey: 'Verify GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY is set'
      };
    }

    res.status(error.code || 500).json(
      createApiResponse(false, null, createApiError('ADMIN_SDK_ERROR', errorMessage, errorDetails))
    );
  }
});

module.exports = router;
