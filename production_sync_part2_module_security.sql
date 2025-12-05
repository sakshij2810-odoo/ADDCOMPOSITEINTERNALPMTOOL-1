-- =====================================================
-- PART 2: MODULE SECURITY
-- Run this SECOND in Production Database
-- =====================================================

DELETE FROM module_security;

-- ADMIN Role - Full Access (36 modules)
INSERT INTO module_security (role_module_unique_id, role_module_uuid, module_uuid, role_uuid, module_name, submodule_name, module_key, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, create_ts, insert_ts) VALUES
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
(18, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Meetings', 'Meetings', 'Meetings|Meetings|LATEST_MEETINGS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO module_security (role_module_unique_id, role_module_uuid, module_uuid, role_uuid, module_name, submodule_name, module_key, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, create_ts, insert_ts) VALUES
(19, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'My Time Tracking', 'Time Tracking', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(20, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Notifications', 'Notifications', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(21, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Projects', 'OpenProject|Projects|OP_PROJECTS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(22, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Work Packages', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(23, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Gantt Charts', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(24, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Team Planner', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(25, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Boards', 'OpenProject|Boards|OP_BOARDS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(26, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Time and Costs', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(27, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Members', 'OpenProject|Members|OP_MEMBERS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(28, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'OpenProject', 'Activity', 'OpenProject|Activity|OP_ACTIVITIES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(29, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Security', 'Security', 'Security|Security|ROLE_MODULE', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(30, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Security', 'Role Group', 'Security|Role Group|LATEST_ROLE_GROUP', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(31, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Service', 'Service', 'Service|Service|LATEST_SERVICES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(32, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Settings', 'Template', 'Settings|Template|LATEST_TEMPLATES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(33, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Settings', 'Workflow', 'Settings|Workflow|LATEST_CUSTOMER_AUTOMATION', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(34, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Tasks', 'Taskboard', 'Tasks|Taskboard|LATEST_TASKS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(35, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Users', 'Users', 'Users|Users|LATEST_USER', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(36, gen_random_uuid(), gen_random_uuid(), '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Users', 'Change Role', 'Users|Change Role|CHANGE_ROLE', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- SUPER_ADMIN Role - Full Access (36 modules)
INSERT INTO module_security (role_module_unique_id, role_module_uuid, module_uuid, role_uuid, module_name, submodule_name, module_key, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, create_ts, insert_ts) VALUES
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
(54, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Meetings', 'Meetings', 'Meetings|Meetings|LATEST_MEETINGS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO module_security (role_module_unique_id, role_module_uuid, module_uuid, role_uuid, module_name, submodule_name, module_key, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, create_ts, insert_ts) VALUES
(55, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'My Time Tracking', 'Time Tracking', 'My Time Tracking|Time Tracking|OP_TIME_ENTRIES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(56, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Notifications', 'Notifications', 'Notifications|Notifications|LATEST_NOTIFICATIONS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(57, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Projects', 'OpenProject|Projects|OP_PROJECTS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(58, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Work Packages', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(59, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Gantt Charts', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(60, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Team Planner', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(61, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Boards', 'OpenProject|Boards|OP_BOARDS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(62, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Time and Costs', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(63, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Members', 'OpenProject|Members|OP_MEMBERS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(64, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'OpenProject', 'Activity', 'OpenProject|Activity|OP_ACTIVITIES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(65, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Security', 'Security', 'Security|Security|ROLE_MODULE', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(66, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Security', 'Role Group', 'Security|Role Group|LATEST_ROLE_GROUP', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(67, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Service', 'Service', 'Service|Service|LATEST_SERVICES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(68, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Settings', 'Template', 'Settings|Template|LATEST_TEMPLATES', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(69, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Settings', 'Workflow', 'Settings|Workflow|LATEST_CUSTOMER_AUTOMATION', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(70, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Tasks', 'Taskboard', 'Tasks|Taskboard|LATEST_TASKS', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(71, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Users', 'Users', 'Users|Users|LATEST_USER', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(72, gen_random_uuid(), gen_random_uuid(), 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Users', 'Change Role', 'Users|Change Role|CHANGE_ROLE', 1, 1, 1, 1, 1, 1, 1, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

SELECT 'ADMIN + SUPER_ADMIN Module Security loaded' as status, COUNT(*) as cnt FROM module_security;
