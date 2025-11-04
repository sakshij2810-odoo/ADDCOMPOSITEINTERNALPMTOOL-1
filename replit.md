# Overview

This project is an internal project management (PM) tool for Addcomposites, designed to replace their existing Odoo-based system. Its primary purpose is human resource optimization through AI-powered daily task generation, simplified mobile-first interfaces, and deep integration with the Google ecosystem (Drive, Calendar, Meet, Chat). The tool aims to ensure every employee has 1-3 clear daily tasks while providing comprehensive project management capabilities for managers. The business vision is to streamline operations, improve employee productivity, and enhance communication within the organization.

# Recent Changes

## November 4, 2025 - Production Deployment Fix & Enhanced Logging

### Production Backend Service Startup Fix
- **Root Cause Identified**: Backend services were failing silently in production because `stdio: "inherit"` doesn't capture output in Replit's autoscale deployment
- **Solution**: Changed `production-server.js` to explicitly capture stdout/stderr from spawned backend services
  - Changed stdio from `"inherit"` to `["ignore", "pipe", "pipe"]`
  - Added stdout/stderr event handlers to log all service output with `[Service Name]` prefix
  - Service errors now visible in deployment logs for debugging
- **Impact**: Production deployments will now show exactly why backend services fail to start

### Comprehensive Error Detection System
- **Frontend (ConfigurationProvider.tsx)**: Added intelligent HTML vs JSON response detection
  - Case-insensitive checks for `<!doctype html>`, `<html>`, `<head>` patterns
  - Clear CRITICAL error logging when backend returns HTML with status 200
  - Shows 200-char HTML preview, status code, and affected endpoint
  - Distinguishes between backend down vs actual API errors
  - Preserves original response for debugging
  
- **Production Server (production-server.js)**: Enhanced proxy error logging
  - Specific error code detection (ECONNREFUSED, ETIMEDOUT)
  - Shows request method, URL, and target for failed proxies
  - Returns proper 503 JSON errors instead of HTML fallback
  - Logs full request/response headers for debugging
  
- **Backend Services**: Detailed startup and crash logging
  - Logs working directory, command, and arguments for each service
  - CRITICAL markers for spawn failures and crashes
  - Auto-restart logic with 10-second delay for crashed services
  - Clear exit code and signal reporting

### Port Standardization & Codebase Cleanup

#### API Gateway Port Change (3000 → 3100)
- **Standardized API Gateway to port 3100** across all configuration files
- Updated `simple-api-gateway-with-socket.js` CORS and Socket.IO configurations
- Fixed `package.json` dev:gateway script to use PORT=3100
- Updated `vite.config.ts` proxy configuration (already correct)
- Updated `production-server.js` proxy configuration (already correct)
- **Development environment fully operational** with all 11 services running

### Codebase Cleanup (33 files removed)
**Deleted unnecessary markdown files (5):**
- Root README.md (empty)
- PRODUCTION-SYNC-INSTRUCTIONS.md (one-time use)
- Backend schema-analysis.md (temporary analysis)
- Frontend README.md (generic template)
- Frontend ROUTE_IMPLEMENTATION_SUMMARY.md (temporary notes)

**Deleted obsolete backend files (6):**
- simple-api-gateway.js, simple-gateway.js (old gateway versions)
- simple-db-viewer.js, view-database.js (debug tools)
- setup-database.sh (old setup script)
- test-auth.js, test-proxy.js, test-security.js, quick-test.js (test files)
- api-gateway.js, deploy.js (old scripts)

**Deleted unused microservice server files (15):**
- Auth service: 6 old server files
- User service: 5 old server files  
- Project service: 4 old server files

**Deleted backup files (1):**
- schema.prisma.bak

**Preserved files:**
- replit.md (project memory)
- PRDV2/* documentation (product requirements)
- DEPLOYMENT_FLOW.md, PRODUCTION_DEPLOYMENT_FILES.md (deployment docs)
- Backend README.md, SECURITY.md (technical documentation)
- simple-api-gateway-with-socket.js (currently in use)
- All actively used server files per package.json

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Core Architecture Pattern

The system employs a microservices architecture, featuring a React-based frontend and Node.js backend services. The design prioritizes leveraging existing Google infrastructure to avoid redundant development.

### Backend Microservices

The backend consists of several Express.js-based microservices, including:
- **API Gateway**: Handles incoming requests and Socket.IO communication (Port 3100).
- **Authentication Service**: Manages JWT-based authentication with Google OAuth (Port 3001).
- **User Service**: Manages user profiles and roles (Port 3002).
- **Project Service**: Oversees project lifecycle management (Port 3003).
- **Task Service**: Generates and manages daily tasks (Port 3004).
- **Company Information Service**: Stores organizational configuration (Port 3005).
- **Leads Service**: Manages sales leads (Port 3006).
- **Analytics Service**: Provides reporting and analytics (Port 3007).
- **Security Service**: Implements role-based access control (Port 3008).
- **Conversation Service**: Manages real-time messaging and notifications (Port 3009).
- **Google Integration Service**: Handles all Google Workspace API interactions (Port 3010).

### Database Design

- **Primary Database**: PostgreSQL, accessed via raw SQL queries using `pg Pool`.
- **Schema Pattern**: Utilizes fact/dimension tables, particularly for analytics.
- **Security Model**: Role-based access control with module-level permissions (`user_roles`, `module_security`).
- **Key Tables**: `user_roles`, `module_security`, `latest_role_group`, `task_module_wise`, `project_fact`, `users`.
- **Standardized Fields**: All fact tables include `created_by_uuid`, `created_by_name`, `modified_by_uuid`, `modified_by_name`, `status`, `create_ts`, `insert_ts` for consistency.
- **`project_fact` Table**: Includes fields for financial tracking (`budget`, `actual_cost`), timeline (`estimated_days`, `actual_days`), client management (`client_uuid`, `client_name`), and Google Integrations (`google_drive_folder_id`, `google_calendar_id`, `google_chat_space_id`), along with `tags` and `metadata`.
- **`users` Table**: Contains `company`, `manager_uuid`, `manager_name`, `coach_uuid`, `coach_name`, `next_activity_deadline`, `tags`, and `photo`.
- **Task Management Tables**: `task_module_wise` (main tasks, status, priority), `task_assignees` (many-to-many task-user links), and `task_user_taskboard` (Kanban view).
    - **Critical Note on Task Status**: `task_module_wise` uses `status` for record lifecycle (ACTIVE/INACTIVE/DELETED) and `task_status` for business logic (WORKING_ON_IT, DONE, etc.). All business queries must use `task_status`.
- **Import Features**: Dedicated scripts for importing employees (with relationship validation) and tasks (optimized for bulk CSV imports using staging tables and set-based SQL operations).

### Frontend Architecture

- **Framework**: React 18 with TypeScript.
- **UI Library**: Material-UI (MUI) v5.
- **State Management**: Redux Toolkit.
- **Build Tool**: Vite.
- **Routing**: React Router v6.

### Security Implementation

- **Authentication**: JWT tokens with Google OAuth 2.0.
- **Authorization**: Role-based access control (RBAC) with granular module permissions.
- **Roles**: ADMIN, EMPLOYEE, PROJECT_MANAGER.
- **Security Features**: CORS protection, rate limiting, request validation.

### API Features

- **General Record Counts Endpoint**: `GET /api/v1/general/get-record-counts` provides universal status counts for various modules (tasks, projects, users, leads) with flexible duration filtering. It intelligently handles different status column names (`task_status` vs. `status`) and excludes soft-deleted records.
- **Google Integration Service (Port 3010)**:
    - **Authentication**: Supports both OAuth2 User Authentication (for personal resources) and Service Account Authentication (for bot-level access).
    - **API Endpoints**:
        - **OAuth2**: For managing Google account connections.
        - **Google Chat**: For sending messages, creating spaces, and handling bot webhooks.
        - **Google Calendar**: For managing events and checking availability.
        - **Google Drive**: For listing files/folders, creating folders, uploading, downloading, and sharing files.
    - **Integration**: Projects can link to Google Drive folders, Chat spaces, and Calendar IDs. Task assignments can trigger Chat notifications.

### Design Decisions

- **Google Ecosystem Integration**: Deep integration with Google Drive, Calendar, Meet, and Chat to leverage existing tools and user workflows.
- **Simplified Daily Interface**: Mobile-first design focusing on 1-3 daily tasks for human resource optimization, contrasting with Odoo's complexity.
- **Everything-as-Project Model**: All activities (R&D, client, internal) are treated as projects for consistent resource allocation and time tracking.
- **Microservices over Monolith**: Chosen for scalability, maintainability, team specialization, and independent deployment.

## Production Deployment Strategy

- **Platform**: Replit Autoscale with single external port (5000).
- **Architecture**: Unified Express server serves static frontend AND proxies `/api/v1` requests to internal microservices (ports 3100, 3001-3010).
- **Build Phase**: `build-for-production.sh` builds frontend to `dist/` and generates all Prisma clients with correct binary targets for Replit's OpenSSL version.
- **Runtime**: `production-server.js` starts Express server on port 5000 IMMEDIATELY (critical for deployment success), then launches backend services asynchronously with 2-second stagger.
- **Middleware Order (Critical)**: 
  1. `/api/v1` proxy → `localhost:3100` (API Gateway)
  2. `/socket.io` proxy → `localhost:3100` (WebSocket)
  3. Static files → serve from `dist/`
  4. `app.get('*')` → serve `index.html` (SPA fallback)
- **Key Files**: `production-server.js` (runtime), `build-for-production.sh` (build), `DEPLOYMENT_FLOW.md` (documentation)
- **Why Development Works but Production Doesn't**: Development uses Vite dev server with built-in proxy. Production uses Express with http-proxy-middleware where middleware order is critical - proxies MUST intercept requests before static file serving.

# External Dependencies

## Google Cloud Platform

- **Google Drive API**: Document storage and management.
- **Google Calendar API**: Employee availability and scheduling.
- **Google Meet API**: Meeting integration.
- **Google Chat API**: Communication workflows.
- **Google OAuth 2.0**: Authentication provider.

## Database and Infrastructure

- **PostgreSQL**: Primary database.
- **Prisma ORM**: Database abstraction and migrations (planned).
- **Redis**: Session management and caching (planned).

## Frontend Dependencies

- **Material-UI (MUI)**: Component library and design system.
- **Redux Toolkit**: State management.
- **React Router**: Client-side routing.
- **Axios**: HTTP client.
- **Chart.js**: Analytics and reporting visualizations.

## Development and Deployment

- **Node.js 18+**: Runtime environment.
- **Express.js**: Web framework.
- **Socket.IO**: Real-time communication.
- **Vite**: Frontend build tool.
- **Docker**: Containerization.
- **Kong**: API Gateway.
- **xlsx**: Excel file parsing.

## Third-party Integrations

- **Addcomposites oy API**: Integration with existing company systems.
- **bcryptjs**: Password hashing.
- **jsonwebtoken**: JWT token handling.
- **helmet**: Security headers.
- **morgan**: HTTP request logging.