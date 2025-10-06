const express = require("express");
const cors = require("cors");
const { query } = require("../../shared/database/connection");

const app = express();
const PORT = process.env.PORT || 3009;

// CORS configuration
app.use(
  cors({
    origin: "*",
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "auth-token"],
  })
);

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Health check route
app.get("/health", (req, res) => {
  res.json({
    success: true,
    message: "Conversation service is running",
    timestamp: new Date().toISOString(),
    service: "conversation-service",
    port: PORT,
  });
});

// Get user conversations with participants and last message
app.get("/api/v1/conversation/get-conversation", async (req, res) => {
  try {
    const { user_uuid } = req.query;
    
    console.log("💬 [CONVERSATION] Get conversations request for user:", user_uuid);

    if (!user_uuid) {
      return res.status(400).json({
        success: false,
        message: "user_uuid is required",
        data: []
      });
    }

    // Query to get user's conversations with participants and last message
    const conversationsQuery = `
      SELECT DISTINCT ON (c.conversation_uuid)
        c.conversation_uuid,
        c.conversation_name,
        cm.messages_uuid as last_message_uuid,
        cm.message as last_message_text,
        cm.sender_uuid as last_message_sender,
        cm.receiver_uuid as last_message_receiver,
        cm.create_ts as last_message_time,
        cm.attachment as last_message_attachment,
        ARRAY_AGG(DISTINCT jsonb_build_object(
          'user_uuid', COALESCE(cp.participant_uuid, cm2.sender_uuid, cm2.receiver_uuid),
          'user_name', COALESCE(u.first_name || ' ' || COALESCE(u.last_name, ''), 'Unknown User'),
          'user_role', COALESCE(ur.role_value, 'EMPLOYEE'),
          'user_email', u.email,
          'avatar_url', u.photo,
          'phone_number', u.mobile,
          'status', 'online'
        )) FILTER (WHERE COALESCE(cp.participant_uuid, cm2.sender_uuid, cm2.receiver_uuid) != $1) as participants
      FROM conversations c
      LEFT JOIN conversation_participants cp ON c.conversation_uuid = cp.conversation_uuid
      LEFT JOIN conversation_messages cm2 ON c.conversation_uuid = cm2.conversation_uuid
      LEFT JOIN conversation_messages cm ON c.conversation_uuid = cm.conversation_uuid 
        AND cm.create_ts = (
          SELECT MAX(create_ts) 
          FROM conversation_messages 
          WHERE conversation_uuid = c.conversation_uuid
        )
      LEFT JOIN users u ON COALESCE(cp.participant_uuid, cm2.sender_uuid, cm2.receiver_uuid) = u.user_uuid
      LEFT JOIN user_roles ur ON u.role_uuid = ur.role_uuid
      WHERE (cp.participant_uuid = $1 OR cm2.sender_uuid = $1 OR cm2.receiver_uuid = $1)
        AND c.status = 'ACTIVE'
      GROUP BY c.conversation_uuid, c.conversation_name, cm.messages_uuid, cm.message, 
               cm.sender_uuid, cm.receiver_uuid, cm.create_ts, cm.attachment
      ORDER BY c.conversation_uuid, cm.create_ts DESC NULLS LAST
    `;

    const result = await query(conversationsQuery, [user_uuid]);

    // Transform to match frontend expectations
    const conversations = result.rows.map(row => ({
      conversation_uuid: row.conversation_uuid,
      conversation_name: row.conversation_name,
      last_message: row.last_message_uuid ? {
        messages_uuid: row.last_message_uuid,
        message: row.last_message_text,
        sender_uuid: row.last_message_sender,
        receiver_uuid: row.last_message_receiver,
        create_ts: row.last_message_time,
        attachment: row.last_message_attachment,
        conversation_uuid: row.conversation_uuid
      } : null,
      participants: row.participants || []
    }));

    console.log("💬 [CONVERSATION] Returning", conversations.length, "conversations");

    res.json({
      success: true,
      message: "Conversations retrieved successfully",
      data: conversations
    });
  } catch (error) {
    console.error("❌ [CONVERSATION] Error getting conversations:", error);
    res.status(500).json({
      success: false,
      message: "Error retrieving conversations",
      error: error.message,
      data: []
    });
  }
});

// Get messages for a specific conversation
app.get("/api/v1/conversation/get-messages", async (req, res) => {
  try {
    const { conversation_uuid } = req.query;

    console.log("💬 [CONVERSATION] Get messages request for conversation:", conversation_uuid);

    if (!conversation_uuid) {
      return res.status(400).json({
        success: false,
        message: "conversation_uuid is required",
        data: []
      });
    }

    const messagesQuery = `
      SELECT 
        cm.messages_uuid,
        cm.conversation_uuid,
        cm.sender_uuid,
        cm.receiver_uuid,
        cm.message,
        cm.attachment,
        cm.create_ts,
        cm.update_ts,
        u.first_name || ' ' || COALESCE(u.last_name, '') as sender_name,
        u.photo as sender_avatar
      FROM conversation_messages cm
      LEFT JOIN users u ON cm.sender_uuid = u.user_uuid
      WHERE cm.conversation_uuid = $1
        AND cm.status = 'ACTIVE'
      ORDER BY cm.create_ts ASC
    `;

    const result = await query(messagesQuery, [conversation_uuid]);

    console.log("💬 [CONVERSATION] Returning", result.rows.length, "messages");

    res.json({
      success: true,
      message: "Messages retrieved successfully",
      data: result.rows
    });
  } catch (error) {
    console.error("❌ [CONVERSATION] Error getting messages:", error);
    res.status(500).json({
      success: false,
      message: "Error retrieving messages",
      error: error.message,
      data: []
    });
  }
});

// Create a new conversation
app.post("/api/v1/conversation/create", async (req, res) => {
  try {
    const { participants, conversation_name, created_by_uuid } = req.body;

    console.log("💬 [CONVERSATION] Create conversation request:", req.body);

    if (!participants || participants.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one participant is required"
      });
    }

    // Start transaction
    const conversationUuid = require('crypto').randomUUID();
    
    // Create conversation
    const createConversationQuery = `
      INSERT INTO conversations (conversation_uuid, conversation_name, status, created_by_uuid)
      VALUES ($1, $2, 'ACTIVE', $3)
      RETURNING *
    `;

    const conversationResult = await query(createConversationQuery, [
      conversationUuid,
      conversation_name || 'New Conversation',
      created_by_uuid
    ]);

    // Add participants
    const participantPromises = participants.map(participant_uuid => {
      const addParticipantQuery = `
        INSERT INTO conversation_participants (conversation_uuid, participant_uuid)
        VALUES ($1, $2)
      `;
      return query(addParticipantQuery, [conversationUuid, participant_uuid]);
    });

    await Promise.all(participantPromises);

    console.log("💬 [CONVERSATION] Created conversation:", conversationUuid);

    res.json({
      success: true,
      message: "Conversation created successfully",
      data: conversationResult.rows[0]
    });
  } catch (error) {
    console.error("❌ [CONVERSATION] Error creating conversation:", error);
    res.status(500).json({
      success: false,
      message: "Error creating conversation",
      error: error.message
    });
  }
});

// Send a message
app.post("/api/v1/conversation/send-message", async (req, res) => {
  try {
    const { conversation_uuid, sender_uuid, receiver_uuid, message, attachment } = req.body;

    console.log("💬 [CONVERSATION] Send message request:", req.body);

    if (!conversation_uuid || !sender_uuid || !message) {
      return res.status(400).json({
        success: false,
        message: "conversation_uuid, sender_uuid, and message are required"
      });
    }

    const messageUuid = require('crypto').randomUUID();

    const sendMessageQuery = `
      INSERT INTO conversation_messages 
        (messages_uuid, conversation_uuid, sender_uuid, receiver_uuid, message, attachment, status)
      VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE')
      RETURNING *
    `;

    const result = await query(sendMessageQuery, [
      messageUuid,
      conversation_uuid,
      sender_uuid,
      receiver_uuid,
      message,
      attachment
    ]);

    console.log("💬 [CONVERSATION] Message sent:", messageUuid);

    res.json({
      success: true,
      message: "Message sent successfully",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("❌ [CONVERSATION] Error sending message:", error);
    res.status(500).json({
      success: false,
      message: "Error sending message",
      error: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("❌ [CONVERSATION] Unhandled error:", err);
  res.status(500).json({
    success: false,
    message: "Internal server error",
    error: err.message
  });
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`💬 Conversation Service running on port ${PORT}`);
  console.log(`🌐 Service URL: http://0.0.0.0:${PORT}`);
});

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\n🛑 Shutting down Conversation Service...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("\n🛑 Shutting down Conversation Service...");
  process.exit(0);
});
