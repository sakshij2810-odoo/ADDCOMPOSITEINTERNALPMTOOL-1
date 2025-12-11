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
    const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = `https://${process.env.REPLIT_DOMAINS || process.env.REPLIT_DEV_DOMAIN}/auth/google/login-callback`;
    
    console.log(`🔐 [USER GOOGLE CHAT] Creating OAuth client:`, {
      hasClientId: !!clientId,
      clientIdLength: clientId?.length || 0,
      hasClientSecret: !!clientSecret,
      redirectUri
    });
    
    const oauth2Client = new google.auth.OAuth2(
      clientId,
      clientSecret,
      redirectUri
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
   * Member info cache to avoid redundant API calls
   * Structure: { 'spaceName|userResourceName': { email, displayName, avatarUrl, fetchedAt } }
   */
  memberCache = new Map();
  
  /**
   * Cache TTL in milliseconds (5 minutes)
   */
  CACHE_TTL = 5 * 60 * 1000;

  /**
   * Get user email and info from Google Chat API membership
   * This is more reliable than People API for getting colleague emails
   * @param {Object} auth - OAuth2 client
   * @param {string} spaceName - Space name (e.g., "spaces/AAAA")
   * @param {string} userResourceName - Google user resource name (e.g., "users/123456789")
   * @returns {Promise<Object|null>} User info {email, displayName, avatarUrl} or null
   */
  async getUserInfoFromMembership(auth, spaceName, userResourceName) {
    const chat = this.getChatClient(auth);
    const cacheKey = `${spaceName}|${userResourceName}`;
    
    // Check cache first
    const cached = this.memberCache.get(cacheKey);
    if (cached && (Date.now() - cached.fetchedAt) < this.CACHE_TTL) {
      console.log(`📦 [USER GOOGLE CHAT] Cache hit for ${userResourceName}`);
      return { email: cached.email, displayName: cached.displayName, avatarUrl: cached.avatarUrl };
    }

    try {
      // CRITICAL: We must use spaces.members.list() to find the actual membership resource
      // We CANNOT construct the membership name ourselves!
      console.log(`🔍 [USER GOOGLE CHAT] Listing members to find ${userResourceName} in ${spaceName}`);

      const response = await chat.spaces.members.list({
        parent: spaceName,
        pageSize: 100
      });

      const memberships = response.data.memberships || [];
      
      // Find the membership where member.name matches the userResourceName
      const membership = memberships.find(m => m.member?.name === userResourceName);
      
      if (!membership || !membership.member) {
        console.warn(`⚠️ [USER GOOGLE CHAT] Member ${userResourceName} not found in space ${spaceName}`);
        
        // Cache negative result
        this.memberCache.set(cacheKey, {
          email: null,
          displayName: 'Unknown',
          avatarUrl: null,
          fetchedAt: Date.now()
        });
        
        return { email: null, displayName: 'Unknown', avatarUrl: null };
      }

      const member = membership.member;
      const email = member.email || null;
      const displayName = member.displayName || member.name || 'Unknown';
      const avatarUrl = member.avatarUrl || null;
      
      // Cache the result
      this.memberCache.set(cacheKey, {
        email,
        displayName,
        avatarUrl,
        fetchedAt: Date.now()
      });
      
      console.log(`✅ [USER GOOGLE CHAT] Found member info for ${userResourceName}:`, { email, displayName });
      
      return { email, displayName, avatarUrl };
    } catch (error) {
      console.error(`❌ [USER GOOGLE CHAT] Error fetching member info for ${userResourceName}:`, error.message);
      
      // Cache negative result to avoid repeated failures
      this.memberCache.set(cacheKey, {
        email: null,
        displayName: 'Unknown',
        avatarUrl: null,
        fetchedAt: Date.now()
      });
      
      return { email: null, displayName: 'Unknown', avatarUrl: null };
    }
  }

  /**
   * Enrich message sender with email address and determine if sender is current user
   * @param {Object} auth - OAuth2 client
   * @param {string} spaceName - Space name
   * @param {Object} message - Google Chat message object
   * @param {string} currentUserEmail - Email of the authenticated user
   * @returns {Promise<Object>} Message with enriched sender info and isSelf flag
   */
  async enrichMessageSenderWithEmail(auth, spaceName, message, currentUserEmail) {
    if (!message.sender || !message.sender.name) {
      return message;
    }

    const memberInfo = await this.getUserInfoFromMembership(auth, spaceName, message.sender.name);
    
    // Determine if this message was sent by the current user
    const isSelf = memberInfo.email 
      ? memberInfo.email.toLowerCase() === currentUserEmail.toLowerCase()
      : false;
    
    return {
      ...message,
      sender: {
        ...message.sender,
        email: memberInfo.email,
        displayName: memberInfo.displayName || message.sender.displayName || 'Unknown',
        avatarUrl: memberInfo.avatarUrl || message.sender.avatarUrl || null
      },
      isSelf: isSelf
    };
  }

  /**
   * Create a new Google Chat Space
   * @param {Object} auth - OAuth2 client
   * @param {string} displayName - Display name for the space
   * @param {string} spaceType - Type of space: 'SPACE' (default) or 'GROUP_CHAT'
   * @returns {Promise<Object>} Created space object
   */
  async createSpace(auth, displayName, spaceType = 'SPACE') {
    const chat = this.getChatClient(auth);

    try {
      console.log(`🚀 [USER GOOGLE CHAT] Creating space: ${displayName}`);

      const response = await chat.spaces.create({
        requestBody: {
          displayName: displayName,
          spaceType: spaceType
        }
      });

      console.log(`✅ [USER GOOGLE CHAT] Space created: ${response.data.name}`);
      return response.data;
    } catch (error) {
      console.error('❌ [USER GOOGLE CHAT] Error creating space:', error.message);
      if (error.message?.includes('insufficient')) {
        throw new Error('Missing permission to create Chat spaces. Please log out and log back in to grant the required permissions.');
      }
      throw error;
    }
  }

  /**
   * Update a Google Chat Space's details (name, description, guidelines)
   * @param {Object} auth - OAuth2 client
   * @param {string} spaceName - Full space name (e.g., "spaces/AAAA")
   * @param {Object} updates - Object containing fields to update
   * @param {string} [updates.displayName] - New display name for the space
   * @param {string} [updates.description] - New description for the space
   * @param {string} [updates.guidelines] - New guidelines for the space
   * @returns {Promise<Object>} Updated space object
   */
  async updateSpace(auth, spaceName, updates = {}) {
    const chat = this.getChatClient(auth);

    try {
      console.log(`📝 [USER GOOGLE CHAT] Updating space: ${spaceName}`, updates);

      const updateMaskFields = [];
      const requestBody = {};

      // Update display name (space name)
      if (updates.displayName !== undefined) {
        requestBody.displayName = updates.displayName;
        updateMaskFields.push('display_name');  // Google API uses snake_case for updateMask
      }

      // Update space details (description and guidelines)
      if (updates.description !== undefined || updates.guidelines !== undefined) {
        requestBody.spaceDetails = {};
        
        if (updates.description !== undefined) {
          requestBody.spaceDetails.description = updates.description || '';
          updateMaskFields.push('space_details.description');
        }
        
        if (updates.guidelines !== undefined) {
          requestBody.spaceDetails.guidelines = updates.guidelines || '';
          updateMaskFields.push('space_details.guidelines');
        }
      }

      if (updateMaskFields.length === 0) {
        console.log('⚠️ [USER GOOGLE CHAT] No fields to update');
        return null;
      }

      console.log(`📝 [USER GOOGLE CHAT] Update mask: ${updateMaskFields.join(',')}`);
      console.log(`📝 [USER GOOGLE CHAT] Request body:`, JSON.stringify(requestBody, null, 2));

      const response = await chat.spaces.patch({
        name: spaceName,
        updateMask: updateMaskFields.join(','),
        requestBody: requestBody
      });

      console.log(`✅ [USER GOOGLE CHAT] Space updated: ${spaceName}`);
      return response.data;
    } catch (error) {
      console.error('❌ [USER GOOGLE CHAT] Error updating space:', error.message);
      console.error('❌ [USER GOOGLE CHAT] Full error:', error.response?.data || error);
      
      // Check if space_details is not updatable - try updating just displayName
      if (error.message?.includes('space_details') && updates.displayName !== undefined) {
        console.log('🔄 [USER GOOGLE CHAT] Retrying with just displayName...');
        try {
          const retryResponse = await chat.spaces.patch({
            name: spaceName,
            updateMask: 'display_name',
            requestBody: { displayName: updates.displayName }
          });
          console.log(`✅ [USER GOOGLE CHAT] Space displayName updated: ${spaceName}`);
          return { ...retryResponse.data, partialUpdate: true, skippedFields: ['description', 'guidelines'] };
        } catch (retryError) {
          console.error('❌ [USER GOOGLE CHAT] Retry also failed:', retryError.message);
        }
      }
      
      if (error.message?.includes('insufficient') || error.message?.includes('PERMISSION_DENIED')) {
        throw new Error('Missing permission to update Chat spaces. You may need space manager permissions.');
      }
      throw error;
    }
  }

  /**
   * Delete a Google Chat Space
   * Note: This requires the chat.delete OAuth scope and user must be a space manager
   * Falls back to service account if user OAuth fails due to scope issues
   * @param {Object} auth - OAuth2 client
   * @param {string} spaceName - Full space name (e.g., "spaces/AAAA")
   * @returns {Promise<Object>} Deletion result
   */
  async deleteSpace(auth, spaceName) {
    const chat = this.getChatClient(auth);

    try {
      console.log(`🗑️ [USER GOOGLE CHAT] Deleting space: ${spaceName}`);

      await chat.spaces.delete({
        name: spaceName
      });

      console.log(`✅ [USER GOOGLE CHAT] Space deleted: ${spaceName}`);
      return { success: true, spaceName };
    } catch (error) {
      console.error('❌ [USER GOOGLE CHAT] Error deleting space:', error.message);
      
      // If scope issue, try with service account as fallback
      if (error.message?.includes('insufficient') || error.message?.includes('scope')) {
        console.log('🔄 [USER GOOGLE CHAT] Trying service account fallback for space deletion...');
        try {
          const googleAuth = require('../utils/google-auth');
          const serviceAuth = googleAuth.getServiceAccountAuth();
          const serviceChatClient = google.chat({ version: 'v1', auth: serviceAuth });
          
          await serviceChatClient.spaces.delete({
            name: spaceName
          });
          
          console.log(`✅ [USER GOOGLE CHAT] Space deleted via service account: ${spaceName}`);
          return { success: true, spaceName, usedServiceAccount: true };
        } catch (serviceError) {
          console.error('❌ [USER GOOGLE CHAT] Service account fallback also failed:', serviceError.message);
          // Continue to throw the original error
        }
      }
      
      if (error.message?.includes('PERMISSION_DENIED')) {
        throw new Error('You do not have permission to delete this space. You may need to be a space manager.');
      }
      if (error.message?.includes('NOT_FOUND')) {
        console.log('⚠️ [USER GOOGLE CHAT] Space not found, may already be deleted');
        return { success: true, spaceName, alreadyDeleted: true };
      }
      throw error;
    }
  }

  /**
   * Add a member to a Google Chat Space by email
   * Note: This requires the chat.memberships OAuth scope
   * @param {Object} auth - OAuth2 client
   * @param {string} spaceName - Full space name (e.g., "spaces/AAAA")
   * @param {string} email - Email of the member to add
   * @returns {Promise<Object>} Created membership object
   */
  async addMemberToSpace(auth, spaceName, email) {
    const chat = this.getChatClient(auth);

    try {
      console.log(`👤 [USER GOOGLE CHAT] Adding member ${email} to space ${spaceName}`);

      const response = await chat.spaces.members.create({
        parent: spaceName,
        requestBody: {
          member: {
            name: `users/${email}`,
            type: 'HUMAN'
          }
        }
      });

      console.log(`✅ [USER GOOGLE CHAT] Member added: ${email}`);
      return response.data;
    } catch (error) {
      console.error(`❌ [USER GOOGLE CHAT] Error adding member ${email}:`, error.message);
      if (error.message?.includes('INVALID_ARGUMENT')) {
        throw new Error(`Unable to add ${email} - user may not have Google Chat enabled or email is invalid`);
      }
      if (error.message?.includes('PERMISSION_DENIED')) {
        throw new Error(`Permission denied adding ${email} - may need admin approval`);
      }
      throw error;
    }
  }

  /**
   * Remove a member from a Google Chat Space by email
   * @param {Object} auth - OAuth2 client
   * @param {string} spaceName - Full space name (e.g., "spaces/AAAA")
   * @param {string} email - Member email to remove
   * @returns {Promise<Object>} Deleted membership object
   */
  async removeMemberFromSpace(auth, spaceName, email) {
    const chat = this.getChatClient(auth);

    try {
      console.log(`👤 [USER GOOGLE CHAT] Removing member ${email} from space ${spaceName}`);

      // List all members with pagination to find the member by email
      let memberName = null;
      let pageToken = null;
      
      do {
        const params = {
          parent: spaceName,
          pageSize: 100
        };
        if (pageToken) {
          params.pageToken = pageToken;
        }
        
        const membersResponse = await chat.spaces.members.list(params);
        const members = membersResponse.data.memberships || [];
        pageToken = membersResponse.data.nextPageToken;

        console.log(`🔍 [USER GOOGLE CHAT] Found ${members.length} memberships in space`);

        // Find the member by checking their email from member details
        for (const member of members) {
          console.log(`🔍 [USER GOOGLE CHAT] Checking membership:`, JSON.stringify({
            name: member.name,
            memberName: member.member?.name,
            memberType: member.member?.type,
            memberDomainId: member.member?.domainId,
            state: member.state
          }));
          
          // Check if member object has email directly
          if (member.member?.email?.toLowerCase() === email.toLowerCase()) {
            memberName = member.name;
            console.log(`✅ [USER GOOGLE CHAT] Matched by direct email`);
            break;
          }
          
          // Check by the user identifier in the member name (sometimes it's the email)
          if (member.member?.name?.includes('users/')) {
            const userIdentifier = member.member.name.split('users/')[1];
            console.log(`🔍 [USER GOOGLE CHAT] User identifier from name: ${userIdentifier}`);
            if (userIdentifier && userIdentifier.toLowerCase() === email.toLowerCase()) {
              memberName = member.name;
              console.log(`✅ [USER GOOGLE CHAT] Matched by user identifier`);
              break;
            }
          }
        }
        
        if (memberName) break;
      } while (pageToken);

      // If not found after checking all pages, the member may already be removed
      if (!memberName) {
        console.log(`⚠️ [USER GOOGLE CHAT] Member ${email} not found in space - may already be removed`);
        return { state: 'NOT_A_MEMBER', email, alreadyRemoved: true };
      }

      // Delete the member
      const response = await chat.spaces.members.delete({
        name: memberName
      });

      console.log(`✅ [USER GOOGLE CHAT] Member removed: ${email}`);
      return response.data;
    } catch (error) {
      console.error(`❌ [USER GOOGLE CHAT] Error removing member ${email}:`, error.message);
      if (error.message?.includes('NOT_FOUND')) {
        console.log(`⚠️ [USER GOOGLE CHAT] Member ${email} not found in space - may already be removed`);
        return { state: 'NOT_A_MEMBER', email, alreadyRemoved: true };
      }
      if (error.message?.includes('PERMISSION_DENIED')) {
        throw new Error(`Permission denied removing ${email} - may need admin approval`);
      }
      throw error;
    }
  }

  /**
   * Add multiple members to a Google Chat Space
   * @param {Object} auth - OAuth2 client
   * @param {string} spaceName - Full space name (e.g., "spaces/AAAA")
   * @param {string[]} emails - List of member emails to add
   * @returns {Promise<Object[]>} Array of results (success/failure for each)
   */
  async addMembersToSpace(auth, spaceName, emails) {
    const results = [];

    for (const email of emails) {
      try {
        const membership = await this.addMemberToSpace(auth, spaceName, email);
        results.push({ email, success: true, membership });
      } catch (error) {
        console.warn(`⚠️ [USER GOOGLE CHAT] Failed to add ${email}: ${error.message}`);
        results.push({ email, success: false, error: error.message });
      }
    }

    return results;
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
