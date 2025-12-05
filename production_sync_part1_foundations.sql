-- =====================================================
-- PART 1: FOUNDATIONS (Role Groups, User Roles, Branch, Company, Departments)
-- Run this FIRST in Production Database
-- =====================================================

-- STEP 1: ROLE GROUPS
DELETE FROM latest_role_group;

INSERT INTO latest_role_group (role_group_id, role_group_unique_id, role_group_uuid, role_group, status, created_by_uuid, create_ts, insert_ts)
VALUES 
(3, 3, '35ba47e0-99c5-459a-a1ca-13ac55097631', 'ALL', 'ACTIVE', 'system', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(5, 4, 'a574752d-5930-4304-bd52-a2b46f74fb88', 'MANAGER', 'ACTIVE', 'system', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(7, 5, '1d1f090f-35e6-4976-b1c5-e9e946c6aeb0', 'EMPLOYEE', 'ACTIVE', 'system', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(8, 6, '912a245c-08d6-4bbf-af79-a8bf94b6067b', 'ADMIN', 'ACTIVE', 'system', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

SELECT setval(pg_get_serial_sequence('latest_role_group', 'role_group_id'), COALESCE((SELECT MAX(role_group_id) FROM latest_role_group), 1));

-- STEP 2: USER ROLES
DELETE FROM user_roles;

INSERT INTO user_roles (role_id, role_uuid, role_name, role_value, role_group, description, status, created_by_uuid, created_by_name, create_ts, insert_ts)
VALUES 
(1, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Administrator', 'ADMIN', 'ADMIN', 'Full system access', 'ACTIVE', '', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(2, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'EMPLOYEE', 'employee', 'EMPLOYEE', 'Standard user access', 'ACTIVE', '', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(3, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Project Manager', 'PROJECT_MANAGER', 'MANAGER', 'Management level access', 'ACTIVE', '', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(4, 'a12b3c4d-5e6f-7890-abcd-ef1234567890', 'Super Admin', 'SUPER_ADMIN', 'ADMIN', 'Full unrestricted access', 'ACTIVE', '', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
(7, '0cace8ea-60c9-4cf1-95b7-49f1f4d9f941', 'VIEWER', 'viewer', 'ALL', '', 'ACTIVE', '', '', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

SELECT setval(pg_get_serial_sequence('user_roles', 'role_id'), COALESCE((SELECT MAX(role_id) FROM user_roles), 1));

-- STEP 3: BRANCH OFFICES
DELETE FROM branch_offices;

INSERT INTO branch_offices (branch_id, branch_uuid, branch_name, branch_code, status, created_by_uuid, created_by_name, create_ts, insert_ts)
VALUES (4, 'd22f65a0-73f0-4756-844d-3636e7f6eb32', 'Addcomposites oy', 'ADDCOMP', 'ACTIVE', 'system', 'System', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

SELECT setval(pg_get_serial_sequence('branch_offices', 'branch_id'), COALESCE((SELECT MAX(branch_id) FROM branch_offices), 1));

-- STEP 4: COMPANY INFORMATION
DELETE FROM company_information;

INSERT INTO company_information (id, company_name, preview_logo, preview_fav_icon, company_title, company_description, created_at, updated_at)
VALUES (3, 'Addcomposites oy', 
 'https://cdn.prod.website-files.com/65d8589d1d07ae7c06b4b253/65dc150bf8f7695a87422fa3_hdr-logo.png',
 'https://cdn.prod.website-files.com/65d8589d1d07ae7c06b4b253/65dc150bf8f7695a87422fa3_hdr-logo.png',
 'Additive Manufacturing for Lightweight Structural Components',
 'Addcomposites aims to become the go-to provider of advanced manufacturing solutions.',
 CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

SELECT setval(pg_get_serial_sequence('company_information', 'id'), COALESCE((SELECT MAX(id) FROM company_information), 1));

-- STEP 5: DEPARTMENTS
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

-- VERIFY PART 1
SELECT 'Role Groups' as tbl, COUNT(*) as cnt FROM latest_role_group
UNION ALL SELECT 'User Roles', COUNT(*) FROM user_roles
UNION ALL SELECT 'Branch Offices', COUNT(*) FROM branch_offices
UNION ALL SELECT 'Company Info', COUNT(*) FROM company_information
UNION ALL SELECT 'Departments', COUNT(*) FROM departments;
