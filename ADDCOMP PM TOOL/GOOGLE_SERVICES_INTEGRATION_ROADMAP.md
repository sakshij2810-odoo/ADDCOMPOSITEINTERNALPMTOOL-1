# Google Services Integration Roadmap

## Executive Summary

This document outlines the complete roadmap for achieving bidirectional syncing between NOVE Platform (OpenProject module) and Google Workspace services (Google Chat and Google Calendar).

---

## Current State Analysis

### What Already Exists

#### Google Chat Integration (70% Complete)

| Component | Status | Description |
|-----------|--------|-------------|
| Service Account Bot | ✅ Complete | `googleChatService.js` - Bot authentication for automated messages |
| User OAuth Integration | ✅ Complete | `userGoogleChatService.js` - User-level API access |
| List Spaces | ✅ Complete | Fetch user's DMs and group chats |
| List Members | ✅ Complete | Get members of a space |
| List Messages | ✅ Complete | Fetch messages from spaces |
| Send Messages | ✅ Complete | Send text and card messages |
| Webhook Receiver | ✅ Complete | `/api/v1/google-chat/webhook` - Receive real-time events |
| Sync Spaces to Conversations | ✅ Complete | Create NOVE conversations from Google Chat spaces |
| Message Storage | ✅ Complete | Store messages in `conversation_messages` table |
| Admin SDK Integration | ✅ Complete | `adminDirectoryService.js` - Fetch user info |

**Backend Routes:**
- `/api/v1/google-chat/*` - Bot-level operations
- `/api/v1/user-google-chat/*` - User-level operations

#### Google Calendar Integration (15% Complete)

| Component | Status | Description |
|-----------|--------|-------------|
| OAuth Scopes | ✅ Complete | `calendar` scope included in auth flow |
| OAuth Token Storage | ✅ Complete | Tokens stored in `users` table |
| Calendar Service | ❌ Missing | No `googleCalendarService.js` exists |
| Calendar Routes | ❌ Missing | No `/api/v1/calendar/*` routes |
| Event CRUD | ❌ Missing | Cannot create/read/update/delete events |
| Calendar Sync | ❌ Missing | No sync mechanism |
| Iframe View | ✅ Complete | Read-only embed for public calendars |

#### Database Schema for External Sync

| Table | External ID Field | Status |
|-------|-------------------|--------|
| `op_work_packages` | None | ❌ Needs `google_calendar_event_id` |
| `op_projects` | None | ❌ Needs `google_chat_space_id` |
| `conversations` | `conversation_uuid` (gchat_*) | ✅ Complete |

---

## Required API Integrations

### Phase 1: Google Calendar API Implementation

**Priority: HIGH**

#### 1.1 Create Calendar Service
```
File: services/googleCalendarService.js
```

| Method | Purpose | Google API |
|--------|---------|------------|
| `listCalendars()` | Get user's calendars | `calendar.calendarList.list()` |
| `getCalendar()` | Get calendar details | `calendar.calendars.get()` |
| `listEvents()` | Fetch events for date range | `calendar.events.list()` |
| `createEvent()` | Create new event | `calendar.events.insert()` |
| `updateEvent()` | Update existing event | `calendar.events.update()` |
| `deleteEvent()` | Delete event | `calendar.events.delete()` |
| `watchEvents()` | Set up push notifications | `calendar.events.watch()` |

#### 1.2 Create Calendar Routes
```
File: routes/calendar/index.js
```

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/calendars` | GET | List user's calendars |
| `/calendars/:id/events` | GET | List events |
| `/calendars/:id/events` | POST | Create event |
| `/calendars/:id/events/:eventId` | PUT | Update event |
| `/calendars/:id/events/:eventId` | DELETE | Delete event |
| `/webhook` | POST | Receive calendar change notifications |

#### 1.3 Database Schema Changes
```sql
ALTER TABLE op_work_packages 
  ADD COLUMN google_calendar_event_id VARCHAR(255),
  ADD COLUMN google_calendar_id VARCHAR(255),
  ADD COLUMN last_google_sync_at TIMESTAMP;

CREATE TABLE google_calendar_sync_log (
  id SERIAL PRIMARY KEY,
  work_package_id INTEGER REFERENCES op_work_packages(id),
  google_event_id VARCHAR(255),
  sync_direction VARCHAR(20), -- 'to_google' | 'from_google'
  sync_status VARCHAR(20), -- 'success' | 'failed' | 'conflict'
  sync_details JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);
```

---

### Phase 2: Work Package ↔ Calendar Event Sync

**Priority: HIGH**

#### 2.1 NOVE → Google Calendar (Push)

**Trigger Events:**
- Work package created with due date
- Work package due date changed
- Work package assigned to user
- Work package status changed to "In Progress"

**Event Mapping:**

| Work Package Field | Calendar Event Field |
|-------------------|---------------------|
| `subject` | `summary` |
| `description` | `description` |
| `start_date` | `start.date` (all-day) |
| `due_date` | `end.date` (all-day) |
| `assigned_to_uuid` → email | `attendees[]` |
| `project_name` | Prepended to summary |
| `priority` | Color-coded |

**Implementation:**

```javascript
// services/workPackageCalendarSync.js
async function syncWorkPackageToCalendar(workPackage, userAuth) {
  const calendarService = new GoogleCalendarService(userAuth);
  
  const event = {
    summary: `[${workPackage.project_name}] ${workPackage.subject}`,
    description: workPackage.description,
    start: { date: workPackage.start_date },
    end: { date: workPackage.due_date },
    attendees: [{ email: workPackage.assigned_to_email }],
    extendedProperties: {
      private: {
        nove_wp_uuid: workPackage.wp_uuid,
        nove_project_uuid: workPackage.project_uuid
      }
    }
  };
  
  if (workPackage.google_calendar_event_id) {
    return calendarService.updateEvent(event);
  } else {
    return calendarService.createEvent(event);
  }
}
```

#### 2.2 Google Calendar → NOVE (Pull)

**Trigger Events:**
- Webhook notification from Google
- Manual sync button
- Scheduled polling (fallback)

**Sync Logic:**

1. Receive webhook notification
2. Fetch event details from Google
3. Check `extendedProperties.private.nove_wp_uuid`
4. If exists: Update work package dates
5. If new event with NOVE attendee: Create work package (optional)

---

### Phase 3: Project ↔ Google Chat Space Sync

**Priority: MEDIUM**

#### 3.1 Database Schema Changes
```sql
ALTER TABLE op_projects
  ADD COLUMN google_chat_space_id VARCHAR(255),
  ADD COLUMN google_chat_space_name VARCHAR(255);

CREATE TABLE project_chat_messages (
  id SERIAL PRIMARY KEY,
  project_id INTEGER REFERENCES op_projects(id),
  google_message_id VARCHAR(255),
  message_text TEXT,
  sender_email VARCHAR(255),
  sender_name VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### 3.2 Features

| Feature | Description | Direction |
|---------|-------------|-----------|
| Link Project to Space | Associate a project with existing Google Chat space | Manual |
| Post Activity to Chat | Send project activity updates to linked space | NOVE → Chat |
| Create Tasks from Chat | Parse messages for task creation commands | Chat → NOVE |
| Mention Notifications | Alert users mentioned in project chat | Bidirectional |

#### 3.3 Activity Notifications

When these events occur in NOVE, post to linked Google Chat space:
- New work package created
- Work package status changed
- New comment added
- Due date approaching (1 day, 1 hour)
- Work package completed

**Message Format (Card Message):**
```json
{
  "cards": [{
    "header": {
      "title": "New Task Created",
      "subtitle": "Project: Website Redesign"
    },
    "sections": [{
      "widgets": [{
        "decoratedText": {
          "topLabel": "Task",
          "text": "Design homepage mockup"
        }
      }, {
        "decoratedText": {
          "topLabel": "Assigned to",
          "text": "john@company.com"
        }
      }, {
        "decoratedText": {
          "topLabel": "Due Date",
          "text": "Dec 15, 2025"
        }
      }, {
        "buttonList": {
          "buttons": [{
            "text": "View in NOVE",
            "onClick": {
              "openLink": { "url": "https://nove.app/workpackages/123" }
            }
          }]
        }
      }]
    }]
  }]
}
```

---

### Phase 4: Advanced Bidirectional Sync

**Priority: LOW**

#### 4.1 Chat Command Integration

Allow users to interact with NOVE via Google Chat commands:

| Command | Action |
|---------|--------|
| `/nove create task "Title"` | Create work package |
| `/nove list tasks` | Show assigned tasks |
| `/nove update task 123 status done` | Update task status |
| `/nove log time 123 2h` | Log time entry |
| `/nove summary` | Show project summary |

#### 4.2 Smart Suggestions

When a message contains task-like patterns:
- "We need to..." → Suggest creating a task
- "Can you finish X by Friday?" → Suggest creating task with due date
- "@john please review" → Suggest assigning to John

#### 4.3 Calendar Meeting Integration

When a Google Calendar meeting is created with NOVE users:
- Auto-create a project meeting record
- Link to Google Meet
- Sync attendees

---

## Implementation Timeline

### Sprint 1 (2 weeks): Calendar Foundation
- [ ] Create `googleCalendarService.js`
- [ ] Create `/api/v1/calendar/*` routes
- [ ] Add database columns for sync tracking
- [ ] Basic event listing in frontend

### Sprint 2 (2 weeks): Work Package → Calendar Sync
- [ ] Create sync service
- [ ] Implement push sync on WP create/update
- [ ] Add sync status indicators in UI
- [ ] Handle sync errors gracefully

### Sprint 3 (2 weeks): Calendar → NOVE Sync
- [ ] Set up Google Calendar webhooks
- [ ] Implement pull sync logic
- [ ] Conflict resolution UI
- [ ] Manual sync button

### Sprint 4 (2 weeks): Chat-Project Integration
- [ ] Link projects to Chat spaces
- [ ] Activity notification cards
- [ ] Message history view in project

### Sprint 5 (2 weeks): Advanced Features
- [ ] Chat commands
- [ ] Smart suggestions
- [ ] Meeting integration
- [ ] Sync dashboard/analytics

---

## Technical Requirements

### Google Cloud Console Configuration

1. **Enable APIs:**
   - Google Calendar API
   - Google Chat API (already enabled)
   - Google People API (for contact info)

2. **OAuth Consent Screen:**
   - Add scopes:
     - `https://www.googleapis.com/auth/calendar`
     - `https://www.googleapis.com/auth/calendar.events`

3. **Pub/Sub for Webhooks:**
   - Create topic for calendar notifications
   - Configure push endpoint

### Environment Variables

```env
# Already configured
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
GOOGLE_SERVICE_ACCOUNT_EMAIL=xxx
GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY=xxx

# Need to add
GOOGLE_CALENDAR_WEBHOOK_SECRET=xxx
GOOGLE_PUBSUB_TOPIC=projects/xxx/topics/calendar-notifications
```

### Frontend Components Needed

| Component | Purpose |
|-----------|---------|
| `CalendarSyncSettings` | Configure which calendar to sync to |
| `CalendarEventPreview` | Show linked calendar event |
| `SyncStatusIndicator` | Show sync status on work packages |
| `ChatSpaceSelector` | Link project to Chat space |
| `ProjectChatPanel` | View linked Chat messages |

---

## Risk Assessment

| Risk | Impact | Mitigation |
|------|--------|------------|
| OAuth token expiration | High | Implement robust refresh mechanism (already done) |
| Webhook delivery failures | Medium | Implement polling fallback |
| Sync conflicts | Medium | Create conflict resolution UI |
| Rate limiting | Low | Implement exponential backoff |
| Data consistency | High | Use transactions, sync logs |

---

## Success Metrics

1. **Calendar Sync:**
   - 95% of work packages with dates synced to Calendar within 5 seconds
   - <1% sync failure rate
   - Zero duplicate calendar events

2. **Chat Integration:**
   - Activity notifications delivered within 10 seconds
   - 100% of project chat spaces linked correctly
   - Command success rate >95%

---

## Next Steps

1. **Immediate:** Create `googleCalendarService.js` with basic CRUD operations
2. **This Week:** Add calendar routes and test with Postman
3. **Next Week:** Implement work package → calendar sync
4. **Review:** Test end-to-end flow with real users

---

*Document Version: 1.0*
*Last Updated: December 6, 2025*
*Author: NOVE Development Team*
