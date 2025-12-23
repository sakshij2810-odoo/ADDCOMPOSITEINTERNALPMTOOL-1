# Overview

This project is an internal project management (PM) tool for Addcomposites, aiming to optimize human resources through AI-powered daily task generation, simplified mobile-first interfaces, and deep integration with the Google ecosystem (Drive, Calendar, Meet, Chat). It ensures each employee has 1-3 clear daily tasks while providing comprehensive project management capabilities. The business vision is to streamline operations, improve employee productivity, and enhance communication. The tool also involves a clean room re-implementation of OpenProject features, built from scratch to maintain proprietary licensing while using OpenProject as a reference for enterprise-grade project management.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Core Architecture Pattern

The system uses a modular monolith backend (Express.js), a React-based frontend, and leverages existing Google infrastructure.

### Backend (Modular Monolith)

The backend (`Nove_Backend_Unified`) is a unified Express.js application handling authentication, user management, project lifecycle, task generation, company information, analytics, security, conversations, and Google Workspace integration. Database access uses `pg Pool` directly. The OpenProject module foundation includes 45 database tables and automatic database initialization. Key modules like Projects, Work Packages, and Work Package Detail View are complete, featuring full CRUD, DataTableV2 pattern, filtering, sorting, and comprehensive detail views. Project details include a dual navigation system (global sidebar, project-specific tabs) and an Activities API for project lifecycle events.

### Database Design

The primary database is PostgreSQL, accessed via raw SQL queries through `pg Pool`. The schema uses fact/dimension tables with standardized fields. The OpenProject module adds 45 `op_*` prefixed tables with automatic initialization and seeding. Production-ready performance indexes are implemented for efficiency.

### Frontend Architecture

The frontend is built with React 18, TypeScript, Material-UI (MUI) v5, Redux Toolkit for state management, Vite for building, and React Router v6 for routing. The Google Chat module is a pure Google Chat interface clone using the Google Chat API.

**Lazy Loading and Code Splitting**: All OpenProject route components use `React.lazy()` with `Suspense` for efficient loading.

**Rich Text Security**: `DOMPurify` is used for XSS protection in rich text content, offering configurable sanitization levels (`sanitizeHtml`, `sanitizeRichText`, `sanitizePlainText`).

#### DataTableV2 Pattern (CRITICAL)

All list views (work packages, tasks, projects) **must use the `DataTableV2` component**. This pattern ensures consistent UI/UX, reusable logic for pagination, filtering, searching, and column visibility. It requires `useTableV2State` hook, `masterColumns` definition, `tableProps`, `customCommandBar` for filters, `CustomBreadcrumbs`, and status tabs.

**Expandable Rows Feature**: DataTableV2 supports expandable rows with custom content rendering:
- Props: `expandableRows`, `expandedRowIds`, `onExpandToggle`, `renderExpandedContent`
- Use controlled state via `expandedRowIds` (array of row IDs) and `onExpandToggle` callback
- `renderExpandedContent: (row) => ReactNode` renders custom content when row is expanded
- Supports nested DataTableV2 tables inside expanded content (e.g., tasks within work package groups)
- Example: WorkPackageGroupsTab uses this to show tasks inside each group with lazy loading

#### StandardTableActions Pattern (CRITICAL)

All table row actions **must use the `StandardTableActions` component** for consistent action handling. It provides common actions (`onEditClick`, `onDeleteClick`, etc.) and supports simple icon-based actions (`otherActions`) or complex dropdown menus via `more` prop (using ContextMenu), automatically handling event propagation.

#### Assignee Selection Pattern (CRITICAL)

Assignee dropdowns in work packages **must show only project members**, not all users:
- Use `openProjectService.getProjectMembers(projectUuid)` to fetch available assignees
- Display profile photos with colored initials fallback using `stringToColor()`
- The backend auto-adds non-members to `op_members` table when assigned (ON CONFLICT DO NOTHING)
- Popovers (WorkpackageAssigneePopover) require `projectUuid` prop for correct filtering
- Cache is invalidated after successful assignment to reflect newly added members

#### Availability-Aware Task Assignment (CRITICAL)

The system includes dual-level availability checking before task assignment. **IMPORTANT**: Availability checking applies ONLY to Tasks (not Projects or Work Packages).

**Props for WorkpackageAssigneePopover**:
- `startDate`, `dueDate` - Date range for conflict detection
- `startTime`, `endTime` - Time slots for hourly conflict detection (optional)
- `wpId`, `projectId`, `wpSubject` - Context for approval workflow
- `isTask={true}` - MUST be set for Tasks; defaults to true but explicitly pass for clarity
- `checkAvailability` - Enable/disable checking (default: true)

**Dual-Level Conflict Checking Order**:
1. **Time Slot Conflicts (checked first)**: Hourly overlaps, full day blocks, outside working hours
   - Shows `TimeSlotConflictModal` with free slots and working hours summary
2. **Day-Level Conflicts (checked second)**: Weekends, holidays, leave
   - Shows `AssignmentConflictModal` with conflict reasons

**Views with Consistent Availability Checking**:
- `EmbeddedTasksTable.tsx` - Inline task table with assignee popover (isTask=true)
- `WorkPackagesTab.tsx` - Work packages list (isTask=true for tasks)
- `GanttTab.tsx` - Gantt chart with bulk assignment dialog (time slot + day-level checking)
- `MainTableView.tsx` - Main hierarchical view (isTask prop based on hierarchy level)

**Backend APIs**: `/api/v1/availability/check-time-slot-conflicts`, `/api/v1/availability`, `/api/v1/approval-workflow`
**Frontend components**: `TimeSlotConflictModal`, `AssignmentConflictModal`, `AvailabilityBadge` in `src/components/availability/`
**Database tables**: `op_availability_windows`, `op_public_holidays`, `op_assignment_rules`, `op_assignment_approval_requests`, `op_notification_events`

#### Time-Based Task Scheduling (NEW)

Work packages now support hourly time-based scheduling with conflict detection:
- **Database fields**: `start_time` (TIME) and `end_time` (TIME) columns in `op_work_packages`, plus `working_hours` (JSONB) and `work_location` (VARCHAR) in `users` table
- **WorkPackageDialog**: Time picker fields (type="time") for selecting task time slots in HH:MM format
- **Backend APIs**: 
  - POST `/api/v1/availability/check-time-slot-conflicts` - Detects hourly overlaps for assignee on specific date
  - POST `/api/v1/availability/fetch-working-hours/:userUuid` - Fetches/syncs working hours from Google Calendar
- **Conflict Types**:
  - `time_overlap`: Direct time slot overlap with existing task
  - `full_day_task`: Date-only task blocking entire working day
  - `outside_working_hours`: Requested time outside employee's working hours
- **API Response**: Includes `hasConflicts`, `isDayBlocked`, `freeSlots` (empty if day blocked), `summary` with available hours
- **Multi-day support**: Conflicts include `dateSpan` for tasks spanning multiple days

#### Google Calendar Sync Integration (NEW)

Tasks are synced to Google Calendar when created/updated:
- **GoogleSyncService**: `googleSyncService.syncWorkPackageToGoogle()` called after WP creation/update
- **Time-based events**: If `start_time` and `end_time` are set, creates timed Calendar events (not all-day)
- **All-day events**: For tasks with only dates (no time), creates all-day Calendar events
- **Google Tasks**: Creates task in assignee's Google Tasks list (via `op_member_task_lists` table)
- **Timezone**: Uses `Europe/Helsinki` timezone for all calendar events
- **Event updates**: Updates existing Calendar events when work packages are modified
- **Event deletion**: Removes Calendar events when work packages are deleted

#### Working Hours Periodic Sync (NEW)

The backend automatically syncs employee working hours from Google Calendar:
- **Scheduler Service**: `workingHoursSyncScheduler.js` runs every 4 hours
- **Initial sync**: On server startup, syncs working hours for users without working hours data
- **Database storage**: Stored in `users.working_hours` (JSONB) with per-day schedules (start/end times, location)
- **Default structure**: Mon-Fri 09:00-17:00 (office), Sat-Sun null (not working)
- **Timezone detection**: Fetches user's timezone from Google Calendar settings
- **Graceful handling**: Errors logged but don't stop the scheduler or other users' sync

#### Time Tracking Timer Pattern (CRITICAL)

The time tracking timer persists in localStorage during navigation:
- Timer state stored per user: `nove_time_tracker_timer_{user_uuid}` key
- State includes `{ startTime: number, running: boolean }`
- On stop, hours calculated as `Math.max(0.25, Math.round((seconds / 3600) * 4) / 4)` (15-minute increments, minimum 1 minute)
- Timer clears from localStorage when stopped; dialog opens with pre-filled hours
- User isolation prevents data leakage between different users on shared browsers

#### OpenProjectAutoSearch Pattern (CRITICAL)

For project selection in dialogs (Log Time, Log Cost, etc.):
- Use `OpenProjectAutoSearch` component instead of manual project state management
- Component handles its own data fetching with debounced search
- Props: `value`, `onChange`, `status`, `width`, `label`, `placeholder`
- Status filter uses lowercase values: `'active'`, `'archived'`, `'on_hold'`, or `'all'`

#### Real-time Notifications Pattern (CRITICAL)

The system supports real-time notifications via Socket.IO with toast messages (notistack):
- **Backend**: `socketEmitter.js` utility provides `emitToUser()` for sending notifications to specific users
- **Backend**: `server.js` handles `join-user-room` and `leave-user-room` events for user-specific rooms
- **Backend**: `notificationEventService.js` emits `notification:new` when creating notifications
- **Frontend**: `SocketProvider.tsx` joins user room on connect, listens for `notification:new`, shows toast via notistack
- **Frontend**: `NotificationsDrawer` merges socket and fetched notifications (fetched takes priority for accurate read state)
- **State Management**: Socket notifications are temporary; fetched notifications are authoritative
- Click-to-open: Opens detail dialog, marks as read via API, adds to fetchedNotifications
- Mark-all-as-read: Updates API, adds any socket-only notifications to fetchedNotifications

### Security Implementation

Authentication uses JWT tokens with Google OAuth 2.0. Authorization is handled via Role-Based Access Control (RBAC). Security features include CORS protection, rate limiting, and request validation.

#### Module Security (CRITICAL)

The security module uses `module_security` table to store module access permissions per role. Key features:
- **32 Default Modules**: Including OpenProject modules (Projects, Work Packages, Gantt Charts, Team Planner, Boards, Time & Costs, Members, Activity), Dashboard modules, and legacy modules
- **Auto-population**: When editing a role, missing modules are automatically added with default permissions (all disabled)
- **Module Keys**: Defined in `src/constants/enums.ts` as `MODULE_KEYS` enum with format `"ModuleName|SubmoduleName|TableName"`
- **Backend Endpoint**: `/api/v1/security/get-role-module-content-access-permission` returns role permissions with auto-populated missing modules

### API Features

A general record counts endpoint provides universal status counts. Deep Google integration supports OAuth2, Service Account Authentication, and interactions with Google Chat, Calendar, and Drive APIs. All paginated OpenProject module endpoints use a standardized success/error response schema via `formatPaginatedResponse` utility, ensuring consistent pagination metadata, filter/sort tracking, and ISO 8601 timestamps.

### Design Decisions

Key design decisions include deep integration with the Google ecosystem, a simplified mobile-first daily interface focusing on 1-3 tasks, and an "everything-as-project" model.

## Production Deployment Strategy

The system deploys on Replit Autoscale with an Express server (`production-server.js`) serving the static frontend and proxying API requests. `build-for-production.sh` compiles the frontend.

# External Dependencies

## Google Cloud Platform

- **Google Drive API**: Document storage.
- **Google Calendar API**: Employee availability.
- **Google Meet API**: Meeting integration.
- **Google Chat API**: Communication workflows.
- **Google OAuth 2.0**: Authentication.

## Database and Infrastructure

- **PostgreSQL**: Primary database.
- **pg (node-postgres)**: PostgreSQL client.
- **Redis**: Session management and caching (planned).

## Frontend Dependencies

- **Material-UI (MUI)**: Component library.
- **Redux Toolkit**: State management.
- **React Router**: Client-side routing.
- **Axios**: HTTP client.
- **Chart.js**: Visualizations.
- **DOMPurify**: HTML sanitization.

## Development and Deployment

- **Node.js 18+**: Runtime environment.
- **Express.js**: Web framework.
- **Socket.IO**: Real-time communication.
- **Vite**: Frontend build tool.

## Third-party Integrations

- **Addcomposites oy API**: Integration with existing company systems.
- **bcryptjs**: Password hashing.
- **jsonwebtoken**: JWT token handling.
- **helmet**: Security headers.
- **morgan**: HTTP request logging.