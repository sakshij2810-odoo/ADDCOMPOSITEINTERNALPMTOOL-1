-- ROLE GROUP DATA EXPORT
-- Total records: 4

-- Clear existing data
DELETE FROM latest_role_group;

INSERT INTO latest_role_group (role_group_id, role_group_unique_id, role_group_uuid, role_group, status, created_by_uuid, create_ts, insert_ts)
VALUES (3, 3, '35ba47e0-99c5-459a-a1ca-13ac55097631', 'ALL', 'ACTIVE', '2d479924-9581-4f5d-abda-e73b7e9d8d83', '2025-01-27T10:04:30.000Z', '2025-01-27T15:34:36.000Z');

INSERT INTO latest_role_group (role_group_id, role_group_unique_id, role_group_uuid, role_group, status, created_by_uuid, create_ts, insert_ts)
VALUES (5, 4, 'a574752d-5930-4304-bd52-a2b46f74fb88', 'MANAGER', 'ACTIVE', '2d479924-9581-4f5d-abda-e73b7e9d8d83', '2025-04-16T04:52:22.000Z', '2025-04-16T04:52:22.000Z');

INSERT INTO latest_role_group (role_group_id, role_group_unique_id, role_group_uuid, role_group, status, created_by_uuid, create_ts, insert_ts)
VALUES (7, 5, '1d1f090f-35e6-4976-b1c5-e9e946c6aeb0', 'EMPLOYEE', 'ACTIVE', '2d479924-9581-4f5d-abda-e73b7e9d8d83', '2025-04-16T07:23:14.000Z', '2025-04-19T19:49:52.000Z');

INSERT INTO latest_role_group (role_group_id, role_group_unique_id, role_group_uuid, role_group, status, created_by_uuid, create_ts, insert_ts)
VALUES (8, 6, '912a245c-08d6-4bbf-af79-a8bf94b6067b', 'ADMIN', 'ACTIVE', '2d479924-9581-4f5d-abda-e73b7e9d8d83', '2025-06-25T06:15:23.000Z', '2025-06-25T06:15:23.000Z');

-- Done! Total: 4 records
