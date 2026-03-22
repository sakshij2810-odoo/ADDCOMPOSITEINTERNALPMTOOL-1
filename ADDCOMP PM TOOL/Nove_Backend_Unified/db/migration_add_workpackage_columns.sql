-- Migration: Add missing columns to op_work_packages
-- Run once before deploying the updated workPackages.js routes.
--
-- Background: The workPackages.js route references start_time, end_time, and
-- parent_task_uuid columns that do not exist in the schema. Any INSERT or UPDATE
-- using these fields fails with "column does not exist".

BEGIN;

-- Add start_time (TIME format, e.g., '09:00') for task scheduling
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'op_work_packages' AND column_name = 'start_time'
    ) THEN
        ALTER TABLE op_work_packages ADD COLUMN start_time VARCHAR(10);
        RAISE NOTICE 'Added start_time column to op_work_packages';
    END IF;
END $$;

-- Add end_time (TIME format, e.g., '17:00') for task scheduling
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'op_work_packages' AND column_name = 'end_time'
    ) THEN
        ALTER TABLE op_work_packages ADD COLUMN end_time VARCHAR(10);
        RAISE NOTICE 'Added end_time column to op_work_packages';
    END IF;
END $$;

-- Add parent_task_uuid (links sub-tasks to parent task by UUID)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'op_work_packages' AND column_name = 'parent_task_uuid'
    ) THEN
        ALTER TABLE op_work_packages ADD COLUMN parent_task_uuid VARCHAR(255);
        -- Index for efficient sub-task lookups
        CREATE INDEX IF NOT EXISTS idx_op_work_packages_parent_task_uuid
            ON op_work_packages(parent_task_uuid);
        RAISE NOTICE 'Added parent_task_uuid column to op_work_packages';
    END IF;
END $$;

-- Also add missing performance indexes (P3 recommendation)
CREATE INDEX IF NOT EXISTS idx_op_work_packages_project_id
    ON op_work_packages(project_id);

CREATE INDEX IF NOT EXISTS idx_op_work_packages_status_id
    ON op_work_packages(status_id);

CREATE INDEX IF NOT EXISTS idx_op_work_packages_assigned_to_uuid
    ON op_work_packages(assigned_to_uuid);

CREATE INDEX IF NOT EXISTS idx_op_work_packages_odoo_task_id
    ON op_work_packages(odoo_task_id) WHERE odoo_task_id IS NOT NULL;

COMMIT;
