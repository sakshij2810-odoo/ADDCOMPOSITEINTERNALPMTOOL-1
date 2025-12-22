-- ============================================
-- PRODUCTION DATABASE SYNC QUERIES
-- Run these queries on your PRODUCTION database
-- Generated from Development Database
-- ============================================

-- ============================================
-- STEP 1: SYNC OP_STATUSES
-- ============================================
DELETE FROM op_statuses;

INSERT INTO op_statuses (id, name, is_closed, is_default, position, color) VALUES
(1639, 'Not Assigned', false, true, 0, '#9E9E9E'),
(1, 'Assigned', false, false, 1, '#78909C'),
(1642, 'New', false, true, 1, '#78909C'),
(2, 'Working on it', false, false, 2, '#1976D2'),
(1643, 'In Progress', false, false, 2, '#1976D2'),
(3, 'On Hold', false, false, 3, '#FF9800'),
(4, 'In Review', false, false, 4, '#9C27B0'),
(5, 'Testing', false, false, 5, '#00BCD4'),
(6, 'Done', false, false, 6, '#4CAF50'),
(1647, 'Resolved', false, false, 6, '#4CAF50'),
(1648, 'Closed', true, false, 7, '#388E3C'),
(7, 'Cancelled', true, false, 7, '#388E3C'),
(8, 'Rejected', true, false, 8, '#F44336'),
(9, 'Reopened', false, false, 9, '#FF5722'),
(1640, 'In Approval', false, false, 10, '#FFC107'),
(1641, 'Stuck', false, false, 11, '#E91E63');

-- Reset sequence
SELECT setval('op_statuses_id_seq', (SELECT MAX(id) FROM op_statuses));

-- ============================================
-- STEP 2: SYNC OP_PRIORITIES
-- ============================================
DELETE FROM op_priorities;

INSERT INTO op_priorities (id, name, position, is_default, is_active, color) VALUES
(1, 'Low', 1, false, true, '#90A4AE'),
(2, 'Normal', 2, true, true, '#1976D2'),
(3, 'High', 3, false, true, '#FF9800'),
(4, 'Urgent', 4, false, true, '#FF5722'),
(5, 'Immediate', 5, false, true, '#D32F2F');

-- Reset sequence
SELECT setval('op_priorities_id_seq', (SELECT MAX(id) FROM op_priorities));

-- ============================================
-- STEP 3: SYNC OP_TYPES
-- ============================================
DELETE FROM op_types;

INSERT INTO op_types (id, name, color, position, is_milestone, is_default, description) VALUES
(1, 'Task', '#1A67A3', 1, false, true, ''),
(2, 'Bug', '#E73E3A', 2, false, false, ''),
(3, 'Feature', '#35A035', 3, false, false, ''),
(4, 'User Story', '#2F95D8', 4, false, false, ''),
(5, 'Epic', '#8B31C4', 5, false, false, ''),
(6, 'Milestone', '#FF9800', 6, true, false, ''),
(7, 'Risk', '#FF6B35', 7, false, false, ''),
(8, 'Change Request', '#FFB341', 8, false, false, ''),
(9, 'Phase', '#607D8B', 9, false, false, '');

-- Reset sequence
SELECT setval('op_types_id_seq', (SELECT MAX(id) FROM op_types));

-- ============================================
-- STEP 4: SYNC OP_TIME_ENTRY_ACTIVITIES
-- ============================================
DELETE FROM op_time_entry_activities;

INSERT INTO op_time_entry_activities (id, name, position, is_default, is_active) VALUES
(1, 'Development', 1, true, true),
(2, 'Testing', 2, false, true),
(3, 'Design', 3, false, true),
(4, 'Documentation', 4, false, true),
(5, 'Code Review', 5, false, true),
(6, 'Meeting', 6, false, true),
(7, 'Planning', 7, false, true),
(8, 'Research', 8, false, true),
(9, 'Bug Fixing', 9, false, true),
(10, 'Deployment', 10, false, true);

-- Reset sequence
SELECT setval('op_time_entry_activities_id_seq', (SELECT MAX(id) FROM op_time_entry_activities));

-- ============================================
-- STEP 5: FIX MODULE_KEY FOR MAIN TABLE
-- This is the critical fix for Main Table visibility
-- ============================================
UPDATE module_security 
SET module_key = 'OpenProject|Main Table|OP_WORK_PACKAGES',
    module_name = 'OpenProject',
    submodule_name = 'Main Table',
    table_name = 'OP_WORK_PACKAGES'
WHERE module_key = 'OPENPROJECT_MAIN_TABLE' 
   OR (module_name = 'OpenProject' AND submodule_name = 'Main Table');

-- ============================================
-- VERIFICATION QUERIES (run after sync)
-- ============================================
-- Verify Main Table module_key is correct:
SELECT role_module_uuid, module_key, module_name, submodule_name, show_module 
FROM module_security 
WHERE submodule_name = 'Main Table';

-- Verify statuses count:
SELECT COUNT(*) as status_count FROM op_statuses;

-- Verify priorities count:
SELECT COUNT(*) as priority_count FROM op_priorities;

-- Verify types count:
SELECT COUNT(*) as type_count FROM op_types;

-- Verify activities count:
SELECT COUNT(*) as activity_count FROM op_time_entry_activities;
