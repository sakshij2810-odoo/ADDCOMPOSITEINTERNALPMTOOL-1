-- =====================================================
-- DATABASE MIGRATION ROLLBACK SCRIPT
-- =====================================================
-- This script will rollback the migration changes
-- ONLY use this if the migration fails or causes issues
-- =====================================================

-- STEP 1: Drop constraints first (in reverse order of creation)
ALTER TABLE IF EXISTS task_assignees DROP CONSTRAINT IF EXISTS task_assignees_task_uuid_fkey;
ALTER TABLE IF EXISTS conversation_participants DROP CONSTRAINT IF EXISTS conversation_participants_conversation_uuid_participant_uui_key;
ALTER TABLE IF EXISTS conversation_participants DROP CONSTRAINT IF EXISTS conversation_participants_conversation_uuid_fkey;
ALTER TABLE IF EXISTS conversation_messages DROP CONSTRAINT IF EXISTS conversation_messages_conversation_uuid_fkey;

-- STEP 2: Drop tables (in order to avoid FK violations)
DROP TABLE IF EXISTS task_assignees CASCADE;
DROP TABLE IF EXISTS conversation_participants CASCADE;
DROP TABLE IF EXISTS conversation_messages CASCADE;
DROP TABLE IF EXISTS conversations CASCADE;
DROP TABLE IF EXISTS task_module_wise CASCADE;
DROP TABLE IF EXISTS task_user_taskboard CASCADE;

-- STEP 3: Drop sequences
DROP SEQUENCE IF EXISTS task_assignees_id_seq CASCADE;
DROP SEQUENCE IF EXISTS conversation_participants_id_seq CASCADE;
DROP SEQUENCE IF EXISTS task_module_wise_task_module_wise_id_seq CASCADE;
DROP SEQUENCE IF EXISTS task_user_taskboard_task_user_taskboard_id_seq CASCADE;

-- =====================================================
-- ROLLBACK COMPLETE
-- =====================================================
-- Production database returned to state before migration
-- =====================================================
