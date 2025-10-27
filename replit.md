# Overview

This repository contains an internal project management (PM) tool for Addcomposites, designed to replace their existing Odoo-based system. The platform focuses on human resource optimization through AI-powered daily task generation, simplified mobile-first interfaces, and deep integration with Google's ecosystem (Drive, Calendar, Meet, Chat). The primary goal is to ensure every employee knows their 1-3 daily tasks upon entering the office, while providing comprehensive project management capabilities for managers.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Core Architecture Pattern

The system follows a **microservices architecture** with a React-based frontend and Node.js backend services. The architecture is designed around the principle of leveraging existing Google infrastructure rather than rebuilding functionality.

### Backend Microservices

- **API Gateway**: Express.js-based gateway with Socket.IO support (Port 3000)
- **Authentication Service**: JWT-based auth with Google OAuth integration (Port 3001)
- **User Service**: User profile and role management (Port 3002)
- **Project Service**: Project lifecycle management (Port 3003)
- **Task Service**: Daily task generation and management (Port 3004)
- **Company Information Service**: Organization configuration (Port 3005)
- **Leads Service**: Lead management (Port 3006)
- **Analytics Service**: Reporting and analytics (Port 3007)
- **Security Service**: Role-based access control (Port 3008)

### Database Design

- **Primary Database**: PostgreSQL with raw SQL queries (via pg Pool)
- **Schema Pattern**: Fact/dimension tables for analytics
- **Security Model**: Role-based access with module-level permissions
- **Key Tables**: `user_roles`, `module_security`, `latest_role_group`, `task_module_wise`, `project_fact`
- **Consistency Fields**: All fact tables include standardized tracking fields:
  - `created_by_uuid`, `created_by_name` - User who created the record
  - `modified_by_uuid`, `modified_by_name` - User who last modified the record
  - `status` - Record status (ACTIVE, INACTIVE, etc.)
  - `create_ts`, `insert_ts` - Timestamp tracking

#### Project Fact Table Extended Fields (October 2025)
The `project_fact` table has been expanded with 11 new fields for enhanced project tracking:
- **Financial Tracking**: `budget` (numeric), `actual_cost` (numeric)
- **Timeline Tracking**: `estimated_days` (integer), `actual_days` (integer)
- **Client Management**: `client_uuid` (text), `client_name` (text)
- **Google Integrations**: `google_drive_folder_id` (text), `google_calendar_id` (text), `google_chat_space_id` (text)
- **Metadata**: `tags` (text[]), `metadata` (jsonb)

#### Users Table Extended Fields (October 2025)
The `users` table has been expanded with 7 new fields for employee management and organizational hierarchy:
- **Company Information**: `company` (text) - Organization/company name
- **Manager Relationship**: `manager_uuid` (text), `manager_name` (text) - Employee's direct manager
- **Coach Relationship**: `coach_uuid` (text), `coach_name` (text) - Employee's assigned coach/mentor
- **Activity Tracking**: `next_activity_deadline` (timestamp) - Upcoming activity or task deadline
- **Tags**: `tags` (text) - Employee tags and labels

**Employee Import Feature**:
- Script location: `ADDCOMP PM TOOL/scripts/import-employees.js`
- Validation script: `ADDCOMP PM TOOL/scripts/validate-employee-relationships.sql`
- Imports employee CSV data with automatic UUID generation and relationship mapping
- Handles existing users by updating their information while preserving database UUIDs
- Validates manager/coach relationships to ensure referential integrity

**Employee Profile Photos** (Added October 22, 2025):
- Location: `ADDCOMP PM TOOL/Nove_Frontend/src/assets/Employee Images/`
- Database Integration: Photos stored in `users.photo` field with paths like `/assets/Employee Images/Employee Name.jpg`
- Update Script: `ADDCOMP PM TOOL/scripts/update-employee-photos.js` - Maps image files to employee records by name
- Frontend Utility: `src/utils/get-employee-photo.ts` - Dynamically loads images using Vite's `import.meta.glob`
- Display: Profile photos appear in account popover, account drawer, and user profile pages
- Coverage: 7 employee photos currently added (Pravin Luthada, Emir Goletic, Vikram Mallya, Cagatay Akturk, Charles Whipp, Aditya Verma, James Li-Kuligoski)

#### Task Management Tables (October 2025)
The task management system uses three core tables for comprehensive task tracking:
- **task_module_wise**: Main task table with module categorization, priority, status, and scheduling
- **task_assignees**: Links tasks to assigned users (many-to-many relationship)
- **task_user_taskboard**: Task board view for Kanban-style task management

**Critical Schema Note** (October 27, 2025):
- The `task_module_wise` table uses TWO status fields:
  - `status` - Record-level status (ACTIVE/INACTIVE/DELETED) for soft deletes
  - `task_status` - Business status (WORKING_ON_IT, DONE, CANCELLED, NOT_ASSIGNED, STUCK)
- All queries MUST use `task_status` for grouping/filtering business statuses
- All create/update operations MUST set `status='ACTIVE'` and use `task_status` for business logic
- Backend endpoints automatically map incoming `status` → `task_status` to prevent confusion

**Task Import Feature** (Added October 24, 2025):
- Script location: `ADDCOMP PM TOOL/scripts/import-tasks-fast.js`
- Imports task CSV data from Odoo exports using optimized staging table approach
- Performance: Processes 1,400+ tasks in seconds using set-based SQL operations
- Implementation: Uses temporary staging table + batch inserts + single CTE for transformation
- Foreign Key Order: task_user_taskboard → task_assignees → task_module_wise
- Successfully imported 1,399 tasks with 549 assignee links from 2,184-row CSV file
- Architecture: Based on COPY-to-staging pipeline pattern for bulk imports without timeouts
- Assignee Mapping: Automatically maps CSV assignee names to database user UUIDs

### Frontend Architecture

- **Framework**: React 18 with TypeScript
- **UI Library**: Material-UI (MUI) v5
- **State Management**: Redux Toolkit
- **Build Tool**: Vite
- **Routing**: React Router v6

### Security Implementation

- **Authentication**: JWT tokens with Google OAuth 2.0
- **Authorization**: Role-based access control (RBAC) with module permissions
- **Roles**: ADMIN, EMPLOYEE, PROJECT_MANAGER with granular permissions
- **Security Features**: CORS protection, rate limiting, request validation

### API Features

#### General Record Counts Endpoint (Added October 27, 2025)

**Endpoint**: `GET /api/v1/general/get-record-counts`

**Purpose**: Universal status counter for list page tabs across all modules (tasks, projects, users, etc.)

**Query Parameters**:
- `table_name` (required) - Table to query: `task_module_wise`, `project_fact`, `users`, `latest_leads`
- `duration_type` (optional) - Time filter: `ALL_TIMES`, `TODAY`, `THIS_WEEK`, `THIS_MONTH`, `THIS_YEAR`, `CUSTOM`
- `from_date` (optional) - Start date for CUSTOM duration (format: YYYY-MM-DD)
- `to_date` (optional) - End date for CUSTOM duration (format: YYYY-MM-DD)

**Response Format**:
```json
{
  "success": true,
  "message": "Total records",
  "data": [
    {"status": "WORKING_ON_IT", "count": 814},
    {"status": "DONE", "count": 499},
    {"status": "CANCELLED", "count": 85}
  ]
}
```

**Implementation Details**:
- Service: Company Information Service (Port 3005)
- Security: Whitelist validation for table names
- Smart Column Selection: Uses `task_status` for tasks, `status` for other tables
- Record-Level Filtering: Excludes soft-deleted records (`status != 'DELETED'` or `status = 'ACTIVE'`)
- Database: Raw PostgreSQL queries via pg Pool for performance

**Example Usage**:
```
GET /api/v1/general/get-record-counts?table_name=task_module_wise&duration_type=THIS_MONTH
GET /api/v1/general/get-record-counts?table_name=project_fact&duration_type=ALL_TIMES
GET /api/v1/general/get-record-counts?table_name=users&duration_type=CUSTOM&from_date=2025-01-01&to_date=2025-12-31
```

**Frontend Integration** (October 27, 2025):
- Service Layer: `src/services/general-api.ts` - TypeScript service with type-safe API calls
- TaskList Integration: Status tabs now display accurate counts from database instead of filtering current page
  - Fetches counts on component mount and when filters change
  - "All" tab shows sum of all status counts
  - Individual status tabs show counts from API response
  - Properly handles task_status vs status column distinction
- ProjectList: No integration needed (uses dropdown filters, not tabs)
- UsersList: No integration needed (no status tabs)

## Design Decisions

### Google Ecosystem Integration

**Problem**: Avoid rebuilding existing workflow tools
**Solution**: Deep integration with Google Drive (documents), Calendar (availability), Meet (meetings), and Chat (communication)
**Rationale**: Preserves existing user workflows while adding PM capabilities

### Simplified Daily Interface

**Problem**: Odoo's complex interface overwhelms daily users
**Solution**: Mobile-first SDK with maximum 3 tasks per day display
**Rationale**: Focuses on human resource optimization over feature complexity

### Everything-as-Project Model

**Problem**: Inconsistent tracking of internal vs client work
**Solution**: Treat all activities (R&D, client work, internal development) as projects
**Rationale**: Enables comprehensive resource allocation and time tracking

### Microservices over Monolith

**Problem**: Need for scalable, maintainable system
**Solution**: Service-oriented architecture with independent deployments
**Rationale**: Allows team specialization and independent scaling

# Documentation

## Product Requirements Documents (PRDs)

### Future Features
- **LLM Integration PRD** (`docs/PRD-LLM-Integration.md`): Comprehensive document detailing natural language interface integration for NOVE Platform, enabling users to interact with the system via chat/voice commands instead of traditional UI. Includes technical architecture, implementation phases, cost analysis, and security considerations. Status: Future implementation (Phase 2).

# External Dependencies

## Google Cloud Platform

- **Google Drive API**: Document storage and management
- **Google Calendar API**: Employee availability and scheduling
- **Google Meet API**: Meeting integration
- **Google Chat API**: Communication workflows
- **Google OAuth 2.0**: Authentication provider

## Database and Infrastructure

- **PostgreSQL**: Primary database (local development setup)
- **Prisma ORM**: Database abstraction and migrations
- **Redis**: Session management and caching (planned)

## Frontend Dependencies

- **Material-UI (MUI)**: Component library and design system
- **Redux Toolkit**: State management
- **React Router**: Client-side routing
- **Axios**: HTTP client for API communication
- **Chart.js**: Analytics and reporting visualizations

## Development and Deployment

- **Node.js 18+**: Runtime environment
- **Express.js**: Web framework for services
- **Socket.IO**: Real-time communication
- **Vite**: Frontend build tool and development server
- **Docker**: Containerization (configuration present)
- **Kong**: API Gateway (configuration present)
- **xlsx**: Excel file parsing for data imports

### Production Deployment Strategy

**Deployment Target**: Replit Autoscale (single external port model)

**Architecture**:
- Frontend serves on port 5000 (externally exposed via port 80)
- Backend microservices run on internal ports (3000-3009)
- Frontend proxies API requests to backend gateway via `/api/v1` → `http://localhost:3000`

**Deployment Script**: `production-start.js` orchestrates all services:
1. Starts all backend microservices sequentially (1 second intervals)
2. Waits for backend initialization
3. Starts frontend with Vite preview server on port 5000
4. Frontend proxies all `/api/v1` requests to API Gateway on port 3000
5. Handles graceful shutdown with proper cleanup

**Build Process**:
- Frontend: `npm run build:skip-ts` (builds to `dist/` directory)
- Backend: No build required (Node.js services run directly)

**Key Configuration**:
- Vite config includes proxy rules for `/api/v1` → `http://localhost:3000`
- Only port 5000 externally exposed (mapped to port 80 in production)
- All backend-to-backend communication uses internal localhost URLs
- Preview server configured with proper allowed hosts for Replit domains

## Third-party Integrations

- **Addcomposites oy API**: Integration with existing company systems
- **bcryptjs**: Password hashing
- **jsonwebtoken**: JWT token generation and validation
- **helmet**: Security headers
- **morgan**: HTTP request logging