const express = require('express');
const { getPool } = require('../../config/pgPool');
const userGoogleChatService = require('../../services/userGoogleChatService');
const adminDirectoryService = require('../../services/adminDirectoryService');
const { createApiResponse, createApiError } = require('../../utils/apiResponse');
const { authenticateToken, authorizeUser } = require('../../middleware/auth');

const router = express.Router();

// Import test routes
const testAdminSDKRouter = require('./test-admin-sdk');

// Test endpoint (no auth required for testing)
router.use(testAdminSDKRouter);

// Apply authentication and authorization middleware to all routes
router.use(authenticateToken);
router.use(authorizeUser);

/**
 * Get user's Google Chat spaces (DMs and conversations)
 * Requires user to be authenticated and have Google OAuth tokens
 */
router.get('/my-spaces', async (req, res) => {
  try {
    const { user_uuid } = req.query;

    if (!user_uuid) {
      return res.status(400).json(
        createApiResponse(false, null, createApiError('MISSING_PARAMS', 'user_uuid is required'))
      );
    }

    console.log(`📋 [USER GOOGLE CHAT] Fetching spaces for user: ${user_uuid}`);

    const pool = getPool();

    // Get user's Google OAuth tokens
    const userResult = await pool.query(
      `SELECT user_uuid, email, google_access_token, google_refresh_token, 
              google_token_expiry, google_user_id
       FROM users 
       WHERE user_uuid = $1 AND status = 'ACTIVE'`,
      [user_uuid]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json(
        createApiResponse(false, null, createApiError('USER_NOT_FOUND', 'User not found'))
      );
    }

    const user = userResult.rows[0];

    if (!user.google_access_token) {
      return res.status(400).json(
        createApiResponse(false, null, createApiError('NO_GOOGLE_AUTH', 'User has not connected Google account'))
      );
    }

    // Create OAuth client with user tokens and token persistence
    const auth = userGoogleChatService.createUserClient(
      user.google_access_token,
      user.google_refresh_token,
      user.google_token_expiry,
      user_uuid,
      async (uuid, tokens) => await userGoogleChatService.persistTokens(pool, uuid, tokens)
    );

    // Fetch user's spaces
    const { spaces, nextPageToken } = await userGoogleChatService.listUserSpaces(auth, 100);

    console.log(`✅ [USER GOOGLE CHAT] Retrieved ${spaces.length} spaces for user ${user_uuid}`);

    // Enrich DM spaces with partner information
    const enrichedSpaces = await Promise.all(
      spaces.map(async (space) => {
        const metadata = userGoogleChatService.extractSpaceMetadata(space);
        const baseData = {
          space_id: metadata.space_id,
          space_name: space.name,
          display_name: space.displayName,
          space_type: space.spaceType,
          space_threading_state: space.spaceThreadingState,
          create_time: space.createTime,
          admin_installed: space.adminInstalled,
          is_dm: space.spaceType === 'DIRECT_MESSAGE',
          is_group: space.spaceType === 'GROUP_CHAT',
          metadata: metadata,
          dm_partner: null
        };

        // For DMs, fetch members to get the partner's name
        if (space.spaceType === 'DIRECT_MESSAGE') {
          try {
            const members = await userGoogleChatService.listMembers(auth, space.name);
            
            // Find the member who is NOT the authenticated user
            const partner = members.find(member => {
              if (member.member?.type === 'HUMAN' && member.member?.name) {
                const memberGoogleId = member.member.name.split('/').pop();
                return memberGoogleId !== user.google_user_id;
              }
              return false;
            });

            if (partner && partner.member) {
              const partnerGoogleId = partner.member.name.split('/').pop();
              
              // Try to get real user info from Admin SDK
              let partnerName = partner.member.displayName || 'Direct Message';
              let partnerEmail = null;
              
              // Fetch complete user info from Admin SDK (includes Google profile picture)
              let partnerGooglePhoto = null;
              try {
                // IMPORTANT: Always use Super Admin email for domain-wide delegation
                const adminUserInfo = await adminDirectoryService.getUserByGoogleId(partnerGoogleId, 'pravin.luthada@addcomposites.com');
                if (adminUserInfo) {
                  partnerName = adminUserInfo.displayName;
                  partnerEmail = adminUserInfo.email;
                  partnerGooglePhoto = adminUserInfo.photoUrl; // Google Workspace profile picture
                  console.log(`✅ [USER GOOGLE CHAT] Got Google photo for ${partnerEmail}: ${partnerGooglePhoto ? 'Yes' : 'No'}`);
                }
              } catch (adminError) {
                console.warn(`⚠️ [USER GOOGLE CHAT] Admin SDK lookup failed for ${partnerGoogleId}:`, adminError.message);
              }
              
              // Look up partner's NOVE user data using email
              let partnerUserUuid = null;
              let partnerNoveData = null;
              if (partnerEmail) {
                try {
                  const partnerResult = await pool.query(
                    `SELECT user_uuid, full_name, photo, job_title, role_value, department 
                     FROM users 
                     WHERE email = $1 AND status = $2`,
                    [partnerEmail, 'ACTIVE']
                  );
                  if (partnerResult.rows.length > 0) {
                    partnerNoveData = partnerResult.rows[0];
                    partnerUserUuid = partnerNoveData.user_uuid;
                    console.log(`✅ [USER GOOGLE CHAT] Found NOVE user for ${partnerEmail}: ${partnerNoveData.full_name}`);
                  }
                } catch (dbError) {
                  console.warn(`⚠️ [USER GOOGLE CHAT] Failed to lookup NOVE user for ${partnerEmail}:`, dbError.message);
                }
              }
              
              baseData.dm_partner = {
                name: partnerName,
                email: partnerEmail || partner.member.name,
                google_user_id: partnerGoogleId,
                avatar_url: partnerGooglePhoto || partner.member.avatarUrl || null, // Prefer Google Workspace photo
                user_uuid: partnerUserUuid,
                // NOVE user enrichment
                nove_photo: partnerNoveData?.photo || null,
                job_title: partnerNoveData?.job_title || null,
                role_value: partnerNoveData?.role_value || null,
                department: partnerNoveData?.department || null
              };
              
              // Use partner's name as display_name for DMs
              baseData.display_name = partnerName;
            }
          } catch (memberError) {
            console.warn(`⚠️ [USER GOOGLE CHAT] Could not fetch members for DM ${space.name}:`, memberError.message);
          }
        }

        return baseData;
      })
    );

    res.json(
      createApiResponse(true, {
        spaces: enrichedSpaces,
        nextPageToken,
        totalSpaces: enrichedSpaces.length
      })
    );
  } catch (error) {
    console.error('❌ [USER GOOGLE CHAT] Error fetching spaces:', error);
    res.status(500).json(
      createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
    );
  }
});

/**
 * Get members of a specific Google Chat space
 */
router.get('/space/:spaceName/members', async (req, res) => {
  try {
    const { spaceName } = req.params;
    const { user_uuid } = req.query;

    if (!user_uuid) {
      return res.status(400).json(
        createApiResponse(false, null, createApiError('MISSING_PARAMS', 'user_uuid is required'))
      );
    }

    console.log(`📋 [USER GOOGLE CHAT] Fetching members for space: ${spaceName}`);

    const pool = getPool();

    // Get user's Google OAuth tokens
    const userResult = await pool.query(
      `SELECT google_access_token, google_refresh_token, google_token_expiry
       FROM users 
       WHERE user_uuid = $1 AND status = 'ACTIVE'`,
      [user_uuid]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].google_access_token) {
      return res.status(400).json(
        createApiResponse(false, null, createApiError('NO_GOOGLE_AUTH', 'User has not connected Google account'))
      );
    }

    const user = userResult.rows[0];
    const auth = userGoogleChatService.createUserClient(
      user.google_access_token,
      user.google_refresh_token,
      user.google_token_expiry,
      user_uuid,
      async (uuid, tokens) => await userGoogleChatService.persistTokens(pool, uuid, tokens)
    );

    // Fetch space members
    const members = await userGoogleChatService.listMembers(auth, spaceName);

    console.log(`✅ [USER GOOGLE CHAT] Retrieved ${members.length} members`);

    res.json(
      createApiResponse(true, {
        members: members.map(member => ({
          name: member.name,
          state: member.state,
          role: member.role,
          create_time: member.createTime,
          member: member.member
        })),
        totalMembers: members.length
      })
    );
  } catch (error) {
    console.error('❌ [USER GOOGLE CHAT] Error fetching members:', error);
    res.status(500).json(
      createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
    );
  }
});

/**
 * Get messages from a Google Chat space
 */
router.get('/space/:spaceName/messages', async (req, res) => {
  try {
    const { spaceName } = req.params;
    const { user_uuid, page_size = 50, page_token } = req.query;

    if (!user_uuid) {
      return res.status(400).json(
        createApiResponse(false, null, createApiError('MISSING_PARAMS', 'user_uuid is required'))
      );
    }

    console.log(`📋 [USER GOOGLE CHAT] Fetching messages for space: ${spaceName}`);

    const pool = getPool();
    const userResult = await pool.query(
      `SELECT google_access_token, google_refresh_token, google_token_expiry, email, google_user_id
       FROM users 
       WHERE user_uuid = $1 AND status = 'ACTIVE'`,
      [user_uuid]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].google_access_token) {
      return res.status(400).json(
        createApiResponse(false, null, createApiError('NO_GOOGLE_AUTH', 'User has not connected Google account'))
      );
    }

    const user = userResult.rows[0];
    const currentUserEmail = user.email; // Current logged-in user's email for comparison
    const currentUserGoogleId = user.google_user_id; // Current user's Google ID for isSelf determination
    
    console.log(`📋 [USER GOOGLE CHAT] Current user context:`, { 
      email: currentUserEmail, 
      googleId: currentUserGoogleId 
    });
    
    const auth = userGoogleChatService.createUserClient(
      user.google_access_token,
      user.google_refresh_token,
      user.google_token_expiry,
      user_uuid,
      async (uuid, tokens) => await userGoogleChatService.persistTokens(pool, uuid, tokens)
    );

    // Fetch messages in reverse chronological order (newest first)
    const { messages, nextPageToken } = await userGoogleChatService.listMessages(
      auth,
      spaceName,
      parseInt(page_size),
      page_token,
      'createTime desc' // Get newest messages first
    );

    console.log(`✅ [USER GOOGLE CHAT] Retrieved ${messages.length} messages`);

    // Extract unique sender Google IDs from messages
    const uniqueSenderIds = new Set();
    messages.forEach(msg => {
      if (msg.sender?.name) {
        const googleId = msg.sender.name.split('/').pop();
        if (googleId) {
          uniqueSenderIds.add(googleId);
        }
      }
    });

    console.log(`🔍 [USER GOOGLE CHAT] Fetching user info via Admin SDK for ${uniqueSenderIds.size} unique senders`);
    
    // Use Admin SDK to fetch user information by Google ID
    // IMPORTANT: Always use Super Admin email for domain-wide delegation
    const senderInfoMap = await adminDirectoryService.getUsersByGoogleIds(
      Array.from(uniqueSenderIds),
      'pravin.luthada@addcomposites.com' // Super Admin for domain-wide delegation
    );

    const emailFetchCount = Array.from(senderInfoMap.values()).filter(info => info !== null && info.email).length;
    console.log(`✅ [ADMIN SDK] Successfully fetched ${emailFetchCount}/${uniqueSenderIds.size} users with email addresses`);

    res.json(
      createApiResponse(true, {
        messages: messages.map(msg => {
          // Extract Google user ID from sender's resource name (e.g., "users/111338576220444689263")
          const senderGoogleId = msg.sender?.name ? msg.sender.name.split('/').pop() : null;
          
          // Get user info from Admin SDK (fetched via domain-wide delegation)
          const adminUserInfo = senderGoogleId ? senderInfoMap.get(senderGoogleId) : null;
          
          // Determine if this message was sent by the current user
          // Use Google ID matching as the primary method (most reliable)
          const isSelf = senderGoogleId && currentUserGoogleId
            ? senderGoogleId === currentUserGoogleId
            : false;
          
          // Log sender info for debugging
          if (adminUserInfo) {
            console.log(`📨 [MESSAGE] Sender: ${adminUserInfo.displayName} (${adminUserInfo.email}), isSelf: ${isSelf}`);
          } else {
            console.log(`📨 [MESSAGE] Sender: ${msg.sender?.name}, isSelf: ${isSelf}, Google ID: ${senderGoogleId}`);
          }
          
          return {
            name: msg.name,
            sender: {
              name: msg.sender?.name || '',
              displayName: adminUserInfo?.displayName || msg.sender?.displayName || `User ${senderGoogleId}`,
              email: adminUserInfo?.email || null,
              type: msg.sender?.type || 'HUMAN',
              avatarUrl: adminUserInfo?.photoUrl || msg.sender?.avatarUrl || null
            },
            sender_name: adminUserInfo?.displayName || msg.sender?.displayName || `User ${senderGoogleId}`,
            sender_email: adminUserInfo?.email || null,
            create_time: msg.createTime,
            // CRITICAL: Use formattedText or argumentText instead of text.text
            // Google Chat API often returns empty text field in list operations
            text: msg.formattedText || msg.argumentText || msg.text?.text || '',
            thread: msg.thread,
            attachment: msg.attachment,
            matched_url: msg.matchedUrl,
            isSelf: isSelf // Flag indicating if message is from current user
          };
        }),
        nextPageToken,
        totalMessages: messages.length
      })
    );
  } catch (error) {
    console.error('❌ [USER GOOGLE CHAT] Error fetching messages:', error);
    res.status(500).json(
      createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
    );
  }
});

/**
 * Send a message to a Google Chat space
 */
router.post('/space/:spaceName/send-message', async (req, res) => {
  try {
    const { spaceName } = req.params;
    const { user_uuid, message_text, thread_key } = req.body;

    if (!user_uuid || !message_text) {
      return res.status(400).json(
        createApiResponse(false, null, createApiError('MISSING_PARAMS', 'user_uuid and message_text are required'))
      );
    }

    console.log(`📨 [USER GOOGLE CHAT] Sending message to space: ${spaceName}`);

    const pool = getPool();
    const userResult = await pool.query(
      `SELECT google_access_token, google_refresh_token, google_token_expiry
       FROM users 
       WHERE user_uuid = $1 AND status = 'ACTIVE'`,
      [user_uuid]
    );

    if (userResult.rows.length === 0 || !userResult.rows[0].google_access_token) {
      return res.status(400).json(
        createApiResponse(false, null, createApiError('NO_GOOGLE_AUTH', 'User has not connected Google account'))
      );
    }

    const user = userResult.rows[0];
    const auth = userGoogleChatService.createUserClient(
      user.google_access_token,
      user.google_refresh_token,
      user.google_token_expiry,
      user_uuid,
      async (uuid, tokens) => await userGoogleChatService.persistTokens(pool, uuid, tokens)
    );

    // Send message
    const sentMessage = await userGoogleChatService.sendMessage(
      auth,
      spaceName,
      message_text,
      thread_key
    );

    console.log(`✅ [USER GOOGLE CHAT] Message sent successfully`);

    res.json(
      createApiResponse(true, {
        message: {
          name: sentMessage.name,
          sender: sentMessage.sender,
          create_time: sentMessage.createTime,
          text: sentMessage.text?.text || ''
        }
      })
    );
  } catch (error) {
    console.error('❌ [USER GOOGLE CHAT] Error sending message:', error);
    res.status(500).json(
      createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
    );
  }
});

/**
 * Sync user's Google Chat spaces to NOVE conversations
 * This creates conversation records for all Google Chat DMs and groups
 */
router.post('/sync-to-conversations', async (req, res) => {
  try {
    const { user_uuid } = req.body;

    if (!user_uuid) {
      return res.status(400).json(
        createApiResponse(false, null, createApiError('MISSING_PARAMS', 'user_uuid is required'))
      );
    }

    console.log(`🔄 [USER GOOGLE CHAT] Syncing Google Chat spaces for user: ${user_uuid}`);

    const pool = getPool();

    // Get user's Google OAuth tokens
    const userResult = await pool.query(
      `SELECT user_uuid, email, google_access_token, google_refresh_token, 
              google_token_expiry, google_user_id, full_name
       FROM users 
       WHERE user_uuid = $1 AND status = 'ACTIVE'`,
      [user_uuid]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json(
        createApiResponse(false, null, createApiError('USER_NOT_FOUND', 'User not found'))
      );
    }

    const user = userResult.rows[0];

    if (!user.google_access_token) {
      return res.status(400).json(
        createApiResponse(false, null, createApiError('NO_GOOGLE_AUTH', 'User has not connected Google account'))
      );
    }

    const auth = userGoogleChatService.createUserClient(
      user.google_access_token,
      user.google_refresh_token,
      user.google_token_expiry,
      user_uuid,
      async (uuid, tokens) => await userGoogleChatService.persistTokens(pool, uuid, tokens)
    );

    // Fetch user's spaces
    const { spaces } = await userGoogleChatService.listUserSpaces(auth, 100);

    let syncedCount = 0;
    let errors = [];

    for (const space of spaces) {
      try {
        const metadata = userGoogleChatService.extractSpaceMetadata(space);
        const conversationName = space.displayName || `Google Chat ${metadata.space_type}`;
        const conversationUuid = `gchat_${metadata.space_id}`;

        // Check if conversation already exists
        const existingConv = await pool.query(
          `SELECT conversation_uuid FROM conversations WHERE conversation_uuid = $1`,
          [conversationUuid]
        );

        if (existingConv.rows.length === 0) {
          // Create new conversation
          await pool.query(
            `INSERT INTO conversations (conversation_uuid, conversation_name, status, create_ts, update_ts)
             VALUES ($1, $2, $3, NOW(), NOW())
             ON CONFLICT (conversation_uuid) DO NOTHING`,
            [conversationUuid, conversationName, 'ACTIVE']
          );

          // Add user as participant
          await pool.query(
            `INSERT INTO conversation_participants (conversation_uuid, participant_uuid, joined_at)
             VALUES ($1, $2, NOW())
             ON CONFLICT (conversation_uuid, participant_uuid) DO NOTHING`,
            [conversationUuid, user_uuid]
          );

          // Fetch members and add them as participants
          if (metadata.is_dm || metadata.is_group) {
            try {
              const members = await userGoogleChatService.listMembers(auth, space.name);
              
              for (const member of members) {
                if (member.member?.type === 'HUMAN' && member.member?.name) {
                  // Try to find user by Google user ID
                  const googleUserId = member.member.name.split('/').pop();
                  const memberResult = await pool.query(
                    `SELECT user_uuid FROM users WHERE google_user_id = $1 OR google_email = $2`,
                    [googleUserId, member.member.name]
                  );

                  if (memberResult.rows.length > 0) {
                    const memberUuid = memberResult.rows[0].user_uuid;
                    await pool.query(
                      `INSERT INTO conversation_participants (conversation_uuid, participant_uuid, joined_at)
                       VALUES ($1, $2, NOW())
                       ON CONFLICT (conversation_uuid, participant_uuid) DO NOTHING`,
                      [conversationUuid, memberUuid]
                    );
                  }
                }
              }
            } catch (memberError) {
              console.warn(`⚠️ Could not fetch members for ${space.name}:`, memberError.message);
            }
          }

          syncedCount++;
        }
      } catch (spaceError) {
        console.error(`❌ Error syncing space ${space.name}:`, spaceError.message);
        errors.push({
          space: space.name,
          error: spaceError.message
        });
      }
    }

    console.log(`✅ [USER GOOGLE CHAT] Synced ${syncedCount} spaces to conversations`);

    res.json(
      createApiResponse(true, {
        totalSpaces: spaces.length,
        syncedCount,
        errors: errors.length > 0 ? errors : null,
        message: `Successfully synced ${syncedCount} Google Chat spaces to NOVE conversations`
      })
    );
  } catch (error) {
    console.error('❌ [USER GOOGLE CHAT] Error syncing spaces:', error);
    res.status(500).json(
      createApiResponse(false, null, createApiError('INTERNAL_ERROR', error.message))
    );
  }
});

module.exports = router;
