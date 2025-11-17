-- =====================================================
-- NOVE OpenProject Module - Seed Data
-- =====================================================
-- Description: Initial data for OpenProject module
-- Created: November 17, 2025
-- Purpose: Populate default types, statuses, priorities, etc.
-- =====================================================

-- =====================================================
-- WORK PACKAGE TYPES
-- =====================================================

INSERT INTO op_types (name, color, position, is_milestone, is_default) VALUES
('Task', '#1A67A3', 1, false, true),
('Bug', '#E73E3A', 2, false, false),
('Feature', '#35A035', 3, false, false),
('User Story', '#2F95D8', 4, false, false),
('Epic', '#8B31C4', 5, false, false),
('Milestone', '#FF9800', 6, true, false),
('Risk', '#FF6B35', 7, false, false),
('Change Request', '#FFB341', 8, false, false),
('Phase', '#607D8B', 9, false, false)
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- WORK PACKAGE STATUSES
-- =====================================================

INSERT INTO op_statuses (name, is_closed, is_default, position, color) VALUES
('New', false, true, 1, '#78909C'),
('In Progress', false, false, 2, '#1976D2'),
('On Hold', false, false, 3, '#FF9800'),
('In Review', false, false, 4, '#9C27B0'),
('Testing', false, false, 5, '#00BCD4'),
('Resolved', false, false, 6, '#4CAF50'),
('Closed', true, false, 7, '#388E3C'),
('Rejected', true, false, 8, '#F44336'),
('Reopened', false, false, 9, '#FF5722')
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- WORK PACKAGE PRIORITIES
-- =====================================================

INSERT INTO op_priorities (name, position, is_default, is_active, color) VALUES
('Low', 1, false, true, '#90A4AE'),
('Normal', 2, true, true, '#1976D2'),
('High', 3, false, true, '#FF9800'),
('Urgent', 4, false, true, '#FF5722'),
('Immediate', 5, false, true, '#D32F2F')
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- TIME ENTRY ACTIVITIES
-- =====================================================

INSERT INTO op_time_entry_activities (name, position, is_default, is_active) VALUES
('Development', 1, true, true),
('Testing', 2, false, true),
('Design', 3, false, true),
('Documentation', 4, false, true),
('Code Review', 5, false, true),
('Meeting', 6, false, true),
('Planning', 7, false, true),
('Research', 8, false, true),
('Bug Fixing', 9, false, true),
('Deployment', 10, false, true)
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- DEFAULT ROLES
-- =====================================================

INSERT INTO op_roles (name, position, assignable, builtin, permissions) VALUES
('Project Admin', 1, true, 0, '["project:read", "project:edit", "project:delete", "wp:create", "wp:edit", "wp:delete", "member:manage", "time:log", "budget:manage", "wiki:edit", "forum:moderate"]'),
('Project Manager', 2, true, 0, '["project:read", "project:edit", "wp:create", "wp:edit", "wp:delete", "member:view", "time:log", "budget:view", "wiki:edit", "forum:post"]'),
('Developer', 3, true, 0, '["project:read", "wp:create", "wp:edit", "wp:comment", "time:log", "wiki:read", "wiki:edit", "forum:post"]'),
('Reporter', 4, true, 0, '["project:read", "wp:create", "wp:comment", "wiki:read", "forum:post"]'),
('Viewer', 5, true, 0, '["project:read", "wp:view", "wiki:read", "forum:read"]'),
('Non-Member', 6, false, 1, '["project:read"]'),
('Anonymous', 7, false, 2, '[]')
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- COST TYPES
-- =====================================================

INSERT INTO op_cost_types (name, unit, unit_plural, is_default) VALUES
('Travel', 'Euro', 'Euros', false),
('Equipment', 'Piece', 'Pieces', false),
('Materials', 'Unit', 'Units', false),
('Consulting', 'Hour', 'Hours', false),
('License', 'License', 'Licenses', false),
('Hosting', 'Month', 'Months', false)
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- DEFAULT CUSTOM FIELDS (Common ones)
-- =====================================================

INSERT INTO op_custom_fields (name, field_type, description, is_required, is_for_all, is_filter, is_visible, position) VALUES
('Story Points', 'int', 'Scrum story points estimation', false, true, true, true, 1),
('Business Value', 'int', 'Business value score', false, true, true, true, 2),
('Risk Level', 'list', 'Risk assessment level', false, true, true, true, 3),
('Acceptance Criteria', 'long_text', 'Acceptance criteria for work package', false, true, false, true, 4),
('Resolution Notes', 'long_text', 'Notes about resolution', false, true, false, true, 5),
('Affected Version', 'text', 'Version where issue was found', false, true, true, true, 6),
('Environment', 'list', 'Development, Staging, Production', false, true, true, true, 7),
('Browser', 'list', 'Browser where bug occurred', false, true, true, true, 8)
ON CONFLICT (name) DO NOTHING;

-- Update Risk Level custom field with possible values
UPDATE op_custom_fields 
SET possible_values = '["Low", "Medium", "High", "Critical"]'
WHERE name = 'Risk Level';

-- Update Environment custom field with possible values
UPDATE op_custom_fields 
SET possible_values = '["Development", "Staging", "Production"]'
WHERE name = 'Environment';

-- Update Browser custom field with possible values
UPDATE op_custom_fields 
SET possible_values = '["Chrome", "Firefox", "Safari", "Edge", "Other"]'
WHERE name = 'Browser';

-- =====================================================
-- DEMO PROJECT (Optional - for testing)
-- =====================================================

-- Insert a demo project
INSERT INTO op_projects (name, identifier, description, status, is_public, start_date, due_date)
VALUES (
    'Demo Project',
    'demo-project',
    'This is a demonstration project for testing OpenProject features.',
    'active',
    true,
    CURRENT_DATE,
    CURRENT_DATE + INTERVAL '3 months'
) ON CONFLICT (identifier) DO NOTHING;

-- =====================================================
-- SEED DATA COMPLETE
-- =====================================================
-- Summary:
-- - 9 Work Package Types
-- - 9 Statuses
-- - 5 Priorities
-- - 10 Time Entry Activities
-- - 7 Default Roles
-- - 6 Cost Types
-- - 8 Custom Fields
-- - 1 Demo Project
-- =====================================================
