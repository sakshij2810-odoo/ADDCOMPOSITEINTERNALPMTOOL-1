-- ============================================
-- PRODUCTION DATABASE SYNC SCRIPT
-- ============================================
-- This script will sync all 4 tables from Development to Production
-- Tables: user_roles, latest_role_group, company_information, module_security
-- Execute this in Production Database SQL Console
-- ============================================

-- ============================================
-- 1. USER ROLES (3 records)
-- ============================================
DELETE FROM user_roles;

INSERT INTO user_roles (role_id, role_uuid, role_name, role_value, role_group, description, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts)
VALUES (1, '512a245c-08d6-4bbf-af79-a8bf94b6067b', 'Administrator', 'ADMIN', 'ADMIN', 'Full system access', 'ACTIVE', NULL, 'System', NULL, NULL, '2025-09-18T11:38:33.317Z', '2025-09-18T11:38:33.317Z');

INSERT INTO user_roles (role_id, role_uuid, role_name, role_value, role_group, description, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts)
VALUES (2, '9d1f090f-35e6-4976-b1c5-e0e946c6aeb0', 'Employee', 'EMPLOYEE', 'EMPLOYEE', 'Standard user access', 'ACTIVE', NULL, 'System', NULL, NULL, '2025-09-18T11:38:33.317Z', '2025-09-18T11:38:33.317Z');

INSERT INTO user_roles (role_id, role_uuid, role_name, role_value, role_group, description, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts)
VALUES (3, 'c574752d-4930-4304-bd52-f2b46f74fb88', 'Project Manager', 'PROJECT_MANAGER', 'MANAGER', 'Management level access', 'ACTIVE', NULL, 'System', NULL, NULL, '2025-09-18T11:38:33.317Z', '2025-09-18T11:38:33.317Z');

-- ============================================
-- 2. ROLE GROUPS (4 records)
-- ============================================
DELETE FROM latest_role_group;

INSERT INTO latest_role_group (role_group_id, role_group_unique_id, role_group_uuid, role_group, status, created_by_uuid, create_ts, insert_ts)
VALUES (3, 3, '35ba47e0-99c5-459a-a1ca-13ac55097631', 'ALL', 'ACTIVE', '2d479924-9581-4f5d-abda-e73b7e9d8d83', '2025-01-27T10:04:30.000Z', '2025-01-27T15:34:36.000Z');

INSERT INTO latest_role_group (role_group_id, role_group_unique_id, role_group_uuid, role_group, status, created_by_uuid, create_ts, insert_ts)
VALUES (5, 4, 'a574752d-5930-4304-bd52-a2b46f74fb88', 'MANAGER', 'ACTIVE', '2d479924-9581-4f5d-abda-e73b7e9d8d83', '2025-04-16T04:52:22.000Z', '2025-04-16T04:52:22.000Z');

INSERT INTO latest_role_group (role_group_id, role_group_unique_id, role_group_uuid, role_group, status, created_by_uuid, create_ts, insert_ts)
VALUES (7, 5, '1d1f090f-35e6-4976-b1c5-e9e946c6aeb0', 'EMPLOYEE', 'ACTIVE', '2d479924-9581-4f5d-abda-e73b7e9d8d83', '2025-04-16T07:23:14.000Z', '2025-04-19T19:49:52.000Z');

INSERT INTO latest_role_group (role_group_id, role_group_unique_id, role_group_uuid, role_group, status, created_by_uuid, create_ts, insert_ts)
VALUES (8, 6, '912a245c-08d6-4bbf-af79-a8bf94b6067b', 'ADMIN', 'ACTIVE', '2d479924-9581-4f5d-abda-e73b7e9d8d83', '2025-06-25T06:15:23.000Z', '2025-06-25T06:15:23.000Z');

-- ============================================
-- 3. COMPANY INFORMATION (1 record)
-- ============================================
DELETE FROM company_information;

INSERT INTO company_information (id, company_name, preview_logo, preview_fav_icon, company_title, company_description, adsense_header_code, created_at, updated_at)
VALUES (3, 'Addcomposites oy', 'https://cdn.prod.website-files.com/65d8589d1d07ae7c06b4b253/65dc150bf8f7695a87422fa3_hdr-logo.png', 'https://cdn.prod.website-files.com/65d8589d1d07ae7c06b4b253/65dc150bf8f7695a87422fa3_hdr-logo.png', 'Additive Manufacturing for Lightweight Structural Components', 'Addcomposites aims to become the go-to provider of advanced manufacturing solutions that enable widespread adoption of composites.', NULL, '2025-09-22T19:40:01.142Z', '2025-09-25T14:46:13.544Z');

-- ============================================
-- 4. MODULE SECURITY (13 records)
-- ============================================
DELETE FROM module_security;

INSERT INTO module_security (role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts, module_name, submodule_name, table_name, module_key, map_column_user_uuid, column_relation_options)
VALUES (1, 7, '22e78254-b3b3-4ca6-b8ee-e92440221c87', 'fbbbbd17-b965-471d-b3f4-ef3ed05a0b7f', '512a245c-08d6-4bbf-af79-a8bf94b6067b', 1, 1, 1, 0, 0, 0, 0, '{"or":{"user_uuid":["*"]}}'::jsonb, 'ACTIVE', NULL, 'Ramesh', NULL, NULL, NULL, '2025-09-18T11:38:33.321Z', 'Tasks', 'Taskboard', 'latest_task_module_wise', 'TASKS|TASKBOARD|LATEST_TASK_MODULE_WISE', '["created_by_uuid","modified_by_uuid"]'::jsonb, '[{"api":"/user/get-user","field":"email","value":"user_uuid","column_key":"user_uuid","column_label":"User"},{"api":"/user/get-branch","field":"branch_name","value":"branch_uuid","column_key":"branch_uuid","column_label":"Branch"}]'::jsonb);

INSERT INTO module_security (role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts, module_name, submodule_name, table_name, module_key, map_column_user_uuid, column_relation_options)
VALUES (2, 8, '6ebfb515-eddb-4017-bfe4-4867b0608054', 'f1f2f592-6a46-40b2-adc0-ce5bc100d55e', '512a245c-08d6-4bbf-af79-a8bf94b6067b', 1, 1, 1, 0, 0, 0, 0, '{"and":{"user_uuid":["*"],"branch_uuid":["*"]}}'::jsonb, 'ACTIVE', NULL, 'Ramesh', NULL, NULL, NULL, '2025-09-18T11:38:33.321Z', 'Users', 'Users', 'latest_user', 'USERS|USERS|LATEST_USER', '["created_by_uuid","modified_by_uuid"]'::jsonb, '[{"api":"/user/get-user","field":"email","value":"user_uuid","column_key":"user_uuid","column_label":"User"},{"api":"/user/get-branch","field":"branch_name","value":"branch_uuid","column_key":"branch_uuid","column_label":"Branch"}]'::jsonb);

INSERT INTO module_security (role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts, module_name, submodule_name, table_name, module_key, map_column_user_uuid, column_relation_options)
VALUES (1001, 1, 'fe4467a8-6ee7-41a6-afa0-186db22ee6a3', '4be24d07-bf65-11ef-8918-d270ca4b126d', '512a245c-08d6-4bbf-af79-a8bf94b6067b', 1, 1, 1, 0, 0, 0, 0, '{"or":{"user_uuid":["*"]}}'::jsonb, 'ACTIVE', '77f492f7-5701-4386-8abc-3bcb55efa918', 'Ramesh', '77f492f7-5701-4386-8abc-3bcb55efa918', 'Ramesh', '2024-12-24T08:50:00.000Z', '2025-09-25T14:39:03.421Z', 'COMPANY INFORMATION', 'COMPANY INFORMATION', 'latest_company_information', 'COMPANY INFORMATION|COMPANY INFORMATION|LATEST_COMPANY_INFORMATION', '["created_by_uuid","modified_by_uuid"]'::jsonb, '[{"api":"/user/get-user","field":"email","value":"user_uuid","column_key":"user_uuid","column_label":"User"},{"api":"/user/get-branch","field":"branch_name","value":"branch_uuid","column_key":"branch_uuid","column_label":"Branch"}]'::jsonb);
INSERT INTO module_security (role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts, module_name, submodule_name, table_name, module_key, map_column_user_uuid, column_relation_options)
VALUES (1001, 1, 'fe4467a8-6ee7-41a6-afa0-186db22ee6a3', '4be24d07-bf65-11ef-8918-d270ca4b126d', '512a245c-08d6-4bbf-af79-a8bf94b6067b', 1, 1, 1, 0, 0, 0, 0, '{"or":{"user_uuid":["*"]}}'::jsonb, 'ACTIVE', '77f492f7-5701-4386-8abc-3bcb55efa918', 'Ramesh', '77f492f7-5701-4386-8abc-3bcb55efa918', 'Ramesh', '2024-12-24T08:50:00.000Z', '2025-09-25T14:39:03.421Z', 'COMPANY INFORMATION', 'COMPANY INFORMATION', 'latest_company_information', 'COMPANY INFORMATION|COMPANY INFORMATION|LATEST_COMPANY_INFORMATION', '["created_by_uuid","modified_by_uuid"]'::jsonb, '[{"api":"/user/get-user","field":"email","value":"user_uuid","column_key":"user_uuid","column_label":"User"},{"api":"/user/get-branch","field":"branch_name","value":"branch_uuid","column_key":"branch_uuid","column_label":"Branch"}]'::jsonb);

INSERT INTO module_security (role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts, module_name, submodule_name, table_name, module_key, map_column_user_uuid, column_relation_options)
VALUES (1004, 4, '08188961-7ced-49a7-b1e3-4e58b0275af8', 'fe57d8b4-11a5-4f0a-841e-499a4e53c44a', '512a245c-08d6-4bbf-af79-a8bf94b6067b', 1, 1, 1, 1, 1, 1, 1, '{"or":{"user_uuid":["*"]}}'::jsonb, 'ACTIVE', '77f492f7-5701-4386-8abc-3bcb55efa918', 'Ramesh', '77f492f7-5701-4386-8abc-3bcb55efa918', 'Ramesh', NULL, '2025-09-25T14:39:03.421Z', 'Security', 'Security', 'role_module', 'SECURITY|SECURITY|ROLE_MODULE', '["created_by_uuid","modified_by_uuid"]'::jsonb, '[{"api":"/user/get-user","field":"email","value":"user_uuid","column_key":"user_uuid","column_label":"User"},{"api":"/user/get-branch","field":"branch_name","value":"branch_uuid","column_key":"branch_uuid","column_label":"Branch"}]'::jsonb);

INSERT INTO module_security (role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts, module_name, submodule_name, table_name, module_key, map_column_user_uuid, column_relation_options)
VALUES (1005, 5, '0625a608-f803-468a-901f-b513c4fae8d8', 'b1fbbbc8-e078-4088-aac4-1811baf73696', '512a245c-08d6-4bbf-af79-a8bf94b6067b', 1, 1, 1, 1, 1, 1, 1, '{"or":{"user_uuid":["*"]}}'::jsonb, 'ACTIVE', '77f492f7-5701-4386-8abc-3bcb55efa918', 'Ramesh', '77f492f7-5701-4386-8abc-3bcb55efa918', 'Ramesh', NULL, '2025-09-25T14:39:03.421Z', 'Data Management', 'Branch', 'latest_branch', 'DATA MANAGEMENT|BRANCH|LATEST_BRANCH', '["created_by_uuid","modified_by_uuid"]'::jsonb, '[{"api":"/user/get-user","field":"email","value":"user_uuid","column_key":"user_uuid","column_label":"User"},{"api":"/user/get-branch","field":"branch_name","value":"branch_uuid","column_key":"branch_uuid","column_label":"Branch"}]'::jsonb);

INSERT INTO module_security (role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts, module_name, submodule_name, table_name, module_key, map_column_user_uuid, column_relation_options)
VALUES (1006, 6, 'c1cbaff6-5338-44f4-bdcd-e48cda544dab', 'aabda577-ea61-46d7-8e27-c14f3cbe0bf9', '512a245c-08d6-4bbf-af79-a8bf94b6067b', 1, 1, 1, 1, 1, 1, 1, '{"and":{"user_uuid":["*"],"branch_uuid":["*"]}}'::jsonb, 'ACTIVE', '77f492f7-5701-4386-8abc-3bcb55efa918', 'Ramesh', '77f492f7-5701-4386-8abc-3bcb55efa918', 'Ramesh', '2025-06-26T12:40:07.000Z', '2025-09-25T14:39:03.421Z', 'LEAD', 'All Leads', 'latest_leads', 'LEAD|ALL LEADS|LATEST_LEADS', '["created_by_uuid","modified_by_uuid"]'::jsonb, '[{"api":"/user/get-user","field":"email","value":"user_uuid","column_key":"user_uuid","column_label":"User"},{"api":"/user/get-branch","field":"branch_name","value":"branch_uuid","column_key":"branch_uuid","column_label":"Branch"}]'::jsonb);

INSERT INTO module_security (role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts, module_name, submodule_name, table_name, module_key, map_column_user_uuid, column_relation_options)
VALUES (1007, 9, '00918198-bc77-4cc7-8166-63b269816e14', '8d931cf3-c9b6-11ef-8918-d270ca4b126d', '512a245c-08d6-4bbf-af79-a8bf94b6067b', 1, 1, 1, 0, 0, 0, 0, '{"and":{"user_uuid":["*"]}}'::jsonb, 'ACTIVE', '77f492f7-5701-4386-8abc-3bcb55efa918', 'Ramesh', '77f492f7-5701-4386-8abc-3bcb55efa918', 'Ramesh', '2025-01-03T09:39:54.000Z', '2025-09-25T14:39:03.421Z', 'CUSTOMER', 'CUSTOMER', 'latest_customer_pr', 'CUSTOMER|CUSTOMER|LATEST_CUSTOMER_PR', '["created_by_uuid","modified_by_uuid"]'::jsonb, '[{"api":"/user/get-user","field":"email","value":"user_uuid","column_key":"user_uuid","column_label":"User"},{"api":"/user/get-branch","field":"branch_name","value":"branch_uuid","column_key":"branch_uuid","column_label":"Branch"}]'::jsonb);

INSERT INTO module_security (role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts, module_name, submodule_name, table_name, module_key, map_column_user_uuid, column_relation_options)
VALUES (1008, 10, '59c8af1b-1099-42b2-bfb2-24c7b9d8963e', '0b58b1e0-0148-46d7-b2cd-df690f3a9ed9', '512a245c-08d6-4bbf-af79-a8bf94b6067b', 1, 1, 1, 0, 0, 0, 0, '{"and":{"user_uuid":["*"],"branch_uuid":["*"]}}'::jsonb, 'ACTIVE', '77f492f7-5701-4386-8abc-3bcb55efa918', 'Ramesh', '77f492f7-5701-4386-8abc-3bcb55efa918', 'Ramesh', '2025-06-28T08:26:39.000Z', '2025-09-25T14:39:03.421Z', 'Service', 'Service', 'latest_services', 'SERVICE|SERVICE|LATEST_SERVICES', '["created_by_uuid","modified_by_uuid"]'::jsonb, '[{"api":"/user/get-user","field":"email","value":"user_uuid","column_key":"user_uuid","column_label":"User"},{"api":"/user/get-branch","field":"branch_name","value":"branch_uuid","column_key":"branch_uuid","column_label":"Branch"}]'::jsonb);

INSERT INTO module_security (role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts, module_name, submodule_name, table_name, module_key, map_column_user_uuid, column_relation_options)
VALUES (1009, 11, 'a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'b1c2d3e4-f5f6-7890-bcde-f23456789012', '512a245c-08d6-4bbf-af79-a8bf94b6067b', 1, 1, 1, 0, 0, 0, 0, '{"or":{"user_uuid":["*"]}}'::jsonb, 'ACTIVE', NULL, 'Ramesh', NULL, NULL, NULL, '2025-09-25T18:51:12.886Z', 'Settings', 'Settings', 'settings', 'SETTINGS|SETTINGS|SETTINGS', '["created_by_uuid","modified_by_uuid"]'::jsonb, '[{"api":"/user/get-user","field":"email","value":"user_uuid","column_key":"user_uuid","column_label":"User"},{"api":"/user/get-branch","field":"branch_name","value":"branch_uuid","column_key":"branch_uuid","column_label":"Branch"}]'::jsonb);

INSERT INTO module_security (role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts, module_name, submodule_name, table_name, module_key, map_column_user_uuid, column_relation_options)
VALUES (1010, 12, 'c2d3e4f5-e6a7-8901-cdef-345678901234', 'd3e4f5f6-a7a7-9012-defe-456789012345', '512a245c-08d6-4bbf-af79-a8bf94b6067b', 1, 1, 1, 0, 0, 0, 0, '{"or":{"user_uuid":["*"]}}'::jsonb, 'ACTIVE', NULL, 'Ramesh', NULL, NULL, NULL, '2025-09-25T18:51:12.886Z', 'Notifications', 'Notifications', 'notifications', 'NOTIFICATIONS|NOTIFICATIONS|NOTIFICATIONS', '["created_by_uuid","modified_by_uuid"]'::jsonb, '[{"api":"/user/get-user","field":"email","value":"user_uuid","column_key":"user_uuid","column_label":"User"},{"api":"/user/get-branch","field":"branch_name","value":"branch_uuid","column_key":"branch_uuid","column_label":"Branch"}]'::jsonb);

INSERT INTO module_security (role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts, module_name, submodule_name, table_name, module_key, map_column_user_uuid, column_relation_options)
VALUES (1011, 13, 'e4f5f6f7-f8f9-0123-efea-567890123456', 'f5f6f7f8-f9f9-1234-faaa-678901234567', '512a245c-08d6-4bbf-af79-a8bf94b6067b', 1, 1, 1, 0, 0, 0, 0, '{"or":{"user_uuid":["*"]}}'::jsonb, 'ACTIVE', NULL, 'Ramesh', NULL, NULL, NULL, '2025-09-25T18:51:12.886Z', 'Calendar', 'Calendar', 'calendar', 'CALENDAR|CALENDAR|CALENDAR', '["created_by_uuid","modified_by_uuid"]'::jsonb, '[{"api":"/user/get-user","field":"email","value":"user_uuid","column_key":"user_uuid","column_label":"User"},{"api":"/user/get-branch","field":"branch_name","value":"branch_uuid","column_key":"branch_uuid","column_label":"Branch"}]'::jsonb);

INSERT INTO module_security (role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts, module_name, submodule_name, table_name, module_key, map_column_user_uuid, column_relation_options)
VALUES (1012, 14, 'f6f7f8f9-f0f1-2345-ac8a-789012345678', 'f7f8f9f0-f1f1-3456-9a7b-890123456789', '512a245c-08d6-4bbf-af79-a8bf94b6067b', 1, 1, 1, 0, 0, 0, 0, '{"or":{"user_uuid":["*"]}}'::jsonb, 'ACTIVE', NULL, 'Ramesh', NULL, NULL, NULL, '2025-09-25T18:52:57.854Z', 'Files', 'Files', 'files', 'FILES|FILES|FILES', '["created_by_uuid","modified_by_uuid"]'::jsonb, '[{"api":"/user/get-user","field":"email","value":"user_uuid","column_key":"user_uuid","column_label":"User"},{"api":"/user/get-branch","field":"branch_name","value":"branch_uuid","column_key":"branch_uuid","column_label":"Branch"}]'::jsonb);

INSERT INTO module_security (role_module_id, role_module_unique_id, role_module_uuid, module_uuid, role_uuid, show_module, view_access, edit_access, send_sms, send_mail, send_whatsapp, send_call, filter_values, status, created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, create_ts, insert_ts, module_name, submodule_name, table_name, module_key, map_column_user_uuid, column_relation_options)
VALUES (1013, 15, 'f8f9f0f1-f2f3-4567-1a2c-901234567890', 'f9f0f1f2-f3f3-5678-25a1-012345678901', '512a245c-08d6-4bbf-af79-a8bf94b6067b', 1, 1, 1, 0, 0, 0, 0, '{"or":{"user_uuid":["*"]}}'::jsonb, 'ACTIVE', NULL, 'Ramesh', NULL, NULL, NULL, '2025-09-25T18:52:57.854Z', 'Documents', 'Documents', 'documents', 'DOCUMENTS|DOCUMENTS|DOCUMENTS', '["created_by_uuid","modified_by_uuid"]'::jsonb, '[{"api":"/user/get-user","field":"email","value":"user_uuid","column_key":"user_uuid","column_label":"User"},{"api":"/user/get-branch","field":"branch_name","value":"branch_uuid","column_key":"branch_uuid","column_label":"Branch"}]'::jsonb);

-- ============================================
-- SYNC COMPLETE!
-- Total Records Added:
-- - User Roles: 3
-- - Role Groups: 4
-- - Company Information: 1
-- - Module Security: 13
-- ============================================
