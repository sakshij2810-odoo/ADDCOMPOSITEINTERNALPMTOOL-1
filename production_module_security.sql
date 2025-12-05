-- =====================================================
-- NOVE Platform - Production Module Security Setup
-- Run this script in the Production SQL Console
-- =====================================================
-- NOTE: This script will set up module security records
-- matching the development database configuration
-- =====================================================

-- Step 1: Add spent_hours column to op_work_packages if not exists
ALTER TABLE op_work_packages ADD COLUMN IF NOT EXISTS spent_hours DECIMAL(10,2) DEFAULT 0;

-- Step 2: Create unique constraint for deduplication (if not exists)
CREATE UNIQUE INDEX IF NOT EXISTS idx_module_security_role_module 
ON module_security(role_uuid, module_key);

-- Step 3: Clear existing module_security data to avoid conflicts
DELETE FROM module_security;

-- Step 4: Get the next role_module_unique_id value
-- Reset the sequence to ensure clean numbering
SELECT setval('module_security_role_module_id_seq', 1, false);

-- Step 5: Insert Module Security Records with generated UUIDs

-- =====================================================
-- ADMIN ROLE (512a245c-08d6-4bbf-af79-a8bf94b6067b)
-- Full access to all modules
-- =====================================================
INSERT INTO module_security (role_module_unique_id, role_module_uuid, module_uuid, role_uuid, module_key, module_name, submodule_name, table_name, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status)
VALUES 
(1, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Administration|Admin Panel|ADMIN_PANEL', 'Administration', 'Admin Panel', 'ADMIN_PANEL', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(2, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Administration|Mobile SDK|MOBILE_SDK', 'Administration', 'Mobile SDK', 'MOBILE_SDK', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(3, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'COMPANY INFORMATION|COMPANY INFORMATION|LATEST_COMPANY_INFORMATION', 'COMPANY INFORMATION', 'COMPANY INFORMATION', 'LATEST_COMPANY_INFORMATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(4, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CONVERSATION|Chat Messages|LATEST_MESSAGES', 'CONVERSATION', 'Chat Messages', 'LATEST_MESSAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(5, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CONVERSATION|Conversation|LATEST_CONVERSATION', 'CONVERSATION', 'Conversation', 'LATEST_CONVERSATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(6, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CUSTOMER|CUSTOMER|LATEST_CUSTOMER_PR', 'CUSTOMER', 'CUSTOMER', 'LATEST_CUSTOMER_PR', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(7, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CUSTOMER|Invoice and Payment|LATEST_CUSTOMER_INVOICE', 'CUSTOMER', 'Invoice and Payment', 'LATEST_CUSTOMER_INVOICE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(8, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CUSTOMER|Services|LATEST_CUSTOMER_SERVICE', 'CUSTOMER', 'Services', 'LATEST_CUSTOMER_SERVICE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(9, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Calendar|Calendar|LATEST_CALENDAR', 'Calendar', 'Calendar', 'LATEST_CALENDAR', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(10, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Dashboard|Dashboard|DASHBOARD', 'Dashboard', 'Dashboard', 'DASHBOARD', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(11, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 'Dashboard', 'Projects Dashboard', 'DASHBOARD_PROJECTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(12, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 'Dashboard', 'Workpackages Dashboard', 'DASHBOARD_WORKPACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(13, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Data Management|Branch|LATEST_BRANCH', 'Data Management', 'Branch', 'LATEST_BRANCH', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(14, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Data Management|Zone|ZONE', 'Data Management', 'Zone', 'ZONE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(15, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Documents|Documents|LATEST_DOCUMENTS', 'Documents', 'Documents', 'LATEST_DOCUMENTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(16, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Files|File Manager|LATEST_FILES', 'Files', 'File Manager', 'LATEST_FILES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(17, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Files|Files|LATEST_FILES', 'Files', 'Files', 'LATEST_FILES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(18, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Meetings|Meetings|LATEST_MEETINGS', 'Meetings', 'Meetings', 'LATEST_MEETINGS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(19, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 'My Time Tracking', 'Time Tracking', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(20, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 'Notifications', 'Notifications', 'LATEST_NOTIFICATIONS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(21, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Activity|OP_ACTIVITIES', 'OpenProject', 'Activity', 'OP_ACTIVITIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(22, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Boards|OP_BOARDS', 'OpenProject', 'Boards', 'OP_BOARDS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(23, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 'OpenProject', 'Gantt Charts', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(24, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Members|OP_MEMBERS', 'OpenProject', 'Members', 'OP_MEMBERS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(25, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Projects|OP_PROJECTS', 'OpenProject', 'Projects', 'OP_PROJECTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(26, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 'OpenProject', 'Team Planner', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(27, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 'OpenProject', 'Time & Costs', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(28, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 'OpenProject', 'Work Packages', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(29, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Security|Role Group|LATEST_ROLE_GROUP', 'Security', 'Role Group', 'LATEST_ROLE_GROUP', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(30, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Security|Security|ROLE_MODULE', 'Security', 'Security', 'ROLE_MODULE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(31, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Service|Service|LATEST_SERVICES', 'Service', 'Service', 'LATEST_SERVICES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(32, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Settings|Template|LATEST_TEMPLATES', 'Settings', 'Template', 'LATEST_TEMPLATES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(33, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Settings|Workflow|LATEST_CUSTOMER_AUTOMATION', 'Settings', 'Workflow', 'LATEST_CUSTOMER_AUTOMATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(34, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Tasks|Taskboard|LATEST_TASKS', 'Tasks', 'Taskboard', 'LATEST_TASKS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(35, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Users|Change Role|CHANGE_ROLE', 'Users', 'Change Role', 'CHANGE_ROLE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(36, gen_random_uuid()::text, gen_random_uuid()::text, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Users|Users|LATEST_USER', 'Users', 'Users', 'LATEST_USER', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE');

-- =====================================================
-- SUPER_ADMIN ROLE (a12b3c4d-5e6f-7890-abcd-ef1234567890)
-- Full access to all modules
-- =====================================================
INSERT INTO module_security (role_module_unique_id, role_module_uuid, module_uuid, role_uuid, module_key, module_name, submodule_name, table_name, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status)
VALUES 
(37, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Administration|Admin Panel|ADMIN_PANEL', 'Administration', 'Admin Panel', 'ADMIN_PANEL', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(38, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Administration|Mobile SDK|MOBILE_SDK', 'Administration', 'Mobile SDK', 'MOBILE_SDK', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(39, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'COMPANY INFORMATION|COMPANY INFORMATION|LATEST_COMPANY_INFORMATION', 'COMPANY INFORMATION', 'COMPANY INFORMATION', 'LATEST_COMPANY_INFORMATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(40, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CONVERSATION|Chat Messages|LATEST_MESSAGES', 'CONVERSATION', 'Chat Messages', 'LATEST_MESSAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(41, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CONVERSATION|Conversation|LATEST_CONVERSATION', 'CONVERSATION', 'Conversation', 'LATEST_CONVERSATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(42, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CUSTOMER|CUSTOMER|LATEST_CUSTOMER_PR', 'CUSTOMER', 'CUSTOMER', 'LATEST_CUSTOMER_PR', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(43, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CUSTOMER|Invoice and Payment|LATEST_CUSTOMER_INVOICE', 'CUSTOMER', 'Invoice and Payment', 'LATEST_CUSTOMER_INVOICE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(44, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CUSTOMER|Services|LATEST_CUSTOMER_SERVICE', 'CUSTOMER', 'Services', 'LATEST_CUSTOMER_SERVICE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(45, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Calendar|Calendar|LATEST_CALENDAR', 'Calendar', 'Calendar', 'LATEST_CALENDAR', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(46, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Dashboard|Dashboard|DASHBOARD', 'Dashboard', 'Dashboard', 'DASHBOARD', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(47, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 'Dashboard', 'Projects Dashboard', 'DASHBOARD_PROJECTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(48, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 'Dashboard', 'Workpackages Dashboard', 'DASHBOARD_WORKPACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(49, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Data Management|Branch|LATEST_BRANCH', 'Data Management', 'Branch', 'LATEST_BRANCH', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(50, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Data Management|Zone|ZONE', 'Data Management', 'Zone', 'ZONE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(51, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Documents|Documents|LATEST_DOCUMENTS', 'Documents', 'Documents', 'LATEST_DOCUMENTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(52, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Files|File Manager|LATEST_FILES', 'Files', 'File Manager', 'LATEST_FILES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(53, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Files|Files|LATEST_FILES', 'Files', 'Files', 'LATEST_FILES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(54, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Meetings|Meetings|LATEST_MEETINGS', 'Meetings', 'Meetings', 'LATEST_MEETINGS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(55, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 'My Time Tracking', 'Time Tracking', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(56, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 'Notifications', 'Notifications', 'LATEST_NOTIFICATIONS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(57, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Activity|OP_ACTIVITIES', 'OpenProject', 'Activity', 'OP_ACTIVITIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(58, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Boards|OP_BOARDS', 'OpenProject', 'Boards', 'OP_BOARDS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(59, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 'OpenProject', 'Gantt Charts', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(60, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Members|OP_MEMBERS', 'OpenProject', 'Members', 'OP_MEMBERS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(61, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Projects|OP_PROJECTS', 'OpenProject', 'Projects', 'OP_PROJECTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(62, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 'OpenProject', 'Team Planner', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(63, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 'OpenProject', 'Time & Costs', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(64, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 'OpenProject', 'Work Packages', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(65, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Security|Role Group|LATEST_ROLE_GROUP', 'Security', 'Role Group', 'LATEST_ROLE_GROUP', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(66, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Security|Security|ROLE_MODULE', 'Security', 'Security', 'ROLE_MODULE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(67, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Service|Service|LATEST_SERVICES', 'Service', 'Service', 'LATEST_SERVICES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(68, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Settings|Template|LATEST_TEMPLATES', 'Settings', 'Template', 'LATEST_TEMPLATES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(69, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Settings|Workflow|LATEST_CUSTOMER_AUTOMATION', 'Settings', 'Workflow', 'LATEST_CUSTOMER_AUTOMATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(70, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Tasks|Taskboard|LATEST_TASKS', 'Tasks', 'Taskboard', 'LATEST_TASKS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(71, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Users|Change Role|CHANGE_ROLE', 'Users', 'Change Role', 'CHANGE_ROLE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(72, gen_random_uuid()::text, gen_random_uuid()::text, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Users|Users|LATEST_USER', 'Users', 'Users', 'LATEST_USER', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE');

-- =====================================================
-- PROJECT_MANAGER ROLE (c574752d-4930-4304-bd52-f2b46f74fb88)
-- Full access to all modules
-- =====================================================
INSERT INTO module_security (role_module_unique_id, role_module_uuid, module_uuid, role_uuid, module_key, module_name, submodule_name, table_name, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status)
VALUES 
(73, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Administration|Admin Panel|ADMIN_PANEL', 'Administration', 'Admin Panel', 'ADMIN_PANEL', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(74, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Administration|Mobile SDK|MOBILE_SDK', 'Administration', 'Mobile SDK', 'MOBILE_SDK', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(75, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'COMPANY INFORMATION|COMPANY INFORMATION|LATEST_COMPANY_INFORMATION', 'COMPANY INFORMATION', 'COMPANY INFORMATION', 'LATEST_COMPANY_INFORMATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(76, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'CONVERSATION|Chat Messages|LATEST_MESSAGES', 'CONVERSATION', 'Chat Messages', 'LATEST_MESSAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(77, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'CONVERSATION|Conversation|LATEST_CONVERSATION', 'CONVERSATION', 'Conversation', 'LATEST_CONVERSATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(78, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'CUSTOMER|CUSTOMER|LATEST_CUSTOMER_PR', 'CUSTOMER', 'CUSTOMER', 'LATEST_CUSTOMER_PR', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(79, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'CUSTOMER|Invoice and Payment|LATEST_CUSTOMER_INVOICE', 'CUSTOMER', 'Invoice and Payment', 'LATEST_CUSTOMER_INVOICE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(80, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'CUSTOMER|Services|LATEST_CUSTOMER_SERVICE', 'CUSTOMER', 'Services', 'LATEST_CUSTOMER_SERVICE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(81, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Calendar|Calendar|LATEST_CALENDAR', 'Calendar', 'Calendar', 'LATEST_CALENDAR', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(82, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Dashboard|Dashboard|DASHBOARD', 'Dashboard', 'Dashboard', 'DASHBOARD', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(83, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 'Dashboard', 'Projects Dashboard', 'DASHBOARD_PROJECTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(84, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 'Dashboard', 'Workpackages Dashboard', 'DASHBOARD_WORKPACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(85, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Data Management|Branch|LATEST_BRANCH', 'Data Management', 'Branch', 'LATEST_BRANCH', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(86, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Data Management|Zone|ZONE', 'Data Management', 'Zone', 'ZONE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(87, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Documents|Documents|LATEST_DOCUMENTS', 'Documents', 'Documents', 'LATEST_DOCUMENTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(88, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Files|File Manager|LATEST_FILES', 'Files', 'File Manager', 'LATEST_FILES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(89, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Files|Files|LATEST_FILES', 'Files', 'Files', 'LATEST_FILES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(90, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Meetings|Meetings|LATEST_MEETINGS', 'Meetings', 'Meetings', 'LATEST_MEETINGS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(91, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 'My Time Tracking', 'Time Tracking', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(92, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 'Notifications', 'Notifications', 'LATEST_NOTIFICATIONS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(93, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Activity|OP_ACTIVITIES', 'OpenProject', 'Activity', 'OP_ACTIVITIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(94, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Boards|OP_BOARDS', 'OpenProject', 'Boards', 'OP_BOARDS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(95, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 'OpenProject', 'Gantt Charts', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(96, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Members|OP_MEMBERS', 'OpenProject', 'Members', 'OP_MEMBERS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(97, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Projects|OP_PROJECTS', 'OpenProject', 'Projects', 'OP_PROJECTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(98, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 'OpenProject', 'Team Planner', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(99, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 'OpenProject', 'Time & Costs', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(100, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 'OpenProject', 'Work Packages', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(101, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Security|Role Group|LATEST_ROLE_GROUP', 'Security', 'Role Group', 'LATEST_ROLE_GROUP', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(102, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Security|Security|ROLE_MODULE', 'Security', 'Security', 'ROLE_MODULE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(103, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Service|Service|LATEST_SERVICES', 'Service', 'Service', 'LATEST_SERVICES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(104, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Settings|Template|LATEST_TEMPLATES', 'Settings', 'Template', 'LATEST_TEMPLATES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(105, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Settings|Workflow|LATEST_CUSTOMER_AUTOMATION', 'Settings', 'Workflow', 'LATEST_CUSTOMER_AUTOMATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(106, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Tasks|Taskboard|LATEST_TASKS', 'Tasks', 'Taskboard', 'LATEST_TASKS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(107, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Users|Change Role|CHANGE_ROLE', 'Users', 'Change Role', 'CHANGE_ROLE', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(108, gen_random_uuid()::text, gen_random_uuid()::text, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Users|Users|LATEST_USER', 'Users', 'Users', 'LATEST_USER', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE');

-- =====================================================
-- EMPLOYEE ROLE (9d1f090f-35e6-4976-b1c5-e0e946c6aeb0)
-- Limited access - view only for most modules
-- =====================================================
INSERT INTO module_security (role_module_unique_id, role_module_uuid, module_uuid, role_uuid, module_key, module_name, submodule_name, table_name, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status)
VALUES 
(109, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Dashboard|Dashboard|DASHBOARD', 'Dashboard', 'Dashboard', 'DASHBOARD', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(110, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 'Dashboard', 'Projects Dashboard', 'DASHBOARD_PROJECTS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(111, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 'Dashboard', 'Workpackages Dashboard', 'DASHBOARD_WORKPACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(112, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 'My Time Tracking', 'Time Tracking', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(113, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Activity|OP_ACTIVITIES', 'OpenProject', 'Activity', 'OP_ACTIVITIES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(114, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Boards|OP_BOARDS', 'OpenProject', 'Boards', 'OP_BOARDS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(115, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 'OpenProject', 'Gantt Charts', 'OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(116, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Members|OP_MEMBERS', 'OpenProject', 'Members', 'OP_MEMBERS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(117, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Projects|OP_PROJECTS', 'OpenProject', 'Projects', 'OP_PROJECTS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(118, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 'OpenProject', 'Team Planner', 'OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(119, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 'OpenProject', 'Time & Costs', 'OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(120, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 'OpenProject', 'Work Packages', 'OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(121, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Tasks|Taskboard|LATEST_TASKS', 'Tasks', 'Taskboard', 'LATEST_TASKS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE'),
(122, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Calendar|Calendar|LATEST_CALENDAR', 'Calendar', 'Calendar', 'LATEST_CALENDAR', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(123, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Meetings|Meetings|LATEST_MEETINGS', 'Meetings', 'Meetings', 'LATEST_MEETINGS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(124, gen_random_uuid()::text, gen_random_uuid()::text, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 'Notifications', 'Notifications', 'LATEST_NOTIFICATIONS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE');

-- =====================================================
-- VIEWER ROLE (0cace8ea-60c9-4cf1-95b7-49f1f4d9f941)
-- View-only access to OpenProject modules
-- =====================================================
INSERT INTO module_security (role_module_unique_id, role_module_uuid, module_uuid, role_uuid, module_key, module_name, submodule_name, table_name, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status)
VALUES 
(125, gen_random_uuid()::text, gen_random_uuid()::text, '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 'Dashboard', 'Projects Dashboard', 'DASHBOARD_PROJECTS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(126, gen_random_uuid()::text, gen_random_uuid()::text, '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 'Dashboard', 'Workpackages Dashboard', 'DASHBOARD_WORKPACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(127, gen_random_uuid()::text, gen_random_uuid()::text, '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Activity|OP_ACTIVITIES', 'OpenProject', 'Activity', 'OP_ACTIVITIES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(128, gen_random_uuid()::text, gen_random_uuid()::text, '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Boards|OP_BOARDS', 'OpenProject', 'Boards', 'OP_BOARDS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(129, gen_random_uuid()::text, gen_random_uuid()::text, '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 'OpenProject', 'Gantt Charts', 'OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(130, gen_random_uuid()::text, gen_random_uuid()::text, '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Members|OP_MEMBERS', 'OpenProject', 'Members', 'OP_MEMBERS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(131, gen_random_uuid()::text, gen_random_uuid()::text, '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Projects|OP_PROJECTS', 'OpenProject', 'Projects', 'OP_PROJECTS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(132, gen_random_uuid()::text, gen_random_uuid()::text, '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 'OpenProject', 'Team Planner', 'OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(133, gen_random_uuid()::text, gen_random_uuid()::text, '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 'OpenProject', 'Time & Costs', 'OP_TIME_ENTRIES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(134, gen_random_uuid()::text, gen_random_uuid()::text, '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 'OpenProject', 'Work Packages', 'OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE'),
(135, gen_random_uuid()::text, gen_random_uuid()::text, '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 'My Time Tracking', 'Time Tracking', 'OP_TIME_ENTRIES', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE');

-- =====================================================
-- Update the sequence to the next value
-- =====================================================
SELECT setval('module_security_role_module_id_seq', 136, false);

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
