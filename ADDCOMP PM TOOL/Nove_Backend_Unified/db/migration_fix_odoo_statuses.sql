-- Migration: Fix NULL status_id and NULL work_package_group_id on Odoo-imported work packages
-- Run once after deploying the odooSyncService.js status mapping fix.
--
-- Background:
--   1. The previous mapStateToStatusName() returned names like "Done", "Not Assigned",
--      "Assigned", "Stuck", "Working on it", "Cancelled" which do not exist in op_statuses.
--      As a result, status_id was NULL for all Odoo tasks. This migration sets them to
--      "New" as a safe default. The next Odoo sync will re-map them correctly.
--   2. No work_package_group was created during Odoo import, so the Work Package tab was
--      always empty. This migration creates an "Odoo Tasks" group for each affected project
--      and links all orphaned top-level Odoo tasks to it.

BEGIN;

-- 1. Fix NULL status_id: set to "New" for all work packages missing a status
UPDATE op_work_packages
SET status_id = (SELECT id FROM op_statuses WHERE name = 'New' LIMIT 1)
WHERE status_id IS NULL;

-- 2. Create "Odoo Tasks" work package group for every Odoo project that doesn't have one yet
INSERT INTO op_work_package_groups (project_id, name, description, status, created_by_name)
SELECT DISTINCT p.id, 'Odoo Tasks', 'Automatically created by Odoo sync migration', 'open', 'Odoo Sync'
FROM op_projects p
WHERE p.odoo_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM op_work_package_groups g
    WHERE g.project_id = p.id AND g.name = 'Odoo Tasks'
  );

-- 3. Link Odoo top-level tasks (no parent_task_uuid) to their project's "Odoo Tasks" group
--    Only update tasks that currently have no group assignment
UPDATE op_work_packages wp
SET work_package_group_id = g.id
FROM op_work_package_groups g
WHERE g.project_id = wp.project_id
  AND g.name = 'Odoo Tasks'
  AND wp.odoo_task_id IS NOT NULL
  AND wp.parent_task_uuid IS NULL
  AND wp.work_package_group_id IS NULL;

-- 4. Report
DO $$
DECLARE
  status_fixed INTEGER;
  groups_created INTEGER;
  tasks_grouped INTEGER;
BEGIN
  SELECT COUNT(*) INTO status_fixed
  FROM op_work_packages
  WHERE status_id = (SELECT id FROM op_statuses WHERE name = 'New' LIMIT 1);

  SELECT COUNT(*) INTO groups_created
  FROM op_work_package_groups WHERE name = 'Odoo Tasks';

  SELECT COUNT(*) INTO tasks_grouped
  FROM op_work_packages WHERE work_package_group_id IS NOT NULL AND odoo_task_id IS NOT NULL;

  RAISE NOTICE 'Work packages with "New" status: %', status_fixed;
  RAISE NOTICE '"Odoo Tasks" groups total: %', groups_created;
  RAISE NOTICE 'Odoo tasks linked to a group: %', tasks_grouped;
END $$;

COMMIT;
