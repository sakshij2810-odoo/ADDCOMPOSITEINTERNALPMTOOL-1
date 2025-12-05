-- =====================================================
-- NOVE Platform - Production Base Data Setup
-- Run this script in the Production SQL Console
-- =====================================================
-- This script sets up:
-- 1. Role Groups
-- 2. User Roles
-- 3. Branch Offices
-- 4. Company Information
-- 5. Departments
-- 6. Users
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

-- Reset sequence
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

-- Reset sequence
SELECT setval(pg_get_serial_sequence('user_roles', 'role_id'), COALESCE((SELECT MAX(role_id) FROM user_roles), 1));

-- =====================================================
-- STEP 3: BRANCH OFFICES (branch_offices)
-- =====================================================
DELETE FROM branch_offices;

INSERT INTO branch_offices (branch_id, branch_uuid, branch_name, branch_code, status, created_by_uuid, created_by_name, create_ts, insert_ts)
VALUES 
(4, 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'ADDCOMP', 'ACTIVE', 'system', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Reset sequence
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

-- Reset sequence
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

-- Reset sequence
SELECT setval(pg_get_serial_sequence('departments', 'department_id'), COALESCE((SELECT MAX(department_id) FROM departments), 1));

-- =====================================================
-- STEP 6: USERS (users)
-- Note: Using TRUNCATE CASCADE to handle foreign key constraints
-- Using placeholder password_hash (users authenticate via Google OAuth)
-- =====================================================

-- First, truncate all dependent OpenProject tables with CASCADE
TRUNCATE TABLE users CASCADE;

-- The placeholder password hash below is a bcrypt hash for "GoogleOAuth"
-- Users authenticate via Google OAuth, so this is never used directly

INSERT INTO users (user_fact_unique_id, user_uuid, email, password_hash, first_name, last_name, full_name, role_uuid, role_value, status, department, branch_uuid, branch_name, job_title, photo, create_ts, insert_ts)
VALUES 
-- Admin Users
(1, '42513a61-205c-45e3-9fa4-a642b75bd516', 'pravin.luthada@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Pravin', 'Luthada', 'Pravin Luthada', 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'ADMIN', 'ACTIVE', 'Administration', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'CEO', '/assets/Employee Images/Pravin Luthada.jpg', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(2, 'b856a37d-59bc-4717-b790-526e9f38ab05e9c3f0bd', 'sakshi.jadhav@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Sakshi', 'Jadhav', 'Sakshi Jadhav', 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'ADMIN', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Developer', 'https://lh3.googleusercontent.com/a/ACg8ocKU1Bo7NMPP8c9Fi_zaNrwuMiTXeYPJymuzV8e-Ik_oZewSHQ=s96-c', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

-- Viewer Users
(3, '08fa5aa9-e32e-42e8-ae7f-48c41fd3f0f8', 'rushikesh.jadhav@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Rushikesh', 'Jadhav', 'Rushikesh Jadhav', '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'viewer', 'ACTIVE', '', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', 'https://lh3.googleusercontent.com/a/ACg8ocLRWpPAq8M9_Yo3DVwZxCd4FidPwkofW5CE2n-4-A9f6RjSFA=s96-c', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),

-- Employee Users
(4, '3d68dd06-f642-55be-de8b-dcb7ede5ad11ca44f85d', 'aditya.verma@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Aditya', 'Verma', 'Aditya Verma', '', 'EMPLOYEE', 'ACTIVE', 'Marketing', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Designer', '/assets/Employee Images/Aditya Verma.png', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(5, '8e0dc7bc-7275-96a5-ab30-232ec32069e39a404c08', 'bovas.benny@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Bovas', 'Benny', 'Bovas Benny', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Developer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(6, 'bda874ae-e565-6e52-dcc4-84395b89e7fe54f36363', 'cagatay.akturk@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Cagatay', 'Akturk', 'Cagatay Akturk', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Application & Installation Engineer', '/assets/Employee Images/Cagatay Akturk.jpg', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(7, '24936ee6-c43f-5ca5-1028-feab32a55de5e5dee188', 'charles.whipp@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Charles', 'Whipp', 'Charles Whipp', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Mechanical Engineer', '/assets/Employee Images/Charles Whipp.png', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(8, 'ecb43cee-bb5e-1de9-1a8e-b3f49b57df9e6a38cfc3', 'emir.goletic@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Emir', 'Goletic', 'Emir Goletic', '', 'EMPLOYEE', 'ACTIVE', 'Administration', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'CTO', '/assets/Employee Images/Emir Goletic.jpg', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(9, '95fd0a45-5b1e-6af7-3b03-aa12a2c8927a2d1c092b', 'george.henri@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'George', 'Henri', 'George Henri', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Engineer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(10, '8b5929be-deb0-927b-c1ed-ab89894d1cf0d4c99069', 'h.magar@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Himanshu', 'Magar', 'Himanshu Magar', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Trainer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(11, '9b7c83db-f188-257d-f637-bf5e98bf85a4ab79e40b', 'james.kuligoski@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'James', 'Li-Kuligoski', 'James Li-Kuligoski', '', 'EMPLOYEE', 'ACTIVE', 'Administration', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Manager', '/assets/Employee Images/James Li-Kuligoski.png', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(12, '1ef608f0-4eeb-9c96-2dc5-abd94f35fe480b7b8e89', 'jesse.holm@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Jesse', 'Holm', 'Jesse Holm', '', 'EMPLOYEE', 'ACTIVE', 'Manufacturing', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'CNC Machinist', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(13, '8b2d5653-5d99-d0ee-f1d4-b457a823f44fd11dd58f', 'kevin.ly@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Kevin', 'Ly', 'Kevin Ly', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Developer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(14, '0a581679-b5d5-b219-1d6d-d2f4455633dc181082c0', 'khang.nguyen@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Khang', 'Nguyen', 'Khang Nguyen', '', 'EMPLOYEE', 'ACTIVE', 'Customer Success', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(15, '6a4f82c4-e1c5-6838-36ce-9bef9e7cb77a590adeab', 'lalith.priyantha@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Lalith', 'Priyantha', 'Lalith Priyantha', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Electrical Engineer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(16, 'c06266ba-eea5-4320-327c-7deac27b0af9cf30d6e5', 'malav@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Malav', 'Thacker', 'Malav Thacker', '', 'EMPLOYEE', 'ACTIVE', 'Sales', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Engineer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(17, '470f7471-a2bf-0e95-d98b-85fb84c4144fd6ed9c6a', 'niilo.viheriaranta@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Niilo', 'Viheriaranta', 'Niilo Viheriaranta', '', 'EMPLOYEE', 'ACTIVE', '', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(18, '0e92c363-0a95-17b5-ebfb-7a461365e9ae9af3d6fc', 'nikhil.k@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Nikhil', 'KN', 'Nikhil KN', '', 'EMPLOYEE', 'ACTIVE', 'Sales', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Business Development Representative', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(19, '50e777c4-cf24-3556-cf4e-a83627c877fb4cea208c', 'Shishir.pathak@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Shishir', 'Pathak', 'Shishir Pathak', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Application & Installation Engineer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(20, '1a2927e4-5574-8080-1ebe-a7c2b5735722c12cc543', 'shubham.jain@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Shubham', 'Jain', 'Shubham Jain', '', 'EMPLOYEE', 'ACTIVE', 'Software', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Software Developer', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(21, '9602a33f-68dd-c5a2-5759-61b251fdf21580c0c550', 'sunil.saravanan@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Sunil', 'Saravanan', 'Sunil Saravanan', '', 'EMPLOYEE', 'ACTIVE', '', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(22, '70fc971d-0f5f-9112-50f9-9c766ec3bbd2a70b94ca', 'suraj.jha@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Suraj', 'Jha', 'Suraj Jha', '', 'EMPLOYEE', 'ACTIVE', '', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(23, '00e883d4-9cf0-0775-97be-e0daf51f363d18ef3c8a', 'vaibhav.shah@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Vaibhav', 'Shah', 'Vaibhav Shah', '', 'EMPLOYEE', 'ACTIVE', 'Administration', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Manager', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(24, '634a5722-83de-d14f-4370-65dde0dbdb36d386cc69', 'vikram.mallya@addcomposites.com', '$2a$10$placeholder.hash.for.google.oauth.users', 'Vikram', 'Mallya', 'Vikram Mallya', '', 'EMPLOYEE', 'ACTIVE', 'Operations', 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'Manager', '/assets/Employee Images/Vikram Mallya.jpg', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Reset sequence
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
SELECT 'Users' as table_name, COUNT(*) as count FROM users;
