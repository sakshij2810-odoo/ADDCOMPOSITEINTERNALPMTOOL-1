-- ============================================================================
-- PRODUCTION DATABASE MIGRATION SCRIPT
-- Purpose: Sync production database schema with development
-- Date: October 17, 2025
-- 
-- ⚠️  CRITICAL WARNINGS:
-- 1. CREATE A FULL DATABASE BACKUP BEFORE RUNNING THIS SCRIPT
-- 2. Run during a maintenance window with minimal user activity
-- 3. Test each section separately and verify results before proceeding
-- 4. Monitor for table locks that could impact performance
-- ============================================================================

-- ============================================================================
-- SECTION 1: PRE-MIGRATION VALIDATION
-- Run these queries first to understand your current schema
-- ============================================================================

-- Check current users table schema
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'users' 
ORDER BY ordinal_position;

-- Check current project_fact table schema
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'project_fact' 
ORDER BY ordinal_position;

-- Get current row counts for validation
SELECT 
    'users' AS table_name, 
    COUNT(*) AS row_count 
FROM users
UNION ALL
SELECT 
    'project_fact' AS table_name, 
    COUNT(*) AS row_count 
FROM project_fact;

-- ============================================================================
-- SECTION 2: USERS TABLE EXTENSIONS
-- Add new employee management and organizational hierarchy fields
-- ============================================================================

-- Add company field
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS company TEXT;

-- Add manager relationship fields
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS manager_uuid TEXT;

ALTER TABLE users 
ADD COLUMN IF NOT EXISTS manager_name TEXT;

-- Add coach/mentor relationship fields
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS coach_uuid TEXT;

ALTER TABLE users 
ADD COLUMN IF NOT EXISTS coach_name TEXT;

-- Add activity tracking field
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS next_activity_deadline TIMESTAMP WITH TIME ZONE;

-- Add tags field (array of text)
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS tags TEXT;

-- Add comments to document the new fields
COMMENT ON COLUMN users.company IS 'Organization/company name for the employee';
COMMENT ON COLUMN users.manager_uuid IS 'UUID of the employee''s direct manager';
COMMENT ON COLUMN users.manager_name IS 'Name of the employee''s direct manager';
COMMENT ON COLUMN users.coach_uuid IS 'UUID of the employee''s assigned coach/mentor';
COMMENT ON COLUMN users.coach_name IS 'Name of the employee''s assigned coach/mentor';
COMMENT ON COLUMN users.next_activity_deadline IS 'Deadline for the employee''s next activity or task';
COMMENT ON COLUMN users.tags IS 'Employee tags and labels for categorization';

-- ============================================================================
-- SECTION 3: PROJECT_FACT TABLE EXTENSIONS
-- Add new financial tracking, timeline, client, and Google integration fields
-- ============================================================================

-- Add financial tracking fields
ALTER TABLE project_fact 
ADD COLUMN IF NOT EXISTS budget NUMERIC(14,2) DEFAULT 0;

ALTER TABLE project_fact 
ADD COLUMN IF NOT EXISTS actual_cost NUMERIC(14,2) DEFAULT 0;

-- Add timeline tracking fields
ALTER TABLE project_fact 
ADD COLUMN IF NOT EXISTS estimated_days INTEGER;

ALTER TABLE project_fact 
ADD COLUMN IF NOT EXISTS actual_days INTEGER;

-- Add client management fields
ALTER TABLE project_fact 
ADD COLUMN IF NOT EXISTS client_uuid TEXT;

ALTER TABLE project_fact 
ADD COLUMN IF NOT EXISTS client_name TEXT;

-- Add Google Workspace integration fields
ALTER TABLE project_fact 
ADD COLUMN IF NOT EXISTS google_drive_folder_id TEXT;

ALTER TABLE project_fact 
ADD COLUMN IF NOT EXISTS google_calendar_id TEXT;

ALTER TABLE project_fact 
ADD COLUMN IF NOT EXISTS google_chat_space_id TEXT;

-- Add tags field (array of text - stored as text array)
ALTER TABLE project_fact 
ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Add metadata field (JSONB for flexible data storage)
ALTER TABLE project_fact 
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

-- Add comments to document the new fields
COMMENT ON COLUMN project_fact.budget IS 'Planned budget for the project (currency)';
COMMENT ON COLUMN project_fact.actual_cost IS 'Actual cost incurred for the project (currency)';
COMMENT ON COLUMN project_fact.estimated_days IS 'Estimated duration of the project in days';
COMMENT ON COLUMN project_fact.actual_days IS 'Actual duration of the project in days';
COMMENT ON COLUMN project_fact.client_uuid IS 'UUID of the client associated with this project';
COMMENT ON COLUMN project_fact.client_name IS 'Name of the client associated with this project';
COMMENT ON COLUMN project_fact.google_drive_folder_id IS 'Google Drive folder ID for project documents';
COMMENT ON COLUMN project_fact.google_calendar_id IS 'Google Calendar ID for project scheduling';
COMMENT ON COLUMN project_fact.google_chat_space_id IS 'Google Chat space ID for project communication';
COMMENT ON COLUMN project_fact.tags IS 'Project tags for categorization and filtering';
COMMENT ON COLUMN project_fact.metadata IS 'Additional project metadata in JSON format';

-- ============================================================================
-- SECTION 4: POST-MIGRATION VALIDATION
-- Run these queries to verify the migration was successful
-- ============================================================================

-- Verify users table has all new columns
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'users' 
    AND column_name IN (
        'company', 'manager_uuid', 'manager_name', 
        'coach_uuid', 'coach_name', 'next_activity_deadline', 'tags'
    )
ORDER BY column_name;

-- Verify project_fact table has all new columns
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default
FROM information_schema.columns 
WHERE table_name = 'project_fact' 
    AND column_name IN (
        'budget', 'actual_cost', 'estimated_days', 'actual_days',
        'client_uuid', 'client_name', 'google_drive_folder_id',
        'google_calendar_id', 'google_chat_space_id', 'tags', 'metadata'
    )
ORDER BY column_name;

-- Verify row counts remained the same (no data loss)
SELECT 
    'users' AS table_name, 
    COUNT(*) AS row_count 
FROM users
UNION ALL
SELECT 
    'project_fact' AS table_name, 
    COUNT(*) AS row_count 
FROM project_fact;

-- Check for NULL values in new users columns
SELECT 
    COUNT(*) FILTER (WHERE company IS NULL) AS company_null_count,
    COUNT(*) FILTER (WHERE manager_uuid IS NULL) AS manager_uuid_null_count,
    COUNT(*) FILTER (WHERE coach_uuid IS NULL) AS coach_uuid_null_count,
    COUNT(*) FILTER (WHERE next_activity_deadline IS NULL) AS next_activity_deadline_null_count,
    COUNT(*) FILTER (WHERE tags IS NULL) AS tags_null_count
FROM users;

-- Check for NULL/default values in new project_fact columns
SELECT 
    COUNT(*) FILTER (WHERE budget IS NULL OR budget = 0) AS budget_null_or_zero_count,
    COUNT(*) FILTER (WHERE actual_cost IS NULL OR actual_cost = 0) AS actual_cost_null_or_zero_count,
    COUNT(*) FILTER (WHERE estimated_days IS NULL) AS estimated_days_null_count,
    COUNT(*) FILTER (WHERE actual_days IS NULL) AS actual_days_null_count,
    COUNT(*) FILTER (WHERE client_uuid IS NULL) AS client_uuid_null_count,
    COUNT(*) FILTER (WHERE tags IS NULL OR tags = '{}') AS tags_null_or_empty_count
FROM project_fact;

-- ============================================================================
-- SECTION 5: VALIDATION FOR EMPLOYEE RELATIONSHIPS (OPTIONAL)
-- Run this query to validate manager/coach relationships are valid
-- ============================================================================

-- Check for invalid manager relationships (manager_uuid not in users table)
SELECT 
    u1.user_uuid,
    u1.full_name,
    u1.manager_uuid,
    u1.manager_name
FROM users u1
WHERE u1.manager_uuid IS NOT NULL
    AND NOT EXISTS (
        SELECT 1 
        FROM users u2 
        WHERE u2.user_uuid = u1.manager_uuid
    );

-- Check for invalid coach relationships (coach_uuid not in users table)
SELECT 
    u1.user_uuid,
    u1.full_name,
    u1.coach_uuid,
    u1.coach_name
FROM users u1
WHERE u1.coach_uuid IS NOT NULL
    AND NOT EXISTS (
        SELECT 1 
        FROM users u2 
        WHERE u2.user_uuid = u1.coach_uuid
    );

-- ============================================================================
-- SECTION 6: ROLLBACK SCRIPT (USE ONLY IF NEEDED)
-- Save this section separately - only run if you need to undo the migration
-- ============================================================================

/*
-- ROLLBACK - Remove users table columns
ALTER TABLE users DROP COLUMN IF EXISTS company;
ALTER TABLE users DROP COLUMN IF EXISTS manager_uuid;
ALTER TABLE users DROP COLUMN IF EXISTS manager_name;
ALTER TABLE users DROP COLUMN IF EXISTS coach_uuid;
ALTER TABLE users DROP COLUMN IF EXISTS coach_name;
ALTER TABLE users DROP COLUMN IF EXISTS next_activity_deadline;
ALTER TABLE users DROP COLUMN IF EXISTS tags;

-- ROLLBACK - Remove project_fact table columns
ALTER TABLE project_fact DROP COLUMN IF EXISTS budget;
ALTER TABLE project_fact DROP COLUMN IF EXISTS actual_cost;
ALTER TABLE project_fact DROP COLUMN IF EXISTS estimated_days;
ALTER TABLE project_fact DROP COLUMN IF EXISTS actual_days;
ALTER TABLE project_fact DROP COLUMN IF EXISTS client_uuid;
ALTER TABLE project_fact DROP COLUMN IF EXISTS client_name;
ALTER TABLE project_fact DROP COLUMN IF EXISTS google_drive_folder_id;
ALTER TABLE project_fact DROP COLUMN IF EXISTS google_calendar_id;
ALTER TABLE project_fact DROP COLUMN IF EXISTS google_chat_space_id;
ALTER TABLE project_fact DROP COLUMN IF EXISTS tags;
ALTER TABLE project_fact DROP COLUMN IF EXISTS metadata;
*/

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
