-- USER ROLES DATA EXPORT
-- Total records: 3

-- Clear existing data
DELETE FROM user_roles;

INSERT INTO user_roles (role_id, role_uuid, role_name, role_value, role_group, description, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts)
VALUES (1, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Administrator', 'ADMIN', 'ADMIN', 'Full system access', 'ACTIVE', NULL, 'System', NULL, NULL, '2025-09-18T11:38:33.317Z', '2025-09-18T11:38:33.317Z');

INSERT INTO user_roles (role_id, role_uuid, role_name, role_value, role_group, description, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts)
VALUES (2, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Employee', 'EMPLOYEE', 'EMPLOYEE', 'Standard user access', 'ACTIVE', NULL, 'System', NULL, NULL, '2025-09-18T11:38:33.317Z', '2025-09-18T11:38:33.317Z');

INSERT INTO user_roles (role_id, role_uuid, role_name, role_value, role_group, description, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts)
VALUES (3, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Project Manager', 'PROJECT_MANAGER', 'MANAGER', 'Management level access', 'ACTIVE', NULL, 'System', NULL, NULL, '2025-09-18T11:38:33.317Z', '2025-09-18T11:38:33.317Z');

-- Done! Total: 3 records
