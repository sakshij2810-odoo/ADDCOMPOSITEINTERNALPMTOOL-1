const express = require("express");
const { createApiResponse, createApiError } = require("../../utils/apiResponse");
const { getPool } = require("../../config/pgPool");
const userGoogleChatService = require("../../services/userGoogleChatService");

const router = express.Router();

router.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Conversations service is running",
    timestamp: new Date().toISOString(),
  });
});

router.get("/get-conversation", async (req, res) => {
  try {
    const { user_uuid, status = 'ACTIVE' } = req.query;
    console.log("📋 [CONVERSATION] Get conversations request received");
    console.log("📋 [CONVERSATION] Query params:", req.query);

    const pool = getPool();

    let query = `
      SELECT
        c.conversation_uuid,
        c.conversation_name,
        c.status,
        c.create_ts,
        c.update_ts,
        (
          SELECT json_agg(
            json_build_object(
              'participant_uuid', cp.participant_uuid,
              'joined_at', cp.joined_at
            )
          )
          FROM conversation_participants cp
          WHERE cp.conversation_uuid = c.conversation_uuid
        ) as participants,
        (
          SELECT json_build_object(
            'messages_uuid', cm.messages_uuid,
            'sender_uuid', cm.sender_uuid,
            'receiver_uuid', cm.receiver_uuid,
            'message', cm.message,
            'attachment', cm.attachment,
            'create_ts', cm.create_ts
          )
          FROM conversation_messages cm
          WHERE cm.conversation_uuid = c.conversation_uuid
          ORDER BY cm.create_ts DESC
          LIMIT 1
        ) as last_message
      FROM conversations c
      WHERE 1=1
    `;

    const params = [];
    let paramIndex = 1;

    if (status) {
      query += ` AND c.status = $${paramIndex}`;
      params.push(status);
      paramIndex++;
    }

    if (user_uuid) {
      query += ` AND EXISTS (
        SELECT 1 FROM conversation_participants cp
        WHERE cp.conversation_uuid = c.conversation_uuid
        AND cp.participant_uuid = $${paramIndex}
      )`;
      params.push(user_uuid);
    }

    query += ` ORDER BY c.update_ts DESC`;

    const result = await pool.query(query, params);

    console.log(`✅ [CONVERSATION] Found ${result.rows.length} conversations`);
    res.json(createApiResponse(true, result.rows));
  } catch (error) {
    console.error("❌ [CONVERSATION] Error getting conversations:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", error.message));
  }
});

router.get("/get-messages", async (req, res) => {
  try {
    const { conversation_uuid, pageNo = 1, itemPerPage = 100, status = 'ACTIVE' } = req.query;

    console.log("📋 [CONVERSATION] Get messages request received");
    console.log("📋 [CONVERSATION] Conversation UUID:", conversation_uuid);

    if (!conversation_uuid) {
      return res.status(400).json(createApiError("BAD_REQUEST", "conversation_uuid is required"));
    }

    const pool = getPool();
    const offset = (parseInt(pageNo) - 1) * parseInt(itemPerPage);

    const countQuery = `
      SELECT COUNT(*) as total
      FROM conversation_messages
      WHERE conversation_uuid = $1
      ${status ? 'AND status = $2' : ''}
    `;
    const countParams = status ? [conversation_uuid, status] : [conversation_uuid];
    const countResult = await pool.query(countQuery, countParams);
    const totalRecords = parseInt(countResult.rows[0].total);

    const query = `
      SELECT
        messages_uuid,
        conversation_uuid,
        sender_uuid,
        receiver_uuid,
        message,
        attachment,
        status,
        create_ts,
        update_ts
      FROM conversation_messages
      WHERE conversation_uuid = $1
      ${status ? 'AND status = $2' : ''}
      ORDER BY create_ts ASC
      LIMIT $${status ? 3 : 2} OFFSET $${status ? 4 : 3}
    `;
    
    const params = status 
      ? [conversation_uuid, status, parseInt(itemPerPage), offset]
      : [conversation_uuid, parseInt(itemPerPage), offset];

    const result = await pool.query(query, params);

    console.log(`✅ [CONVERSATION] Found ${result.rows.length} messages`);
    res.json(createApiResponse(true, {
      data: result.rows,
      totalRecords,
      pageNo: parseInt(pageNo),
      itemPerPage: parseInt(itemPerPage)
    }));
  } catch (error) {
    console.error("❌ [CONVERSATION] Error getting messages:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", error.message));
  }
});

router.post("/upsert-messages", async (req, res) => {
  try {
    console.log("📝 [CONVERSATION] Upsert message request received");
    console.log("📝 [CONVERSATION] Payload:", req.body);

    const {
      messages_uuid,
      conversation_uuid,
      sender_uuid,
      receiver_uuid,
      message,
      attachment,
      status = 'ACTIVE'
    } = req.body;

    if (!sender_uuid || !message) {
      return res.status(400).json(
        createApiError("BAD_REQUEST", "sender_uuid and message are required")
      );
    }

    const pool = getPool();
    let finalConversationUuid = conversation_uuid;

    if (!conversation_uuid || conversation_uuid === '') {
      finalConversationUuid = `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      await pool.query(
        `INSERT INTO conversations (conversation_uuid, conversation_name, status, created_by_uuid, create_ts, update_ts)
         VALUES ($1, $2, 'ACTIVE', $3, NOW(), NOW())`,
        [finalConversationUuid, `Conversation between ${sender_uuid} and ${receiver_uuid}`, sender_uuid]
      );

      if (sender_uuid) {
        await pool.query(
          `INSERT INTO conversation_participants (conversation_uuid, participant_uuid, joined_at)
           VALUES ($1, $2, NOW())`,
          [finalConversationUuid, sender_uuid]
        );
      }

      if (receiver_uuid && receiver_uuid !== sender_uuid) {
        await pool.query(
          `INSERT INTO conversation_participants (conversation_uuid, participant_uuid, joined_at)
           VALUES ($1, $2, NOW())`,
          [finalConversationUuid, receiver_uuid]
        );
      }

      console.log(`✅ [CONVERSATION] Created new conversation: ${finalConversationUuid}`);
    }

    let result;
    if (messages_uuid) {
      const checkResult = await pool.query(
        'SELECT messages_uuid FROM conversation_messages WHERE messages_uuid = $1',
        [messages_uuid]
      );

      if (checkResult.rows.length > 0) {
        const updateQuery = `
          UPDATE conversation_messages SET
            message = $1,
            attachment = $2,
            status = $3,
            update_ts = NOW()
          WHERE messages_uuid = $4
          RETURNING *
        `;
        result = await pool.query(updateQuery, [message, attachment, status, messages_uuid]);
        console.log(`✅ [CONVERSATION] Updated message: ${messages_uuid}`);
      } else {
        const insertQuery = `
          INSERT INTO conversation_messages (messages_uuid, conversation_uuid, sender_uuid, receiver_uuid, message, attachment, status, create_ts, update_ts)
          VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
          RETURNING *
        `;
        result = await pool.query(insertQuery, [
          messages_uuid,
          finalConversationUuid,
          sender_uuid,
          receiver_uuid,
          message,
          attachment,
          status
        ]);
        console.log(`✅ [CONVERSATION] Created message: ${messages_uuid}`);
      }
    } else {
      const newMessageUuid = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const insertQuery = `
        INSERT INTO conversation_messages (messages_uuid, conversation_uuid, sender_uuid, receiver_uuid, message, attachment, status, create_ts, update_ts)
        VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
        RETURNING *
      `;
      result = await pool.query(insertQuery, [
        newMessageUuid,
        finalConversationUuid,
        sender_uuid,
        receiver_uuid,
        message,
        attachment,
        status
      ]);
      console.log(`✅ [CONVERSATION] Created message: ${newMessageUuid}`);
    }

    await pool.query(
      'UPDATE conversations SET update_ts = NOW() WHERE conversation_uuid = $1',
      [finalConversationUuid]
    );

    // If this is a Google Chat conversation, also send the message via Google Chat
    if (finalConversationUuid.startsWith('gchat_')) {
      try {
        console.log(`🔄 [CONVERSATION] Sending message to Google Chat: ${finalConversationUuid}`);
        
        // Get sender's Google OAuth tokens
        const senderResult = await pool.query(
          `SELECT google_access_token, google_refresh_token, google_token_expiry
           FROM users 
           WHERE user_uuid = $1 AND status = 'ACTIVE'`,
          [sender_uuid]
        );

        if (senderResult.rows.length > 0 && senderResult.rows[0].google_access_token) {
          const sender = senderResult.rows[0];
          const auth = userGoogleChatService.createUserClient(
            sender.google_access_token,
            sender.google_refresh_token,
            sender.google_token_expiry,
            sender_uuid,
            async (uuid, tokens) => await userGoogleChatService.persistTokens(pool, uuid, tokens)
          );

          // Extract Google Chat space ID from conversation_uuid (format: gchat_SPACE_ID)
          const spaceId = finalConversationUuid.replace('gchat_', '');
          const spaceName = `spaces/${spaceId}`;

          // Send message to Google Chat
          await userGoogleChatService.sendMessage(auth, spaceName, message);
          console.log(`✅ [CONVERSATION] Message sent to Google Chat space: ${spaceName}`);
        } else {
          console.warn(`⚠️ [CONVERSATION] Sender ${sender_uuid} does not have Google OAuth tokens`);
        }
      } catch (gchatError) {
        console.error(`❌ [CONVERSATION] Error sending to Google Chat:`, gchatError.message);
        // Don't fail the whole request if Google Chat fails, message is already saved
      }
    }

    res.json(createApiResponse(true, result.rows[0]));
  } catch (error) {
    console.error("❌ [CONVERSATION] Error upserting message:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", error.message));
  }
});

router.post("/create-conversation", async (req, res) => {
  try {
    console.log("📝 [CONVERSATION] Create conversation request received");

    const {
      conversation_uuid,
      conversation_name,
      participant_uuids = [],
      created_by_uuid,
      status = 'ACTIVE'
    } = req.body;

    if (!created_by_uuid) {
      return res.status(400).json(
        createApiError("BAD_REQUEST", "created_by_uuid is required")
      );
    }

    const pool = getPool();
    const finalConversationUuid = conversation_uuid || `conv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const conversationResult = await pool.query(
      `INSERT INTO conversations (conversation_uuid, conversation_name, status, created_by_uuid, create_ts, update_ts)
       VALUES ($1, $2, $3, $4, NOW(), NOW())
       RETURNING *`,
      [finalConversationUuid, conversation_name, status, created_by_uuid]
    );

    for (const participantUuid of participant_uuids) {
      await pool.query(
        `INSERT INTO conversation_participants (conversation_uuid, participant_uuid, joined_at)
         VALUES ($1, $2, NOW())`,
        [finalConversationUuid, participantUuid]
      );
    }

    console.log(`✅ [CONVERSATION] Created conversation with ${participant_uuids.length} participants`);
    res.json(createApiResponse(true, conversationResult.rows[0]));
  } catch (error) {
    console.error("❌ [CONVERSATION] Error creating conversation:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", error.message));
  }
});

module.exports = router;
