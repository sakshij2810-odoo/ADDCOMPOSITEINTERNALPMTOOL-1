-- =====================================================
-- PART 4: VIEWER Role and USERS
-- Run this FOURTH (LAST) in Production Database
-- =====================================================

-- VIEWER Role (32 modules) - View only for OpenProject
INSERT INTO module_security (role_module_unique_id, role_module_uuid, module_uuid, role_uuid, module_name, submodule_name, module_key, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, create_ts, insert_ts) VALUES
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
(162, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject', 'Work Packages', 'OpenProject|Work Packages|OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO module_security (role_module_unique_id, role_module_uuid, module_uuid, role_uuid, module_name, submodule_name, module_key, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, create_ts, insert_ts) VALUES
(163, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject', 'Gantt Charts', 'OpenProject|Gantt Charts|OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(164, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject', 'Team Planner', 'OpenProject|Team Planner|OP_WORK_PACKAGES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(165, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject', 'Boards', 'OpenProject|Boards|OP_BOARDS', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(166, gen_random_uuid(), gen_random_uuid(), '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'OpenProject', 'Time and Costs', 'OpenProject|Time & Costs|OP_TIME_ENTRIES', 1, 1, 0, 0, 0, 0, 0, '{}', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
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

-- USERS (24 active employees)
TRUNCATE TABLE users CASCADE;

INSERT INTO users (user_fact_unique_id, user_uuid, email, password_hash, first_name, last_name, full_name, role_uuid, role_value, status, department, branch_uuid, branch_name, job_title, photo, create_ts, insert_ts) VALUES
(1, '42513a61-205c-45e3-9fa4-a642b75bd516', 'pravin.luthada@addcomposites.com', '$2a$10$placeholder', 'Pravin', 'Luthada', 'Pravin Luthada', 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'ADMIN', 'ACTIVE', 'Administration', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'CEO', '/assets/Employee Images/Pravin Luthada.jpg', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(2, 'b856a37d-59bc-4717-b790-526e9f38ab05e9c3f0bd', 'sakshi.jadhav@addcomposites.com', '$2a$10$placeholder', 'Sakshi', 'Jadhav', 'Sakshi Jadhav', 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'ADMIN', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Developer', 'https://lh3.googleusercontent.com/a/ACg8ocKU1Bo7NMPP8c9Fi_zaNrwuMiTXeYPJymuzV8e-Ik_oZewSHQ=s96-c', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(3, '08fa5aa9-e32e-42e8-ae7f-48c41fd3f0f8', 'rushikesh.jadhav@addcomposites.com', '$2a$10$placeholder', 'Rushikesh', 'Jadhav', 'Rushikesh Jadhav', '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'employee', 'ACTIVE', '', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', 'https://lh3.googleusercontent.com/a/ACg8ocLRWpPAq8M9_Yo3DVwZxCd4FidPwkofW5CE2n-4-A9f6RjSFA=s96-c', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(4, '3d68dd06-f642-55be-de8b-dcb7ede5ad11ca44f85d', 'aditya.verma@addcomposites.com', '$2a$10$placeholder', 'Aditya', 'Verma', 'Aditya Verma', '', 'EMPLOYEE', 'ACTIVE', 'Marketing', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Designer', '/assets/Employee Images/Aditya Verma.png', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(5, '8e0dc7bc-7275-96a5-ab30-232ec32069e39a404c08', 'bovas.benny@addcomposites.com', '$2a$10$placeholder', 'Bovas', 'Benny', 'Bovas Benny', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Developer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(6, 'bda874ae-e565-6e52-dcc4-84395b89e7fe54f36363', 'cagatay.akturk@addcomposites.com', '$2a$10$placeholder', 'Cagatay', 'Akturk', 'Cagatay Akturk', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Application Engineer', '/assets/Employee Images/Cagatay Akturk.jpg', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(7, '24936ee6-c43f-5ca5-1028-feab32a55de5e5dee188', 'charles.whipp@addcomposites.com', '$2a$10$placeholder', 'Charles', 'Whipp', 'Charles Whipp', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Mechanical Engineer', '/assets/Employee Images/Charles Whipp.png', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(8, 'ecb43cee-bb5e-1de9-1a8e-b3f49b57df9e6a38cfc3', 'emir.goletic@addcomposites.com', '$2a$10$placeholder', 'Emir', 'Goletic', 'Emir Goletic', '', 'EMPLOYEE', 'ACTIVE', 'Administration', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'CTO', '/assets/Employee Images/Emir Goletic.jpg', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(9, '95fd0a45-5b1e-6af7-3b03-aa12a2c8927a2d1c092b', 'george.henri@addcomposites.com', '$2a$10$placeholder', 'George', 'Henri', 'George Henri', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Engineer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(10, '8b5929be-deb0-927b-c1ed-ab89894d1cf0d4c99069', 'h.magar@addcomposites.com', '$2a$10$placeholder', 'Himanshu', 'Magar', 'Himanshu Magar', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Trainer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(11, '9b7c83db-f188-257d-f637-bf5e98bf85a4ab79e40b', 'james.kuligoski@addcomposites.com', '$2a$10$placeholder', 'James', 'Li-Kuligoski', 'James Li-Kuligoski', '', 'EMPLOYEE', 'ACTIVE', 'Administration', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Manager', '/assets/Employee Images/James Li-Kuligoski.png', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(12, '1ef608f0-4eeb-9c96-2dc5-abd94f35fe480b7b8e89', 'jesse.holm@addcomposites.com', '$2a$10$placeholder', 'Jesse', 'Holm', 'Jesse Holm', '', 'EMPLOYEE', 'ACTIVE', 'Manufacturing', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'CNC Machinist', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO users (user_fact_unique_id, user_uuid, email, password_hash, first_name, last_name, full_name, role_uuid, role_value, status, department, branch_uuid, branch_name, job_title, photo, create_ts, insert_ts) VALUES
(13, '8b2d5653-5d99-d0ee-f1d4-b457a823f44fd11dd58f', 'kevin.ly@addcomposites.com', '$2a$10$placeholder', 'Kevin', 'Ly', 'Kevin Ly', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Developer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(14, '0a581679-b5d5-b219-1d6d-d2f4455633dc181082c0', 'khang.nguyen@addcomposites.com', '$2a$10$placeholder', 'Khang', 'Nguyen', 'Khang Nguyen', '', 'EMPLOYEE', 'ACTIVE', 'Customer Success', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(15, '6a4f82c4-e1c5-6838-36ce-9bef9e7cb77a590adeab', 'lalith.priyantha@addcomposites.com', '$2a$10$placeholder', 'Lalith', 'Priyantha', 'Lalith Priyantha', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Electrical Engineer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(16, 'c06266ba-eea5-4320-327c-7deac27b0af9cf30d6e5', 'malav@addcomposites.com', '$2a$10$placeholder', 'Malav', 'Thacker', 'Malav Thacker', '', 'EMPLOYEE', 'ACTIVE', 'Sales', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Engineer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(17, '470f7471-a2bf-0e95-d98b-85fb84c4144fd6ed9c6a', 'niilo.viheriaranta@addcomposites.com', '$2a$10$placeholder', 'Niilo', 'Viheriaranta', 'Niilo Viheriaranta', '', 'EMPLOYEE', 'ACTIVE', '', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(18, '0e92c363-0a95-17b5-ebfb-7a461365e9ae9af3d6fc', 'nikhil.k@addcomposites.com', '$2a$10$placeholder', 'Nikhil', 'KN', 'Nikhil KN', '', 'EMPLOYEE', 'ACTIVE', 'Sales', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Business Development', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(19, '50e777c4-cf24-3556-cf4e-a83627c877fb4cea208c', 'Shishir.pathak@addcomposites.com', '$2a$10$placeholder', 'Shishir', 'Pathak', 'Shishir Pathak', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Application Engineer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(20, '1a2927e4-5574-8080-1ebe-a7c2b5735722c12cc543', 'shubham.jain@addcomposites.com', '$2a$10$placeholder', 'Shubham', 'Jain', 'Shubham Jain', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Developer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(21, '9602a33f-68dd-c5a2-5759-61b251fdf21580c0c550', 'sunil.saravanan@addcomposites.com', '$2a$10$placeholder', 'Sunil', 'Saravanan', 'Sunil Saravanan', '', 'EMPLOYEE', 'ACTIVE', '', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(22, '70fc971d-0f5f-9112-50f9-9c766ec3bbd2a70b94ca', 'suraj.jha@addcomposites.com', '$2a$10$placeholder', 'Suraj', 'Jha', 'Suraj Jha', '', 'EMPLOYEE', 'ACTIVE', '', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(23, '00e883d4-9cf0-0775-97be-e0daf51f363d18ef3c8a', 'vaibhav.shah@addcomposites.com', '$2a$10$placeholder', 'Vaibhav', 'Shah', 'Vaibhav Shah', '', 'EMPLOYEE', 'ACTIVE', 'Administration', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Manager', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(24, '634a5722-83de-d14f-4370-65dde0dbdb36d386cc69', 'vikram.mallya@addcomposites.com', '$2a$10$placeholder', 'Vikram', 'Mallya', 'Vikram Mallya', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Manager', '/assets/Employee Images/Vikram Mallya.jpg', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

SELECT setval(pg_get_serial_sequence('users', 'user_fact_id'), COALESCE((SELECT MAX(user_fact_id) FROM users), 1));

-- FINAL VERIFICATION
SELECT 'FINAL COUNTS' as info;
SELECT 'Role Groups' as tbl, COUNT(*) as cnt FROM latest_role_group
UNION ALL SELECT 'User Roles', COUNT(*) FROM user_roles
UNION ALL SELECT 'Branch Offices', COUNT(*) FROM branch_offices
UNION ALL SELECT 'Company Info', COUNT(*) FROM company_information
UNION ALL SELECT 'Departments', COUNT(*) FROM departments
UNION ALL SELECT 'Module Security', COUNT(*) FROM module_security
UNION ALL SELECT 'Users', COUNT(*) FROM users;

-- Module security per role
SELECT r.role_name, r.role_value, COUNT(ms.role_module_id) as modules
FROM user_roles r 
LEFT JOIN module_security ms ON r.role_uuid = ms.role_uuid 
GROUP BY r.role_name, r.role_value
ORDER BY r.role_name;
