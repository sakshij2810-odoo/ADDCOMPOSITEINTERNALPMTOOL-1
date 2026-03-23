# Overview

This project is an internal project management (PM) tool for Addcomposites, designed to optimize human resources. It provides AI-powered daily task generation, a mobile-first interface, and deep integration with the Google ecosystem. The tool aims to streamline operations, improve employee productivity, and enhance communication by ensuring each employee receives 1-3 clear daily tasks while offering comprehensive project management capabilities. It also features a re-implementation of OpenProject functionalities for proprietary licensing.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Core Architecture Pattern

The system uses a modular monolith backend (Express.js), a React-based frontend, and leverages existing Google infrastructure.

### Backend

The backend is an Express.js application handling authentication, user management, project lifecycle, task generation, company information, analytics, security, conversations, and Google Workspace integration. It uses `pg Pool` for direct PostgreSQL database access and includes an OpenProject module foundation with 45 database tables. Key modules like Projects, Work Packages, and Work Package Detail View support full CRUD operations, DataTableV2 patterns, filtering, and sorting.

### Database Design

The primary database is PostgreSQL, accessed via raw SQL queries. The schema utilizes fact/dimension tables with standardized fields, augmented by 45 `op_*` prefixed tables for the OpenProject module.

### Frontend Architecture

The frontend is built with React 18, TypeScript, Material-UI (MUI) v5, Redux Toolkit for state management, Vite for building, and React Router v6 for routing. It incorporates lazy loading, code splitting, and `DOMPurify` for XSS protection.

#### UI/UX Patterns

-   **DataTableV2 Pattern**: Consistent UI/UX for all list views (work packages, tasks, projects) with reusable logic for pagination, filtering, searching, column visibility, and expandable rows.
-   **Filter Architecture Pattern**: Two-layer filtering across project module views: server-side (e.g., `search`, `status`) and client-side (e.g., `owner`, `dateRange`).
-   **StandardTableActions Pattern**: Ensures consistent action handling across all table row actions.
-   **Assignee Selection Pattern**: Assignee dropdowns show only project members.
-   **OpenProjectAutoSearch Pattern**: Used for project selection in dialogs.

#### Availability-Aware Task Assignment

The system includes dual-level availability checking for tasks before assignment, considering time slot conflicts, day-level conflicts, and working hours.

#### Time-Based Task Scheduling

Work packages support hourly time-based scheduling with conflict detection using `start_time` and `end_time`.

#### Google Calendar Sync Integration

Tasks automatically sync to Google Calendar (timed or all-day events) and the assignee's Google Tasks list, using the `Europe/Helsinki` timezone.

#### Working Hours Periodic Sync

A backend scheduler syncs employee working hours from Google Calendar every 4 hours into the `users.working_hours` JSONB field.

#### Time Tracking Timer Pattern

The time tracking timer persists state in `localStorage` and calculates hours in 15-minute increments upon stopping.

#### Real-time Notifications Pattern

Real-time notifications are supported via Socket.IO and notistack toast messages, with the backend emitting `notification:new` events.

#### Client Portal

A separate client portal provides external clients with read-only access to shared project information. It features a distinct authentication system, dedicated database tables, specific backend routes for client access, and granular visibility settings for shared resources.

#### Admin User Management API

An API allows external agents to manage the full user lifecycle (list, fetch, create, update, deactivate, activate users, generate tokens) with Bearer token authentication.

#### Odoo Connector

Includes a built-in Odoo Online integration for syncing projects and tasks, supporting configuration, connection testing, project and task synchronization (including sub-tasks), status mapping, assignee matching, progress/hours sync, incremental sync, and a weekly auto-sync scheduler.

#### Import / Export Pattern

Supports bulk import and export of the full project hierarchy (Project → Work Package → Task → Sub-Task) in various formats (Text, CSV, Excel) across all global project views.

#### Share Functionality Pattern

Resources can be shared with clients from various views, offering control over visibility settings (progress, dates, assignees, subtasks).

### Security Implementation

Authentication uses JWT tokens with Google OAuth 2.0. Authorization is handled via Role-Based Access Control (RBAC) stored in a `module_security` table. Features include CORS protection, rate limiting, and request validation.

### API Features

A general record counts endpoint provides universal status counts. Deep Google integration supports OAuth2, Service Account Authentication, and interactions with Google Chat, Calendar, and Drive APIs. All paginated OpenProject module endpoints use a standardized success/error response schema.

#### 4-Tier Hierarchy API Structure

The system implements a Monday.com-style 4-tier hierarchy with distinct API endpoints for Projects, Work Packages, Tasks, and Sub-Tasks. Tasks and Sub-Tasks sync with Google Calendar or Google Tasks.

### Design Decisions

Key design decisions include deep integration with the Google ecosystem, a simplified mobile-first daily interface focusing on 1-3 tasks, and an "everything-as-project" model.

## Production Deployment Strategy

The system deploys on Replit Autoscale, with an Express server serving the static frontend and proxying API requests.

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
-   **Redis**: Session management and caching.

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