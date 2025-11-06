const express = require("express");
const { createApiResponse, createApiError } = require("../../utils/apiResponse");
const googleChatService = require("../../services/googleChatService");
const { getPool } = require("../../config/pgPool");

const router = express.Router();

router.get("/spaces", async (req, res) => {
  try {
    console.log("📋 [GOOGLE CHAT] List spaces request received");
    
    const spaces = await googleChatService.listSpaces();
    
    const formattedSpaces = spaces.map(space => ({
      space_id: googleChatService.extractSpaceId(space.name),
      space_name: space.displayName || space.name,
      space_type: space.spaceType,
      space_full_name: space.name,
      threaded: space.spaceThreadingState === 'THREADED_MESSAGES',
      member_count: space.memberCount || 0,
      created_time: space.createTime
    }));

    console.log(`✅ [GOOGLE CHAT] Found ${formattedSpaces.length} spaces`);
    res.json(createApiResponse(true, formattedSpaces));
  } catch (error) {
    console.error("❌ [GOOGLE CHAT] Error listing spaces:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", error.message));
  }
});

router.get("/spaces/:spaceName/members", async (req, res) => {
  try {
    const { spaceName } = req.params;
    console.log(`📋 [GOOGLE CHAT] Get members for space: ${spaceName}`);

    const fullSpaceName = spaceName.startsWith('spaces/') ? spaceName : `spaces/${spaceName}`;
    const members = await googleChatService.listMembers(fullSpaceName);

    const formattedMembers = members.map(member => ({
      member_name: member.name,
      user_id: googleChatService.extractUserId(member.member?.name),
      user_name: member.member?.displayName,
      user_type: member.member?.type,
      user_email: member.member?.domainId,
      role: member.role,
      state: member.state,
      create_time: member.createTime
    }));

    console.log(`✅ [GOOGLE CHAT] Found ${formattedMembers.length} members`);
    res.json(createApiResponse(true, formattedMembers));
  } catch (error) {
    console.error("❌ [GOOGLE CHAT] Error getting members:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", error.message));
  }
});

router.get("/spaces/:spaceName/messages", async (req, res) => {
  try {
    const { spaceName } = req.params;
    const { pageSize = 50, pageToken } = req.query;

    console.log(`📋 [GOOGLE CHAT] Get messages for space: ${spaceName}`);

    const fullSpaceName = spaceName.startsWith('spaces/') ? spaceName : `spaces/${spaceName}`;
    const result = await googleChatService.listMessages(fullSpaceName, parseInt(pageSize), pageToken);

    const formattedMessages = result.messages.map(msg => ({
      message_id: msg.name,
      sender_id: googleChatService.extractUserId(msg.sender?.name),
      sender_name: msg.sender?.displayName,
      sender_type: msg.sender?.type,
      text: msg.text,
      create_time: msg.createTime,
      thread_name: msg.thread?.name,
      attachments: msg.attachmentDataRef || []
    }));

    console.log(`✅ [GOOGLE CHAT] Found ${formattedMessages.length} messages`);
    res.json(createApiResponse(true, {
      messages: formattedMessages,
      nextPageToken: result.nextPageToken
    }));
  } catch (error) {
    console.error("❌ [GOOGLE CHAT] Error getting messages:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", error.message));
  }
});

router.post("/spaces/:spaceName/messages", async (req, res) => {
  try {
    const { spaceName } = req.params;
    const { text, threadKey, cardJson } = req.body;

    console.log(`📝 [GOOGLE CHAT] Send message to space: ${spaceName}`);

    if (!text && !cardJson) {
      return res.status(400).json(createApiError("BAD_REQUEST", "Message text or card JSON is required"));
    }

    const fullSpaceName = spaceName.startsWith('spaces/') ? spaceName : `spaces/${spaceName}`;
    
    let result;
    if (cardJson) {
      result = await googleChatService.sendCardMessage(fullSpaceName, cardJson);
    } else {
      result = await googleChatService.sendMessage(fullSpaceName, text, threadKey);
    }

    const pool = getPool();
    const conversationUuid = `gchat_${googleChatService.extractSpaceId(spaceName)}`;
    
    const checkConversation = await pool.query(
      'SELECT conversation_uuid FROM conversations WHERE conversation_uuid = $1',
      [conversationUuid]
    );

    if (checkConversation.rows.length === 0) {
      await pool.query(
        `INSERT INTO conversations (conversation_uuid, conversation_name, status, created_by_uuid, create_ts, update_ts)
         VALUES ($1, $2, 'ACTIVE', $3, NOW(), NOW())`,
        [conversationUuid, fullSpaceName, 'google-chat-bot']
      );
    }

    const messageUuid = `gchat_msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    await pool.query(
      `INSERT INTO conversation_messages (messages_uuid, conversation_uuid, sender_uuid, receiver_uuid, message, attachment, status, create_ts, update_ts)
       VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', NOW(), NOW())`,
      [messageUuid, conversationUuid, 'google-chat-bot', null, text || JSON.stringify(cardJson), null]
    );

    console.log(`✅ [GOOGLE CHAT] Message sent successfully`);
    res.json(createApiResponse(true, {
      message_id: result.name,
      space_name: result.space,
      create_time: result.createTime,
      db_message_uuid: messageUuid
    }));
  } catch (error) {
    console.error("❌ [GOOGLE CHAT] Error sending message:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", error.message));
  }
});

router.post("/sync-spaces-to-conversations", async (req, res) => {
  try {
    console.log("🔄 [GOOGLE CHAT] Syncing Google Chat spaces to conversations table");

    const spaces = await googleChatService.listSpaces();
    const pool = getPool();
    
    const syncedSpaces = [];
    
    for (const space of spaces) {
      const conversationUuid = `gchat_${googleChatService.extractSpaceId(space.name)}`;
      const conversationName = space.displayName || space.name;
      
      const checkResult = await pool.query(
        'SELECT conversation_uuid FROM conversations WHERE conversation_uuid = $1',
        [conversationUuid]
      );

      if (checkResult.rows.length === 0) {
        await pool.query(
          `INSERT INTO conversations (conversation_uuid, conversation_name, status, created_by_uuid, create_ts, update_ts)
           VALUES ($1, $2, 'ACTIVE', 'google-chat-sync', NOW(), NOW())`,
          [conversationUuid, conversationName]
        );
        syncedSpaces.push({ conversation_uuid: conversationUuid, conversation_name: conversationName, action: 'created' });
      } else {
        await pool.query(
          `UPDATE conversations SET conversation_name = $1, update_ts = NOW() WHERE conversation_uuid = $2`,
          [conversationName, conversationUuid]
        );
        syncedSpaces.push({ conversation_uuid: conversationUuid, conversation_name: conversationName, action: 'updated' });
      }
    }

    console.log(`✅ [GOOGLE CHAT] Synced ${syncedSpaces.length} spaces to conversations`);
    res.json(createApiResponse(true, { 
      synced_count: syncedSpaces.length,
      spaces: syncedSpaces
    }));
  } catch (error) {
    console.error("❌ [GOOGLE CHAT] Error syncing spaces:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", error.message));
  }
});

router.post("/sync-messages/:spaceName", async (req, res) => {
  try {
    const { spaceName } = req.params;
    const { pageSize = 100 } = req.body;

    console.log(`🔄 [GOOGLE CHAT] Syncing messages for space: ${spaceName}`);

    const fullSpaceName = spaceName.startsWith('spaces/') ? spaceName : `spaces/${spaceName}`;
    const conversationUuid = `gchat_${googleChatService.extractSpaceId(spaceName)}`;
    
    const pool = getPool();
    
    const checkConversation = await pool.query(
      'SELECT conversation_uuid FROM conversations WHERE conversation_uuid = $1',
      [conversationUuid]
    );

    if (checkConversation.rows.length === 0) {
      return res.status(404).json(createApiError("NOT_FOUND", "Conversation not found. Please sync spaces first."));
    }

    const result = await googleChatService.listMessages(fullSpaceName, pageSize);
    const syncedMessages = [];

    for (const msg of result.messages) {
      const messageUuid = msg.name.replace(/\//g, '_');
      const senderId = googleChatService.extractUserId(msg.sender?.name) || 'unknown';
      
      const checkMessage = await pool.query(
        'SELECT messages_uuid FROM conversation_messages WHERE messages_uuid = $1',
        [messageUuid]
      );

      if (checkMessage.rows.length === 0) {
        await pool.query(
          `INSERT INTO conversation_messages (messages_uuid, conversation_uuid, sender_uuid, receiver_uuid, message, attachment, status, create_ts, update_ts)
           VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', $7, NOW())`,
          [messageUuid, conversationUuid, senderId, null, msg.text || '', null, msg.createTime || new Date()]
        );
        syncedMessages.push({ message_uuid: messageUuid, action: 'created' });
      }
    }

    console.log(`✅ [GOOGLE CHAT] Synced ${syncedMessages.length} new messages`);
    res.json(createApiResponse(true, {
      synced_count: syncedMessages.length,
      total_fetched: result.messages.length,
      messages: syncedMessages
    }));
  } catch (error) {
    console.error("❌ [GOOGLE CHAT] Error syncing messages:", error);
    res.status(500).json(createApiError("INTERNAL_ERROR", error.message));
  }
});

router.post("/webhook", async (req, res) => {
  try {
    console.log("📨 [GOOGLE CHAT WEBHOOK] Received webhook event");
    console.log("📨 [GOOGLE CHAT WEBHOOK] Event type:", req.body.type);

    const eventType = req.body.type;
    const message = req.body.message;
    const space = req.body.space;
    const user = req.body.user;

    if (eventType === 'MESSAGE' && message) {
      const conversationUuid = `gchat_${googleChatService.extractSpaceId(space?.name)}`;
      const messageUuid = message.name?.replace(/\//g, '_');
      const senderId = googleChatService.extractUserId(user?.name) || 'unknown';
      
      const pool = getPool();
      
      const checkMessage = await pool.query(
        'SELECT messages_uuid FROM conversation_messages WHERE messages_uuid = $1',
        [messageUuid]
      );

      if (checkMessage.rows.length === 0) {
        await pool.query(
          `INSERT INTO conversation_messages (messages_uuid, conversation_uuid, sender_uuid, receiver_uuid, message, attachment, status, create_ts, update_ts)
           VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', $7, NOW())`,
          [messageUuid, conversationUuid, senderId, null, message.text || '', null, message.createTime || new Date()]
        );
        console.log(`✅ [GOOGLE CHAT WEBHOOK] New message stored: ${messageUuid}`);
      }

      if (message.text && message.text.toLowerCase().includes('@addcomposites bot')) {
        const replyText = `Hello! I received your message: "${message.text}"`;
        await googleChatService.sendMessage(space.name, replyText);
      }
    }

    res.json({ text: "Event received successfully" });
  } catch (error) {
    console.error("❌ [GOOGLE CHAT WEBHOOK] Error processing webhook:", error);
    res.status(200).json({ text: "Event acknowledged with error" });
  }
});

module.exports = router;
