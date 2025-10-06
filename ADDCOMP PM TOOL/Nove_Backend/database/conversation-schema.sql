-- Conversation Tables Schema
-- This file creates the necessary tables for the conversation and messaging system

-- Drop existing tables if they exist (for clean setup)
DROP TABLE IF EXISTS conversation_messages CASCADE;
DROP TABLE IF EXISTS conversation_participants CASCADE;
DROP TABLE IF EXISTS conversations CASCADE;

-- Conversations table
CREATE TABLE IF NOT EXISTS conversations (
    conversation_uuid VARCHAR(255) PRIMARY KEY,
    conversation_name VARCHAR(500),
    status VARCHAR(50) DEFAULT 'ACTIVE',
    created_by_uuid VARCHAR(255),
    create_ts TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_ts TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by_uuid) REFERENCES user_dim(user_uuid) ON DELETE SET NULL
);

-- Conversation participants table (for group conversations)
CREATE TABLE IF NOT EXISTS conversation_participants (
    id SERIAL PRIMARY KEY,
    conversation_uuid VARCHAR(255) NOT NULL,
    participant_uuid VARCHAR(255) NOT NULL,
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_uuid) REFERENCES conversations(conversation_uuid) ON DELETE CASCADE,
    FOREIGN KEY (participant_uuid) REFERENCES user_dim(user_uuid) ON DELETE CASCADE,
    UNIQUE(conversation_uuid, participant_uuid)
);

-- Conversation messages table
CREATE TABLE IF NOT EXISTS conversation_messages (
    messages_uuid VARCHAR(255) PRIMARY KEY,
    conversation_uuid VARCHAR(255) NOT NULL,
    sender_uuid VARCHAR(255) NOT NULL,
    receiver_uuid VARCHAR(255),
    message TEXT NOT NULL,
    attachment TEXT,
    status VARCHAR(50) DEFAULT 'ACTIVE',
    create_ts TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    update_ts TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_uuid) REFERENCES conversations(conversation_uuid) ON DELETE CASCADE,
    FOREIGN KEY (sender_uuid) REFERENCES user_dim(user_uuid) ON DELETE CASCADE,
    FOREIGN KEY (receiver_uuid) REFERENCES user_dim(user_uuid) ON DELETE SET NULL
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_conversations_created_by ON conversations(created_by_uuid);
CREATE INDEX IF NOT EXISTS idx_conversations_status ON conversations(status);

CREATE INDEX IF NOT EXISTS idx_conversation_participants_conversation ON conversation_participants(conversation_uuid);
CREATE INDEX IF NOT EXISTS idx_conversation_participants_participant ON conversation_participants(participant_uuid);

CREATE INDEX IF NOT EXISTS idx_conversation_messages_conversation ON conversation_messages(conversation_uuid);
CREATE INDEX IF NOT EXISTS idx_conversation_messages_sender ON conversation_messages(sender_uuid);
CREATE INDEX IF NOT EXISTS idx_conversation_messages_receiver ON conversation_messages(receiver_uuid);
CREATE INDEX IF NOT EXISTS idx_conversation_messages_create_ts ON conversation_messages(create_ts DESC);

-- Update timestamp trigger function (if not exists)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.update_ts = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for update_ts
DROP TRIGGER IF EXISTS update_conversations_updated_at ON conversations;
CREATE TRIGGER update_conversations_updated_at
    BEFORE UPDATE ON conversations
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_conversation_messages_updated_at ON conversation_messages;
CREATE TRIGGER update_conversation_messages_updated_at
    BEFORE UPDATE ON conversation_messages
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data for testing (optional)
-- This creates a sample conversation between two users
-- Uncomment if you want test data
-- INSERT INTO conversations (conversation_uuid, conversation_name, created_by_uuid) 
-- VALUES ('test-conv-1', 'Test Conversation', 'user-uuid-1');

-- INSERT INTO conversation_participants (conversation_uuid, participant_uuid)
-- VALUES ('test-conv-1', 'user-uuid-1'), ('test-conv-1', 'user-uuid-2');
