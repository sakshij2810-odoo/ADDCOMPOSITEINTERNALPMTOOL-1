-- ============================================================================
-- COMPLETE DATABASE SYNCHRONIZATION: DEVELOPMENT → PRODUCTION
-- ============================================================================
-- ⚠️  CRITICAL WARNING - THIS WILL DELETE ALL PRODUCTION DATA! ⚠️
--
-- This script will:
-- 1. DELETE ALL ROWS from ALL production tables
-- 2. Copy ALL data from development database
-- 3. Preserve table structures and columns
--
-- BEFORE YOU BEGIN:
-- ✅ 1. CREATE FULL PRODUCTION DATABASE BACKUP (MANDATORY!)
-- ✅ 2. Schedule maintenance window (estimated 30-60 minutes downtime)
-- ✅ 3. Notify all users - system will be completely unavailable
-- ✅ 4. Have rollback plan ready (restore from backup)
-- ✅ 5. Test on staging environment first if possible
--
-- Date: October 17, 2025
-- ============================================================================

-- ============================================================================
-- PART 1: PRE-SYNC VALIDATION
-- Run these queries to understand current state and create audit trail
-- ============================================================================

-- Record current production row counts (for comparison after sync)
SELECT 
    'users' AS table_name, 
    COUNT(*) AS production_row_count,
    CURRENT_TIMESTAMP AS snapshot_time
FROM users
UNION ALL
SELECT 'project_fact', COUNT(*), CURRENT_TIMESTAMP FROM project_fact
UNION ALL
SELECT 'task_module_wise', COUNT(*), CURRENT_TIMESTAMP FROM task_module_wise
UNION ALL
SELECT 'user_roles', COUNT(*), CURRENT_TIMESTAMP FROM user_roles
UNION ALL
SELECT 'module_security', COUNT(*), CURRENT_TIMESTAMP FROM module_security
UNION ALL
SELECT 'latest_role_group', COUNT(*), CURRENT_TIMESTAMP FROM latest_role_group;

-- Save this output before proceeding!

-- ============================================================================
-- PART 2: DISABLE FOREIGN KEY CONSTRAINTS & TRIGGERS
-- This prevents constraint violations during data clearing
-- ============================================================================

-- Disable all triggers on all tables (includes FK checks)
-- Run each ALTER TABLE command separately

ALTER TABLE users DISABLE TRIGGER ALL;
ALTER TABLE project_fact DISABLE TRIGGER ALL;
ALTER TABLE task_module_wise DISABLE TRIGGER ALL;
ALTER TABLE user_roles DISABLE TRIGGER ALL;
ALTER TABLE module_security DISABLE TRIGGER ALL;
ALTER TABLE latest_role_group DISABLE TRIGGER ALL;

-- Add any other tables you have in your database
-- Use this query to generate ALTER TABLE commands for all tables:
/*
SELECT 
    'ALTER TABLE ' || tablename || ' DISABLE TRIGGER ALL;' AS disable_command
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;
*/

-- ============================================================================
-- PART 3: CLEAR ALL DATA (TRUNCATE ALL TABLES)
-- ⚠️  POINT OF NO RETURN - ALL DATA WILL BE DELETED! ⚠️
-- ============================================================================

-- TRUNCATE in dependency order (child tables first, parent tables last)
-- This prevents foreign key constraint issues

-- Clear child tables first (tables that reference other tables)
TRUNCATE TABLE task_module_wise RESTART IDENTITY CASCADE;
TRUNCATE TABLE module_security RESTART IDENTITY CASCADE;
TRUNCATE TABLE latest_role_group RESTART IDENTITY CASCADE;

-- Clear project and user data
TRUNCATE TABLE project_fact RESTART IDENTITY CASCADE;
TRUNCATE TABLE user_roles RESTART IDENTITY CASCADE;
TRUNCATE TABLE users RESTART IDENTITY CASCADE;

-- Add any additional tables in your schema
-- Use this query to generate TRUNCATE commands for all tables:
/*
SELECT 
    'TRUNCATE TABLE ' || tablename || ' RESTART IDENTITY CASCADE;' AS truncate_command
FROM pg_tables 
WHERE schemaname = 'public'
    AND tablename NOT LIKE 'pg_%'
    AND tablename NOT LIKE 'sql_%'
ORDER BY tablename;
*/

-- Verify all tables are empty
SELECT 
    'users' AS table_name, 
    COUNT(*) AS row_count_after_truncate
FROM users
UNION ALL
SELECT 'project_fact', COUNT(*) FROM project_fact
UNION ALL
SELECT 'task_module_wise', COUNT(*) FROM task_module_wise
UNION ALL
SELECT 'user_roles', COUNT(*) FROM user_roles;

-- All counts should be 0. If not, DO NOT PROCEED!

-- ============================================================================
-- PART 4: COPY DATA FROM DEVELOPMENT DATABASE
-- ============================================================================
-- 
-- METHOD 1: Using pg_dump and pg_restore (RECOMMENDED)
-- -----------------------------------------------------
-- This method is safer and handles dependencies automatically.
-- 
-- On your DEVELOPMENT database server, run this command in terminal:
-- 
-- pg_dump -h localhost -U <dev_username> -d <dev_database> \
--   --data-only \
--   --no-owner \
--   --no-privileges \
--   --disable-triggers \
--   -f development_data.sql
-- 
-- Then import to PRODUCTION:
-- 
-- psql -h localhost -U <prod_username> -d <prod_database> \
--   -f development_data.sql
-- 
-- 
-- METHOD 2: Using COPY (if you have direct database access)
-- ----------------------------------------------------------
-- If you can access both databases simultaneously, use this approach:
-- 
-- From development database to CSV files:
-- COPY users TO '/tmp/users.csv' WITH CSV HEADER;
-- COPY project_fact TO '/tmp/project_fact.csv' WITH CSV HEADER;
-- COPY task_module_wise TO '/tmp/task_module_wise.csv' WITH CSV HEADER;
-- COPY user_roles TO '/tmp/user_roles.csv' WITH CSV HEADER;
-- 
-- To production database from CSV files:
-- COPY users FROM '/tmp/users.csv' WITH CSV HEADER;
-- COPY project_fact FROM '/tmp/project_fact.csv' WITH CSV HEADER;
-- COPY task_module_wise FROM '/tmp/task_module_wise.csv' WITH CSV HEADER;
-- COPY user_roles FROM '/tmp/user_roles.csv' WITH CSV HEADER;
-- 
-- 
-- METHOD 3: Manual INSERT statements (for small datasets)
-- --------------------------------------------------------
-- If your dataset is small, you can manually copy INSERT statements
-- from development and run them in production.
-- 
-- Example:
-- First, generate INSERT statements from development:
-- 
-- In DEVELOPMENT database, run this to generate INSERT statements:
/*
COPY (
    SELECT 
        'INSERT INTO users VALUES (' ||
        quote_literal(user_fact_id) || ',' ||
        quote_literal(user_uuid) || ',' ||
        quote_literal(email) || ',' ||
        quote_literal(status) || ',' ||
        -- Add all other columns here...
        ');'
    FROM users
) TO '/tmp/users_inserts.sql';
*/
-- 
-- Then run the generated INSERT statements in PRODUCTION
-- 
-- ============================================================================

-- ============================================================================
-- PART 5: RE-ENABLE FOREIGN KEY CONSTRAINTS & TRIGGERS
-- After data import is complete, re-enable all constraints
-- ============================================================================

-- Re-enable all triggers on all tables
ALTER TABLE users ENABLE TRIGGER ALL;
ALTER TABLE project_fact ENABLE TRIGGER ALL;
ALTER TABLE task_module_wise ENABLE TRIGGER ALL;
ALTER TABLE user_roles ENABLE TRIGGER ALL;
ALTER TABLE module_security ENABLE TRIGGER ALL;
ALTER TABLE latest_role_group ENABLE TRIGGER ALL;

-- Add any other tables you have in your database
-- Use this query to generate ALTER TABLE commands:
/*
SELECT 
    'ALTER TABLE ' || tablename || ' ENABLE TRIGGER ALL;' AS enable_command
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;
*/

-- ============================================================================
-- PART 6: POST-SYNC VALIDATION
-- Verify data was copied correctly and relationships are intact
-- ============================================================================

-- Check row counts match development
SELECT 
    'users' AS table_name, 
    COUNT(*) AS production_row_count_after_sync
FROM users
UNION ALL
SELECT 'project_fact', COUNT(*) FROM project_fact
UNION ALL
SELECT 'task_module_wise', COUNT(*) FROM task_module_wise
UNION ALL
SELECT 'user_roles', COUNT(*) FROM user_roles
UNION ALL
SELECT 'module_security', COUNT(*) FROM module_security
UNION ALL
SELECT 'latest_role_group', COUNT(*) FROM latest_role_group;

-- Compare these counts with your development database!

-- Validate foreign key relationships for users table
SELECT 
    'Invalid manager relationships' AS validation_check,
    COUNT(*) AS invalid_count
FROM users u1
WHERE u1.manager_uuid IS NOT NULL
    AND NOT EXISTS (
        SELECT 1 FROM users u2 WHERE u2.user_uuid = u1.manager_uuid
    )
UNION ALL
SELECT 
    'Invalid coach relationships',
    COUNT(*)
FROM users u1
WHERE u1.coach_uuid IS NOT NULL
    AND NOT EXISTS (
        SELECT 1 FROM users u2 WHERE u2.user_uuid = u1.coach_uuid
    );

-- All invalid_count values should be 0!

-- Check for critical data presence
SELECT 
    'Users with ADMIN role' AS check_name,
    COUNT(*) AS count
FROM users 
WHERE role_value = 'ADMIN'
UNION ALL
SELECT 
    'Active users',
    COUNT(*)
FROM users
WHERE status = 'ACTIVE'
UNION ALL
SELECT 
    'Total projects',
    COUNT(*)
FROM project_fact;

-- Verify sequence values are correct (for auto-increment IDs)
SELECT 
    sequencename,
    last_value,
    is_called
FROM pg_sequences
WHERE schemaname = 'public';

-- ============================================================================
-- PART 7: FINAL VERIFICATION
-- Sample data checks to ensure everything looks correct
-- ============================================================================

-- Check sample users data
SELECT 
    user_uuid,
    email,
    full_name,
    role_value,
    department,
    status,
    manager_name,
    company
FROM users 
LIMIT 10;

-- Check sample projects data
SELECT 
    project_uuid,
    project_name,
    status,
    budget,
    client_name,
    tags
FROM project_fact 
LIMIT 10;

-- Check if branch data exists
SELECT DISTINCT branch_name, branch_uuid 
FROM users 
WHERE branch_name IS NOT NULL;

-- ============================================================================
-- ROLLBACK PROCEDURE (If something goes wrong)
-- ============================================================================
/*
If anything goes wrong during this process:

1. STOP IMMEDIATELY - Don't proceed further

2. Restore from backup:
   pg_restore -h localhost -U <username> -d <database_name> <backup_file.dump>
   
   OR if you used pg_dump with SQL format:
   psql -h localhost -U <username> -d <database_name> -f <backup_file.sql>

3. Verify restoration:
   - Check row counts
   - Verify sample data
   - Test application login and core functionality

4. Re-enable triggers if they were disabled:
   SELECT 
       'ALTER TABLE ' || tablename || ' ENABLE TRIGGER ALL;' AS enable_command
   FROM pg_tables 
   WHERE schemaname = 'public';

5. Report issue and analyze what went wrong before attempting again
*/

-- ============================================================================
-- SYNCHRONIZATION COMPLETE
-- ============================================================================
-- 
-- ✅ CHECKLIST BEFORE DECLARING SUCCESS:
-- □ All tables have expected row counts matching development
-- □ Foreign key validations show 0 invalid relationships
-- □ Sample data looks correct (users, projects, etc.)
-- □ At least one ADMIN user exists and can login
-- □ Application smoke test passes (login, view dashboard, etc.)
-- □ No error messages in application logs
-- □ Sequences are properly set for auto-increment columns
-- 
-- If all checks pass, your production database is now synchronized!
-- ============================================================================
