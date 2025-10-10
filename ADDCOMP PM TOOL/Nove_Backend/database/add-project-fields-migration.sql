-- Migration to add new fields to project_fact table
-- Date: 2025-10-10
-- Description: Add financial tracking, Google integration, and metadata fields

-- Add financial tracking fields
ALTER TABLE project_fact 
ADD COLUMN IF NOT EXISTS estimated_days INTEGER,
ADD COLUMN IF NOT EXISTS actual_days INTEGER,
ADD COLUMN IF NOT EXISTS budget DECIMAL(12,2),
ADD COLUMN IF NOT EXISTS actual_cost DECIMAL(12,2);

-- Add Google integration fields
ALTER TABLE project_fact
ADD COLUMN IF NOT EXISTS google_drive_folder_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS google_calendar_id VARCHAR(255),
ADD COLUMN IF NOT EXISTS google_chat_space_id VARCHAR(255);

-- Add categorization and metadata fields
ALTER TABLE project_fact
ADD COLUMN IF NOT EXISTS tags TEXT[],
ADD COLUMN IF NOT EXISTS metadata JSONB;

-- Add client reference field (note: no FK constraint as clients table doesn't exist yet)
ALTER TABLE project_fact
ADD COLUMN IF NOT EXISTS client_uuid TEXT,
ADD COLUMN IF NOT EXISTS client_name VARCHAR(255);

-- Create indexes for new fields
CREATE INDEX IF NOT EXISTS idx_project_fact_client ON project_fact(client_uuid);
CREATE INDEX IF NOT EXISTS idx_project_fact_google_drive ON project_fact(google_drive_folder_id);
CREATE INDEX IF NOT EXISTS idx_project_fact_google_calendar ON project_fact(google_calendar_id);

-- Add comments for documentation
COMMENT ON COLUMN project_fact.estimated_days IS 'Estimated project duration in days';
COMMENT ON COLUMN project_fact.actual_days IS 'Actual project duration in days';
COMMENT ON COLUMN project_fact.budget IS 'Project budget amount';
COMMENT ON COLUMN project_fact.actual_cost IS 'Actual project cost';
COMMENT ON COLUMN project_fact.client_uuid IS 'Reference to client UUID';
COMMENT ON COLUMN project_fact.client_name IS 'Client name for display';
COMMENT ON COLUMN project_fact.google_drive_folder_id IS 'Google Drive folder ID for project documents';
COMMENT ON COLUMN project_fact.google_calendar_id IS 'Google Calendar ID for project events';
COMMENT ON COLUMN project_fact.google_chat_space_id IS 'Google Chat space ID for project communication';
COMMENT ON COLUMN project_fact.tags IS 'Array of tags for project categorization';
COMMENT ON COLUMN project_fact.metadata IS 'Additional project metadata in JSON format';
