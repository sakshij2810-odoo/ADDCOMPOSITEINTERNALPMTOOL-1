-- =====================================================
-- NOVE OpenProject Module - Database Schema
-- =====================================================
-- Description: Complete database schema for OpenProject features
-- Created: November 17, 2025
-- Strategy: Clean room implementation (no GPL code)
-- Table prefix: op_ (to distinguish from existing NOVE tables)
-- =====================================================

-- Enable required PostgreSQL extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- CORE ENTITIES
-- =====================================================

-- Projects Table
CREATE TABLE IF NOT EXISTS op_projects (
    id SERIAL PRIMARY KEY,
    project_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    name VARCHAR(255) NOT NULL,
    identifier VARCHAR(100) UNIQUE, -- URL-safe project key (e.g., "my-project")
    description TEXT,
    status VARCHAR(50) DEFAULT 'active', -- active, archived, on_hold
    is_public BOOLEAN DEFAULT false,
    parent_id INTEGER REFERENCES op_projects(id) ON DELETE SET NULL,
    start_date DATE,
    due_date DATE,
    progress INTEGER DEFAULT 0, -- 0-100 percentage
    created_by_uuid VARCHAR(255) REFERENCES users(user_uuid),
    modified_by_uuid VARCHAR(255) REFERENCES users(user_uuid),
    created_by_name VARCHAR(255),
    modified_by_name VARCHAR(255),
    create_ts TIMESTAMP DEFAULT NOW(),
    update_ts TIMESTAMP DEFAULT NOW()
);

-- Work Package Groups (Container for Tasks - the new "Work Package" layer)
-- Structure: Project -> Work Package Group -> Work Package (Task)
CREATE TABLE IF NOT EXISTS op_work_package_groups (
    id SERIAL PRIMARY KEY,
    group_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) DEFAULT 'open', -- open, in_progress, completed, on_hold
    start_date DATE,
    due_date DATE,
    position INTEGER DEFAULT 0, -- for ordering within project
    progress INTEGER DEFAULT 0, -- 0-100 percentage (calculated from tasks)
    color VARCHAR(7), -- hex color for visual grouping
    created_by_uuid VARCHAR(255) REFERENCES users(user_uuid),
    modified_by_uuid VARCHAR(255) REFERENCES users(user_uuid),
    created_by_name VARCHAR(255),
    modified_by_name VARCHAR(255),
    create_ts TIMESTAMP DEFAULT NOW(),
    update_ts TIMESTAMP DEFAULT NOW()
);

-- Indexes for work package groups
CREATE INDEX IF NOT EXISTS idx_op_work_package_groups_project ON op_work_package_groups(project_id);
CREATE INDEX IF NOT EXISTS idx_op_work_package_groups_status ON op_work_package_groups(status);

-- Work Package Types (Task, Bug, Feature, Milestone, User Story, Risk, etc.)
CREATE TABLE IF NOT EXISTS op_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    color VARCHAR(7), -- hex color code (e.g., #FF5733)
    position INTEGER DEFAULT 0,
    is_milestone BOOLEAN DEFAULT false,
    is_default BOOLEAN DEFAULT false,
    description TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Work Package Statuses (New, In Progress, Resolved, Closed, etc.)
CREATE TABLE IF NOT EXISTS op_statuses (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    is_closed BOOLEAN DEFAULT false,
    is_default BOOLEAN DEFAULT false,
    position INTEGER DEFAULT 0,
    color VARCHAR(7), -- hex color code
    created_at TIMESTAMP DEFAULT NOW()
);

-- Work Package Priorities (Low, Normal, High, Urgent, Immediate)
CREATE TABLE IF NOT EXISTS op_priorities (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    position INTEGER DEFAULT 0,
    is_default BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    color VARCHAR(7), -- hex color code
    created_at TIMESTAMP DEFAULT NOW()
);

-- Categories/Components
CREATE TABLE IF NOT EXISTS op_categories (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    assigned_to_uuid VARCHAR(255) REFERENCES users(user_uuid),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(project_id, name)
);

-- Versions/Releases
CREATE TABLE IF NOT EXISTS op_versions (
    id SERIAL PRIMARY KEY,
    version_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(50) DEFAULT 'open', -- open, locked, closed
    due_date DATE,
    sharing VARCHAR(50) DEFAULT 'none', -- none, descendants, hierarchy, tree, system
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(project_id, name)
);

-- Work Packages (Core entity for tasks, issues, features, etc.)
CREATE TABLE IF NOT EXISTS op_work_packages (
    id SERIAL PRIMARY KEY,
    wp_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    type_id INTEGER REFERENCES op_types(id),
    status_id INTEGER REFERENCES op_statuses(id),
    priority_id INTEGER REFERENCES op_priorities(id),
    category_id INTEGER REFERENCES op_categories(id) ON DELETE SET NULL,
    version_id INTEGER REFERENCES op_versions(id) ON DELETE SET NULL,
    subject VARCHAR(255) NOT NULL,
    description TEXT,
    assigned_to_uuid VARCHAR(255) REFERENCES users(user_uuid),
    author_uuid VARCHAR(255) REFERENCES users(user_uuid),
    parent_id INTEGER REFERENCES op_work_packages(id) ON DELETE SET NULL,
    start_date DATE,
    due_date DATE,
    estimated_hours DECIMAL(10,2), -- estimated time in hours
    spent_hours DECIMAL(10,2) DEFAULT 0, -- spent/logged time in hours
    remaining_hours DECIMAL(10,2), -- remaining work
    done_ratio INTEGER DEFAULT 0, -- 0-100 percentage
    closed_on TIMESTAMP,
    created_by_uuid VARCHAR(255) REFERENCES users(user_uuid),
    modified_by_uuid VARCHAR(255) REFERENCES users(user_uuid),
    created_by_name VARCHAR(255),
    modified_by_name VARCHAR(255),
    create_ts TIMESTAMP DEFAULT NOW(),
    update_ts TIMESTAMP DEFAULT NOW()
);

-- Work Package Relations (dependencies, blocks, etc.)
CREATE TABLE IF NOT EXISTS op_work_package_relations (
    id SERIAL PRIMARY KEY,
    from_id INTEGER REFERENCES op_work_packages(id) ON DELETE CASCADE,
    to_id INTEGER REFERENCES op_work_packages(id) ON DELETE CASCADE,
    relation_type VARCHAR(50) NOT NULL, -- relates, duplicates, blocks, precedes, includes, requires
    delay INTEGER DEFAULT 0, -- lag in working days (for precedes/follows)
    description TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(from_id, to_id, relation_type)
);

-- =====================================================
-- CUSTOM FIELDS SYSTEM
-- =====================================================

-- Custom Fields Definition
CREATE TABLE IF NOT EXISTS op_custom_fields (
    id SERIAL PRIMARY KEY,
    field_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    name VARCHAR(255) NOT NULL UNIQUE,
    field_type VARCHAR(50) NOT NULL, -- text, long_text, int, float, date, bool, list, user, version, hierarchy
    description TEXT,
    is_required BOOLEAN DEFAULT false,
    is_for_all BOOLEAN DEFAULT true, -- available for all projects
    default_value TEXT,
    possible_values TEXT, -- JSON array for list types
    min_length INTEGER,
    max_length INTEGER,
    regexp VARCHAR(255), -- validation regex
    is_filter BOOLEAN DEFAULT true,
    is_visible BOOLEAN DEFAULT true,
    position INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Custom Fields Per Type (which custom fields apply to which work package types)
CREATE TABLE IF NOT EXISTS op_custom_fields_types (
    id SERIAL PRIMARY KEY,
    custom_field_id INTEGER REFERENCES op_custom_fields(id) ON DELETE CASCADE,
    type_id INTEGER REFERENCES op_types(id) ON DELETE CASCADE,
    is_required BOOLEAN DEFAULT false,
    UNIQUE(custom_field_id, type_id)
);

-- Custom Fields Per Project (enable/disable custom fields per project)
CREATE TABLE IF NOT EXISTS op_custom_fields_projects (
    id SERIAL PRIMARY KEY,
    custom_field_id INTEGER REFERENCES op_custom_fields(id) ON DELETE CASCADE,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    UNIQUE(custom_field_id, project_id)
);

-- Custom Field Values (actual values for work packages)
CREATE TABLE IF NOT EXISTS op_custom_values (
    id SERIAL PRIMARY KEY,
    customized_type VARCHAR(50) NOT NULL, -- WorkPackage, Project, User, etc.
    customized_id INTEGER NOT NULL, -- ID of the customized entity
    custom_field_id INTEGER REFERENCES op_custom_fields(id) ON DELETE CASCADE,
    value TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(customized_type, customized_id, custom_field_id)
);

-- =====================================================
-- PROJECT MEMBERS & ROLES
-- =====================================================

-- Roles (Project Manager, Developer, Reporter, Viewer, etc.)
CREATE TABLE IF NOT EXISTS op_roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    position INTEGER DEFAULT 0,
    assignable BOOLEAN DEFAULT true,
    builtin INTEGER DEFAULT 0, -- 0=custom, 1=non-member, 2=anonymous
    permissions TEXT, -- JSON array of permissions
    created_at TIMESTAMP DEFAULT NOW()
);

-- Project Members
CREATE TABLE IF NOT EXISTS op_members (
    id SERIAL PRIMARY KEY,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    user_uuid VARCHAR(255),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(project_id, user_uuid)
);

-- Member Roles (maps users to roles in projects)
CREATE TABLE IF NOT EXISTS op_member_roles (
    id SERIAL PRIMARY KEY,
    member_id INTEGER REFERENCES op_members(id) ON DELETE CASCADE,
    role_id INTEGER REFERENCES op_roles(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(member_id, role_id)
);

-- =====================================================
-- TIME TRACKING
-- =====================================================

-- Time Entry Activities (Development, Testing, Design, etc.)
CREATE TABLE IF NOT EXISTS op_time_entry_activities (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    position INTEGER DEFAULT 0,
    is_default BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Time Entries
CREATE TABLE IF NOT EXISTS op_time_entries (
    id SERIAL PRIMARY KEY,
    entry_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    work_package_id INTEGER REFERENCES op_work_packages(id) ON DELETE CASCADE,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    user_uuid VARCHAR(255) REFERENCES users(user_uuid) ON DELETE CASCADE,
    activity_id INTEGER REFERENCES op_time_entry_activities(id),
    hours DECIMAL(10,2) NOT NULL,
    comments TEXT,
    spent_on DATE NOT NULL,
    created_on TIMESTAMP DEFAULT NOW(),
    updated_on TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- BUDGETS & COSTS
-- =====================================================

-- Cost Types (Travel, Equipment, Materials, etc.)
CREATE TABLE IF NOT EXISTS op_cost_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    unit VARCHAR(50), -- Euros, Pieces, Days, etc.
    unit_plural VARCHAR(50),
    is_default BOOLEAN DEFAULT false,
    deleted_at TIMESTAMP, -- soft delete
    created_at TIMESTAMP DEFAULT NOW()
);

-- Cost Type Rates (date-based pricing)
CREATE TABLE IF NOT EXISTS op_cost_rates (
    id SERIAL PRIMARY KEY,
    cost_type_id INTEGER REFERENCES op_cost_types(id) ON DELETE CASCADE,
    rate DECIMAL(15,2) NOT NULL,
    valid_from DATE NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Budgets
CREATE TABLE IF NOT EXISTS op_budgets (
    id SERIAL PRIMARY KEY,
    budget_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    subject VARCHAR(255) NOT NULL,
    description TEXT,
    fixed_date DATE,
    base_amount DECIMAL(15,2) DEFAULT 0, -- lump sum budget
    created_by_uuid VARCHAR(255) REFERENCES users(user_uuid),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Budget Planned Labor Costs (per user)
CREATE TABLE IF NOT EXISTS op_budget_labor_costs (
    id SERIAL PRIMARY KEY,
    budget_id INTEGER REFERENCES op_budgets(id) ON DELETE CASCADE,
    user_uuid VARCHAR(255) REFERENCES users(user_uuid),
    hours DECIMAL(10,2) NOT NULL,
    hourly_rate DECIMAL(10,2),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Budget Planned Unit Costs
CREATE TABLE IF NOT EXISTS op_budget_unit_costs (
    id SERIAL PRIMARY KEY,
    budget_id INTEGER REFERENCES op_budgets(id) ON DELETE CASCADE,
    cost_type_id INTEGER REFERENCES op_cost_types(id),
    units DECIMAL(10,2) NOT NULL,
    cost_per_unit DECIMAL(15,2),
    created_at TIMESTAMP DEFAULT NOW()
);

-- Cost Entries (actual costs logged on work packages)
CREATE TABLE IF NOT EXISTS op_cost_entries (
    id SERIAL PRIMARY KEY,
    entry_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    work_package_id INTEGER REFERENCES op_work_packages(id) ON DELETE CASCADE,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    user_uuid VARCHAR(255) REFERENCES users(user_uuid),
    cost_type_id INTEGER REFERENCES op_cost_types(id),
    units DECIMAL(10,2) NOT NULL,
    cost_per_unit DECIMAL(15,2),
    comments TEXT,
    spent_on DATE NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- BOARDS (Kanban/Agile)
-- =====================================================

-- Boards
CREATE TABLE IF NOT EXISTS op_boards (
    id SERIAL PRIMARY KEY,
    board_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    board_type VARCHAR(50) DEFAULT 'free', -- free, status, assignee, version, subproject, parent_child
    query_params JSONB, -- stores filters, columns, sorting
    created_by_uuid VARCHAR(255) REFERENCES users(user_uuid),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Board Lists/Columns
CREATE TABLE IF NOT EXISTS op_board_lists (
    id SERIAL PRIMARY KEY,
    board_id INTEGER REFERENCES op_boards(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    position INTEGER DEFAULT 0,
    wip_limit INTEGER, -- work-in-progress limit
    list_type VARCHAR(50), -- status, assignee, version, custom
    list_identifier VARCHAR(255), -- status_id, user_uuid, version_id, etc.
    created_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- MEETINGS
-- =====================================================

-- Meetings
CREATE TABLE IF NOT EXISTS op_meetings (
    id SERIAL PRIMARY KEY,
    meeting_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    location VARCHAR(255),
    start_time TIMESTAMP,
    duration DECIMAL(5,2), -- hours
    is_recurring BOOLEAN DEFAULT false,
    recurrence_pattern VARCHAR(50), -- daily, weekly, monthly
    author_uuid VARCHAR(255) REFERENCES users(user_uuid),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Meeting Participants
CREATE TABLE IF NOT EXISTS op_meeting_participants (
    id SERIAL PRIMARY KEY,
    meeting_id INTEGER REFERENCES op_meetings(id) ON DELETE CASCADE,
    user_uuid VARCHAR(255) REFERENCES users(user_uuid) ON DELETE CASCADE,
    attended BOOLEAN,
    invited BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(meeting_id, user_uuid)
);

-- Meeting Agendas
CREATE TABLE IF NOT EXISTS op_meeting_agendas (
    id SERIAL PRIMARY KEY,
    meeting_id INTEGER REFERENCES op_meetings(id) ON DELETE CASCADE,
    position INTEGER DEFAULT 0,
    text TEXT NOT NULL,
    duration_minutes INTEGER,
    locked BOOLEAN DEFAULT false,
    author_uuid VARCHAR(255) REFERENCES users(user_uuid),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Meeting Minutes
CREATE TABLE IF NOT EXISTS op_meeting_minutes (
    id SERIAL PRIMARY KEY,
    meeting_id INTEGER REFERENCES op_meetings(id) ON DELETE CASCADE,
    position INTEGER DEFAULT 0,
    text TEXT NOT NULL,
    locked BOOLEAN DEFAULT false,
    author_uuid VARCHAR(255) REFERENCES users(user_uuid),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- NEWS
-- =====================================================

-- News Articles
CREATE TABLE IF NOT EXISTS op_news (
    id SERIAL PRIMARY KEY,
    news_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    summary TEXT,
    description TEXT,
    author_uuid VARCHAR(255) REFERENCES users(user_uuid),
    comments_count INTEGER DEFAULT 0,
    created_on TIMESTAMP DEFAULT NOW(),
    updated_on TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- WIKI
-- =====================================================

-- Wiki Pages
CREATE TABLE IF NOT EXISTS op_wiki_pages (
    id SERIAL PRIMARY KEY,
    page_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    parent_id INTEGER REFERENCES op_wiki_pages(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(project_id, slug)
);

-- Wiki Page Versions (history)
CREATE TABLE IF NOT EXISTS op_wiki_contents (
    id SERIAL PRIMARY KEY,
    page_id INTEGER REFERENCES op_wiki_pages(id) ON DELETE CASCADE,
    version INTEGER NOT NULL,
    content TEXT,
    comments VARCHAR(255), -- version comment
    author_uuid VARCHAR(255) REFERENCES users(user_uuid),
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(page_id, version)
);

-- =====================================================
-- FORUMS
-- =====================================================

-- Forums
CREATE TABLE IF NOT EXISTS op_forums (
    id SERIAL PRIMARY KEY,
    forum_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    position INTEGER DEFAULT 0,
    topics_count INTEGER DEFAULT 0,
    messages_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Forum Topics/Threads
CREATE TABLE IF NOT EXISTS op_forum_topics (
    id SERIAL PRIMARY KEY,
    topic_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    forum_id INTEGER REFERENCES op_forums(id) ON DELETE CASCADE,
    subject VARCHAR(255) NOT NULL,
    author_uuid VARCHAR(255) REFERENCES users(user_uuid),
    replies_count INTEGER DEFAULT 0,
    views_count INTEGER DEFAULT 0,
    is_sticky BOOLEAN DEFAULT false,
    is_locked BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Forum Messages
CREATE TABLE IF NOT EXISTS op_forum_messages (
    id SERIAL PRIMARY KEY,
    message_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    topic_id INTEGER REFERENCES op_forum_topics(id) ON DELETE CASCADE,
    parent_id INTEGER REFERENCES op_forum_messages(id) ON DELETE SET NULL,
    content TEXT NOT NULL,
    author_uuid VARCHAR(255) REFERENCES users(user_uuid),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- COMMENTS & ACTIVITY
-- =====================================================

-- Work Package Comments
CREATE TABLE IF NOT EXISTS op_comments (
    id SERIAL PRIMARY KEY,
    comment_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    work_package_id INTEGER REFERENCES op_work_packages(id) ON DELETE CASCADE,
    user_uuid VARCHAR(255) REFERENCES users(user_uuid),
    comment TEXT NOT NULL,
    is_internal BOOLEAN DEFAULT false, -- internal comments visible only to team
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Activity/Audit Log (tracks all changes)
CREATE TABLE IF NOT EXISTS op_activities (
    id SERIAL PRIMARY KEY,
    activity_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    user_uuid VARCHAR(255) REFERENCES users(user_uuid),
    action VARCHAR(50) NOT NULL, -- created, updated, deleted, commented
    entity_type VARCHAR(50) NOT NULL, -- WorkPackage, Project, Wiki, etc.
    entity_id INTEGER NOT NULL,
    entity_uuid VARCHAR(255),
    changes JSONB, -- what changed (before/after values)
    created_at TIMESTAMP DEFAULT NOW()
);

-- Watchers (users watching work packages for notifications)
CREATE TABLE IF NOT EXISTS op_watchers (
    id SERIAL PRIMARY KEY,
    watchable_type VARCHAR(50) NOT NULL, -- WorkPackage, Wiki, etc.
    watchable_id INTEGER NOT NULL,
    user_uuid VARCHAR(255) REFERENCES users(user_uuid) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(watchable_type, watchable_id, user_uuid)
);

-- =====================================================
-- QUERIES (Saved Views/Filters)
-- =====================================================

-- Saved Queries
CREATE TABLE IF NOT EXISTS op_queries (
    id SERIAL PRIMARY KEY,
    query_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    user_uuid VARCHAR(255) REFERENCES users(user_uuid),
    name VARCHAR(255) NOT NULL,
    is_public BOOLEAN DEFAULT false,
    filters JSONB, -- filter configuration
    columns JSONB, -- column configuration
    sort_criteria JSONB, -- sorting configuration
    group_by VARCHAR(255),
    display_sums BOOLEAN DEFAULT false,
    is_starred BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- ATTACHMENTS
-- =====================================================

-- Attachments
CREATE TABLE IF NOT EXISTS op_attachments (
    id SERIAL PRIMARY KEY,
    attachment_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    container_type VARCHAR(50) NOT NULL, -- WorkPackage, Wiki, News, etc.
    container_id INTEGER NOT NULL,
    filename VARCHAR(255) NOT NULL,
    filesize INTEGER, -- bytes
    content_type VARCHAR(255), -- MIME type
    digest VARCHAR(64), -- file hash for integrity
    downloads INTEGER DEFAULT 0,
    author_uuid VARCHAR(255) REFERENCES users(user_uuid),
    created_at TIMESTAMP DEFAULT NOW(),
    description TEXT
);

-- =====================================================
-- NOTIFICATIONS
-- =====================================================

-- Notifications
CREATE TABLE IF NOT EXISTS op_notifications (
    id SERIAL PRIMARY KEY,
    notification_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    recipient_uuid VARCHAR(255) REFERENCES users(user_uuid) ON DELETE CASCADE,
    actor_uuid VARCHAR(255) REFERENCES users(user_uuid),
    resource_type VARCHAR(50) NOT NULL, -- WorkPackage, Comment, etc.
    resource_id INTEGER NOT NULL,
    activity VARCHAR(50) NOT NULL, -- created, updated, mentioned, assigned
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

-- Projects indexes
CREATE INDEX IF NOT EXISTS idx_op_projects_parent_id ON op_projects(parent_id);
CREATE INDEX IF NOT EXISTS idx_op_projects_status ON op_projects(status);
CREATE INDEX IF NOT EXISTS idx_op_projects_created_by ON op_projects(created_by_uuid);
CREATE INDEX IF NOT EXISTS idx_op_projects_create_ts ON op_projects(create_ts DESC);
CREATE INDEX IF NOT EXISTS idx_op_projects_update_ts ON op_projects(update_ts DESC);
CREATE INDEX IF NOT EXISTS idx_op_projects_status_create_ts ON op_projects(status, create_ts DESC);
CREATE INDEX IF NOT EXISTS idx_op_projects_identifier_name ON op_projects(COALESCE(identifier, name));

-- Work Packages indexes
CREATE INDEX IF NOT EXISTS idx_op_work_packages_project_id ON op_work_packages(project_id);
CREATE INDEX IF NOT EXISTS idx_op_work_packages_type_id ON op_work_packages(type_id);
CREATE INDEX IF NOT EXISTS idx_op_work_packages_status_id ON op_work_packages(status_id);
CREATE INDEX IF NOT EXISTS idx_op_work_packages_assigned_to ON op_work_packages(assigned_to_uuid);
CREATE INDEX IF NOT EXISTS idx_op_work_packages_author ON op_work_packages(author_uuid);
CREATE INDEX IF NOT EXISTS idx_op_work_packages_parent_id ON op_work_packages(parent_id);
CREATE INDEX IF NOT EXISTS idx_op_work_packages_dates ON op_work_packages(start_date, due_date);

-- Relations indexes
CREATE INDEX IF NOT EXISTS idx_op_relations_from_id ON op_work_package_relations(from_id);
CREATE INDEX IF NOT EXISTS idx_op_relations_to_id ON op_work_package_relations(to_id);
CREATE INDEX IF NOT EXISTS idx_op_relations_type ON op_work_package_relations(relation_type);

-- Custom Values indexes
CREATE INDEX IF NOT EXISTS idx_op_custom_values_customized ON op_custom_values(customized_type, customized_id);
CREATE INDEX IF NOT EXISTS idx_op_custom_values_field_id ON op_custom_values(custom_field_id);

-- Time Entries indexes
CREATE INDEX IF NOT EXISTS idx_op_time_entries_wp_id ON op_time_entries(work_package_id);
CREATE INDEX IF NOT EXISTS idx_op_time_entries_project_id ON op_time_entries(project_id);
CREATE INDEX IF NOT EXISTS idx_op_time_entries_user ON op_time_entries(user_uuid);
CREATE INDEX IF NOT EXISTS idx_op_time_entries_spent_on ON op_time_entries(spent_on);

-- Members indexes
CREATE INDEX IF NOT EXISTS idx_op_members_project_id ON op_members(project_id);
CREATE INDEX IF NOT EXISTS idx_op_members_user_uuid ON op_members(user_uuid);
CREATE INDEX IF NOT EXISTS idx_op_members_project_user ON op_members(project_id, user_uuid);

-- Activities indexes
CREATE INDEX IF NOT EXISTS idx_op_activities_project_id ON op_activities(project_id);
CREATE INDEX IF NOT EXISTS idx_op_activities_user_uuid ON op_activities(user_uuid);
CREATE INDEX IF NOT EXISTS idx_op_activities_entity ON op_activities(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_op_activities_created_at ON op_activities(created_at DESC);

-- Watchers indexes
CREATE INDEX IF NOT EXISTS idx_op_watchers_watchable ON op_watchers(watchable_type, watchable_id);
CREATE INDEX IF NOT EXISTS idx_op_watchers_user ON op_watchers(user_uuid);

-- Notifications indexes
CREATE INDEX IF NOT EXISTS idx_op_notifications_recipient ON op_notifications(recipient_uuid);
CREATE INDEX IF NOT EXISTS idx_op_notifications_is_read ON op_notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_op_notifications_created_at ON op_notifications(created_at DESC);

-- Comments indexes
CREATE INDEX IF NOT EXISTS idx_op_comments_wp_id ON op_comments(work_package_id);
CREATE INDEX IF NOT EXISTS idx_op_comments_user_uuid ON op_comments(user_uuid);

-- =====================================================
-- GOOGLE SYNC MEMBER TASK LISTS
-- =====================================================

-- Member-specific Google Task Lists (each member has their own task list per project)
CREATE TABLE IF NOT EXISTS op_member_task_lists (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES op_projects(id) ON DELETE CASCADE,
    user_uuid VARCHAR(255) NOT NULL,
    google_task_list_id VARCHAR(255) NOT NULL,
    google_task_list_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(project_id, user_uuid)
);

-- Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_op_member_task_lists_project ON op_member_task_lists(project_id);
CREATE INDEX IF NOT EXISTS idx_op_member_task_lists_user ON op_member_task_lists(user_uuid);

-- Google Sync Log (track sync operations)
CREATE TABLE IF NOT EXISTS google_sync_log (
    id SERIAL PRIMARY KEY,
    entity_type VARCHAR(50) NOT NULL,
    entity_id INTEGER NOT NULL,
    google_resource_type VARCHAR(50),
    google_resource_id VARCHAR(255),
    sync_direction VARCHAR(20), -- push, pull
    sync_status VARCHAR(20), -- success, failed, skipped
    sync_details JSONB,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Index for sync log
CREATE INDEX IF NOT EXISTS idx_google_sync_log_entity ON google_sync_log(entity_type, entity_id);

-- =====================================================
-- USER FAVOURITES
-- =====================================================

-- Project Favourites (User's favourite projects)
CREATE TABLE IF NOT EXISTS op_project_favourites (
    id SERIAL PRIMARY KEY,
    user_uuid VARCHAR(255) NOT NULL REFERENCES users(user_uuid) ON DELETE CASCADE,
    project_id INTEGER NOT NULL REFERENCES op_projects(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_uuid, project_id)
);

-- Index for fast lookup by user
CREATE INDEX IF NOT EXISTS idx_op_project_favourites_user ON op_project_favourites(user_uuid);
CREATE INDEX IF NOT EXISTS idx_op_project_favourites_project ON op_project_favourites(project_id);

-- =====================================================
-- SCHEMA MIGRATIONS (Safe column additions)
-- =====================================================

-- Add work_package_group_id column to op_work_packages (links tasks to work package groups)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'op_work_packages' 
        AND column_name = 'work_package_group_id'
    ) THEN
        ALTER TABLE op_work_packages 
        ADD COLUMN work_package_group_id INTEGER REFERENCES op_work_package_groups(id) ON DELETE SET NULL;
        
        CREATE INDEX IF NOT EXISTS idx_op_work_packages_group ON op_work_packages(work_package_group_id);
        
        RAISE NOTICE 'Added work_package_group_id column to op_work_packages';
    END IF;
END $$;

-- =====================================================
-- TRIGGERS FOR AUTO-UPDATE TIMESTAMPS
-- =====================================================

-- Function to update update_ts
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.update_ts = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to projects
DROP TRIGGER IF EXISTS update_op_projects_modtime ON op_projects;
CREATE TRIGGER update_op_projects_modtime
    BEFORE UPDATE ON op_projects
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();

-- Apply trigger to work packages
DROP TRIGGER IF EXISTS update_op_work_packages_modtime ON op_work_packages;
CREATE TRIGGER update_op_work_packages_modtime
    BEFORE UPDATE ON op_work_packages
    FOR EACH ROW
    EXECUTE FUNCTION update_modified_column();

-- =====================================================
-- SCHEMA CREATION COMPLETE
-- =====================================================
-- Total Tables: 45
-- Total Indexes: 25+
-- Next Steps:
-- 1. Run seed data script (openproject_seed.sql)
-- 2. Set up backend routes and services
-- 3. Set up frontend views and components
-- =====================================================
