# Overview

This project is an internal project management (PM) tool for Addcomposites, designed to replace their existing Odoo-based system. Its primary purpose is human resource optimization through AI-powered daily task generation, simplified mobile-first interfaces, and deep integration with the Google ecosystem (Drive, Calendar, Meet, Chat). The tool aims to ensure every employee has 1-3 clear daily tasks while providing comprehensive project management capabilities for managers. The business vision is to streamline operations, improve employee productivity, and enhance communication within the organization.

**NEW INITIATIVE (Nov 2025)**: OpenProject Module Integration - Clean room reimplementation of OpenProject features within NOVE Platform to provide comprehensive enterprise-grade project management capabilities including Work Packages, Gantt Charts, Boards, Team Planner, Time Tracking, Budgets, Meetings, and more. All features will be built from scratch to maintain NOVE's proprietary license while using OpenProject as a reference for feature design.

# Recent Changes

**OpenProject Module Initiative (Nov 17, 2025)**: 📋 Initiated clean room reimplementation of OpenProject features. Created comprehensive feature tracking document (`openproject-reimplementation-progress.md`) covering 288 features across 17 modules. Strategy: Build from scratch using OpenProject as feature reference only (no code copying) to maintain NOVE's proprietary license. Estimated timeline: 44 weeks for full feature parity.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Core Architecture Pattern

The system has transitioned from a microservices architecture to a modular monolith backend, featuring a React-based frontend and Node.js backend services. The design prioritizes leveraging existing Google infrastructure to avoid redundant development.

### Backend (Modular Monolith)

The backend is a unified Express.js application (`Nove_Backend_Unified`) combining functionalities previously provided by multiple microservices. It includes modules for authentication, user management, project lifecycle, task generation and management, company information, leads, analytics, security, conversations, and Google Workspace integration.

**Migration Status (COMPLETED Nov 6, 2025)**: ✅ **Successfully completed migration** from 10 microservices to unified monolith. Old microservices architecture has been removed. System now runs on single unified backend.

**Database Access Migration (COMPLETED Nov 6, 2025)**: Successfully migrated all 39 backend endpoints from Prisma ORM to pg Pool due to workspace path incompatibility (Prisma has a stack overflow bug with spaces in folder paths).

**Production-Ready Modules (All using pg Pool)**:
- **Auth routes (4 endpoints)**: login, google-login (OAuth2 fully functional), signup, forgot-password, reset-password, user-verification
- **User routes (4 endpoints)**: get-user, get by ID, update, update-profile  
- **Company routes (17 endpoints)**: company info, branches, users list, security settings, roles, departments, role groups
- **Task routes (14 endpoints)**: CRUD operations, calendar, module-wise, subtask management, AI assignment, status, complex upserts
- **Security routes (6 endpoints)**: get/upsert user roles, get/upsert role groups, get/upsert module permissions with bulk operations
- **Approval routes (2 endpoints)**: get/upsert approval configurations with pagination and filtering
- **Google Integration (OAuth2)**: exchange-code endpoint, token management, user info retrieval
- **User Google Chat routes (5 endpoints)**: JWT-authenticated personal Google Chat integration - fetch spaces, members, messages, send messages, sync to conversations
- **Conversation routes (enhanced)**: Messages in "gchat_" conversations auto-sync to Google Chat with graceful degradation

**Migration Achievements**:
- ✅ Old backend deleted: Removed 10-microservices architecture
- ✅ Connection pool reduced: 99 → 5 connections
- ✅ Cold start time: 4-9 minutes → 5-10 seconds
- ✅ All SQL queries use parameterized queries (SQL injection safe)
- ✅ Eliminated Prisma dependency and workspace path issues
- ✅ Google OAuth 2.0 fully integrated with googleapis library
- ✅ Backend runs stably: "Database: Using pg Pool for all queries"
- ✅ Development environment: Frontend successfully connected to unified backend (port 3000)
- ✅ User Google Chat integration: JWT-authenticated endpoints with automatic token refresh and persistence
- ✅ Security middleware: authenticateToken and authorizeUser protect user-specific routes

**Architecture Notes**: 
- Only `Nove_Backend_Unified` exists now - old `Nove_Backend` microservices have been permanently removed
- Security module fully implemented (Nov 6, 2025): role-based access control, module permissions, approval workflows
- JSONB fields properly handled: all objects/arrays passed directly to pg for correct PostgreSQL JSONB storage
- Project management, leads, analytics routes exist but use placeholder implementations
- Conversations module fully implemented: database storage + auto-sync to Google Chat for "gchat_" conversations
- Google integration expanded with OAuth2 token exchange, user authentication, and personal Google Chat operations
- User Google Chat Service: Separate from bot service, uses individual user OAuth tokens with automatic refresh and database persistence

### Database Design

- **Primary Database**: PostgreSQL, accessed via `pg Pool` for raw SQL queries.
- **Prisma Limitation**: Prisma ORM cannot be used due to workspace folder path containing spaces ("ADDCOMP PM TOOL"). Prisma's runtime library has a stack overflow bug when parsing environment variables in paths with spaces. All routes use pg Pool directly instead.
- **Database Access Pattern**: Routes import `getPool()` from `config/pgPool.js` and execute raw SQL queries using `pool.query()`. Connection pool limited to 5 connections for efficiency.
- **Schema Pattern**: Utilizes fact/dimension tables, particularly for analytics.
- **Security Model**: Role-based access control with module-level permissions (`user_roles`, `module_security`).
- **Standardized Fields**: All fact tables include `created_by_uuid`, `created_by_name`, `modified_by_uuid`, `modified_by_name`, `status`, `create_ts`, `insert_ts` for consistency.
- **Key Tables**: `user_roles`, `module_security`, `latest_role_group`, `approval_count`, `task_module_wise`, `project_fact`, `users`, `company_information`, `branch_offices`.
- **Task Management**: `task_module_wise` (main tasks, status, priority), `task_assignees`, `task_user_taskboard`. `status` is for record lifecycle; `task_status` is for business logic.
- **Security Tables**: `user_roles` (security roles), `module_security` (role-module-content access permissions with JSONB fields), `latest_role_group` (role groups), `approval_count` (approval configurations with JSONB hierarchy).

### Frontend Architecture

- **Framework**: React 18 with TypeScript.
- **UI Library**: Material-UI (MUI) v5.
- **State Management**: Redux Toolkit.
- **Build Tool**: Vite.
- **Routing**: React Router v6.

**Google Chat Frontend Integration (Google Chat Clone - Updated Nov 14, 2025)**:
- **Pure Google Chat Interface**: NOVE chat module is a complete clone of Google Chat, using only Google Chat API for all chat operations
- **No Internal Storage**: All chat messages, conversations, and data are stored in Google Chat, not in NOVE's database
- **Custom Hook**: `useGoogleChatSpaces` hook fetches user's Google Chat spaces via `/api/v1/user-google-chat/my-spaces` and converts them to `IChatParticipant` format
- **Type Extensions**: `IChatTypes.ts` extended with `IGoogleChatSpace` and `google_chat_metadata` field for proper typing
- **Message Operations**: All message sending uses Google Chat API (`/api/v1/user-google-chat/space/{spaceName}/send-message`)
- **Message Fetching**: All message history retrieved from Google Chat API with user authentication, sorted by `createTime desc` to show newest messages first (`/api/v1/user-google-chat/space/{spaceName}/messages?user_uuid={uuid}`)
- **Admin SDK Integration (Nov 14, 2025)**: Service account with domain-wide delegation enriches all chat messages with real user names and emails using `pravin.luthada@addcomposites.com` as Super Admin impersonation
- **Real User Names**: Messages display actual user names (e.g., "Vikram Mallya") instead of numeric Google IDs, with email addresses visible
- **URL Routing (Nov 14, 2025)**: Opening a Direct Message updates URL to `/chats/{partnerUserID}` showing the chat partner's NOVE user_uuid. Opening a Space/Group chat keeps URL as `/chats` (no user ID). Backend enriches DM partners with NOVE user_uuid by matching email addresses with users table
- **Profile Pictures (Nov 14, 2025)**: Avatar resolution with fallback chain - Google Workspace photo (Admin SDK `thumbnailPhotoUrl`) → NOVE internal photo → initials-based placeholder. Backend enriches DM partners with both Google and NOVE photos
- **NOVE User Integration (Nov 14, 2025)**: Chat participants linked with NOVE users/staff module via email matching. Backend fetches full_name, photo, job_title, role_value, department from users table and includes in dm_partner metadata
- **OAuth Scopes**: Includes `chat.memberships.readonly`, `chat.messages`, `chat.spaces` for complete Google Chat access
- **DM Partner Enrichment**: Backend automatically enriches Direct Message spaces with partner's Google data (name, email, photo) and NOVE data (user_uuid, job_title, role, department) using Admin SDK + database lookup
- **Visual Features**: Google Chat spaces show appropriate badges (DM/Group/Space), real user names, profile pictures, and job titles in the chat navigation
- **Architecture**: NOVE acts as a beautiful UI wrapper over Google Chat API, providing a familiar interface for Google Chat interactions with seamless NOVE user integration
- **Authentication Pattern**: Frontend passes `user_uuid` query parameter to all Google Chat endpoints for proper user token retrieval
- **Re-authentication Required**: Users must sign out and sign in again after OAuth scope updates to grant new permissions

### Security Implementation

- **Authentication**: JWT tokens with Google OAuth 2.0.
- **Authorization**: Role-based access control (RBAC) with granular module permissions (ADMIN, EMPLOYEE, PROJECT_MANAGER).
- **Security Features**: CORS protection, rate limiting, request validation.

### API Features

- **General Record Counts Endpoint**: `GET /api/v1/general/get-record-counts` provides universal status counts for various modules with flexible duration filtering.
- **Google Integration**: Supports OAuth2 User Authentication and Service Account Authentication. Endpoints for Google Chat, Calendar, and Drive API interactions. Projects link to Google Drive folders, Chat spaces, and Calendar IDs, and task assignments can trigger Chat notifications.

### Design Decisions

- **Google Ecosystem Integration**: Deep integration with Google Drive, Calendar, Meet, and Chat.
- **Simplified Daily Interface**: Mobile-first design focusing on 1-3 daily tasks for human resource optimization.
- **Everything-as-Project Model**: All activities (R&D, client, internal) are treated as projects.

## Production Deployment Strategy

- **Platform**: Replit Autoscale with a single external port (5000).
- **Architecture**: A unified Express server (`production-server.js`) serves the static frontend and proxies `/api/v1` requests directly to the unified backend on port 3000.
- **Build Phase**: `build-for-production.sh` builds the frontend to `dist/` (no Prisma generation needed since backend uses pg Pool).
- **Runtime**: `production-server.js` starts the Express server on port 5000, then spawns the unified backend (`Nove_Backend_Unified/server.js` on port 3000).
- **Middleware Order (Critical)**: `/api/v1` proxy and `/socket.io` proxy must intercept requests before static file serving.
- **Path Rewrite (Critical)**: Proxy uses `pathRewrite` to restore `/api/v1` prefix that Express strips during route matching, ensuring backend receives full path.
- **Environment Variables**: Backend requires `DATABASE_URL` (or PG connection vars), `NODE_ENV`, `PORT`, `JWT_SECRET`, Google OAuth credentials (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`), and any service account keys.
- **Auto-Restart**: Production server automatically restarts the backend if it crashes, ensuring high availability.

# External Dependencies

## Google Cloud Platform

- **Google Drive API**: Document storage and management.
- **Google Calendar API**: Employee availability and scheduling.
- **Google Meet API**: Meeting integration.
- **Google Chat API**: Communication workflows.
- **Google OAuth 2.0**: Authentication provider.

## Database and Infrastructure

- **PostgreSQL**: Primary database accessed via pg Pool.
- **pg (node-postgres)**: Direct PostgreSQL client for all database operations. Used instead of Prisma due to workspace path compatibility issues.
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

## Third-party Integrations

- **Addcomposites oy API**: Integration with existing company systems.
- **bcryptjs**: Password hashing.
- **jsonwebtoken**: JWT token handling.
- **helmet**: Security headers.
- **morgan**: HTTP request logging.