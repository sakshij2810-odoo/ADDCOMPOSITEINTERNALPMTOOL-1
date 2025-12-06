# Google Services Integration Roadmap

## Executive Summary

This document outlines the complete roadmap for achieving **fully bidirectional syncing** between NOVE Platform (OpenProject module) and Google Workspace services:
- **Google Chat Space Tasks** ↔ **NOVE Work Packages**
- **Google Calendar Tasks** ↔ **NOVE Work Packages**
- **Google Chat Spaces** ↔ **NOVE Projects**

---

## 🎯 PRIMARY REQUIREMENT (CRITICAL)

### Bidirectional Task/Work Package Sync

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                        BIDIRECTIONAL SYNC FLOW                               │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│   GOOGLE CHAT SPACE                           NOVE PLATFORM                  │
│   ┌─────────────────┐                        ┌─────────────────┐            │
│   │ Space: Organic  │◄──────────────────────►│ Project: Organic│            │
│   │ (2 members)     │      LINKED            │                 │            │
│   └─────────────────┘                        └─────────────────┘            │
│          │                                           │                       │
│          ▼                                           ▼                       │
│   ┌─────────────────┐                        ┌─────────────────┐            │
│   │ Task: Review    │◄──────────────────────►│ Work Package:   │            │
│   │ D1.2            │   AUTO-SYNC            │ Review D1.2     │            │
│   │ Due: Dec 17     │                        │ Due: Dec 17     │            │
│   │ Assigned: Pravin│                        │ Assigned: Pravin│            │
│   └─────────────────┘                        └─────────────────┘            │
│                                                                              │
│   GOOGLE CALENDAR                                                            │
│   ┌─────────────────┐                                                        │
│   │ Tasks Panel     │◄───────────────────────────────┘                      │
│   │ "Pending tasks" │   AUTO-SYNC                                            │
│   │ Review D1.2     │                                                        │
│   └─────────────────┘                                                        │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Core Requirements

| # | Requirement | Direction | Priority |
|---|-------------|-----------|----------|
| 1 | Task created in Google Chat Space → Create Work Package in NOVE | Chat → NOVE | **CRITICAL** |
| 2 | Google Chat Space mapped to NOVE Project | Mapping | **CRITICAL** |
| 3 | Work Package created in NOVE → Create Task in Google Chat Space | NOVE → Chat | **CRITICAL** |
| 4 | Work Package with due date → Create Google Calendar Task | NOVE → Calendar | **HIGH** |
| 5 | Task status changes sync both ways | Bidirectional | **HIGH** |
| 6 | Task assignment changes sync both ways | Bidirectional | **HIGH** |

---

## Current State Analysis

### What Already Exists

#### Google Chat Integration (70% Complete)

| Component | Status | Description |
|-----------|--------|-------------|
| Service Account Bot | ✅ Complete | `googleChatService.js` - Bot authentication |
| User OAuth Integration | ✅ Complete | `userGoogleChatService.js` - User-level API access |
| List Spaces | ✅ Complete | Fetch user's DMs and group chats |
| List Members | ✅ Complete | Get members of a space |
| List Messages | ✅ Complete | Fetch messages from spaces |
| Send Messages | ✅ Complete | Send text and card messages |
| Webhook Receiver | ✅ Complete | Receive real-time events |
| **Space Tasks API** | ❌ **MISSING** | **Cannot access tasks in spaces** |
| **Create Tasks in Space** | ❌ **MISSING** | **Cannot create tasks** |

#### Google Tasks API Integration (0% Complete)

| Component | Status | Description |
|-----------|--------|-------------|
| Tasks Service | ❌ **MISSING** | No `googleTasksService.js` |
| Tasks Routes | ❌ **MISSING** | No `/api/v1/tasks/*` routes |
| List Task Lists | ❌ **MISSING** | Cannot fetch user's task lists |
| CRUD Tasks | ❌ **MISSING** | Cannot create/read/update/delete tasks |
| OAuth Scope | ❌ **MISSING** | `tasks` scope not in auth flow |

#### Google Calendar Integration (15% Complete)

| Component | Status | Description |
|-----------|--------|-------------|
| OAuth Scopes | ✅ Complete | `calendar` scope included |
| Calendar Service | ❌ Missing | No service file |
| Calendar Routes | ❌ Missing | No routes |
| Iframe View | ✅ Complete | Read-only embed |

#### Project-Space Mapping (0% Complete)

| Component | Status | Description |
|-----------|--------|-------------|
| Database Schema | ❌ Missing | No `google_chat_space_id` column |
| Mapping UI | ❌ Missing | No UI to link project to space |
| Sync Logic | ❌ Missing | No auto-sync mechanism |

---

## Required API Integrations

### API #1: Google Tasks API (NEW - CRITICAL)

**Purpose:** Access and manage tasks in Google Tasks (shown in Calendar and Chat)

**API Documentation:** https://developers.google.com/tasks/reference/rest

**Required OAuth Scope:**
```
https://www.googleapis.com/auth/tasks
```

**Key Endpoints:**

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `tasklists.list` | GET | List all task lists |
| `tasks.list` | GET | List tasks in a task list |
| `tasks.get` | GET | Get a specific task |
| `tasks.insert` | POST | Create a new task |
| `tasks.update` | PUT | Update a task |
| `tasks.delete` | DELETE | Delete a task |
| `tasks.move` | POST | Move task position |

**Task Object Structure:**
```json
{
  "id": "task_id",
  "title": "Review D1.2",
  "notes": "Finish list of abbreviations",
  "status": "needsAction | completed",
  "due": "2025-12-17T00:00:00.000Z",
  "completed": null,
  "parent": "parent_task_id",
  "position": "00000000000000000001",
  "links": [
    {
      "type": "email | file",
      "link": "https://...",
      "description": "Related document"
    }
  ]
}
```

### API #2: Google Chat Space Tasks (NEW - CRITICAL)

**Important Discovery:** Google Chat Spaces have a built-in Tasks feature that appears in the "Tasks" panel. However, this is **NOT** directly accessible via the Google Tasks API.

**How Google Chat Space Tasks Work:**
1. Tasks created in a Space are stored as "Space Tasks"
2. They are linked to the Space and visible to all members
3. They can be assigned to specific members
4. They appear in assigned user's Google Calendar Tasks panel

**API Access Options:**

| Option | Feasibility | Notes |
|--------|-------------|-------|
| Google Chat API - Tasks endpoint | ⚠️ Limited | Chat API v1 has limited task support |
| Google Tasks API | ✅ Accessible | Tasks assigned to users appear here |
| Webhooks for task creation | ⚠️ Limited | Need to monitor for `TASK` event type |

**Strategy:** 
1. Use Google Chat webhook to detect task creation events in spaces
2. Use Google Tasks API to manage tasks for individual users
3. Store mapping between Space tasks and NOVE work packages

### API #3: Google Calendar API

**Purpose:** Create calendar events for work packages with due dates

**Required OAuth Scopes:**
```
https://www.googleapis.com/auth/calendar
https://www.googleapis.com/auth/calendar.events
```

---

## Implementation Phases

### Phase 1: Foundation (Sprint 1-2) - CRITICAL

#### 1.1 Add OAuth Scope for Tasks

**File:** `utils/google-auth.js`

```javascript
const SCOPES = [
  // Existing scopes...
  'https://www.googleapis.com/auth/chat.spaces',
  'https://www.googleapis.com/auth/chat.messages',
  // NEW: Add Tasks scope
  'https://www.googleapis.com/auth/tasks',
  'https://www.googleapis.com/auth/tasks.readonly',
];
```

**Action Required:** Users must re-authenticate to grant Tasks permission.

#### 1.2 Create Google Tasks Service

**File:** `services/googleTasksService.js`

```javascript
const { google } = require('googleapis');

class GoogleTasksService {
  constructor(auth) {
    this.tasks = google.tasks({ version: 'v1', auth });
  }

  // List all task lists
  async listTaskLists() {
    const response = await this.tasks.tasklists.list();
    return response.data.items || [];
  }

  // Get tasks from a specific list
  async listTasks(taskListId, options = {}) {
    const response = await this.tasks.tasks.list({
      tasklist: taskListId,
      showCompleted: options.showCompleted ?? true,
      showHidden: options.showHidden ?? false,
      maxResults: options.maxResults ?? 100,
    });
    return response.data.items || [];
  }

  // Create a new task
  async createTask(taskListId, task) {
    const response = await this.tasks.tasks.insert({
      tasklist: taskListId,
      requestBody: {
        title: task.title,
        notes: task.notes,
        due: task.dueDate ? new Date(task.dueDate).toISOString() : null,
        status: 'needsAction',
      },
    });
    return response.data;
  }

  // Update a task
  async updateTask(taskListId, taskId, updates) {
    const response = await this.tasks.tasks.update({
      tasklist: taskListId,
      task: taskId,
      requestBody: updates,
    });
    return response.data;
  }

  // Complete a task
  async completeTask(taskListId, taskId) {
    return this.updateTask(taskListId, taskId, {
      status: 'completed',
      completed: new Date().toISOString(),
    });
  }

  // Delete a task
  async deleteTask(taskListId, taskId) {
    await this.tasks.tasks.delete({
      tasklist: taskListId,
      task: taskId,
    });
    return true;
  }
}

module.exports = GoogleTasksService;
```

#### 1.3 Create Google Calendar Service

**File:** `services/googleCalendarService.js`

```javascript
const { google } = require('googleapis');

class GoogleCalendarService {
  constructor(auth) {
    this.calendar = google.calendar({ version: 'v3', auth });
  }

  async listCalendars() {
    const response = await this.calendar.calendarList.list();
    return response.data.items || [];
  }

  async listEvents(calendarId, timeMin, timeMax) {
    const response = await this.calendar.events.list({
      calendarId,
      timeMin: timeMin.toISOString(),
      timeMax: timeMax.toISOString(),
      singleEvents: true,
      orderBy: 'startTime',
    });
    return response.data.items || [];
  }

  async createEvent(calendarId, event) {
    const response = await this.calendar.events.insert({
      calendarId,
      requestBody: event,
    });
    return response.data;
  }

  async updateEvent(calendarId, eventId, event) {
    const response = await this.calendar.events.update({
      calendarId,
      eventId,
      requestBody: event,
    });
    return response.data;
  }

  async deleteEvent(calendarId, eventId) {
    await this.calendar.events.delete({ calendarId, eventId });
    return true;
  }
}

module.exports = GoogleCalendarService;
```

#### 1.4 Database Schema Changes

```sql
-- Add Google sync columns to work packages
ALTER TABLE op_work_packages 
  ADD COLUMN google_task_id VARCHAR(255),
  ADD COLUMN google_task_list_id VARCHAR(255),
  ADD COLUMN google_calendar_event_id VARCHAR(255),
  ADD COLUMN google_chat_space_id VARCHAR(255),
  ADD COLUMN google_sync_enabled BOOLEAN DEFAULT true,
  ADD COLUMN last_google_sync_at TIMESTAMP,
  ADD COLUMN google_sync_direction VARCHAR(20); -- 'to_google', 'from_google', 'bidirectional'

-- Add Google Chat Space mapping to projects
ALTER TABLE op_projects
  ADD COLUMN google_chat_space_id VARCHAR(255),
  ADD COLUMN google_chat_space_name VARCHAR(255),
  ADD COLUMN google_task_list_id VARCHAR(255),
  ADD COLUMN google_sync_enabled BOOLEAN DEFAULT true;

-- Sync log for debugging and conflict resolution
CREATE TABLE google_sync_log (
  id SERIAL PRIMARY KEY,
  entity_type VARCHAR(50) NOT NULL, -- 'work_package', 'project'
  entity_id INTEGER NOT NULL,
  google_resource_type VARCHAR(50), -- 'task', 'calendar_event', 'chat_message'
  google_resource_id VARCHAR(255),
  sync_direction VARCHAR(20) NOT NULL, -- 'push', 'pull'
  sync_status VARCHAR(20) NOT NULL, -- 'success', 'failed', 'conflict', 'pending'
  sync_details JSONB,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Mapping table for Space Tasks to Work Packages
CREATE TABLE google_space_task_mapping (
  id SERIAL PRIMARY KEY,
  google_space_id VARCHAR(255) NOT NULL,
  google_task_id VARCHAR(255) NOT NULL,
  work_package_id INTEGER REFERENCES op_work_packages(id),
  project_id INTEGER REFERENCES op_projects(id),
  sync_status VARCHAR(20) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(google_space_id, google_task_id)
);
```

---

### Phase 2: Project ↔ Space Mapping (Sprint 3) - CRITICAL

#### 2.1 Link Project to Google Chat Space

**Frontend UI Required:**
- Project Settings → Google Integration tab
- Dropdown to select from user's Google Chat Spaces
- "Link Space" button

**API Endpoint:**

```javascript
// POST /api/v1/openproject/projects/:projectUuid/link-google-space
router.post('/projects/:projectUuid/link-google-space', async (req, res) => {
  const { projectUuid } = req.params;
  const { google_space_id, google_space_name } = req.body;

  await pool.query(`
    UPDATE op_projects 
    SET google_chat_space_id = $1, 
        google_chat_space_name = $2,
        google_sync_enabled = true
    WHERE project_uuid = $3
  `, [google_space_id, google_space_name, projectUuid]);

  // Trigger initial sync of existing tasks
  await syncExistingTasksFromSpace(google_space_id, projectUuid);

  return res.json({ success: true });
});
```

#### 2.2 Auto-Create Project for New Space (Optional)

When a new Space is created with NOVE bot:
1. Webhook receives `ADDED_TO_SPACE` event
2. Prompt user: "Create NOVE project for this space?"
3. If yes, create project with space name

---

### Phase 3: Task Sync - Google Chat → NOVE (Sprint 4) - CRITICAL

#### 3.1 Webhook Handler for Task Events

**File:** `routes/googleChat/index.js` (enhance existing)

```javascript
router.post('/webhook', async (req, res) => {
  const { type, space, message, user, task } = req.body;

  console.log('📨 [GOOGLE CHAT WEBHOOK] Event type:', type);

  // Handle task-related events
  if (type === 'CARD_CLICKED' && req.body.action?.actionMethodName === 'createTask') {
    // Task created via bot card
    await handleTaskCreation(space, task, user);
  }

  // Handle message that might contain task creation
  if (type === 'MESSAGE' && message) {
    // Check if message is a task creation command
    if (message.text?.startsWith('/task') || message.argumentText?.includes('create task')) {
      await handleTaskCreationFromMessage(space, message, user);
    }
  }

  res.json({ text: 'Event processed' });
});

async function handleTaskCreation(space, taskData, creator) {
  const spaceId = extractSpaceId(space.name);
  
  // Find linked project
  const projectResult = await pool.query(
    'SELECT * FROM op_projects WHERE google_chat_space_id = $1',
    [spaceId]
  );

  if (projectResult.rows.length === 0) {
    console.log('⚠️ No project linked to space:', spaceId);
    return;
  }

  const project = projectResult.rows[0];

  // Create work package
  const wpResult = await pool.query(`
    INSERT INTO op_work_packages (
      project_id, subject, description, status_id, 
      google_task_id, google_chat_space_id, author_uuid
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    RETURNING *
  `, [
    project.id,
    taskData.title,
    taskData.notes || '',
    1, // Default status
    taskData.id,
    spaceId,
    await findUserByGoogleId(creator.name)
  ]);

  console.log('✅ Work package created from Chat task:', wpResult.rows[0].wp_uuid);

  // Log sync
  await logSync('work_package', wpResult.rows[0].id, 'task', taskData.id, 'pull', 'success');
}
```

#### 3.2 Polling for Space Tasks (Fallback)

Since webhooks may not capture all task events, implement polling:

```javascript
// services/googleChatTaskSync.js

async function pollSpaceTasksForProject(project) {
  const auth = await getServiceAccountAuth();
  const userAuth = await getUserAuthForProject(project.id);
  
  // Get tasks from the linked space
  const spaceTasks = await getSpaceTasks(userAuth, project.google_chat_space_id);
  
  for (const task of spaceTasks) {
    // Check if task exists in NOVE
    const existing = await pool.query(
      'SELECT * FROM google_space_task_mapping WHERE google_task_id = $1',
      [task.id]
    );

    if (existing.rows.length === 0) {
      // New task - create work package
      await createWorkPackageFromTask(project, task);
    } else {
      // Existing task - check for updates
      await syncTaskUpdates(existing.rows[0], task);
    }
  }
}

// Run every 5 minutes
setInterval(async () => {
  const projects = await pool.query(
    'SELECT * FROM op_projects WHERE google_sync_enabled = true AND google_chat_space_id IS NOT NULL'
  );
  
  for (const project of projects.rows) {
    await pollSpaceTasksForProject(project);
  }
}, 5 * 60 * 1000);
```

---

### Phase 4: Task Sync - NOVE → Google (Sprint 5) - CRITICAL

#### 4.1 Work Package Creation Trigger

When a work package is created in NOVE, sync to Google:

```javascript
// In workPackages.js - after INSERT

async function onWorkPackageCreated(workPackage, project) {
  if (!project.google_sync_enabled || !project.google_chat_space_id) {
    return; // No sync configured
  }

  const userAuth = await getUserAuth(workPackage.author_uuid);

  // 1. Create task in Google Tasks
  const googleTask = await createGoogleTask(userAuth, {
    title: `[${project.name}] ${workPackage.subject}`,
    notes: workPackage.description,
    dueDate: workPackage.due_date,
  });

  // 2. If due date exists, also create calendar event
  if (workPackage.due_date) {
    const calendarEvent = await createCalendarEvent(userAuth, {
      summary: `[${project.name}] ${workPackage.subject}`,
      description: workPackage.description,
      start: { date: workPackage.start_date || workPackage.due_date },
      end: { date: workPackage.due_date },
    });

    await updateWorkPackage(workPackage.id, {
      google_calendar_event_id: calendarEvent.id,
    });
  }

  // 3. Post notification to Google Chat Space
  await postToGoogleChat(project.google_chat_space_id, {
    cards: [{
      header: { title: '📋 New Task Created', subtitle: project.name },
      sections: [{
        widgets: [
          { decoratedText: { topLabel: 'Task', text: workPackage.subject } },
          { decoratedText: { topLabel: 'Assigned to', text: workPackage.assigned_to_name || 'Unassigned' } },
          { decoratedText: { topLabel: 'Due Date', text: formatDate(workPackage.due_date) || 'No due date' } },
          { buttonList: { buttons: [{
            text: 'View in NOVE',
            onClick: { openLink: { url: `${APP_URL}/workpackages/${workPackage.wp_uuid}` } }
          }]}}
        ]
      }]
    }]
  });

  // Update work package with Google IDs
  await pool.query(`
    UPDATE op_work_packages 
    SET google_task_id = $1, google_task_list_id = $2, last_google_sync_at = NOW()
    WHERE id = $3
  `, [googleTask.id, googleTask.taskListId, workPackage.id]);

  await logSync('work_package', workPackage.id, 'task', googleTask.id, 'push', 'success');
}
```

#### 4.2 Work Package Update Trigger

```javascript
async function onWorkPackageUpdated(workPackage, changes, project) {
  if (!project.google_sync_enabled || !workPackage.google_task_id) {
    return;
  }

  const userAuth = await getUserAuth(workPackage.modified_by_uuid);

  // Update Google Task
  await updateGoogleTask(userAuth, workPackage.google_task_list_id, workPackage.google_task_id, {
    title: `[${project.name}] ${workPackage.subject}`,
    notes: workPackage.description,
    due: workPackage.due_date ? new Date(workPackage.due_date).toISOString() : null,
    status: workPackage.status_is_closed ? 'completed' : 'needsAction',
  });

  // Update Calendar Event if exists
  if (workPackage.google_calendar_event_id) {
    await updateCalendarEvent(userAuth, 'primary', workPackage.google_calendar_event_id, {
      summary: `[${project.name}] ${workPackage.subject}`,
      start: { date: workPackage.start_date || workPackage.due_date },
      end: { date: workPackage.due_date },
    });
  }

  // Post update notification to Chat (optional, for significant changes)
  if (changes.includes('status') || changes.includes('assigned_to')) {
    await postUpdateNotification(project.google_chat_space_id, workPackage, changes);
  }
}
```

---

### Phase 5: Calendar Integration (Sprint 6) - HIGH

#### 5.1 Task Panel in Calendar

The "Pending tasks" panel in Google Calendar shows tasks from Google Tasks API.

**Sync Logic:**
- When work package has due date → Create Google Task (already covered)
- Tasks appear in Calendar's task panel automatically

#### 5.2 Calendar Events for Meetings/Milestones

For work packages with type "Milestone" or "Meeting":

```javascript
async function syncMilestoneToCalendar(workPackage, project) {
  const event = {
    summary: `🎯 [${project.name}] ${workPackage.subject}`,
    description: workPackage.description,
    start: { date: workPackage.due_date },
    end: { date: workPackage.due_date },
    colorId: '11', // Red for milestone
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'email', minutes: 24 * 60 }, // 1 day before
        { method: 'popup', minutes: 60 }, // 1 hour before
      ],
    },
  };

  return await calendarService.createEvent('primary', event);
}
```

---

## Implementation Timeline

| Sprint | Duration | Focus | Deliverables |
|--------|----------|-------|--------------|
| 1 | 2 weeks | Foundation | Tasks API service, Calendar service, OAuth scope update |
| 2 | 2 weeks | Database | Schema changes, migration scripts |
| 3 | 2 weeks | Project-Space Mapping | UI for linking, initial sync |
| 4 | 2 weeks | Chat → NOVE Sync | Webhook handler, polling, task creation |
| 5 | 2 weeks | NOVE → Chat Sync | Auto-sync on create/update, notifications |
| 6 | 1 week | Calendar Sync | Calendar events, task panel integration |
| 7 | 1 week | Testing & Polish | End-to-end testing, conflict resolution |

---

## Technical Requirements

### Google Cloud Console Configuration

1. **Enable APIs:**
   - Google Tasks API (**NEW**)
   - Google Calendar API
   - Google Chat API (already enabled)

2. **OAuth Consent Screen - Add Scopes:**
   ```
   https://www.googleapis.com/auth/tasks
   https://www.googleapis.com/auth/tasks.readonly
   https://www.googleapis.com/auth/calendar
   https://www.googleapis.com/auth/calendar.events
   ```

3. **Webhook Configuration:**
   - Ensure Chat webhook receives task events
   - Set up Calendar push notifications (optional)

### Environment Variables

```env
# Already configured
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
GOOGLE_SERVICE_ACCOUNT_EMAIL=xxx
GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY=xxx

# Application URL for links in notifications
NOVE_APP_URL=https://your-app-url.replit.app
```

---

## Frontend Components Needed

| Component | Location | Purpose |
|-----------|----------|---------|
| `GoogleSpaceSelector` | Project Settings | Select and link Google Chat Space |
| `GoogleSyncStatus` | Work Package List | Show sync status indicator |
| `GoogleTaskPreview` | Work Package Detail | Show linked Google Task |
| `CalendarEventPreview` | Work Package Detail | Show linked Calendar event |
| `SyncSettingsPanel` | Project Settings | Enable/disable sync, configure options |
| `GoogleSyncLog` | Admin Panel | View sync history and errors |

---

## Sync Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          SYNC FLOW DIAGRAM                               │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  USER ACTION                    SYNC TRIGGERS                            │
│  ───────────────────────────────────────────────────────────────────    │
│                                                                          │
│  Create Task in Chat Space  ──► Webhook ──► Create Work Package         │
│                                    │                                     │
│                                    ▼                                     │
│                              Store mapping                               │
│                                    │                                     │
│                                    ▼                                     │
│                           Log sync success                               │
│                                                                          │
│  ───────────────────────────────────────────────────────────────────    │
│                                                                          │
│  Create Work Package in NOVE ──► Create Google Task                     │
│                                    │                                     │
│                                    ├──► Create Calendar Event (if due)  │
│                                    │                                     │
│                                    └──► Post notification to Chat        │
│                                                                          │
│  ───────────────────────────────────────────────────────────────────    │
│                                                                          │
│  Update Task in Chat       ──► Poll/Webhook ──► Update Work Package     │
│                                                                          │
│  Update Work Package       ──► Update Google Task                       │
│                                    │                                     │
│                                    └──► Update Calendar Event           │
│                                                                          │
│  ───────────────────────────────────────────────────────────────────    │
│                                                                          │
│  Complete Task in Chat     ──► Mark Work Package as Done                │
│                                                                          │
│  Complete Work Package     ──► Mark Google Task as Completed            │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## Risk Assessment

| Risk | Impact | Mitigation |
|------|--------|------------|
| OAuth token expiration | High | Robust refresh mechanism (exists) |
| API rate limiting | Medium | Exponential backoff, batch operations |
| Webhook missed events | Medium | Polling fallback every 5 minutes |
| Sync conflicts | Medium | Last-write-wins with conflict log |
| User permission issues | High | Check permissions before sync, clear error messages |

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Task sync latency (Chat → NOVE) | < 10 seconds |
| Task sync latency (NOVE → Chat) | < 5 seconds |
| Sync success rate | > 99% |
| Conflict rate | < 1% |
| User adoption (projects with sync enabled) | > 80% |

---

## Next Steps (Immediate Actions)

1. ✅ **Add Tasks scope** to OAuth flow in `google-auth.js`
2. ⏳ **Create `googleTasksService.js`** with CRUD operations
3. ⏳ **Create `googleCalendarService.js`** with CRUD operations
4. ⏳ **Add database columns** for Google sync tracking
5. ⏳ **Create Project-Space linking UI** in project settings
6. ⏳ **Enhance webhook handler** to process task events

---

*Document Version: 2.0*
*Last Updated: December 6, 2025*
*Author: NOVE Development Team*
