-- =====================================================
-- NOVE Platform - Production Module Security Setup
-- Run this script in the Production SQL Console
-- =====================================================
-- NOTE: This script will set up module security records
-- matching the development database configuration
-- =====================================================

-- Step 1: Add spent_hours column to op_work_packages if not exists
ALTER TABLE op_work_packages ADD COLUMN IF NOT EXISTS spent_hours DECIMAL(10,2) DEFAULT 0;

-- Step 2: Create unique constraint for ON CONFLICT to work (if not exists)
CREATE UNIQUE INDEX IF NOT EXISTS idx_module_security_role_module 
ON module_security(role_uuid, module_key);

-- Step 3: Clear existing module_security data to avoid conflicts
-- (This ensures a clean slate matching development)
DELETE FROM module_security;

-- Step 3: Insert Module Security Records
-- Using ON CONFLICT to handle duplicates gracefully

-- =====================================================
-- ADMIN ROLE (512a245c-08d6-4bbf-af79-a8bf94b6067b)
-- Full access to all modules
-- =====================================================
INSERT INTO module_security (role_uuid, module_key, module_name, submodule_name, table_name, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status)
VALUES 
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Administration|Admin Panel|ADMIN_PANEL', 'Administration', 'Admin Panel', 'ADMIN_PANEL', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Administration|Mobile SDK|MOBILE_SDK', 'Administration', 'Mobile SDK', 'MOBILE_SDK', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'COMPANY INFORMATION|COMPANY INFORMATION|LATEST_COMPANY_INFORMATION', 'COMPANY INFORMATION', 'COMPANY INFORMATION', 'LATEST_COMPANY_INFORMATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CONVERSATION|Chat Messages|LATEST_MESSAGES', 'CONVERSATION', 'Chat Messages', 'LATEST_MESSAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CONVERSATION|Conversation|LATEST_CONVERSATION', 'CONVERSATION', 'Conversation', 'LATEST_CONVERSATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CUSTOMER|CUSTOMER|LATEST_CUSTOMER_PR', 'CUSTOMER', 'CUSTOMER', 'LATEST_CUSTOMER_PR', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CUSTOMER|Invoice and Payment|LATEST_CUSTOMER_INVOICE', 'CUSTOMER', 'Invoice and Payment', 'LATEST_CUSTOMER_INVOICE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CUSTOMER|Services|LATEST_CUSTOMER_SERVICE', 'CUSTOMER', 'Services', 'LATEST_CUSTOMER_SERVICE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Calendar|Calendar|LATEST_CALENDAR', 'Calendar', 'Calendar', 'LATEST_CALENDAR', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Dashboard|Dashboard|DASHBOARD', 'Dashboard', 'Dashboard', 'DASHBOARD', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 'Dashboard', 'Projects Dashboard', 'DASHBOARD_PROJECTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 'Dashboard', 'Workpackages Dashboard', 'DASHBOARD_WORKPACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Data Management|Branch|LATEST_BRANCH', 'Data Management', 'Branch', 'LATEST_BRANCH', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Data Management|Zone|ZONE', 'Data Management', 'Zone', 'ZONE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Documents|Documents|LATEST_DOCUMENTS', 'Documents', 'Documents', 'LATEST_DOCUMENTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Files|File Manager|LATEST_FILES', 'Files', 'File Manager', 'LATEST_FILES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Files|Files|LATEST_FILES', 'Files', 'Files', 'LATEST_FILES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Meetings|Meetings|LATEST_MEETINGS', 'Meetings', 'Meetings', 'LATEST_MEETINGS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 'My Time Tracking', 'Time Tracking', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 'Notifications', 'Notifications', 'LATEST_NOTIFICATIONS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Activity|OP_ACTIVITIES', 'OpenProject', 'Activity', 'OP_ACTIVITIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Boards|OP_BOARDS', 'OpenProject', 'Boards', 'OP_BOARDS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 'OpenProject', 'Gantt Charts', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Members|OP_MEMBERS', 'OpenProject', 'Members', 'OP_MEMBERS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Projects|OP_PROJECTS', 'OpenProject', 'Projects', 'OP_PROJECTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 'OpenProject', 'Team Planner', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 'OpenProject', 'Time & Costs', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 'OpenProject', 'Work Packages', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Security|Role Group|LATEST_ROLE_GROUP', 'Security', 'Role Group', 'LATEST_ROLE_GROUP', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Security|Security|ROLE_MODULE', 'Security', 'Security', 'ROLE_MODULE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Service|Service|LATEST_SERVICES', 'Service', 'Service', 'LATEST_SERVICES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Settings|Template|LATEST_TEMPLATES', 'Settings', 'Template', 'LATEST_TEMPLATES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Settings|Workflow|LATEST_CUSTOMER_AUTOMATION', 'Settings', 'Workflow', 'LATEST_CUSTOMER_AUTOMATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Tasks|Taskboard|LATEST_TASKS', 'Tasks', 'Taskboard', 'LATEST_TASKS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Users|Change Role|CHANGE_ROLE', 'Users', 'Change Role', 'CHANGE_ROLE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Users|Users|LATEST_USER', 'Users', 'Users', 'LATEST_USER', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE')
ON CONFLICT (role_uuid, module_key) DO UPDATE SET
  show_module = EXCLUDED.show_module,
  view_access = EXCLUDED.view_access,
  edit_access = EXCLUDED.edit_access,
  status = EXCLUDED.status;

-- =====================================================
-- SUPER_ADMIN ROLE (a12b3c4d-5e6f-7890-abcd-ef1234567890)
-- Full access to all modules
-- =====================================================
INSERT INTO module_security (role_uuid, module_key, module_name, submodule_name, table_name, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status)
VALUES 
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Administration|Admin Panel|ADMIN_PANEL', 'Administration', 'Admin Panel', 'ADMIN_PANEL', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Administration|Mobile SDK|MOBILE_SDK', 'Administration', 'Mobile SDK', 'MOBILE_SDK', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'COMPANY INFORMATION|COMPANY INFORMATION|LATEST_COMPANY_INFORMATION', 'COMPANY INFORMATION', 'COMPANY INFORMATION', 'LATEST_COMPANY_INFORMATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CONVERSATION|Chat Messages|LATEST_MESSAGES', 'CONVERSATION', 'Chat Messages', 'LATEST_MESSAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CONVERSATION|Conversation|LATEST_CONVERSATION', 'CONVERSATION', 'Conversation', 'LATEST_CONVERSATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CUSTOMER|CUSTOMER|LATEST_CUSTOMER_PR', 'CUSTOMER', 'CUSTOMER', 'LATEST_CUSTOMER_PR', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CUSTOMER|Invoice and Payment|LATEST_CUSTOMER_INVOICE', 'CUSTOMER', 'Invoice and Payment', 'LATEST_CUSTOMER_INVOICE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CUSTOMER|Services|LATEST_CUSTOMER_SERVICE', 'CUSTOMER', 'Services', 'LATEST_CUSTOMER_SERVICE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Calendar|Calendar|LATEST_CALENDAR', 'Calendar', 'Calendar', 'LATEST_CALENDAR', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Dashboard|Dashboard|DASHBOARD', 'Dashboard', 'Dashboard', 'DASHBOARD', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 'Dashboard', 'Projects Dashboard', 'DASHBOARD_PROJECTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 'Dashboard', 'Workpackages Dashboard', 'DASHBOARD_WORKPACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Data Management|Branch|LATEST_BRANCH', 'Data Management', 'Branch', 'LATEST_BRANCH', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Data Management|Zone|ZONE', 'Data Management', 'Zone', 'ZONE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Documents|Documents|LATEST_DOCUMENTS', 'Documents', 'Documents', 'LATEST_DOCUMENTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Files|File Manager|LATEST_FILES', 'Files', 'File Manager', 'LATEST_FILES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Files|Files|LATEST_FILES', 'Files', 'Files', 'LATEST_FILES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Meetings|Meetings|LATEST_MEETINGS', 'Meetings', 'Meetings', 'LATEST_MEETINGS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 'My Time Tracking', 'Time Tracking', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 'Notifications', 'Notifications', 'LATEST_NOTIFICATIONS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Activity|OP_ACTIVITIES', 'OpenProject', 'Activity', 'OP_ACTIVITIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Boards|OP_BOARDS', 'OpenProject', 'Boards', 'OP_BOARDS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 'OpenProject', 'Gantt Charts', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Members|OP_MEMBERS', 'OpenProject', 'Members', 'OP_MEMBERS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Projects|OP_PROJECTS', 'OpenProject', 'Projects', 'OP_PROJECTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 'OpenProject', 'Team Planner', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 'OpenProject', 'Time & Costs', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 'OpenProject', 'Work Packages', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Security|Role Group|LATEST_ROLE_GROUP', 'Security', 'Role Group', 'LATEST_ROLE_GROUP', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Security|Security|ROLE_MODULE', 'Security', 'Security', 'ROLE_MODULE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Service|Service|LATEST_SERVICES', 'Service', 'Service', 'LATEST_SERVICES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Settings|Template|LATEST_TEMPLATES', 'Settings', 'Template', 'LATEST_TEMPLATES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Settings|Workflow|LATEST_CUSTOMER_AUTOMATION', 'Settings', 'Workflow', 'LATEST_CUSTOMER_AUTOMATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Tasks|Taskboard|LATEST_TASKS', 'Tasks', 'Taskboard', 'LATEST_TASKS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Users|Change Role|CHANGE_ROLE', 'Users', 'Change Role', 'CHANGE_ROLE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Users|Users|LATEST_USER', 'Users', 'Users', 'LATEST_USER', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE')
ON CONFLICT (role_uuid, module_key) DO UPDATE SET
  show_module = EXCLUDED.show_module,
  view_access = EXCLUDED.view_access,
  edit_access = EXCLUDED.edit_access,
  status = EXCLUDED.status;

-- =====================================================
-- PROJECT_MANAGER ROLE (c574752d-4930-4304-bd52-f2b46f74fb88)
-- Full access to all modules
-- =====================================================
INSERT INTO module_security (role_uuid, module_key, module_name, submodule_name, table_name, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status)
VALUES 
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Administration|Admin Panel|ADMIN_PANEL', 'Administration', 'Admin Panel', 'ADMIN_PANEL', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Administration|Mobile SDK|MOBILE_SDK', 'Administration', 'Mobile SDK', 'MOBILE_SDK', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'COMPANY INFORMATION|COMPANY INFORMATION|LATEST_COMPANY_INFORMATION', 'COMPANY INFORMATION', 'COMPANY INFORMATION', 'LATEST_COMPANY_INFORMATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'CONVERSATION|Chat Messages|LATEST_MESSAGES', 'CONVERSATION', 'Chat Messages', 'LATEST_MESSAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'CONVERSATION|Conversation|LATEST_CONVERSATION', 'CONVERSATION', 'Conversation', 'LATEST_CONVERSATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'CUSTOMER|CUSTOMER|LATEST_CUSTOMER_PR', 'CUSTOMER', 'CUSTOMER', 'LATEST_CUSTOMER_PR', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'CUSTOMER|Invoice and Payment|LATEST_CUSTOMER_INVOICE', 'CUSTOMER', 'Invoice and Payment', 'LATEST_CUSTOMER_INVOICE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'CUSTOMER|Services|LATEST_CUSTOMER_SERVICE', 'CUSTOMER', 'Services', 'LATEST_CUSTOMER_SERVICE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Calendar|Calendar|LATEST_CALENDAR', 'Calendar', 'Calendar', 'LATEST_CALENDAR', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Dashboard|Dashboard|DASHBOARD', 'Dashboard', 'Dashboard', 'DASHBOARD', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 'Dashboard', 'Projects Dashboard', 'DASHBOARD_PROJECTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 'Dashboard', 'Workpackages Dashboard', 'DASHBOARD_WORKPACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Data Management|Branch|LATEST_BRANCH', 'Data Management', 'Branch', 'LATEST_BRANCH', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Data Management|Zone|ZONE', 'Data Management', 'Zone', 'ZONE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Documents|Documents|LATEST_DOCUMENTS', 'Documents', 'Documents', 'LATEST_DOCUMENTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Files|File Manager|LATEST_FILES', 'Files', 'File Manager', 'LATEST_FILES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Files|Files|LATEST_FILES', 'Files', 'Files', 'LATEST_FILES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Meetings|Meetings|LATEST_MEETINGS', 'Meetings', 'Meetings', 'LATEST_MEETINGS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 'My Time Tracking', 'Time Tracking', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 'Notifications', 'Notifications', 'LATEST_NOTIFICATIONS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Activity|OP_ACTIVITIES', 'OpenProject', 'Activity', 'OP_ACTIVITIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Boards|OP_BOARDS', 'OpenProject', 'Boards', 'OP_BOARDS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 'OpenProject', 'Gantt Charts', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Members|OP_MEMBERS', 'OpenProject', 'Members', 'OP_MEMBERS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Projects|OP_PROJECTS', 'OpenProject', 'Projects', 'OP_PROJECTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 'OpenProject', 'Team Planner', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 'OpenProject', 'Time & Costs', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 'OpenProject', 'Work Packages', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Security|Role Group|LATEST_ROLE_GROUP', 'Security', 'Role Group', 'LATEST_ROLE_GROUP', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Security|Security|ROLE_MODULE', 'Security', 'Security', 'ROLE_MODULE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Service|Service|LATEST_SERVICES', 'Service', 'Service', 'LATEST_SERVICES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Settings|Template|LATEST_TEMPLATES', 'Settings', 'Template', 'LATEST_TEMPLATES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Settings|Workflow|LATEST_CUSTOMER_AUTOMATION', 'Settings', 'Workflow', 'LATEST_CUSTOMER_AUTOMATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Tasks|Taskboard|LATEST_TASKS', 'Tasks', 'Taskboard', 'LATEST_TASKS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Users|Change Role|CHANGE_ROLE', 'Users', 'Change Role', 'CHANGE_ROLE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('c574752d-4930-4304-bd52-f2b46f74fb88', 'Users|Users|LATEST_USER', 'Users', 'Users', 'LATEST_USER', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE')
ON CONFLICT (role_uuid, module_key) DO UPDATE SET
  show_module = EXCLUDED.show_module,
  view_access = EXCLUDED.view_access,
  edit_access = EXCLUDED.edit_access,
  status = EXCLUDED.status;

-- =====================================================
-- EMPLOYEE ROLE (9d1f090f-35e6-4976-b1c5-e0e946c6aeb0)
-- Limited access - view only for most modules
-- =====================================================
INSERT INTO module_security (role_uuid, module_key, module_name, submodule_name, table_name, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status)
VALUES 
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Dashboard|Dashboard|DASHBOARD', 'Dashboard', 'Dashboard', 'DASHBOARD', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 'Dashboard', 'Projects Dashboard', 'DASHBOARD_PROJECTS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 'Dashboard', 'Workpackages Dashboard', 'DASHBOARD_WORKPACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 'My Time Tracking', 'Time Tracking', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Activity|OP_ACTIVITIES', 'OpenProject', 'Activity', 'OP_ACTIVITIES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Boards|OP_BOARDS', 'OpenProject', 'Boards', 'OP_BOARDS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 'OpenProject', 'Gantt Charts', 'OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Members|OP_MEMBERS', 'OpenProject', 'Members', 'OP_MEMBERS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Projects|OP_PROJECTS', 'OpenProject', 'Projects', 'OP_PROJECTS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 'OpenProject', 'Team Planner', 'OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 'OpenProject', 'Time & Costs', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 'OpenProject', 'Work Packages', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Tasks|Taskboard|LATEST_TASKS', 'Tasks', 'Taskboard', 'LATEST_TASKS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Calendar|Calendar|LATEST_CALENDAR', 'Calendar', 'Calendar', 'LATEST_CALENDAR', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Meetings|Meetings|LATEST_MEETINGS', 'Meetings', 'Meetings', 'LATEST_MEETINGS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 'Notifications', 'Notifications', 'LATEST_NOTIFICATIONS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE')
ON CONFLICT (role_uuid, module_key) DO UPDATE SET
  show_module = EXCLUDED.show_module,
  view_access = EXCLUDED.view_access,
  edit_access = EXCLUDED.edit_access,
  status = EXCLUDED.status;

-- =====================================================
-- VIEWER ROLE (0cace8ea-60c9-4cf1-95b7-49f1f4d9f941)
-- View-only access to OpenProject modules
-- =====================================================
INSERT INTO module_security (role_uuid, module_key, module_name, submodule_name, table_name, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status)
VALUES 
('0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 'Dashboard', 'Projects Dashboard', 'DASHBOARD_PROJECTS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 'Dashboard', 'Workpackages Dashboard', 'DASHBOARD_WORKPACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Activity|OP_ACTIVITIES', 'OpenProject', 'Activity', 'OP_ACTIVITIES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Boards|OP_BOARDS', 'OpenProject', 'Boards', 'OP_BOARDS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 'OpenProject', 'Gantt Charts', 'OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Members|OP_MEMBERS', 'OpenProject', 'Members', 'OP_MEMBERS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Projects|OP_PROJECTS', 'OpenProject', 'Projects', 'OP_PROJECTS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 'OpenProject', 'Team Planner', 'OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 'OpenProject', 'Time & Costs', 'OP_TIME_ENTRIES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 'OpenProject', 'Work Packages', 'OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
('0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 'My Time Tracking', 'Time Tracking', 'OP_TIME_ENTRIES', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE')
ON CONFLICT (role_uuid, module_key) DO UPDATE SET
  show_module = EXCLUDED.show_module,
  view_access = EXCLUDED.view_access,
  edit_access = EXCLUDED.edit_access,
  status = EXCLUDED.status;

-- =====================================================
-- Verify the data was inserted correctly
-- =====================================================
SELECT 
  ur.role_value as role_name,
  COUNT(*) as module_count
FROM module_security ms
JOIN (SELECT DISTINCT role_uuid, role_value FROM user_roles) ur ON ms.role_uuid = ur.role_uuid
GROUP BY ur.role_value
ORDER BY ur.role_value;
