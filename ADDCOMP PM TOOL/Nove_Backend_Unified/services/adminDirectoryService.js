const { google } = require('googleapis');
const config = require('../config/environment');

class AdminDirectoryService {
  constructor() {
    this.userCache = new Map();
    this.cacheExpiry = 60 * 60 * 1000; // 1 hour cache
  }

  getAuthClient(adminEmail = 'sakshi.jadhav@addcomposites.com') {
    try {
      if (!config.google.serviceAccountEmail || !config.google.serviceAccountPrivateKey) {
        throw new Error('Service account credentials not configured');
      }

      const privateKey = config.google.serviceAccountPrivateKey.replace(/\\n/g, '\n');

      const auth = new google.auth.JWT({
        email: config.google.serviceAccountEmail,
        key: privateKey,
        scopes: [
          'https://www.googleapis.com/auth/admin.directory.user.readonly',
          'https://www.googleapis.com/auth/chat.spaces',
          'https://www.googleapis.com/auth/chat.messages'
        ],
        subject: adminEmail
      });

      return auth;
    } catch (error) {
      console.error('❌ [ADMIN DIRECTORY] Error creating auth client:', error.message);
      throw error;
    }
  }

  async getUserByGoogleId(googleId, adminEmail = 'sakshi.jadhav@addcomposites.com') {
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
      } else if (error.code === 401) {
        console.error('❌ [ADMIN DIRECTORY] Authentication failed - check service account credentials');
      }
      
      return null;
    }
  }

  async getUsersByGoogleIds(googleIds, adminEmail = 'sakshi.jadhav@addcomposites.com') {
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
