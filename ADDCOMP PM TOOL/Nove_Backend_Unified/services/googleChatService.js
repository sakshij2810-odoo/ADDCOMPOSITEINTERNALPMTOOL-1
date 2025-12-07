const { google } = require('googleapis');

class GoogleChatService {
  constructor() {
    this.chat = null;
    this.auth = null;
    this.initialized = false;
  }

  async initialize() {
    if (this.initialized) {
      return this.chat;
    }

    const rawKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
    let serviceAccountEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;

    if (!rawKey) {
      const error = new Error('Google Chat service account credentials not configured. Please set GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY environment variable.');
      error.code = 'CREDENTIALS_MISSING';
      throw error;
    }

    try {
      let privateKey;
      
      try {
        const keyObj = JSON.parse(rawKey);
        console.log('✅ [GOOGLE CHAT] Parsed service account JSON');
        console.log('📋 [GOOGLE CHAT] JSON keys found:', Object.keys(keyObj));
        serviceAccountEmail = keyObj.client_email;
        privateKey = keyObj.private_key;
        
        // Debug: Check if private key was extracted
        console.log('🔑 [GOOGLE CHAT] Private key found:', !!privateKey);
        console.log('🔑 [GOOGLE CHAT] Private key length:', privateKey ? privateKey.length : 0);
        
        if (!privateKey) {
          throw new Error('No private_key field found in service account JSON');
        }
        
        // Handle escaped newlines if present
        if (privateKey.includes('\\n')) {
          privateKey = privateKey.replace(/\\n/g, '\n');
        }
        
      } catch (parseError) {
        if (parseError.message.includes('JSON')) {
          console.log('⚠️ [GOOGLE CHAT] Key is not JSON, treating as raw PEM key');
          if (!serviceAccountEmail) {
            throw new Error('GOOGLE_SERVICE_ACCOUNT_EMAIL required when using raw private key');
          }
          privateKey = rawKey.replace(/\\n/g, '\n');
        } else {
          throw parseError;
        }
      }

      console.log('📧 [GOOGLE CHAT] Using service account:', serviceAccountEmail);
      console.log('🔑 [GOOGLE CHAT] Private key starts with:', privateKey ? privateKey.substring(0, 40) : 'N/A');

      // Use object syntax (same as adminDirectoryService which works)
      this.auth = new google.auth.JWT({
        email: serviceAccountEmail,
        key: privateKey,
        scopes: ['https://www.googleapis.com/auth/chat.bot']
      });

      await this.auth.authorize();

      this.chat = google.chat({
        version: 'v1',
        auth: this.auth
      });

      this.initialized = true;
      console.log('✅ [GOOGLE CHAT] Service initialized successfully');
      return this.chat;
    } catch (error) {
      console.error('❌ [GOOGLE CHAT] Initialization error:', error.message);
      error.code = error.code || 'AUTH_FAILED';
      throw error;
    }
  }

  isAvailable() {
    return !!process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
  }

  validateSpaceName(spaceName) {
    if (!spaceName || typeof spaceName !== 'string') {
      throw new Error('Invalid space name: must be a non-empty string');
    }

    const pattern = /^spaces\/[A-Za-z0-9_-]+$/;
    const fullName = spaceName.startsWith('spaces/') ? spaceName : `spaces/${spaceName}`;
    
    if (!pattern.test(fullName)) {
      throw new Error('Invalid space name format: must be "spaces/SPACE_ID" or "SPACE_ID"');
    }

    return fullName;
  }

  async listSpaces() {
    await this.initialize();

    try {
      const response = await this.chat.spaces.list({});
      return response.data.spaces || [];
    } catch (error) {
      console.error('❌ [GOOGLE CHAT] Error listing spaces:', error.message);
      throw error;
    }
  }

  async getSpace(spaceName) {
    await this.initialize();
    const validatedName = this.validateSpaceName(spaceName);

    try {
      const response = await this.chat.spaces.get({ name: validatedName });
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE CHAT] Error getting space:', error.message);
      throw error;
    }
  }

  async listMembers(spaceName) {
    await this.initialize();
    const validatedName = this.validateSpaceName(spaceName);

    try {
      const response = await this.chat.spaces.members.list({
        parent: validatedName
      });
      return response.data.memberships || [];
    } catch (error) {
      console.error('❌ [GOOGLE CHAT] Error listing members:', error.message);
      throw error;
    }
  }

  async listMessages(spaceName, pageSize = 50, pageToken = null) {
    await this.initialize();
    const validatedName = this.validateSpaceName(spaceName);

    try {
      const params = {
        parent: validatedName,
        pageSize: pageSize
      };
      if (pageToken) {
        params.pageToken = pageToken;
      }

      const response = await this.chat.spaces.messages.list(params);
      return {
        messages: response.data.messages || [],
        nextPageToken: response.data.nextPageToken
      };
    } catch (error) {
      console.error('❌ [GOOGLE CHAT] Error listing messages:', error.message);
      throw error;
    }
  }

  async sendMessage(spaceName, messageText, threadKey = null) {
    await this.initialize();
    const validatedName = this.validateSpaceName(spaceName);

    try {
      const params = {
        parent: validatedName,
        requestBody: {
          text: messageText
        }
      };

      if (threadKey) {
        params.requestBody.thread = { threadKey };
      }

      const response = await this.chat.spaces.messages.create(params);
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE CHAT] Error sending message:', error.message);
      throw error;
    }
  }

  async sendCardMessage(spaceName, cardJson) {
    await this.initialize();
    const validatedName = this.validateSpaceName(spaceName);

    try {
      const response = await this.chat.spaces.messages.create({
        parent: validatedName,
        requestBody: {
          cardsV2: cardJson
        }
      });
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE CHAT] Error sending card message:', error.message);
      throw error;
    }
  }

  async updateMessage(messageName, newText) {
    await this.initialize();

    try {
      const response = await this.chat.spaces.messages.update({
        name: messageName,
        updateMask: 'text',
        requestBody: {
          text: newText
        }
      });
      return response.data;
    } catch (error) {
      console.error('❌ [GOOGLE CHAT] Error updating message:', error.message);
      throw error;
    }
  }

  async deleteMessage(messageName) {
    await this.initialize();

    try {
      await this.chat.spaces.messages.delete({ name: messageName });
      return { success: true };
    } catch (error) {
      console.error('❌ [GOOGLE CHAT] Error deleting message:', error.message);
      throw error;
    }
  }

  extractSpaceId(spaceName) {
    if (!spaceName) return null;
    const match = spaceName.match(/spaces\/([^\/]+)/);
    return match ? match[1] : spaceName;
  }

  extractUserId(userName) {
    if (!userName) return null;
    const match = userName.match(/users\/([^\/]+)/);
    return match ? match[1] : userName;
  }
}

const googleChatService = new GoogleChatService();

module.exports = googleChatService;
