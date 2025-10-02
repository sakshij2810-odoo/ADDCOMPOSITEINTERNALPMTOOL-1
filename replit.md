# Overview

This repository contains an internal project management (PM) tool for Addcomposites, designed to replace their existing Odoo-based system. The platform focuses on human resource optimization through AI-powered daily task generation, simplified mobile-first interfaces, and deep integration with Google's ecosystem (Drive, Calendar, Meet, Chat). The primary goal is to ensure every employee knows their 1-3 daily tasks upon entering the office, while providing comprehensive project management capabilities for managers.

# User Preferences

Preferred communication style: Simple, everyday language.

# Recent Changes

## Task List API Implementation (October 2, 2025)

- **Task Service Endpoint**: Added `/api/v1/task/get-task-list` endpoint to `working-task-server.js`
- **Database Integration**: Implemented raw SQL queries using Prisma's `$queryRawUnsafe` for flexible task filtering
- **Features**:
  - Pagination support (pageNo, itemPerPage)
  - Advanced filtering (task_uuid, project_uuid, assignee_uuid, status, date ranges)
  - Assignee relationship mapping from `task_assignees` table
  - Returns tasks from `task_user_taskboard` with complete assignee details
- **API Path**: `/api/v1/task/get-task-list` (routed through API Gateway on port 5000)
- **Task Service**: Runs `working-task-server.js` on port 3004 (configured in deploy.js)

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

- **Primary Database**: PostgreSQL with Prisma ORM
- **Schema Pattern**: Fact/dimension tables for analytics
- **Security Model**: Role-based access with module-level permissions
- **Key Tables**: `user_roles`, `module_security`, `latest_role_group`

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

## Third-party Integrations

- **Addcomposites oy API**: Integration with existing company systems
- **bcryptjs**: Password hashing
- **jsonwebtoken**: JWT token generation and validation
- **helmet**: Security headers
- **morgan**: HTTP request logging