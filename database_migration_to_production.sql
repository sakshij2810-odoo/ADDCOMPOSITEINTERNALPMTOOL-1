-- =====================================================
-- DATABASE MIGRATION: Development to Production
-- =====================================================
-- This script synchronizes production database with development
-- Missing tables and their data will be added
-- 
-- IMPORTANT: Execute this in PRODUCTION database through the Database pane
-- Create a backup before running this script!
-- =====================================================

-- =====================================================
-- STEP 0: ENABLE REQUIRED EXTENSIONS
-- =====================================================

-- Enable pgcrypto extension for gen_random_uuid() function
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =====================================================
-- STEP 1: CREATE MISSING TABLES
-- =====================================================

-- Table: conversations
CREATE TABLE IF NOT EXISTS conversations (
  conversation_uuid VARCHAR(255) NOT NULL,
  conversation_name VARCHAR(500),
  status VARCHAR(50) DEFAULT 'ACTIVE',
  created_by_uuid VARCHAR(255),
  create_ts TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  update_ts TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT conversations_pkey PRIMARY KEY (conversation_uuid)
);

-- Table: conversation_messages
CREATE TABLE IF NOT EXISTS conversation_messages (
  messages_uuid VARCHAR(255) NOT NULL,
  conversation_uuid VARCHAR(255) NOT NULL,
  sender_uuid VARCHAR(255) NOT NULL,
  receiver_uuid VARCHAR(255),
  message TEXT NOT NULL,
  attachment TEXT,
  status VARCHAR(50) DEFAULT 'ACTIVE',
  create_ts TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  update_ts TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT conversation_messages_pkey PRIMARY KEY (messages_uuid)
);

-- Table: conversation_participants
CREATE TABLE IF NOT EXISTS conversation_participants (
  id SERIAL PRIMARY KEY,
  conversation_uuid VARCHAR(255) NOT NULL,
  participant_uuid VARCHAR(255) NOT NULL,
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table: task_assignees
CREATE TABLE IF NOT EXISTS task_assignees (
  id SERIAL PRIMARY KEY,
  task_uuid VARCHAR(255) NOT NULL,
  assignee_uuid VARCHAR(255) NOT NULL,
  assignee_name VARCHAR(255),
  assignee_email VARCHAR(255),
  created_at TIMESTAMP DEFAULT now()
);

-- Table: task_module_wise
CREATE TABLE IF NOT EXISTS task_module_wise (
  task_module_wise_id SERIAL PRIMARY KEY,
  task_module_wise_uuid VARCHAR(255) NOT NULL DEFAULT gen_random_uuid()::text,
  task_module_wise_code VARCHAR(255) NOT NULL,
  module_name VARCHAR(255) NOT NULL,
  sub_module_name VARCHAR(255) NOT NULL,
  module_reference_column VARCHAR(255),
  module_reference_code_or_id VARCHAR(255),
  task_name VARCHAR(255) NOT NULL,
  description TEXT,
  task_completed_date TIMESTAMP,
  task_priority VARCHAR(50),
  assigned_to_uuid VARCHAR(255),
  assigned_to_name VARCHAR(255),
  created_by_uuid VARCHAR(255),
  created_by_name VARCHAR(255),
  modified_by_uuid VARCHAR(255),
  modified_by_name VARCHAR(255),
  task_type VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
  file_upload JSONB,
  date_created VARCHAR(50),
  due_date VARCHAR(50),
  due_time VARCHAR(50),
  date_completed VARCHAR(50),
  time_completed VARCHAR(50),
  create_ts TIMESTAMP NOT NULL DEFAULT now(),
  insert_ts TIMESTAMP NOT NULL DEFAULT now()
);

-- Table: task_user_taskboard
CREATE TABLE IF NOT EXISTS task_user_taskboard (
  task_user_taskboard_id SERIAL PRIMARY KEY,
  task_uuid VARCHAR(255) NOT NULL,
  parent_uuid VARCHAR(255),
  parent_story_uuid VARCHAR(255),
  billing_company_uuid VARCHAR(255),
  billing_company_name VARCHAR(255),
  billing_company_branch_uuid VARCHAR(255),
  billing_company_branch_name VARCHAR(255),
  type VARCHAR(100),
  type_name VARCHAR(255),
  type_uuid VARCHAR(255),
  title TEXT NOT NULL,
  task_type VARCHAR(100),
  description TEXT,
  due_date TIMESTAMP,
  schedule_date TIMESTAMP,
  schedule_status VARCHAR(50),
  upload_file JSONB DEFAULT '[]'::jsonb,
  priority VARCHAR(50),
  time_taken INTEGER,
  is_expanded BOOLEAN,
  category_name VARCHAR(255),
  category_uuid VARCHAR(255),
  project_manager VARCHAR(255),
  project_manager_uuid VARCHAR(255),
  status VARCHAR(50),
  overdue BOOLEAN,
  derived_status_uuid VARCHAR(255),
  expected_time VARCHAR(50),
  estimated_time VARCHAR(50),
  created_by_uuid VARCHAR(255),
  modified_by_uuid VARCHAR(255),
  create_ts TIMESTAMP DEFAULT now(),
  insert_ts TIMESTAMP DEFAULT now()
);

-- =====================================================
-- STEP 2: ADD CONSTRAINTS AND INDEXES
-- =====================================================

-- Constraints for conversation_messages
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'conversation_messages_conversation_uuid_fkey') THEN
    ALTER TABLE conversation_messages 
      ADD CONSTRAINT conversation_messages_conversation_uuid_fkey 
      FOREIGN KEY (conversation_uuid) REFERENCES conversations(conversation_uuid);
  END IF;
END $$;

-- Constraints for conversation_participants
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'conversation_participants_conversation_uuid_fkey') THEN
    ALTER TABLE conversation_participants 
      ADD CONSTRAINT conversation_participants_conversation_uuid_fkey 
      FOREIGN KEY (conversation_uuid) REFERENCES conversations(conversation_uuid);
  END IF;
END $$;

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'conversation_participants_conversation_uuid_participant_uui_key') THEN
    ALTER TABLE conversation_participants 
      ADD CONSTRAINT conversation_participants_conversation_uuid_participant_uui_key 
      UNIQUE (conversation_uuid, participant_uuid);
  END IF;
END $$;

-- Constraints for task_assignees
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'task_assignees_task_uuid_fkey') THEN
    ALTER TABLE task_assignees 
      ADD CONSTRAINT task_assignees_task_uuid_fkey 
      FOREIGN KEY (task_uuid) REFERENCES task_user_taskboard(task_uuid);
  END IF;
END $$;

-- Constraints for task_module_wise
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'task_module_wise_task_module_wise_code_key') THEN
    ALTER TABLE task_module_wise 
      ADD CONSTRAINT task_module_wise_task_module_wise_code_key 
      UNIQUE (task_module_wise_code);
  END IF;
END $$;

DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'task_module_wise_task_module_wise_uuid_key') THEN
    ALTER TABLE task_module_wise 
      ADD CONSTRAINT task_module_wise_task_module_wise_uuid_key 
      UNIQUE (task_module_wise_uuid);
  END IF;
END $$;

-- Constraints for task_user_taskboard
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'task_user_taskboard_task_uuid_key') THEN
    ALTER TABLE task_user_taskboard 
      ADD CONSTRAINT task_user_taskboard_task_uuid_key 
      UNIQUE (task_uuid);
  END IF;
END $$;

-- =====================================================
-- STEP 3: INSERT DATA FROM DEVELOPMENT
-- =====================================================

-- Insert data into task_module_wise
INSERT INTO task_module_wise (
  task_module_wise_id, task_module_wise_uuid, task_module_wise_code, module_name, 
  sub_module_name, module_reference_column, module_reference_code_or_id, task_name, 
  description, task_completed_date, task_priority, assigned_to_uuid, assigned_to_name, 
  created_by_uuid, created_by_name, modified_by_uuid, modified_by_name, task_type, 
  status, file_upload, date_created, due_date, due_time, date_completed, time_completed, 
  create_ts, insert_ts
) VALUES 
(1, 'aaaf3f82-f102-42ad-abf8-36ed34af9205', 'TSK-001', 'PROJECT', 'DEVELOPMENT', NULL, NULL, 
 'Implement User Authentication', 'Add JWT-based authentication to the application', NULL, 'HIGH', 
 '42513a61-205c-45e3-9fa4-a642b75bd516', 'Pravin Luthada', '42513a61-205c-45e3-9fa4-a642b75bd516', 
 'Pravin Luthada', NULL, NULL, 'FEATURE', 'PROGRESS', NULL, '2025-10-15', NULL, NULL, NULL, NULL, 
 '2025-10-07 12:48:31.396623', '2025-10-07 12:48:31.396623'),
(2, 'c6a791ee-7663-4c25-bffa-26248e8f6440', 'TSK-002', 'PROJECT', 'DESIGN', NULL, NULL, 
 'Create Dashboard Mockups', 'Design new dashboard layout with analytics', NULL, 'MEDIUM', 
 '42513a61-205c-45e3-9fa4-a642b75bd516', 'Pravin Luthada', '42513a61-205c-45e3-9fa4-a642b75bd516', 
 'Pravin Luthada', NULL, NULL, 'DESIGN', 'TODO', NULL, '2025-10-20', NULL, NULL, NULL, NULL, 
 '2025-10-07 12:48:31.396623', '2025-10-07 12:48:31.396623'),
(3, 'fb602dfe-0f96-4ac8-80ca-1a85434f2f63', 'TSK-003', 'PROJECT', 'TESTING', NULL, NULL, 
 'Unit Tests for API Endpoints', 'Write comprehensive unit tests for all API endpoints', NULL, 'HIGH', 
 '42513a61-205c-45e3-9fa4-a642b75bd516', 'Pravin Luthada', '42513a61-205c-45e3-9fa4-a642b75bd516', 
 'Pravin Luthada', NULL, NULL, 'TESTING', 'TODO', NULL, '2025-10-18', NULL, NULL, NULL, NULL, 
 '2025-10-07 12:48:31.396623', '2025-10-07 12:48:31.396623')
ON CONFLICT (task_module_wise_code) DO NOTHING;

-- Reset sequence for task_module_wise
SELECT setval('task_module_wise_task_module_wise_id_seq', (SELECT MAX(task_module_wise_id) FROM task_module_wise));

-- Insert data into task_user_taskboard
INSERT INTO task_user_taskboard (
  task_user_taskboard_id, task_uuid, parent_uuid, parent_story_uuid, billing_company_uuid, 
  billing_company_name, billing_company_branch_uuid, billing_company_branch_name, type, 
  type_name, type_uuid, title, task_type, description, due_date, schedule_date, schedule_status, 
  upload_file, priority, time_taken, is_expanded, category_name, category_uuid, project_manager, 
  project_manager_uuid, status, overdue, derived_status_uuid, expected_time, estimated_time, 
  created_by_uuid, modified_by_uuid, create_ts, insert_ts
) VALUES 
(9120, 'f121b1f0-903b-46cb-834f-0cc518b9b2d7', NULL, NULL, '6a6cf0bb-c7fe-4028-ae30-eb00b15066e2', 
 'EdgeNRoots', NULL, NULL, 'project', 'Hotel Irada', '8284d070-0036-4c35-949a-362e0bc8cc82', 
 'Show Date and time in chats get-contacts section instead of "recent" text', NULL, 
 '<p><input class="mui-like-checkbox" checked="checked" type="checkbox"> if chats are of today then show => {Today hh:mm}</p><p><input class="mui-like-checkbox" checked="checked" type="checkbox"> if chats are from yesturday then show => {Yesturday}</p><p><input class="mui-like-checkbox" checked="checked" type="checkbox"> if chats are older than yesturday then show => {1st Oct 2025}</p><p>&nbsp;</p>', 
 '2025-10-01 00:00:00', '2025-10-01 00:00:00', 'COMPLETED', '[]', 'HIGH', NULL, NULL, 
 'UI Development', '75166c7e-2aa3-4fac-8b07-901d608caed1', 'Vishal Munday', 
 '95fb622f-69f7-4e20-a7de-3b5687ff60a4', 'QC', NULL, NULL, NULL, NULL, 
 '08620689-3354-42a2-85df-a09a92ac20a7', '08620689-3354-42a2-85df-a09a92ac20a7', 
 '2025-10-01 06:45:29', '2025-10-02 05:30:11'),
(9121, 'a12d3b38-c0ef-4cfe-8498-ab2a92ed8a26', NULL, NULL, '6a6cf0bb-c7fe-4028-ae30-eb00b15066e2', 
 'EdgeNRoots', NULL, NULL, 'project', 'Hotel Irada', '8284d070-0036-4c35-949a-362e0bc8cc82', 
 'Fix the "Hotel Irada" logo alignment and size in mobile view', NULL, NULL, 
 '2025-10-01 00:00:00', '2025-10-01 00:00:00', 'COMPLETED', '[]', 'HIGH', NULL, NULL, 
 'UI Development', '75166c7e-2aa3-4fac-8b07-901d608caed1', 'Vishal Munday', 
 '95fb622f-69f7-4e20-a7de-3b5687ff60a4', 'QC', NULL, NULL, NULL, NULL, 
 '08620689-3354-42a2-85df-a09a92ac20a7', '08620689-3354-42a2-85df-a09a92ac20a7', 
 '2025-10-01 06:46:43', '2025-10-02 05:30:11'),
(9122, 'a6b8938b-4411-4a79-8e69-4a6f60be54b2', NULL, NULL, '6a6cf0bb-c7fe-4028-ae30-eb00b15066e2', 
 'EdgeNRoots', NULL, NULL, 'project', 'Hotel Irada', '8284d070-0036-4c35-949a-362e0bc8cc82', 
 'In "Irada" the window of menu should not be full screen in mobile', NULL, NULL, 
 '2025-10-01 00:00:00', '2025-10-01 00:00:00', 'COMPLETED', '[]', 'HIGH', NULL, NULL, 
 'UI Development', '75166c7e-2aa3-4fac-8b07-901d608caed1', 'Vishal Munday', 
 '95fb622f-69f7-4e20-a7de-3b5687ff60a4', 'QC', NULL, NULL, NULL, NULL, 
 '08620689-3354-42a2-85df-a09a92ac20a7', '08620689-3354-42a2-85df-a09a92ac20a7', 
 '2025-10-01 06:47:51', '2025-10-02 05:30:11'),
(9123, 'fda6b209-db13-412a-b390-7f7181f5ed4a', NULL, NULL, '6a6cf0bb-c7fe-4028-ae30-eb00b15066e2', 
 'EdgeNRoots', NULL, NULL, 'project', 'Landmark', '2a609bbb-7884-4923-bafa-679121982327', 
 'In "Landmark" the window of menu should not be full screen in mobile', NULL, NULL, 
 '2025-10-01 00:00:00', '2025-10-01 00:00:00', 'COMPLETED', '[]', 'HIGH', NULL, NULL, 
 'UI Development', '75166c7e-2aa3-4fac-8b07-901d608caed1', 'Krishna Dubey', 
 'fab88cb1-91aa-447a-b01e-c52d61236a15', 'QC', NULL, NULL, NULL, NULL, 
 '08620689-3354-42a2-85df-a09a92ac20a7', '08620689-3354-42a2-85df-a09a92ac20a7', 
 '2025-10-01 06:48:38', '2025-10-02 05:30:11'),
(9124, '80a2f88f-8181-4696-af89-922119729760', NULL, NULL, '6a6cf0bb-c7fe-4028-ae30-eb00b15066e2', 
 'EdgeNRoots', NULL, NULL, 'project', 'Hotel Irada', '8284d070-0036-4c35-949a-362e0bc8cc82', 
 'Chats module |  when someone on mobile => click on the chat menu it is not auto closing sidebar', NULL, NULL, 
 '2025-10-01 00:00:00', '2025-10-01 00:00:00', 'COMPLETED', '[]', 'HIGH', NULL, NULL, 
 'UI Development', '75166c7e-2aa3-4fac-8b07-901d608caed1', 'Vishal Munday', 
 '95fb622f-69f7-4e20-a7de-3b5687ff60a4', 'QC', NULL, NULL, NULL, NULL, 
 '08620689-3354-42a2-85df-a09a92ac20a7', '08620689-3354-42a2-85df-a09a92ac20a7', 
 '2025-10-01 06:50:01', '2025-10-02 05:30:11'),
(9125, 'c2823bca-4db6-4aa8-93df-c64fc38be836', NULL, NULL, '6a6cf0bb-c7fe-4028-ae30-eb00b15066e2', 
 'EdgeNRoots', NULL, NULL, 'project', 'Hotel Irada', '8284d070-0036-4c35-949a-362e0bc8cc82', 
 'Quote module | keep today''s date selected by default in "Event Date" ', NULL, NULL, 
 '2025-10-01 06:52:03', '2025-10-01 00:00:00', 'COMPLETED', '[]', 'HIGH', NULL, NULL, 
 'UI Development', '75166c7e-2aa3-4fac-8b07-901d608caed1', 'Vishal Munday', 
 '95fb622f-69f7-4e20-a7de-3b5687ff60a4', 'QC', NULL, NULL, NULL, NULL, 
 '08620689-3354-42a2-85df-a09a92ac20a7', '08620689-3354-42a2-85df-a09a92ac20a7', 
 '2025-10-01 06:52:03', '2025-10-02 05:30:11'),
(9132, 'e0e094d4-de4e-4d6e-8c93-693ef8d5d720', NULL, NULL, '6a6cf0bb-c7fe-4028-ae30-eb00b15066e2', 
 'EdgeNRoots', NULL, NULL, 'project', 'Landmark', '2a609bbb-7884-4923-bafa-679121982327', 
 'add "retry" button in whatsapp QR code section, and call refresh-server api', NULL, NULL, 
 '2025-10-01 00:00:00', '2025-10-01 00:00:00', 'COMPLETED', '[]', 'HIGH', NULL, NULL, 
 'UI Development', '75166c7e-2aa3-4fac-8b07-901d608caed1', 'Krishna Dubey', 
 'fab88cb1-91aa-447a-b01e-c52d61236a15', 'QC', NULL, NULL, NULL, NULL, 
 '08620689-3354-42a2-85df-a09a92ac20a7', '08620689-3354-42a2-85df-a09a92ac20a7', 
 '2025-10-01 13:49:03', '2025-10-02 05:30:11'),
(9133, '5e99b021-a8bc-47cd-990c-98b8c3a5e190', NULL, NULL, '6a6cf0bb-c7fe-4028-ae30-eb00b15066e2', 
 'EdgeNRoots', NULL, NULL, 'project', 'Hotel Irada', '8284d070-0036-4c35-949a-362e0bc8cc82', 
 'after download Quote from right panel => preview of Quote shows error', NULL, NULL, 
 '2025-10-01 00:00:00', '2025-10-01 00:00:00', 'COMPLETED', '[]', 'HIGH', NULL, NULL, 
 'UI Development', '75166c7e-2aa3-4fac-8b07-901d608caed1', 'Vishal Munday', 
 '95fb622f-69f7-4e20-a7de-3b5687ff60a4', 'QC', NULL, NULL, NULL, NULL, 
 '08620689-3354-42a2-85df-a09a92ac20a7', '08620689-3354-42a2-85df-a09a92ac20a7', 
 '2025-10-01 13:50:35', '2025-10-02 05:30:11'),
(9134, 'e352314a-674d-48a1-95a4-59f9a20c08b0', NULL, NULL, '6a6cf0bb-c7fe-4028-ae30-eb00b15066e2', 
 'EdgeNRoots', NULL, NULL, 'project', 'Landmark', '2a609bbb-7884-4923-bafa-679121982327', 
 '"get-status-lead" api is getting called whenever hide/show sidebar , call it only when leads count cards update ', NULL, NULL, 
 '2025-10-01 00:00:00', '2025-10-01 00:00:00', 'COMPLETED', '[]', 'HIGH', NULL, NULL, 
 'UI Development', '75166c7e-2aa3-4fac-8b07-901d608caed1', 'Krishna Dubey', 
 'fab88cb1-91aa-447a-b01e-c52d61236a15', 'QC', NULL, NULL, NULL, NULL, 
 '08620689-3354-42a2-85df-a09a92ac20a7', '08620689-3354-42a2-85df-a09a92ac20a7', 
 '2025-10-01 13:51:53', '2025-10-02 05:30:11'),
(9135, 'e42bfdd8-a3e5-4274-8caf-ab57c26065ca', NULL, NULL, '6a6cf0bb-c7fe-4028-ae30-eb00b15066e2', 
 'EdgeNRoots', NULL, NULL, 'project', 'Landmark', '2a609bbb-7884-4923-bafa-679121982327', 
 'Chats module | while scrolling contacts , it looses previous contacts list', NULL, NULL, 
 '2025-10-01 00:00:00', '2025-10-01 00:00:00', 'COMPLETED', '[]', 'HIGH', NULL, NULL, 
 'UI Development', '75166c7e-2aa3-4fac-8b07-901d608caed1', 'Krishna Dubey', 
 'fab88cb1-91aa-447a-b01e-c52d61236a15', 'QC', NULL, NULL, NULL, NULL, 
 '08620689-3354-42a2-85df-a09a92ac20a7', '08620689-3354-42a2-85df-a09a92ac20a7', 
 '2025-10-01 13:53:54', '2025-10-02 05:30:11'),
(9136, '0d394e2c-d575-4440-b0eb-5c22b47a56db', NULL, NULL, '6a6cf0bb-c7fe-4028-ae30-eb00b15066e2', 
 'EdgeNRoots', NULL, NULL, 'project', 'Landmark', '2a609bbb-7884-4923-bafa-679121982327', 
 'Preview / Download of already saved template media is not working, show preview in Dialog box', NULL, NULL, 
 '2025-10-01 00:00:00', '2025-10-01 00:00:00', 'COMPLETED', '[]', 'HIGH', NULL, NULL, 
 'UI Development', '75166c7e-2aa3-4fac-8b07-901d608caed1', 'Krishna Dubey', 
 'fab88cb1-91aa-447a-b01e-c52d61236a15', 'QC', NULL, NULL, NULL, NULL, 
 '08620689-3354-42a2-85df-a09a92ac20a7', '08620689-3354-42a2-85df-a09a92ac20a7', 
 '2025-10-01 13:55:49', '2025-10-02 05:30:11'),
(9137, 'c0cd85cf-fba9-424b-b001-0005d769c78a', NULL, NULL, '6a6cf0bb-c7fe-4028-ae30-eb00b15066e2', 
 'EdgeNRoots', NULL, NULL, 'project', 'Landmark', '2a609bbb-7884-4923-bafa-679121982327', 
 'Leads | UI updates of country code / phone number field and remove duplicates of save button from quick edit lead', NULL, NULL, 
 '2025-10-01 00:00:00', '2025-10-01 00:00:00', 'COMPLETED', '[]', 'HIGH', NULL, NULL, 
 'UI Development', '75166c7e-2aa3-4fac-8b07-901d608caed1', 'Krishna Dubey', 
 'fab88cb1-91aa-447a-b01e-c52d61236a15', 'QC', NULL, NULL, NULL, NULL, 
 '08620689-3354-42a2-85df-a09a92ac20a7', '08620689-3354-42a2-85df-a09a92ac20a7', 
 '2025-10-01 13:57:09', '2025-10-02 05:30:11')
ON CONFLICT (task_uuid) DO NOTHING;

-- Reset sequence for task_user_taskboard
SELECT setval('task_user_taskboard_task_user_taskboard_id_seq', (SELECT MAX(task_user_taskboard_id) FROM task_user_taskboard));

-- Insert data into task_assignees
INSERT INTO task_assignees (id, task_uuid, assignee_uuid, assignee_name, assignee_email, created_at) VALUES 
(1, 'c0cd85cf-fba9-424b-b001-0005d769c78a', '08620689-3354-42a2-85df-a09a92ac20a7', 'Sakshi', 'sakshi@edgenroots.net', '2025-10-02 12:51:12.043676'),
(2, '0d394e2c-d575-4440-b0eb-5c22b47a56db', '08620689-3354-42a2-85df-a09a92ac20a7', 'Sakshi', 'sakshi@edgenroots.net', '2025-10-02 12:51:12.043676'),
(3, '0d394e2c-d575-4440-b0eb-5c22b47a56db', 'badfbea8-922b-40fa-8e6d-eb5b78122988', 'KAMAL', 'kamal@edgenroots.net', '2025-10-02 12:51:12.043676'),
(4, 'e42bfdd8-a3e5-4274-8caf-ab57c26065ca', '08620689-3354-42a2-85df-a09a92ac20a7', 'Sakshi', 'sakshi@edgenroots.net', '2025-10-02 12:51:12.043676'),
(5, 'e352314a-674d-48a1-95a4-59f9a20c08b0', '08620689-3354-42a2-85df-a09a92ac20a7', 'Sakshi', 'sakshi@edgenroots.net', '2025-10-02 12:51:46.309537'),
(6, '5e99b021-a8bc-47cd-990c-98b8c3a5e190', '08620689-3354-42a2-85df-a09a92ac20a7', 'Sakshi', 'sakshi@edgenroots.net', '2025-10-02 12:51:46.309537'),
(7, 'e0e094d4-de4e-4d6e-8c93-693ef8d5d720', '08620689-3354-42a2-85df-a09a92ac20a7', 'Sakshi', 'sakshi@edgenroots.net', '2025-10-02 12:51:46.309537'),
(8, 'c2823bca-4db6-4aa8-93df-c64fc38be836', '08620689-3354-42a2-85df-a09a92ac20a7', 'Sakshi', 'sakshi@edgenroots.net', '2025-10-02 12:52:19.535975'),
(9, '80a2f88f-8181-4696-af89-922119729760', '08620689-3354-42a2-85df-a09a92ac20a7', 'Sakshi', 'sakshi@edgenroots.net', '2025-10-02 12:52:19.535975'),
(10, 'fda6b209-db13-412a-b390-7f7181f5ed4a', '08620689-3354-42a2-85df-a09a92ac20a7', 'Sakshi', 'sakshi@edgenroots.net', '2025-10-02 12:52:19.535975'),
(11, 'a6b8938b-4411-4a79-8e69-4a6f60be54b2', '08620689-3354-42a2-85df-a09a92ac20a7', 'Sakshi', 'sakshi@edgenroots.net', '2025-10-02 12:52:53.269892'),
(12, 'a12d3b38-c0ef-4cfe-8498-ab2a92ed8a26', '08620689-3354-42a2-85df-a09a92ac20a7', 'Sakshi', 'sakshi@edgenroots.net', '2025-10-02 12:52:53.269892'),
(13, 'f121b1f0-903b-46cb-834f-0cc518b9b2d7', '08620689-3354-42a2-85df-a09a92ac20a7', 'Sakshi', 'sakshi@edgenroots.net', '2025-10-02 12:52:53.269892')
ON CONFLICT DO NOTHING;

-- Reset sequence for task_assignees
SELECT setval('task_assignees_id_seq', (SELECT MAX(id) FROM task_assignees));

-- =====================================================
-- STEP 4: VERIFICATION QUERIES
-- =====================================================
-- Run these after migration to verify success:

-- Check table counts
-- SELECT 'conversations' as table_name, COUNT(*) as row_count FROM conversations
-- UNION ALL
-- SELECT 'conversation_messages', COUNT(*) FROM conversation_messages
-- UNION ALL
-- SELECT 'conversation_participants', COUNT(*) FROM conversation_participants
-- UNION ALL
-- SELECT 'task_assignees', COUNT(*) FROM task_assignees
-- UNION ALL
-- SELECT 'task_module_wise', COUNT(*) FROM task_module_wise
-- UNION ALL
-- SELECT 'task_user_taskboard', COUNT(*) FROM task_user_taskboard;

-- =====================================================
-- MIGRATION COMPLETE
-- =====================================================
