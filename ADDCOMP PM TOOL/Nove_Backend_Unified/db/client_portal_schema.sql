-- =====================================================
-- NOVE Client Portal - Database Schema
-- =====================================================
-- Description: Schema for client portal access and sharing
-- Created: December 2025
-- =====================================================

-- Client Accounts Table
-- Stores client login credentials and profile information
CREATE TABLE IF NOT EXISTS client_accounts (
    id SERIAL PRIMARY KEY,
    client_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    company_name VARCHAR(255),
    contact_name VARCHAR(255),
    phone VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP,
    created_by_uuid VARCHAR(255) REFERENCES users(user_uuid),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Indexes for client accounts
CREATE INDEX IF NOT EXISTS idx_client_accounts_email ON client_accounts(email);
CREATE INDEX IF NOT EXISTS idx_client_accounts_active ON client_accounts(is_active);

-- Client Shared Resources Table
-- Defines what resources are shared with each client
CREATE TABLE IF NOT EXISTS client_shared_resources (
    id SERIAL PRIMARY KEY,
    share_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    client_id INTEGER REFERENCES client_accounts(id) ON DELETE CASCADE,
    
    -- What is being shared (resource type and ID)
    resource_type VARCHAR(50) NOT NULL, -- 'project', 'work_package_group', 'work_package'
    resource_id INTEGER NOT NULL,
    resource_uuid VARCHAR(255), -- for easier lookups
    
    -- Access configuration
    view_type VARCHAR(50) DEFAULT 'gantt', -- 'gantt', 'overview', 'timeline'
    show_progress BOOLEAN DEFAULT true,
    show_dates BOOLEAN DEFAULT true,
    show_milestones BOOLEAN DEFAULT true,
    show_task_names BOOLEAN DEFAULT true,
    show_assignees BOOLEAN DEFAULT false, -- hide internal team info by default
    show_subtasks BOOLEAN DEFAULT false,
    
    -- Custom display name (can override actual name for client privacy)
    display_name VARCHAR(255),
    
    -- Sharing metadata
    shared_by_uuid VARCHAR(255) REFERENCES users(user_uuid),
    shared_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP, -- optional expiration
    is_active BOOLEAN DEFAULT true,
    
    -- Prevent duplicate shares
    UNIQUE(client_id, resource_type, resource_id)
);

-- Indexes for shared resources
CREATE INDEX IF NOT EXISTS idx_client_shared_resources_client ON client_shared_resources(client_id);
CREATE INDEX IF NOT EXISTS idx_client_shared_resources_resource ON client_shared_resources(resource_type, resource_id);
CREATE INDEX IF NOT EXISTS idx_client_shared_resources_active ON client_shared_resources(is_active);

-- Client Activity Log
-- Track client portal access for auditing
CREATE TABLE IF NOT EXISTS client_activity_log (
    id SERIAL PRIMARY KEY,
    client_id INTEGER REFERENCES client_accounts(id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL, -- 'login', 'view_project', 'view_gantt'
    resource_type VARCHAR(50),
    resource_id INTEGER,
    ip_address VARCHAR(50),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Index for activity log
CREATE INDEX IF NOT EXISTS idx_client_activity_log_client ON client_activity_log(client_id);
CREATE INDEX IF NOT EXISTS idx_client_activity_log_created ON client_activity_log(created_at);
