-- Odoo Connector: connection config + sync history

CREATE TABLE IF NOT EXISTS odoo_sync_config (
  id SERIAL PRIMARY KEY,
  odoo_url TEXT NOT NULL,
  odoo_db TEXT NOT NULL,
  odoo_email TEXT NOT NULL,
  odoo_api_key TEXT NOT NULL,
  weekly_sync_enabled BOOLEAN DEFAULT false,
  last_sync_at TIMESTAMP,
  last_synced_odoo_id INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS odoo_sync_log (
  id SERIAL PRIMARY KEY,
  sync_type TEXT NOT NULL DEFAULT 'manual',
  status TEXT NOT NULL DEFAULT 'running',
  projects_fetched INTEGER DEFAULT 0,
  projects_created INTEGER DEFAULT 0,
  projects_skipped INTEGER DEFAULT 0,
  error_message TEXT,
  details JSONB,
  started_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP
);

ALTER TABLE op_projects ADD COLUMN IF NOT EXISTS odoo_id INTEGER;
ALTER TABLE op_projects ADD COLUMN IF NOT EXISTS project_manager_name VARCHAR(255);
CREATE INDEX IF NOT EXISTS idx_op_projects_odoo_id ON op_projects(odoo_id) WHERE odoo_id IS NOT NULL;

ALTER TABLE op_work_packages ADD COLUMN IF NOT EXISTS odoo_task_id INTEGER;
CREATE INDEX IF NOT EXISTS idx_op_work_packages_odoo_task_id ON op_work_packages(odoo_task_id) WHERE odoo_task_id IS NOT NULL;

ALTER TABLE odoo_sync_log ADD COLUMN IF NOT EXISTS tasks_fetched INTEGER DEFAULT 0;
ALTER TABLE odoo_sync_log ADD COLUMN IF NOT EXISTS tasks_created INTEGER DEFAULT 0;
ALTER TABLE odoo_sync_log ADD COLUMN IF NOT EXISTS tasks_updated INTEGER DEFAULT 0;
ALTER TABLE odoo_sync_log ADD COLUMN IF NOT EXISTS tasks_orphaned INTEGER DEFAULT 0;
