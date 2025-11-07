const { google } = require('googleapis');

/**
 * User-level Google Chat Service
 * Handles Google Chat operations on behalf of individual users using their OAuth tokens
 * Different from googleChatService.js which uses Service Account (bot) authentication
 */
class UserGoogleChatService {
  /**
   * Create OAuth2 client with user tokens
   * @param {string} accessToken - User's Google OAuth access token
   * @param {string} refreshToken - User's Google OAuth refresh token
   * @param {Date} tokenExpiry - Token expiration date
   * @param {string} userUuid - User UUID for token persistence
   * @param {Function} onTokenRefresh - Callback to persist refreshed tokens
   */
  createUserClient(accessToken, refreshToken, tokenExpiry, userUuid = null, onTokenRefresh = null) {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      `${process.env.REPLIT_DOMAINS}/auth/google/login-callback`
    );

    oauth2Client.setCredentials({
      access_token: accessToken,
      refresh_token: refreshToken,
      expiry_date: tokenExpiry ? new Date(tokenExpiry).getTime() : null
    });

    // Auto-refresh tokens and persist to database
    oauth2Client.on('tokens', async (tokens) => {
      console.log('🔄 [USER GOOGLE CHAT] Tokens refreshed');
      
      if (onTokenRefresh && userUuid) {
        try {
          await onTokenRefresh(userUuid, tokens);
          console.log(`✅ [USER GOOGLE CHAT] Tokens persisted for user ${userUuid}`);
        } catch (error) {
          console.error(`❌ [USER GOOGLE CHAT] Failed to persist tokens for user ${userUuid}:`, error.message);
        }
      }
      
      if (tokens.refresh_token) {
        console.log('✅ [USER GOOGLE CHAT] New refresh token received');
      }
    });

    return oauth2Client;
  }

  /**
   * Helper to persist refreshed tokens to database
   */
  async persistTokens(pool, userUuid, tokens) {
    const { access_token, refresh_token, expiry_date } = tokens;
    
    const updates = ['google_access_token = $1'];
    const params = [access_token];
    let paramIndex = 2;

    if (refresh_token) {
      updates.push(`google_refresh_token = $${paramIndex}`);
      params.push(refresh_token);
      paramIndex++;
    }

    if (expiry_date) {
      updates.push(`google_token_expiry = $${paramIndex}`);
      params.push(new Date(expiry_date));
      paramIndex++;
    }

    params.push(userUuid);

    await pool.query(
      `UPDATE users SET ${updates.join(', ')} WHERE user_uuid = $${paramIndex}`,
      params
    );
  }

  /**
   * Get Google Chat API client for user
   */
  getChatClient(auth) {
    return google.chat({
      version: 'v1',
      auth: auth
    });
  }

  /**
   * Get Google People API client for user
   */
  getPeopleClient(auth) {
    return google.people({
      version: 'v1',
      auth: auth
    });
  }

  /**
   * Get user email from Google People API
   * @param {Object} auth - OAuth2 client
   * @param {string} userResourceName - Google user resource name (e.g., "users/123456789")
   * @returns {Promise<string|null>} User's email address or null if not found
   */
  async getUserEmail(auth, userResourceName) {
    const people = this.getPeopleClient(auth);

    try {
      // Convert Google Chat format "users/123" to People API format "people/123"
      const peopleResourceName = userResourceName.replace(/^users\//, 'people/');
      
      console.log(`🔍 [USER GOOGLE CHAT] Fetching email for: ${userResourceName} → ${peopleResourceName}`);

      const response = await people.people.get({
        resourceName: peopleResourceName,
        personFields: 'emailAddresses,names'
      });

      const emailAddresses = response.data.emailAddresses || [];
      const primaryEmail = emailAddresses.find(email => email.metadata?.primary);
      const email = primaryEmail?.value || emailAddresses[0]?.value || null;
      
      console.log(`✅ [USER GOOGLE CHAT] Found email for ${peopleResourceName}: ${email}`);
      
      return email;
    } catch (error) {
      console.error(`❌ [USER GOOGLE CHAT] Error fetching email for ${userResourceName}:`, error.message);
      return null;
    }
  }

  /**
   * Enrich message sender with email address
   * @param {Object} auth - OAuth2 client
   * @param {Object} message - Google Chat message object
   * @returns {Promise<Object>} Message with enriched sender info
   */
  async enrichMessageSenderWithEmail(auth, message) {
    if (!message.sender || !message.sender.name) {
      return message;
    }

    const email = await this.getUserEmail(auth, message.sender.name);
    
    return {
      ...message,
      sender: {
        ...message.sender,
        email: email
      }
    };
  }

  /**
   * List user's Google Chat spaces (DMs and group conversations)
   * @param {Object} auth - OAuth2 client
   * @param {number} pageSize - Number of spaces to return
   * @param {string} pageToken - Token for pagination
   */
  async listUserSpaces(auth, pageSize = 100, pageToken = null) {
    const chat = this.getChatClient(auth);

    try {
      const params = {
        pageSize: pageSize,
        filter: 'spaceType = "SPACE" OR spaceType = "DIRECT_MESSAGE" OR spaceType = "GROUP_CHAT"'
      };

      if (pageToken) {
        params.pageToken = pageToken;
      }

      const response = await chat.spaces.list(params);
      
      console.log(`✅ [USER GOOGLE CHAT] Retrieved ${response.data.spaces?.length || 0} spaces`);
      
      return {
        spaces: response.data.spaces || [],
        nextPageToken: response.data.nextPageToken
      };
    } catch (error) {
      console.error('❌ [USER GOOGLE CHAT] Error listing spaces:', error.message);
      throw error;
    }
  }

  /**
   * Get details of a specific space
   */
  async getSpace(auth, spaceName) {
    const chat = this.getChatClient(auth);

    try {
      const response = await chat.spaces.get({ name: spaceName });
      return response.data;
    } catch (error) {
      console.error('❌ [USER GOOGLE CHAT] Error getting space:', error.message);
      throw error;
    }
  }

  /**
   * List members of a space
   */
  async listMembers(auth, spaceName) {
    const chat = this.getChatClient(auth);

    try {
      const response = await chat.spaces.members.list({
        parent: spaceName,
        pageSize: 100
      });
      
      return response.data.memberships || [];
    } catch (error) {
      console.error('❌ [USER GOOGLE CHAT] Error listing members:', error.message);
      throw error;
    }
  }

  /**
   * List messages in a space
   */
  async listMessages(auth, spaceName, pageSize = 50, pageToken = null, orderBy = null) {
    const chat = this.getChatClient(auth);

    try {
      const params = {
        parent: spaceName,
        pageSize: pageSize,
        // CRITICAL: Without showDeleted=false, API returns empty text fields
        showDeleted: false
      };

      if (pageToken) {
        params.pageToken = pageToken;
      }

      if (orderBy) {
        params.orderBy = orderBy;
      }

      const response = await chat.spaces.messages.list(params);
      
      console.log(`📥 [USER GOOGLE CHAT] First message sample:`, JSON.stringify(response.data.messages?.[0], null, 2));
      
      return {
        messages: response.data.messages || [],
        nextPageToken: response.data.nextPageToken
      };
    } catch (error) {
      console.error('❌ [USER GOOGLE CHAT] Error listing messages:', error.message);
      throw error;
    }
  }

  /**
   * Send a message to a space
   */
  async sendMessage(auth, spaceName, messageText, threadKey = null) {
    const chat = this.getChatClient(auth);

    try {
      const params = {
        parent: spaceName,
        requestBody: {
          text: messageText
        }
      };

      if (threadKey) {
        params.requestBody.thread = { threadKey };
        params.messageReplyOption = 'REPLY_MESSAGE_FALLBACK_TO_NEW_THREAD';
      }

      const response = await chat.spaces.messages.create(params);
      console.log(`✅ [USER GOOGLE CHAT] Message sent to ${spaceName}`);
      
      return response.data;
    } catch (error) {
      console.error('❌ [USER GOOGLE CHAT] Error sending message:', error.message);
      throw error;
    }
  }

  /**
   * Get a specific message
   */
  async getMessage(auth, messageName) {
    const chat = this.getChatClient(auth);

    try {
      const response = await chat.spaces.messages.get({ name: messageName });
      return response.data;
    } catch (error) {
      console.error('❌ [USER GOOGLE CHAT] Error getting message:', error.message);
      throw error;
    }
  }

  /**
   * Extract participant UUIDs from a DM space name
   * Format: spaces/{space_id} - we need to look up users by Google user ID
   */
  extractSpaceMetadata(space) {
    const metadata = {
      space_id: null,
      space_name: space.displayName || space.name,
      space_type: space.spaceType,
      is_dm: space.spaceType === 'DIRECT_MESSAGE',
      is_group: space.spaceType === 'GROUP_CHAT',
      is_space: space.spaceType === 'SPACE'
    };

    if (space.name) {
      const match = space.name.match(/spaces\/([^\/]+)/);
      if (match) {
        metadata.space_id = match[1];
      }
    }

    return metadata;
  }

  /**
   * Format Google Chat message for NOVE conversation format
   */
  formatMessageForNove(message, conversationUuid) {
    return {
      conversation_uuid: conversationUuid,
      sender_uuid: null, // Will be resolved from google_user_id
      receiver_uuid: null, // Will be resolved from space participants
      message: message.text?.text || '',
      attachment: message.attachment ? JSON.stringify(message.attachment) : null,
      is_read: false,
      status: 'ACTIVE',
      google_message_id: message.name,
      create_ts: message.createTime || new Date().toISOString(),
      sender_type: 'EMPLOYEE',
      receiver_type: 'EMPLOYEE'
    };
  }
}

module.exports = new UserGoogleChatService();
