# Overview

This project is an internal project management (PM) tool designed for Addcomposites, aiming to optimize human resources. It provides AI-powered daily task generation, a simplified mobile-first interface, and deep integration with the Google ecosystem (Drive, Calendar, Meet, Chat). The tool ensures each employee receives 1-3 clear daily tasks while offering comprehensive project management capabilities. The business vision is to streamline operations, improve employee productivity, and enhance communication. It also involves a clean room re-implementation of OpenProject features, built from scratch for proprietary licensing while using OpenProject as a reference for enterprise-grade project management.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Core Architecture Pattern

The system employs a modular monolith backend (Express.js), a React-based frontend, and leverages existing Google infrastructure.

### Backend

The backend (`Nove_Backend_Unified`) is an Express.js application responsible for authentication, user management, project lifecycle, task generation, company information, analytics, security, conversations, and Google Workspace integration. It directly uses `pg Pool` for database access. The OpenProject module foundation includes 45 database tables and automatic database initialization. Key modules like Projects, Work Packages, and Work Package Detail View feature full CRUD, DataTableV2 pattern, filtering, sorting, and comprehensive detail views.

### Database Design

The primary database is PostgreSQL, accessed via raw SQL queries. The schema uses fact/dimension tables with standardized fields, and the OpenProject module adds 45 `op_*` prefixed tables with automatic initialization.

### Frontend Architecture

The frontend is built with React 18, TypeScript, Material-UI (MUI) v5, Redux Toolkit for state management, Vite for building, and React Router v6 for routing. It utilizes lazy loading and code splitting for efficiency and `DOMPurify` for XSS protection in rich text content.

#### UI/UX Patterns

-   **DataTableV2 Pattern**: All list views (work packages, tasks, projects) must use the `DataTableV2` component for consistent UI/UX, reusable logic for pagination, filtering, searching, column visibility, and expandable rows.
-   **Filter Architecture Pattern**: Two-layer filtering is used across all project module views:
    -   **Backend (server-side)**: `search` (text), `status`, `my_projects`, `favourite`, `sort_by` — sent as query params to API, supports full-dataset pagination.
    -   **Client-side (post-fetch)**: `owner`, `collaborator`, `dateRange` — applied via `useMemo` on the page of fetched results. These are not yet supported as backend params for the projects endpoint.
    -   **HierarchySearchFilters Component**: Expects object-based props (`selectedProject: Project | null`, `setSelectedProject`, etc.) — NOT string-based props. Status multiselect is synced to `otherCustomStateProperties.status` (→ backend). Status counts use `openProjectService.getStatusCounts()`, NOT `generalApiService.getRecordCounts()`.
    -   **Tree View (MainTableView)**: All filters (project/WP/task/subtask search, status, priority, owner, collaborator, dateRange) are client-side on loaded data. Load limit: 2000 WPs, 500 projects. `filteredWorkPackages` and `filteredProjects` useMemos are used in all tree renders.
-   **StandardTableActions Pattern**: All table row actions must use the `StandardTableActions` component for consistent action handling.
-   **Assignee Selection Pattern**: Assignee dropdowns in work packages must show only project members, fetched via `openProjectService.getProjectMembers(projectUuid)`.
-   **OpenProjectAutoSearch Pattern**: For project selection in dialogs, the `OpenProjectAutoSearch` component must be used.

#### Availability-Aware Task Assignment

The system includes dual-level availability checking for tasks (not projects or work packages) before assignment. This involves checking for time slot conflicts (hourly overlaps, full day blocks, outside working hours) and day-level conflicts (weekends, holidays, leave). Dedicated modals (`TimeSlotConflictModal`, `AssignmentConflictModal`) and backend APIs (`/api/v1/availability/check-time-slot-conflicts`, `/api/v1/availability`) support this feature.

#### Time-Based Task Scheduling

Work packages support hourly time-based scheduling with conflict detection, utilizing `start_time` and `end_time` database fields. Conflict types include `time_overlap`, `full_day_task`, and `outside_working_hours`.

#### Google Calendar Sync Integration

Tasks are synced to Google Calendar upon creation/update. Time-based tasks create timed events, while date-only tasks create all-day events. Tasks are also added to the assignee's Google Tasks list. The system uses `Europe/Helsinki` timezone for all calendar events.

#### Working Hours Periodic Sync

A backend scheduler (`workingHoursSyncScheduler.js`) automatically syncs employee working hours from Google Calendar every 4 hours, storing them in `users.working_hours` (JSONB).

#### Time Tracking Timer Pattern

The time tracking timer persists state in `localStorage` across navigation, storing `{ startTime, running }` per user. On stop, hours are calculated in 15-minute increments (minimum 1 minute).

#### Real-time Notifications Pattern

The system supports real-time notifications via Socket.IO and notistack toast messages. The backend emits `notification:new` events, and the frontend listens, merging socket and fetched notifications.

#### Client Portal

A separate client portal allows external clients read-only access to shared project information:

-   **Architecture**: Completely separate authentication system from internal app using email/password (not Google OAuth)
-   **Database Tables**: `client_accounts`, `client_shared_resources`, `client_activity_log` with `client_portal_schema.sql`
-   **Backend Routes**: `/api/v1/client-portal/auth/*` for authentication, `/api/v1/client-portal/shared/*` for read-only data, `/api/v1/client-portal/admin/*` for admin management
-   **Frontend Routes**: `/portal` landing page, `/client-portal/login` for client login, `/client-portal/dashboard` and `/client-portal/gantt/:shareUuid` for viewing shared resources
-   **Security**: Separate JWT tokens with `type:'client'` discriminator, passwords hashed with bcrypt (10 rounds), `authenticateClient` middleware for protected routes
-   **Admin Management**: Internal admins can create/manage client accounts and configure per-share visibility (progress, dates, assignees, subtasks) via `/management/clients`
-   **Storage Token**: `client_portal_token` in localStorage (separate from main app's `accessToken`)

#### Odoo Connector

The system includes a built-in Odoo Online integration for syncing projects and tasks:

-   **Settings Page**: `/management/odoo-connector` — configure Odoo URL, database name, email, and API key; toggle weekly auto-sync
-   **Connection Test**: Validates credentials against Odoo's JSON-RPC API before saving
-   **Project Sync**: `services/odooSyncService.js` — authenticates via Odoo JSON-RPC, fetches `project.project` records, maps fields, creates/updates projects in `op_projects` with `odoo_id` for deduplication
-   **Task Sync**: Fetches all `project.task` records (limit 5000) for Odoo-synced projects; supports top-level tasks and sub-tasks via two-pass sync using `parent_task_uuid`
-   **Status Mapping**: Uses Odoo `state` field first (`1_done`→Done, `1_canceled`→Cancelled, `04_waiting_normal`→Not Assigned), then falls back to stage name patterns. All 6 Odoo-native statuses are mapped: Not Assigned, Assigned, Working on it, Stuck, Done, Cancelled
-   **Assignee Matching**: Fetches `res.users` from Odoo in one batch call to build ID→name map, then ILIKE-matches names against active users in `users` table
-   **Progress & Hours**: Syncs `progress` → `done_ratio` and `effective_hours` → `spent_hours` from Odoo
-   **Member Sync**: Project manager and created_by names are auto-added to `op_members` upon project sync
-   **Incremental Sync**: Tracks `last_synced_odoo_id` so each sync only fetches projects added after the previous run; "Reset Cursor" available to re-fetch all
-   **Scheduler**: `services/odooSyncScheduler.js` — checks weekly sync flag every 7 days and triggers automatic sync if enabled
-   **Sync History**: `odoo_sync_log` table stores all sync runs with status, counts, duration, and error messages
-   **Database Tables**: `odoo_sync_config` (credentials + state), `odoo_sync_log` (history); `op_projects` extended with `odoo_id` column, `op_work_packages` extended with `odoo_task_id` column
-   **API Routes**: `GET/POST /api/v1/odoo/config`, `POST /api/v1/odoo/test-connection`, `POST /api/v1/odoo/sync`, `POST /api/v1/odoo/reset-cursor`, `GET /api/v1/odoo/logs`

#### Import / Export Pattern

The system supports bulk import and export of the full project hierarchy (Project → Work Package → Task → Sub-Task) from all global project views (List, Kanban, Gantt, Tree).

-   **Frontend Components**: `ImportExportButton` (placed next to ViewSwitcher in all views) and `ImportExportDialog` (modal with Import/Export tabs), both in `src/components/openproject/`
-   **Backend Endpoints**: `POST /api/v1/openproject/import` for bulk creation, `GET /api/v1/openproject/export` for full hierarchy export
-   **Supported Formats**: Text (.txt with `#/##/###/####` hierarchy markers), CSV (flat table with Type column), Excel (.xlsx with 4 sheets: Projects, Work Packages, Tasks, Sub-Tasks)
-   **Sample Files**: Downloadable from the Import tab for all 3 formats
-   **Text Format**: Uses `# PROJECT`, `## WORK PACKAGE`, `### TASK`, `#### SUB-TASK` section markers with `Key: Value` fields

#### Share Functionality Pattern

Sharing resources with clients is available across all view types:

-   **ShareResourceDialog Component**: Reusable dialog at `src/components/client-portal/ShareResourceDialog.tsx` supports sharing any hierarchy level (Project, Work Package, Task, Sub-Task) with visibility controls
-   **getShareResourceType Helper**: Centralized function at `src/components/client-portal/shareResourceUtils.ts` for consistent resource type mapping based on type_id and parent_task_uuid
-   **View Integration Points**:
    -   Tree View (MainTableView): 3-dots menu → Share option for all levels
    -   List View (ProjectsListView): StandardTableActions share button for projects
    -   Kanban View (Board): Card context menu → Share with Client
    -   WorkPackageDrawer: Share button in header (accessible from Gantt and all views)
    -   ClientDetailView: Dropdown menu to share any hierarchy level
-   **Visibility Settings**: show_progress, show_dates, show_milestones, show_task_names, show_assignees, show_subtasks
-   **Client Portal Gantt Filtering**: Respects visibility settings for columns, task names, assignees, subtasks, and tooltips

### Security Implementation

Authentication uses JWT tokens with Google OAuth 2.0, and authorization is handled via Role-Based Access Control (RBAC). Security features include CORS protection, rate limiting, and request validation. A `module_security` table stores module access permissions per role for 32 default modules.

### API Features

A general record counts endpoint provides universal status counts. Deep Google integration supports OAuth2, Service Account Authentication, and interactions with Google Chat, Calendar, and Drive APIs. All paginated OpenProject module endpoints use a standardized success/error response schema.

#### 4-Tier Hierarchy API Structure

The system implements a Monday.com-style 4-tier hierarchy with separate API endpoints for each layer:
1.  **Projects API**: `/api/v1/openproject/projects` for CRUD operations. Projects do not sync to Google.
2.  **Work Packages API**: `/api/v1/openproject/projects/:project_uuid/work-packages` for CRUD operations. Work packages do not sync to Google.
3.  **Tasks API**: Uses Work Packages API endpoints. Tasks sync to Google Calendar (with time slots) or Google Tasks (without time slots).
4.  **Sub-Tasks API**: `/api/v1/openproject/tasks/:parent_task_uuid/sub-tasks` for CRUD operations. Sub-tasks are stored in `op_work_packages` with `parent_task_uuid` and sync to Google Calendar or Tasks.

### Design Decisions

Key design decisions include deep integration with the Google ecosystem, a simplified mobile-first daily interface focusing on 1-3 tasks, and an "everything-as-project" model.

## Production Deployment Strategy

The system deploys on Replit Autoscale with an Express server serving the static frontend and proxying API requests.

# External Dependencies

## Google Cloud Platform

-   **Google Drive API**: Document storage.
-   **Google Calendar API**: Employee availability.
-   **Google Meet API**: Meeting integration.
-   **Google Chat API**: Communication workflows.
-   **Google OAuth 2.0**: Authentication.

## Database and Infrastructure

-   **PostgreSQL**: Primary database.
-   **pg (node-postgres)**: PostgreSQL client.
-   **Redis**: Session management and caching (planned).

## Frontend Dependencies

-   **Material-UI (MUI)**: Component library.
-   **Redux Toolkit**: State management.
-   **React Router**: Client-side routing.
-   **Axios**: HTTP client.
-   **Chart.js**: Visualizations.
-   **DOMPurify**: HTML sanitization.

## Development and Deployment

-   **Node.js 18+**: Runtime environment.
-   **Express.js**: Web framework.
-   **Socket.IO**: Real-time communication.
-   **Vite**: Frontend build tool.

## Third-party Integrations

-   **Addcomposites oy API**: Integration with existing company systems.
-   **bcryptjs**: Password hashing.
-   **jsonwebtoken**: JWT token handling.
-   **helmet**: Security headers.
-   **morgan**: HTTP request logging.