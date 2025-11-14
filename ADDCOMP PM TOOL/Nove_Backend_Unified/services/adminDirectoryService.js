const { google } = require('googleapis');
const config = require('../config/environment');

class AdminDirectoryService {
  constructor() {
    this.userCache = new Map();
    this.cacheExpiry = 60 * 60 * 1000; // 1 hour cache
    this.initializeServiceAccount();
  }

  initializeServiceAccount() {
    try {
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      console.log('🔐 [ADMIN DIRECTORY] Initializing Service Account');
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
      
      const rawKey = config.google.serviceAccountPrivateKey;
      
      if (!rawKey) {
        console.error('❌ [ADMIN DIRECTORY] No service account key found');
        return;
      }

      console.log('📋 [ADMIN DIRECTORY] Key type:', typeof rawKey);
      console.log('📋 [ADMIN DIRECTORY] Key length:', rawKey.length);
      console.log('📋 [ADMIN DIRECTORY] First 50 chars:', rawKey.substring(0, 50));

      try {
        const keyObj = JSON.parse(rawKey);
        console.log('✅ [ADMIN DIRECTORY] Service Account JSON parsed successfully');
        console.log('   Email:', keyObj.client_email);
        console.log('   Client ID:', keyObj.client_id);
        console.log('   Project ID:', keyObj.project_id);
        console.log('   Has private key:', !!keyObj.private_key);
        this.serviceAccountConfig = keyObj;
      } catch (e) {
        console.log('⚠️ [ADMIN DIRECTORY] Key is not JSON, treating as raw PEM key');
        this.serviceAccountConfig = null;
      }

      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    } catch (error) {
      console.error('❌ [ADMIN DIRECTORY] Error initializing service account:', error.message);
    }
  }

  getAuthClient(adminEmail = 'pravin.luthada@addcomposites.com') {
    try {
      console.log('🔑 [ADMIN DIRECTORY] Creating auth client for:', adminEmail);

      let email, privateKey;

      if (this.serviceAccountConfig) {
        console.log('✅ [ADMIN DIRECTORY] Using JSON service account config');
        email = this.serviceAccountConfig.client_email;
        privateKey = this.serviceAccountConfig.private_key;
      } else {
        console.log('⚠️ [ADMIN DIRECTORY] Using legacy env vars');
        if (!config.google.serviceAccountEmail || !config.google.serviceAccountPrivateKey) {
          throw new Error('Service account credentials not configured');
        }
        email = config.google.serviceAccountEmail;
        privateKey = config.google.serviceAccountPrivateKey.replace(/\\n/g, '\n');
      }

      console.log('📧 [ADMIN DIRECTORY] Service account email:', email);
      console.log('🎯 [ADMIN DIRECTORY] Impersonating:', adminEmail);

      const auth = new google.auth.JWT({
        email: email,
        key: privateKey,
        scopes: [
          'https://www.googleapis.com/auth/admin.directory.user.readonly',
          'https://www.googleapis.com/auth/chat.spaces',
          'https://www.googleapis.com/auth/chat.messages'
        ],
        subject: adminEmail
      });

      console.log('✅ [ADMIN DIRECTORY] Auth client created successfully');
      return auth;
    } catch (error) {
      console.error('❌ [ADMIN DIRECTORY] Error creating auth client:', error.message);
      console.error('❌ [ADMIN DIRECTORY] Stack:', error.stack);
      throw error;
    }
  }

  async getUserByGoogleId(googleId, adminEmail = 'pravin.luthada@addcomposites.com') {
    try {
      const cacheKey = googleId;
      const cached = this.userCache.get(cacheKey);
      
      if (cached && (Date.now() - cached.timestamp < this.cacheExpiry)) {
        console.log(`📦 [ADMIN DIRECTORY] Cache hit for Google ID: ${googleId}`);
        return cached.data;
      }

      console.log(`🔍 [ADMIN DIRECTORY] Fetching user info for Google ID: ${googleId}`);

      const auth = this.getAuthClient(adminEmail);
      const directory = google.admin({ version: 'directory_v1', auth });

      const response = await directory.users.get({
        userKey: googleId
      });

      const user = response.data;
      
      const userInfo = {
        googleId: user.id,
        email: user.primaryEmail,
        displayName: user.name?.fullName || user.primaryEmail,
        firstName: user.name?.givenName || '',
        lastName: user.name?.familyName || '',
        photoUrl: user.thumbnailPhotoUrl || null,
        isAdmin: user.isAdmin || false,
        suspended: user.suspended || false,
        orgPath: user.orgUnitPath || '/',
        lastLogin: user.lastLoginTime || null
      };

      this.userCache.set(cacheKey, {
        data: userInfo,
        timestamp: Date.now()
      });

      console.log(`✅ [ADMIN DIRECTORY] Found user: ${userInfo.displayName} (${userInfo.email})`);
      return userInfo;
    } catch (error) {
      console.error(`❌ [ADMIN DIRECTORY] Error fetching user ${googleId}:`, error.message);
      
      if (error.code === 404) {
        console.warn(`⚠️ [ADMIN DIRECTORY] User ${googleId} not found in directory`);
      } else if (error.code === 403) {
        console.error('❌ [ADMIN DIRECTORY] Permission denied - check domain-wide delegation setup');
        console.error('❌ [ADMIN DIRECTORY] Full error:', error);
      } else if (error.code === 401) {
        console.error('❌ [ADMIN DIRECTORY] Authentication failed - check service account credentials');
      }
      
      return null;
    }
  }

  async getUserByEmail(email, adminEmail = 'pravin.luthada@addcomposites.com') {
    try {
      console.log(`🔍 [ADMIN DIRECTORY] Fetching user info for email: ${email}`);

      const auth = this.getAuthClient(adminEmail);
      const directory = google.admin({ version: 'directory_v1', auth });

      const response = await directory.users.get({
        userKey: email
      });

      const user = response.data;
      
      const userInfo = {
        googleId: user.id,
        email: user.primaryEmail,
        displayName: user.name?.fullName || user.primaryEmail,
        firstName: user.name?.givenName || '',
        lastName: user.name?.familyName || '',
        photoUrl: user.thumbnailPhotoUrl || null,
        isAdmin: user.isAdmin || false,
        suspended: user.suspended || false,
        orgPath: user.orgUnitPath || '/',
        lastLogin: user.lastLoginTime || null
      };

      console.log(`✅ [ADMIN DIRECTORY] Found user: ${userInfo.displayName} (${userInfo.email})`);
      return userInfo;
    } catch (error) {
      console.error(`❌ [ADMIN DIRECTORY] Error fetching user ${email}:`, error.message);
      console.error('❌ [ADMIN DIRECTORY] Full error:', JSON.stringify(error, null, 2));
      
      if (error.code === 404) {
        console.warn(`⚠️ [ADMIN DIRECTORY] User ${email} not found in directory`);
      } else if (error.code === 403) {
        console.error('❌ [ADMIN DIRECTORY] Permission denied - check domain-wide delegation setup');
      } else if (error.code === 401) {
        console.error('❌ [ADMIN DIRECTORY] Authentication failed - check service account credentials');
      }
      
      return null;
    }
  }

  async listUsers(adminEmail = 'pravin.luthada@addcomposites.com', maxResults = 10) {
    try {
      console.log(`🔍 [ADMIN DIRECTORY] Listing users (max: ${maxResults})`);

      const auth = this.getAuthClient(adminEmail);
      const directory = google.admin({ version: 'directory_v1', auth });

      const response = await directory.users.list({
        customer: 'my_customer',
        maxResults: maxResults,
        orderBy: 'email'
      });

      const users = response.data.users || [];
      console.log(`✅ [ADMIN DIRECTORY] Found ${users.length} users`);
      
      return users.map(user => ({
        googleId: user.id,
        email: user.primaryEmail,
        displayName: user.name?.fullName || user.primaryEmail,
        isAdmin: user.isAdmin || false
      }));
    } catch (error) {
      console.error('❌ [ADMIN DIRECTORY] Error listing users:', error.message);
      console.error('❌ [ADMIN DIRECTORY] Full error:', JSON.stringify(error, null, 2));
      throw error;
    }
  }

  async getUsersByGoogleIds(googleIds, adminEmail = 'pravin.luthada@addcomposites.com') {
    try {
      console.log(`🔍 [ADMIN DIRECTORY] Batch fetching ${googleIds.length} users`);
      
      const results = await Promise.allSettled(
        googleIds.map(id => this.getUserByGoogleId(id, adminEmail))
      );

      const users = new Map();
      results.forEach((result, index) => {
        const googleId = googleIds[index];
        if (result.status === 'fulfilled' && result.value) {
          users.set(googleId, result.value);
        } else {
          users.set(googleId, null);
        }
      });

      const successCount = Array.from(users.values()).filter(u => u !== null).length;
      console.log(`✅ [ADMIN DIRECTORY] Successfully fetched ${successCount}/${googleIds.length} users`);

      return users;
    } catch (error) {
      console.error('❌ [ADMIN DIRECTORY] Error in batch fetch:', error.message);
      return new Map();
    }
  }

  clearCache() {
    this.userCache.clear();
    console.log('🗑️ [ADMIN DIRECTORY] Cache cleared');
  }

  getCacheSize() {
    return this.userCache.size;
  }
}

const adminDirectoryService = new AdminDirectoryService();

module.exports = adminDirectoryService;
