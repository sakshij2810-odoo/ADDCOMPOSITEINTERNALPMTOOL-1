# Real-Time Google Chat Integration - Implementation Guide

## Overview

This document explains how to implement real-time message synchronization between Google Chat and the NOVE Platform. Currently, NOVE acts as a UI wrapper over Google Chat API, but messages require page refresh to appear. This guide will enable instant message delivery using Google's real-time event streaming.

## Current Architecture (Polling-Based)

```
User sends message → Frontend → Backend → Google Chat API → ✅ Message sent
User receives message ← Frontend ← **MANUAL REFRESH** ← Google Chat API
```

**Problem**: Users must manually refresh to see new messages.

## Target Architecture (Event-Driven Real-Time)

```
User sends message → Frontend → Backend → Google Chat API → ✅ Message sent
                                                ↓
Google Chat Event → Pub/Sub Topic → NOVE Backend Subscriber → Socket.IO → Frontend → 🎉 Instant update!
```

**Solution**: Google Workspace Events API pushes new messages to NOVE instantly.

---

## Architecture Components

### 1. Google Workspace Events API
- **What it does**: Subscribes to real-time events from Google Chat (messages, reactions, memberships)
- **Event types**: `google.workspace.chat.message.v1.created`, `updated`, `deleted`, `reaction.v1.*`, `membership.v1.*`
- **How it works**: Creates a subscription that monitors specific Google Chat spaces for events

### 2. Google Cloud Pub/Sub
- **What it does**: Message queue that receives events from Google Workspace Events API
- **Topic**: `chat-events` (you create this)
- **Subscription**: `chat-events-subscription` (NOVE backend subscribes to this)
- **Reliability**: Guarantees event delivery, handles retries, buffering

### 3. NOVE Backend Subscriber
- **What it does**: Listens to Pub/Sub subscription for new events
- **Processing**: Validates events, transforms to NOVE format, broadcasts via Socket.IO
- **Location**: New service file `services/googleChatEventsService.js`

### 4. Socket.IO Integration
- **What it does**: Real-time WebSocket communication between backend and frontend
- **Current state**: Already implemented in NOVE for other features
- **Enhancement**: Add new event type `google_chat_message_received`

### 5. Frontend Real-Time Hook
- **What it does**: Listens to Socket.IO events and updates chat UI instantly
- **Location**: `use-chat.ts` hook (already exists)
- **Enhancement**: Subscribe to `google_chat_message_received` events

---

## Implementation Steps

### Phase 1: Google Cloud Platform Setup

#### 1.1 Enable Required APIs
```bash
gcloud services enable workspaceevents.googleapis.com
gcloud services enable pubsub.googleapis.com
```

#### 1.2 Create Pub/Sub Topic
```bash
gcloud pubsub topics create chat-events
```

#### 1.3 Create Pub/Sub Subscription
```bash
gcloud pubsub subscriptions create chat-events-subscription \
  --topic=chat-events \
  --ack-deadline=60
```

#### 1.4 Grant Permissions to Service Account
```bash
gcloud pubsub topics add-iam-policy-binding chat-events \
  --member="serviceAccount:YOUR_SERVICE_ACCOUNT@PROJECT.iam.gserviceaccount.com" \
  --role="roles/pubsub.publisher"

gcloud pubsub subscriptions add-iam-policy-binding chat-events-subscription \
  --member="serviceAccount:YOUR_SERVICE_ACCOUNT@PROJECT.iam.gserviceaccount.com" \
  --role="roles/pubsub.subscriber"
```

### Phase 2: Backend Implementation

#### 2.1 Install Dependencies
```bash
cd "ADDCOMP PM TOOL/Nove_Backend_Unified"
npm install @google-cloud/pubsub @google-cloud/workspaceevents
```

#### 2.2 Create Workspace Events Service
**File**: `services/googleWorkspaceEventsService.js`

```javascript
const { google } = require('googleapis');
const { getServiceAccountAuth } = require('../utils/google-auth');

class GoogleWorkspaceEventsService {
  constructor() {
    this.workspaceEvents = null;
  }

  async initialize() {
    const auth = await getServiceAccountAuth([
      'https://www.googleapis.com/auth/chat.messages.readonly',
      'https://www.googleapis.com/auth/chat.spaces.readonly'
    ]);
    
    this.workspaceEvents = google.workspaceevents({ version: 'v1', auth });
  }

  async createMessageSubscription(spaceName) {
    try {
      const response = await this.workspaceEvents.subscriptions.create({
        requestBody: {
          targetResource: `//chat.googleapis.com/${spaceName}`,
          eventTypes: [
            'google.workspace.chat.message.v1.created',
            'google.workspace.chat.message.v1.updated',
            'google.workspace.chat.message.v1.deleted'
          ],
          notificationEndpoint: {
            pubsubTopic: 'projects/YOUR_PROJECT_ID/topics/chat-events'
          },
          payloadOptions: {
            includeResource: true
          }
        }
      });

      console.log('✅ Created subscription:', response.data.name);
      return response.data;
    } catch (error) {
      console.error('❌ Error creating subscription:', error);
      throw error;
    }
  }

  async listSubscriptions() {
    const response = await this.workspaceEvents.subscriptions.list();
    return response.data.subscriptions || [];
  }

  async deleteSubscription(subscriptionName) {
    await this.workspaceEvents.subscriptions.delete({
      name: subscriptionName
    });
    console.log('✅ Deleted subscription:', subscriptionName);
  }
}

module.exports = new GoogleWorkspaceEventsService();
```

#### 2.3 Create Pub/Sub Listener Service
**File**: `services/googleChatPubSubService.js`

```javascript
const { PubSub } = require('@google-cloud/pubsub');
const { getPool } = require('../config/pgPool');

class GoogleChatPubSubService {
  constructor(io) {
    this.pubsub = null;
    this.subscription = null;
    this.io = io; // Socket.IO instance
  }

  async initialize() {
    try {
      this.pubsub = new PubSub({
        projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
        keyFilename: process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH
      });

      this.subscription = this.pubsub.subscription('chat-events-subscription');
      
      console.log('✅ Pub/Sub client initialized');
      this.startListening();
    } catch (error) {
      console.error('❌ Error initializing Pub/Sub:', error);
    }
  }

  startListening() {
    console.log('👂 Started listening for Google Chat events...');

    this.subscription.on('message', async (message) => {
      try {
        const event = JSON.parse(message.data.toString());
        console.log('📨 Received event:', event.eventType);

        await this.handleChatEvent(event);
        message.ack(); // Acknowledge message
      } catch (error) {
        console.error('❌ Error processing message:', error);
        message.nack(); // Negative acknowledge (retry later)
      }
    });

    this.subscription.on('error', (error) => {
      console.error('❌ Subscription error:', error);
    });
  }

  async handleChatEvent(event) {
    const eventType = event.eventType;

    switch (eventType) {
      case 'google.workspace.chat.message.v1.created':
        await this.handleNewMessage(event);
        break;
      
      case 'google.workspace.chat.message.v1.updated':
        await this.handleMessageUpdated(event);
        break;
      
      case 'google.workspace.chat.message.v1.deleted':
        await this.handleMessageDeleted(event);
        break;
      
      default:
        console.log('ℹ️ Unhandled event type:', eventType);
    }
  }

  async handleNewMessage(event) {
    const message = event.chatMessageEvent?.message;
    if (!message) return;

    console.log('💬 New message from Google Chat:', message.name);

    // Extract space name
    const spaceName = message.space?.name;
    if (!spaceName) return;

    // Transform to NOVE format
    const noveMessage = {
      messages_uuid: message.name,
      conversation_uuid: spaceName,
      sender_uuid: message.sender?.name || '',
      sender_name: message.sender?.displayName || 'Unknown',
      sender_email: message.sender?.email || '',
      message: message.text?.text || '',
      create_ts: message.createTime,
      is_read: false,
      status: 'ACTIVE'
    };

    // Broadcast to all connected Socket.IO clients
    this.io.emit('google_chat_message_received', {
      spaceName,
      message: noveMessage
    });

    console.log('✅ Broadcasted message to frontend clients');
  }

  async handleMessageUpdated(event) {
    const message = event.chatMessageEvent?.message;
    if (!message) return;

    const spaceName = message.space?.name;
    
    this.io.emit('google_chat_message_updated', {
      spaceName,
      messageName: message.name,
      text: message.text?.text || '',
      updateTime: message.updateTime
    });

    console.log('✅ Broadcasted message update to frontend');
  }

  async handleMessageDeleted(event) {
    const message = event.chatMessageEvent?.message;
    if (!message) return;

    const spaceName = message.space?.name;
    
    this.io.emit('google_chat_message_deleted', {
      spaceName,
      messageName: message.name
    });

    console.log('✅ Broadcasted message deletion to frontend');
  }

  stopListening() {
    if (this.subscription) {
      this.subscription.removeAllListeners();
      console.log('✅ Stopped listening for Google Chat events');
    }
  }
}

module.exports = GoogleChatPubSubService;
```

#### 2.4 Initialize in Server.js
**File**: `server.js`

```javascript
// Add after Socket.IO initialization
const GoogleChatPubSubService = require('./services/googleChatPubSubService');
const googleWorkspaceEventsService = require('./services/googleWorkspaceEventsService');

// Initialize Workspace Events API
googleWorkspaceEventsService.initialize().catch(console.error);

// Initialize Pub/Sub listener (pass Socket.IO instance)
const chatPubSubService = new GoogleChatPubSubService(io);
chatPubSubService.initialize().catch(console.error);

// Graceful shutdown
process.on('SIGTERM', () => {
  chatPubSubService.stopListening();
  process.exit(0);
});
```

### Phase 3: Frontend Integration

#### 3.1 Update use-chat.ts Hook
**File**: `use-chat.ts`

```typescript
export function useGetMessagess(conversation_uuid: string | null) {
    const [allMessages, setAllMessages] = useState<IUserChatMessage[]>([])
    const { user } = useAuthContext();
    const { socket } = useSocketContext();

    // Initial fetch
    React.useEffect(() => {
        if (conversation_uuid && user?.user_uuid) {
            fetchGoogleChatMessages(conversation_uuid);
        } else {
            setAllMessages([])
        }
    }, [conversation_uuid, user?.user_uuid]);

    // Real-time listener
    React.useEffect(() => {
        if (!socket || !conversation_uuid) return;

        const handleNewMessage = (data: { spaceName: string; message: IUserChatMessage }) => {
            if (data.spaceName === conversation_uuid) {
                console.log('🎉 Real-time message received!', data.message);
                setAllMessages(prev => [...prev, data.message]);
            }
        };

        const handleMessageUpdated = (data: { spaceName: string; messageName: string; text: string }) => {
            if (data.spaceName === conversation_uuid) {
                setAllMessages(prev => prev.map(msg => 
                    msg.messages_uuid === data.messageName 
                        ? { ...msg, message: data.text } 
                        : msg
                ));
            }
        };

        const handleMessageDeleted = (data: { spaceName: string; messageName: string }) => {
            if (data.spaceName === conversation_uuid) {
                setAllMessages(prev => prev.filter(msg => msg.messages_uuid !== data.messageName));
            }
        };

        socket.on('google_chat_message_received', handleNewMessage);
        socket.on('google_chat_message_updated', handleMessageUpdated);
        socket.on('google_chat_message_deleted', handleMessageDeleted);

        return () => {
            socket.off('google_chat_message_received', handleNewMessage);
            socket.off('google_chat_message_updated', handleMessageUpdated);
            socket.off('google_chat_message_deleted', handleMessageDeleted);
        };
    }, [socket, conversation_uuid]);

    // ... rest of the hook
}
```

### Phase 4: OAuth Scope Addition

#### 4.1 Add Missing Scope
**File**: `utils/google-auth.js`

Update OAuth scopes to include:
```javascript
const OAUTH_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
  'https://www.googleapis.com/auth/chat.spaces.readonly',
  'https://www.googleapis.com/auth/chat.messages',
  'https://www.googleapis.com/auth/chat.memberships.readonly', // ← ADD THIS
  // ... other scopes
];
```

#### 4.2 User Re-authentication
Users must re-authenticate to grant the new scope:
1. Sign out from NOVE
2. Sign in again with Google
3. Accept new permission prompt

---

## Testing Guide

### Test 1: Manual Message Send/Receive
1. Open NOVE chat in Browser A (User A)
2. Open Google Chat app on Mobile (User B)
3. User B sends message to User A
4. **Expected**: Message appears in NOVE instantly (no refresh)

### Test 2: Multi-Device Sync
1. Open NOVE chat in Browser A
2. Open NOVE chat in Browser B (same user)
3. Send message from Browser A
4. **Expected**: Message appears in Browser B instantly

### Test 3: Message Updates
1. Send message in Google Chat
2. Edit the message in Google Chat
3. **Expected**: Message updates in NOVE instantly

### Test 4: Message Deletion
1. Send message in NOVE
2. Delete message in Google Chat app
3. **Expected**: Message disappears from NOVE instantly

---

## Environment Variables Required

Add to `.env`:
```bash
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_SERVICE_ACCOUNT_KEY_PATH=./path/to/service-account-key.json
```

Or use existing environment variables from Replit secrets.

---

## Monitoring & Debugging

### Check Pub/Sub Subscription Status
```bash
gcloud pubsub subscriptions describe chat-events-subscription
```

### View Pending Messages
```bash
gcloud pubsub subscriptions pull chat-events-subscription --limit=10
```

### Backend Logs
Look for these log messages:
- `✅ Pub/Sub client initialized`
- `👂 Started listening for Google Chat events...`
- `📨 Received event: google.workspace.chat.message.v1.created`
- `✅ Broadcasted message to frontend clients`

### Frontend Console
Look for:
- `🎉 Real-time message received!`

---

## Security Considerations

1. **Service Account Permissions**: Only grant minimum required scopes
2. **Event Validation**: Verify event source before processing
3. **Rate Limiting**: Implement rate limits on Socket.IO events
4. **Authentication**: Ensure only authenticated users receive events for their spaces

---

## Cost Estimation

- **Google Workspace Events API**: Free for workspace events
- **Pub/Sub**: 
  - First 10GB/month: Free
  - After: $0.40 per GB
  - Typical usage: ~100-500 messages/day = negligible cost (<$1/month)

---

## Rollback Plan

If real-time messaging causes issues:

1. **Stop Pub/Sub listener**:
   ```javascript
   chatPubSubService.stopListening();
   ```

2. **Delete all subscriptions**:
   ```bash
   gcloud pubsub subscriptions delete chat-events-subscription
   gcloud pubsub topics delete chat-events
   ```

3. **Revert frontend changes**: Remove Socket.IO listeners

4. **System falls back to**: Manual refresh (current behavior)

---

## Next Steps

1. ✅ Fix get-messages API (COMPLETED)
2. ⏳ Add `chat.memberships.readonly` OAuth scope
3. ⏳ Set up Google Cloud Pub/Sub infrastructure
4. ⏳ Implement backend Pub/Sub listener
5. ⏳ Integrate with Socket.IO
6. ⏳ Add frontend real-time listeners
7. ⏳ Test end-to-end real-time messaging

---

## Support Resources

- [Google Workspace Events API Documentation](https://developers.google.com/workspace/events)
- [Google Cloud Pub/Sub Documentation](https://cloud.google.com/pubsub/docs)
- [Google Chat API Reference](https://developers.google.com/chat/api/reference/rest)
- [Socket.IO Documentation](https://socket.io/docs/v4/)
