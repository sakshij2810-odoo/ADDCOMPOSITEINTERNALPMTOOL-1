-- =====================================================
-- NOVE Platform - COMPLETE Production Database Sync
-- Run this script in the Production SQL Console
-- =====================================================
-- This script syncs ALL configuration data from development to production:
-- 1. Role Groups
-- 2. User Roles
-- 3. Module Security (ALL permissions for ALL roles)
-- 4. Branch Offices
-- 5. Company Information
-- 6. Departments
-- 7. Users
-- =====================================================

-- =====================================================
-- STEP 1: ROLE GROUPS (latest_role_group)
-- =====================================================
DELETE FROM latest_role_group;

INSERT INTO latest_role_group (role_group_id, role_group_unique_id, role_group_uuid, role_group, status, created_by_uuid, create_ts, insert_ts)
VALUES 
(3, 3, '35ba47e0-99c5-459a-a1ca-13ac55097631', 'ALL', 'ACTIVE', 'system', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(5, 4, 'a574752d-5930-4304-bd52-a2b46f74fb88', 'MANAGER', 'ACTIVE', 'system', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(7, 5, '1d1f090f-35e6-4976-b1c5-e9e946c6aeb0', 'EMPLOYEE', 'ACTIVE', 'system', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(8, 6, '912a245c-08d6-4bbf-af79-a8bf94b6067b', 'ADMIN', 'ACTIVE', 'system', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

SELECT setval(pg_get_serial_sequence('latest_role_group', 'role_group_id'), COALESCE((SELECT MAX(role_group_id) FROM latest_role_group), 1));

-- =====================================================
-- STEP 2: USER ROLES (user_roles)
-- =====================================================
DELETE FROM user_roles;

INSERT INTO user_roles (role_id, role_uuid, role_name, role_value, role_group, description, status, created_by_uuid, created_by_name, create_ts, insert_ts)
VALUES 
(1, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Administrator', 'ADMIN', 'ADMIN', 'Full system access', 'ACTIVE', '', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(2, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'EMPLOYEE', 'employee', 'EMPLOYEE', 'Standard user access', 'ACTIVE', '', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(3, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Project Manager', 'PROJECT_MANAGER', 'MANAGER', 'Management level access', 'ACTIVE', '', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(4, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Super Admin', 'SUPER_ADMIN', 'ADMIN', 'Full unrestricted system access', 'ACTIVE', '', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(7, '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'VIEWER', 'viewer', 'ALL', '', 'ACTIVE', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

SELECT setval(pg_get_serial_sequence('user_roles', 'role_id'), COALESCE((SELECT MAX(role_id) FROM user_roles), 1));

-- =====================================================
-- STEP 3: BRANCH OFFICES (branch_offices)
-- =====================================================
DELETE FROM branch_offices;

INSERT INTO branch_offices (branch_id, branch_uuid, branch_name, branch_code, status, created_by_uuid, created_by_name, create_ts, insert_ts)
VALUES 
(4, 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'ADDCOMP', 'ACTIVE', 'system', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

SELECT setval(pg_get_serial_sequence('branch_offices', 'branch_id'), COALESCE((SELECT MAX(branch_id) FROM branch_offices), 1));

-- =====================================================
-- STEP 4: COMPANY INFORMATION (company_information)
-- =====================================================
DELETE FROM company_information;

INSERT INTO company_information (id, company_name, preview_logo, preview_fav_icon, company_title, company_description, created_at, updated_at)
VALUES 
(3, 'Addcomposites oy', 
 'https://cdn.prod.website-files.com/65d8589d1d07ae7c06b4b253/65dc150bf8f7695a87422fa3_hdr-logo.png',
 'https://cdn.prod.website-files.com/65d8589d1d07ae7c06b4b253/65dc150bf8f7695a87422fa3_hdr-logo.png',
 'Additive Manufacturing for Lightweight Structural Components',
 'Addcomposites aims to become the go-to provider of advanced manufacturing solutions that enable widespread adoption of composites.',
 CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

SELECT setval(pg_get_serial_sequence('company_information', 'id'), COALESCE((SELECT MAX(id) FROM company_information), 1));

-- =====================================================
-- STEP 5: DEPARTMENTS (departments)
-- =====================================================
DELETE FROM departments;

INSERT INTO departments (department_id, department_uuid, department_name, status, created_by_uuid, created_by_name, create_ts, insert_ts)
VALUES 
(1, '09e754f1-20da-40a4-a647-9b60f2488220', 'Administration', 'ACTIVE', 'system', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(2, '97100ebc-fb3d-4ca3-a5a7-61546edff717', 'Manufacturing', 'ACTIVE', 'system', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(3, '892d59c6-586d-4bab-9151-bc3159b23f65', 'Marketing', 'ACTIVE', 'system', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(4, '38dbd808-698f-4979-8595-2a639c0b2767', 'Mechanical Design', 'ACTIVE', 'system', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(5, 'c019c9bb-13e3-47a0-a106-e2595c9741f5', 'Operations', 'ACTIVE', 'system', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(6, 'c94968f5-d0fe-4866-ba19-21c84ad99981', 'Sales', 'ACTIVE', 'system', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(7, 'bdcda88f-9212-4c8f-a0b3-757495bd4361', 'Software', 'ACTIVE', 'system', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

SELECT setval(pg_get_serial_sequence('departments', 'department_id'), COALESCE((SELECT MAX(department_id) FROM departments), 1));

-- =====================================================
-- STEP 6: MODULE SECURITY (module_security)
-- Complete permissions for all 5 roles with 36 modules each
-- =====================================================
DELETE FROM module_security;

-- ADMIN Role (512a245c-08d6-4bbf-af79-a8bf94b6067b) - Full Access
INSERT INTO module_security (role_module_unique_id, role_module_uuid, module_uuid, role_uuid, module_name, submodule_name, module_key, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, create_ts, insert_ts)
VALUES 
(1, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Administration', 'Admin Panel', 'Administration|Admin Panel|ADMIN_PANEL', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(2, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Administration', 'Mobile SDK', 'Administration|Mobile SDK|MOBILE_SDK', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(3, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'COMPANY INFORMATION', 'COMPANY INFORMATION', 'COMPANY INFORMATION|COMPANY INFORMATION|LATEST_COMPANY_INFORMATION', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(4, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CONVERSATION', 'Conversation', 'CONVERSATION|Conversation|LATEST_CONVERSATION', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(5, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CONVERSATION', 'Chat Messages', 'CONVERSATION|Chat Messages|LATEST_MESSAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(6, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CUSTOMER', 'CUSTOMER', 'CUSTOMER|CUSTOMER|LATEST_CUSTOMER_PR', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(7, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CUSTOMER', 'Services', 'CUSTOMER|Services|LATEST_CUSTOMER_SERVICE', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(8, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'CUSTOMER', 'Invoice and Payment', 'CUSTOMER|Invoice and Payment|LATEST_CUSTOMER_INVOICE', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(9, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Calendar', 'Calendar', 'Calendar|Calendar|LATEST_CALENDAR', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(10, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Dashboard', 'Dashboard', 'Dashboard|Dashboard|DASHBOARD', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(11, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Dashboard', 'Projects Dashboard', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(12, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Dashboard', 'Workpackages Dashboard', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(13, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Data Management', 'Branch', 'Data Management|Branch|LATEST_BRANCH', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(14, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Data Management', 'Zone', 'Data Management|Zone|ZONE', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(15, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Documents', 'Documents', 'Documents|Documents|LATEST_DOCUMENTS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(16, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Files', 'Files', 'Files|Files|LATEST_FILES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(17, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Files', 'File Manager', 'Files|File Manager|LATEST_FILES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(18, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Meetings', 'Meetings', 'Meetings|Meetings|LATEST_MEETINGS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(19, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'My Time Tracking', 'Time Tracking', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(20, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Notifications', 'Notifications', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(21, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Projects', 'OpenProject|Projects|OP_PROJECTS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(22, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Work Packages', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(23, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Gantt Charts', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(24, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Team Planner', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(25, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Boards', 'OpenProject|Boards|OP_BOARDS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(26, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Time & Costs', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(27, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Members', 'OpenProject|Members|OP_MEMBERS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(28, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Activity', 'OpenProject|Activity|OP_ACTIVITIES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(29, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Security', 'Security', 'Security|Security|ROLE_MODULE', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(30, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Security', 'Role Group', 'Security|Role Group|LATEST_ROLE_GROUP', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(31, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Service', 'Service', 'Service|Service|LATEST_SERVICES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(32, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Settings', 'Template', 'Settings|Template|LATEST_TEMPLATES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(33, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Settings', 'Workflow', 'Settings|Workflow|LATEST_CUSTOMER_AUTOMATION', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(34, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Tasks', 'Taskboard', 'Tasks|Taskboard|LATEST_TASKS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(35, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Users', 'Users', 'Users|Users|LATEST_USER', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(36, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Users', 'Change Role', 'Users|Change Role|CHANGE_ROLE', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

-- SUPER_ADMIN Role (a12b3c4d-5e6f-7890-abcd-ef1234567890) - Full Access (same as ADMIN)
(37, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Administration', 'Admin Panel', 'Administration|Admin Panel|ADMIN_PANEL', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(38, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Administration', 'Mobile SDK', 'Administration|Mobile SDK|MOBILE_SDK', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(39, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'COMPANY INFORMATION', 'COMPANY INFORMATION', 'COMPANY INFORMATION|COMPANY INFORMATION|LATEST_COMPANY_INFORMATION', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(40, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CONVERSATION', 'Conversation', 'CONVERSATION|Conversation|LATEST_CONVERSATION', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(41, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CONVERSATION', 'Chat Messages', 'CONVERSATION|Chat Messages|LATEST_MESSAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(42, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CUSTOMER', 'CUSTOMER', 'CUSTOMER|CUSTOMER|LATEST_CUSTOMER_PR', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(43, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CUSTOMER', 'Services', 'CUSTOMER|Services|LATEST_CUSTOMER_SERVICE', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(44, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'CUSTOMER', 'Invoice and Payment', 'CUSTOMER|Invoice and Payment|LATEST_CUSTOMER_INVOICE', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(45, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Calendar', 'Calendar', 'Calendar|Calendar|LATEST_CALENDAR', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(46, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Dashboard', 'Dashboard', 'Dashboard|Dashboard|DASHBOARD', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(47, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Dashboard', 'Projects Dashboard', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(48, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Dashboard', 'Workpackages Dashboard', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(49, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Data Management', 'Branch', 'Data Management|Branch|LATEST_BRANCH', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(50, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Data Management', 'Zone', 'Data Management|Zone|ZONE', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(51, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Documents', 'Documents', 'Documents|Documents|LATEST_DOCUMENTS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(52, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Files', 'Files', 'Files|Files|LATEST_FILES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(53, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Files', 'File Manager', 'Files|File Manager|LATEST_FILES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(54, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Meetings', 'Meetings', 'Meetings|Meetings|LATEST_MEETINGS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(55, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'My Time Tracking', 'Time Tracking', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(56, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Notifications', 'Notifications', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(57, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Projects', 'OpenProject|Projects|OP_PROJECTS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(58, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Work Packages', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(59, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Gantt Charts', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(60, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Team Planner', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(61, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Boards', 'OpenProject|Boards|OP_BOARDS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(62, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Time & Costs', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(63, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Members', 'OpenProject|Members|OP_MEMBERS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(64, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Activity', 'OpenProject|Activity|OP_ACTIVITIES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(65, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Security', 'Security', 'Security|Security|ROLE_MODULE', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(66, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Security', 'Role Group', 'Security|Role Group|LATEST_ROLE_GROUP', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(67, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Service', 'Service', 'Service|Service|LATEST_SERVICES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(68, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Settings', 'Template', 'Settings|Template|LATEST_TEMPLATES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(69, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Settings', 'Workflow', 'Settings|Workflow|LATEST_CUSTOMER_AUTOMATION', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(70, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Tasks', 'Taskboard', 'Tasks|Taskboard|LATEST_TASKS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(71, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Users', 'Users', 'Users|Users|LATEST_USER', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(72, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Users', 'Change Role', 'Users|Change Role|CHANGE_ROLE', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

-- PROJECT_MANAGER Role (c574752d-4930-4304-bd52-f2b46f74fb88) - Show/Read/Write access, email only
(73, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Administration', 'Admin Panel', 'Administration|Admin Panel|ADMIN_PANEL', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(74, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Administration', 'Mobile SDK', 'Administration|Mobile SDK|MOBILE_SDK', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(75, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'COMPANY INFORMATION', 'COMPANY INFORMATION', 'COMPANY INFORMATION|COMPANY INFORMATION|LATEST_COMPANY_INFORMATION', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(76, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'CONVERSATION', 'Conversation', 'CONVERSATION|Conversation|LATEST_CONVERSATION', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(77, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'CONVERSATION', 'Chat Messages', 'CONVERSATION|Chat Messages|LATEST_MESSAGES', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(78, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'CUSTOMER', 'CUSTOMER', 'CUSTOMER|CUSTOMER|LATEST_CUSTOMER_PR', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(79, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'CUSTOMER', 'Services', 'CUSTOMER|Services|LATEST_CUSTOMER_SERVICE', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(80, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'CUSTOMER', 'Invoice and Payment', 'CUSTOMER|Invoice and Payment|LATEST_CUSTOMER_INVOICE', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(81, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Calendar', 'Calendar', 'Calendar|Calendar|LATEST_CALENDAR', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(82, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Dashboard', 'Dashboard', 'Dashboard|Dashboard|DASHBOARD', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(83, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Dashboard', 'Projects Dashboard', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(84, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Dashboard', 'Workpackages Dashboard', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(85, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Data Management', 'Branch', 'Data Management|Branch|LATEST_BRANCH', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(86, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Data Management', 'Zone', 'Data Management|Zone|ZONE', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(87, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Documents', 'Documents', 'Documents|Documents|LATEST_DOCUMENTS', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(88, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Files', 'Files', 'Files|Files|LATEST_FILES', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(89, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Files', 'File Manager', 'Files|File Manager|LATEST_FILES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(90, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Meetings', 'Meetings', 'Meetings|Meetings|LATEST_MEETINGS', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(91, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'My Time Tracking', 'Time Tracking', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(92, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Notifications', 'Notifications', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(93, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject', 'Projects', 'OpenProject|Projects|OP_PROJECTS', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(94, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject', 'Work Packages', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(95, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject', 'Gantt Charts', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(96, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject', 'Team Planner', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(97, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject', 'Boards', 'OpenProject|Boards|OP_BOARDS', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(98, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject', 'Time & Costs', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(99, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject', 'Members', 'OpenProject|Members|OP_MEMBERS', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(100, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'OpenProject', 'Activity', 'OpenProject|Activity|OP_ACTIVITIES', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(101, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Security', 'Security', 'Security|Security|ROLE_MODULE', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(102, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Security', 'Role Group', 'Security|Role Group|LATEST_ROLE_GROUP', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(103, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Service', 'Service', 'Service|Service|LATEST_SERVICES', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(104, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Settings', 'Template', 'Settings|Template|LATEST_TEMPLATES', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(105, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Settings', 'Workflow', 'Settings|Workflow|LATEST_CUSTOMER_AUTOMATION', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(106, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Tasks', 'Taskboard', 'Tasks|Taskboard|LATEST_TASKS', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(107, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Users', 'Users', 'Users|Users|LATEST_USER', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(108, gen_random_uuid(), gen_random_uuid(), 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Users', 'Change Role', 'Users|Change Role|CHANGE_ROLE', 1, 1, 1, 0, 1, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

-- EMPLOYEE Role (9d1f090f-35e6-4976-b1c5-e0e946c6aeb0) - Limited access
(109, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Administration', 'Admin Panel', 'Administration|Admin Panel|ADMIN_PANEL', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(110, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Administration', 'Mobile SDK', 'Administration|Mobile SDK|MOBILE_SDK', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(111, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'COMPANY INFORMATION', 'COMPANY INFORMATION', 'COMPANY INFORMATION|COMPANY INFORMATION|LATEST_COMPANY_INFORMATION', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(112, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'CONVERSATION', 'Conversation', 'CONVERSATION|Conversation|LATEST_CONVERSATION', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(113, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'CONVERSATION', 'Chat Messages', 'CONVERSATION|Chat Messages|LATEST_MESSAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(114, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'CUSTOMER', 'CUSTOMER', 'CUSTOMER|CUSTOMER|LATEST_CUSTOMER_PR', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(115, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'CUSTOMER', 'Services', 'CUSTOMER|Services|LATEST_CUSTOMER_SERVICE', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(116, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'CUSTOMER', 'Invoice and Payment', 'CUSTOMER|Invoice and Payment|LATEST_CUSTOMER_INVOICE', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(117, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Calendar', 'Calendar', 'Calendar|Calendar|LATEST_CALENDAR', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(118, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Dashboard', 'Dashboard', 'Dashboard|Dashboard|DASHBOARD', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(119, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Dashboard', 'Projects Dashboard', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(120, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Dashboard', 'Workpackages Dashboard', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(121, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Data Management', 'Branch', 'Data Management|Branch|LATEST_BRANCH', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(122, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Data Management', 'Zone', 'Data Management|Zone|ZONE', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(123, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Documents', 'Documents', 'Documents|Documents|LATEST_DOCUMENTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(124, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Files', 'Files', 'Files|Files|LATEST_FILES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(125, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Files', 'File Manager', 'Files|File Manager|LATEST_FILES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(126, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Meetings', 'Meetings', 'Meetings|Meetings|LATEST_MEETINGS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(127, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'My Time Tracking', 'Time Tracking', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(128, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Notifications', 'Notifications', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(129, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject', 'Projects', 'OpenProject|Projects|OP_PROJECTS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(130, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject', 'Work Packages', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(131, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject', 'Gantt Charts', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(132, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject', 'Team Planner', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(133, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject', 'Boards', 'OpenProject|Boards|OP_BOARDS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(134, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject', 'Time & Costs', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(135, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject', 'Members', 'OpenProject|Members|OP_MEMBERS', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(136, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'OpenProject', 'Activity', 'OpenProject|Activity|OP_ACTIVITIES', 1, 1, 1, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(137, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Security', 'Security', 'Security|Security|ROLE_MODULE', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(138, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Security', 'Role Group', 'Security|Role Group|LATEST_ROLE_GROUP', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(139, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Service', 'Service', 'Service|Service|LATEST_SERVICES', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(140, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Settings', 'Template', 'Settings|Template|LATEST_TEMPLATES', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(141, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Settings', 'Workflow', 'Settings|Workflow|LATEST_CUSTOMER_AUTOMATION', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(142, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Tasks', 'Taskboard', 'Tasks|Taskboard|LATEST_TASKS', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(143, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Users', 'Users', 'Users|Users|LATEST_USER', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(144, gen_random_uuid(), gen_random_uuid(), '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Users', 'Change Role', 'Users|Change Role|CHANGE_ROLE', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

-- VIEWER Role (0cace8ea-60c9-4cf1-95b7-49f1f4d9f941) - View only for OpenProject
(145, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'COMPANY INFORMATION', 'COMPANY INFORMATION', 'COMPANY INFORMATION|COMPANY INFORMATION|LATEST_COMPANY_INFORMATION', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(146, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'CONVERSATION', 'Conversation', 'CONVERSATION|Conversation|LATEST_CONVERSATION', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(147, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'CONVERSATION', 'Chat Messages', 'CONVERSATION|Chat Messages|LATEST_MESSAGES', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(148, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'CUSTOMER', 'CUSTOMER', 'CUSTOMER|CUSTOMER|LATEST_CUSTOMER_PR', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(149, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'CUSTOMER', 'Services', 'CUSTOMER|Services|LATEST_CUSTOMER_SERVICE', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(150, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'CUSTOMER', 'Invoice and Payment', 'CUSTOMER|Invoice and Payment|LATEST_CUSTOMER_INVOICE', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(151, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Calendar', 'Calendar', 'Calendar|Calendar|LATEST_CALENDAR', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(152, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Dashboard', 'Projects Dashboard', 'Dashboard|Projects Dashboard|DASHBOARD_PROJECTS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(153, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Dashboard', 'Workpackages Dashboard', 'Dashboard|Workpackages Dashboard|DASHBOARD_WORKPACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(154, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Data Management', 'Branch', 'Data Management|Branch|LATEST_BRANCH', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(155, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Data Management', 'Zone', 'Data Management|Zone|ZONE', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(156, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Documents', 'Documents', 'Documents|Documents|LATEST_DOCUMENTS', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(157, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Files', 'Files', 'Files|Files|LATEST_FILES', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(158, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Meetings', 'Meetings', 'Meetings|Meetings|LATEST_MEETINGS', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(159, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'My Time Tracking', 'Time Tracking', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(160, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Notifications', 'Notifications', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(161, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject', 'Projects', 'OpenProject|Projects|OP_PROJECTS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(162, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject', 'Work Packages', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(163, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject', 'Gantt Charts', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(164, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject', 'Team Planner', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(165, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject', 'Boards', 'OpenProject|Boards|OP_BOARDS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(166, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject', 'Time & Costs', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(167, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject', 'Members', 'OpenProject|Members|OP_MEMBERS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(168, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject', 'Activity', 'OpenProject|Activity|OP_ACTIVITIES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(169, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Security', 'Security', 'Security|Security|ROLE_MODULE', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(170, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Security', 'Role Group', 'Security|Role Group|LATEST_ROLE_GROUP', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(171, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Service', 'Service', 'Service|Service|LATEST_SERVICES', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(172, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Settings', 'Template', 'Settings|Template|LATEST_TEMPLATES', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(173, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Settings', 'Workflow', 'Settings|Workflow|LATEST_CUSTOMER_AUTOMATION', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(174, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Tasks', 'Taskboard', 'Tasks|Taskboard|LATEST_TASKS', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(175, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Users', 'Users', 'Users|Users|LATEST_USER', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(176, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'Users', 'Change Role', 'Users|Change Role|CHANGE_ROLE', 0, 0, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

SELECT setval(pg_get_serial_sequence('module_security', 'role_module_id'), COALESCE((SELECT MAX(role_module_id) FROM module_security), 1));

-- =====================================================
-- STEP 7: USERS (users)
-- Using TRUNCATE CASCADE to handle foreign key constraints
-- =====================================================
TRUNCATE TABLE users CASCADE;

INSERT INTO users (user_fact_unique_id, user_uuid, email, password_hash, first_name, last_name, full_name, role_uuid, role_value, status, department, branch_uuid, branch_name, job_title, photo, create_ts, insert_ts)
VALUES 
(1, '42513a61-205c-45e3-9fa4-a642b75bd516', 'pravin.luthada@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Pravin', 'Luthada', 'Pravin Luthada', 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'ADMIN', 'ACTIVE', 'Administration', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'CEO', '/assets/Employee Images/Pravin Luthada.jpg', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(2, 'b856a37d-59bc-4717-b790-526e9f38ab05e9c3f0bd', 'sakshi.jadhav@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Sakshi', 'Jadhav', 'Sakshi Jadhav', 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'ADMIN', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Developer', 'https://lh3.googleusercontent.com/a/ACg8ocKU1Bo7NMPP8c9Fi_zaNrwuMiTXeYPJymuzV8e-Ik_oZewSHQ=s96-c', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(3, '08fa5aa9-e32e-42e8-ae7f-48c41fd3f0f8', 'rushikesh.jadhav@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Rushikesh', 'Jadhav', 'Rushikesh Jadhav', '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'employee', 'ACTIVE', '', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', 'https://lh3.googleusercontent.com/a/ACg8ocLRWpPAq8M9_Yo3DVwZxCd4FidPwkofW5CE2n-4-A9f6RjSFA=s96-c', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(4, '3d68dd06-f642-55be-de8b-dcb7ede5ad11ca44f85d', 'aditya.verma@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Aditya', 'Verma', 'Aditya Verma', '', 'EMPLOYEE', 'ACTIVE', 'Marketing', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Designer', '/assets/Employee Images/Aditya Verma.png', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(5, '8e0dc7bc-7275-96a5-ab30-232ec32069e39a404c08', 'bovas.benny@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Bovas', 'Benny', 'Bovas Benny', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Developer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(6, 'bda874ae-e565-6e52-dcc4-84395b89e7fe54f36363', 'cagatay.akturk@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Cagatay', 'Akturk', 'Cagatay Akturk', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Application & Installation Engineer', '/assets/Employee Images/Cagatay Akturk.jpg', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(7, '24936ee6-c43f-5ca5-1028-feab32a55de5e5dee188', 'charles.whipp@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Charles', 'Whipp', 'Charles Whipp', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Mechanical Engineer', '/assets/Employee Images/Charles Whipp.png', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(8, 'ecb43cee-bb5e-1de9-1a8e-b3f49b57df9e6a38cfc3', 'emir.goletic@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Emir', 'Goletic', 'Emir Goletic', '', 'EMPLOYEE', 'ACTIVE', 'Administration', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'CTO', '/assets/Employee Images/Emir Goletic.jpg', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(9, '95fd0a45-5b1e-6af7-3b03-aa12a2c8927a2d1c092b', 'george.henri@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'George', 'Henri', 'George Henri', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Engineer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(10, '8b5929be-deb0-927b-c1ed-ab89894d1cf0d4c99069', 'h.magar@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Himanshu', 'Magar', 'Himanshu Magar', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Trainer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(11, '9b7c83db-f188-257d-f637-bf5e98bf85a4ab79e40b', 'james.kuligoski@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'James', 'Li-Kuligoski', 'James Li-Kuligoski', '', 'EMPLOYEE', 'ACTIVE', 'Administration', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Manager', '/assets/Employee Images/James Li-Kuligoski.png', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(12, '1ef608f0-4eeb-9c96-2dc5-abd94f35fe480b7b8e89', 'jesse.holm@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Jesse', 'Holm', 'Jesse Holm', '', 'EMPLOYEE', 'ACTIVE', 'Manufacturing', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'CNC Machinist', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(13, '8b2d5653-5d99-d0ee-f1d4-b457a823f44fd11dd58f', 'kevin.ly@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Kevin', 'Ly', 'Kevin Ly', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Developer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(14, '0a581679-b5d5-b219-1d6d-d2f4455633dc181082c0', 'khang.nguyen@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Khang', 'Nguyen', 'Khang Nguyen', '', 'EMPLOYEE', 'ACTIVE', 'Customer Success', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(15, '6a4f82c4-e1c5-6838-36ce-9bef9e7cb77a590adeab', 'lalith.priyantha@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Lalith', 'Priyantha', 'Lalith Priyantha', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Electrical Engineer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(16, 'c06266ba-eea5-4320-327c-7deac27b0af9cf30d6e5', 'malav@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Malav', 'Thacker', 'Malav Thacker', '', 'EMPLOYEE', 'ACTIVE', 'Sales', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Engineer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(17, '470f7471-a2bf-0e95-d98b-85fb84c4144fd6ed9c6a', 'niilo.viheriaranta@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Niilo', 'Viheriaranta', 'Niilo Viheriaranta', '', 'EMPLOYEE', 'ACTIVE', '', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(18, '0e92c363-0a95-17b5-ebfb-7a461365e9ae9af3d6fc', 'nikhil.k@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Nikhil', 'KN', 'Nikhil KN', '', 'EMPLOYEE', 'ACTIVE', 'Sales', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Business Development Representative', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(19, '50e777c4-cf24-3556-cf4e-a83627c877fb4cea208c', 'Shishir.pathak@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Shishir', 'Pathak', 'Shishir Pathak', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Application & Installation Engineer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(20, '1a2927e4-5574-8080-1ebe-a7c2b5735722c12cc543', 'shubham.jain@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Shubham', 'Jain', 'Shubham Jain', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Developer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(21, '9602a33f-68dd-c5a2-5759-61b251fdf21580c0c550', 'sunil.saravanan@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Sunil', 'Saravanan', 'Sunil Saravanan', '', 'EMPLOYEE', 'ACTIVE', '', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(22, '70fc971d-0f5f-9112-50f9-9c766ec3bbd2a70b94ca', 'suraj.jha@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Suraj', 'Jha', 'Suraj Jha', '', 'EMPLOYEE', 'ACTIVE', '', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(23, '00e883d4-9cf0-0775-97be-e0daf51f363d18ef3c8a', 'vaibhav.shah@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Vaibhav', 'Shah', 'Vaibhav Shah', '', 'EMPLOYEE', 'ACTIVE', 'Administration', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Manager', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(24, '634a5722-83de-d14f-4370-65dde0dbdb36d386cc69', 'vikram.mallya@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth', 'Vikram', 'Mallya', 'Vikram Mallya', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Manager', '/assets/Employee Images/Vikram Mallya.jpg', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

SELECT setval(pg_get_serial_sequence('users', 'user_fact_id'), COALESCE((SELECT MAX(user_fact_id) FROM users), 1));

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================
SELECT 'Role Groups' as table_name, COUNT(*) as count FROM latest_role_group
UNION ALL
SELECT 'User Roles' as table_name, COUNT(*) as count FROM user_roles
UNION ALL
SELECT 'Branch Offices' as table_name, COUNT(*) as count FROM branch_offices
UNION ALL
SELECT 'Company Information' as table_name, COUNT(*) as count FROM company_information
UNION ALL
SELECT 'Departments' as table_name, COUNT(*) as count FROM departments
UNION ALL
SELECT 'Module Security' as table_name, COUNT(*) as count FROM module_security
UNION ALL
SELECT 'Users' as table_name, COUNT(*) as count FROM users;

-- Verify module security per role
SELECT r.role_name, r.role_value, COUNT(ms.role_module_id) as modules_count 
FROM user_roles r 
LEFT JOIN module_security ms ON r.role_uuid = ms.role_uuid 
GROUP BY r.role_name, r.role_value
ORDER BY r.role_name;
