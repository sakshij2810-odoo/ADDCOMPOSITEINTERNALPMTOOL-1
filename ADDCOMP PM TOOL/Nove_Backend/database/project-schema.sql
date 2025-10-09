-- Project Management Tables
-- Tables for managing projects in the PM platform

-- Project fact table (main project information)
CREATE TABLE IF NOT EXISTS project_fact (
    project_fact_id SERIAL PRIMARY KEY,
    project_uuid TEXT DEFAULT gen_random_uuid()::text UNIQUE NOT NULL,
    project_id VARCHAR(100) UNIQUE NOT NULL, -- Human-readable project ID
    project_name VARCHAR(255) NOT NULL,
    title VARCHAR(255), -- Additional title field
    legal_entity VARCHAR(255),
    
    -- Project managers
    project_manager_uuid TEXT,
    project_manager_name VARCHAR(255),
    finance_manager_uuid TEXT,
    finance_manager_name VARCHAR(255),
    
    -- Status and dates
    status VARCHAR(50) DEFAULT 'ACTIVE' NOT NULL,
    start_date DATE,
    end_date DATE,
    
    -- Additional info
    remarks TEXT,
    
    -- Billing information
    billing_company_uuid TEXT,
    billing_company_name VARCHAR(255),
    
    -- Audit fields
    created_by_uuid TEXT,
    created_by_name VARCHAR(255),
    modified_by_uuid TEXT,
    modified_by_name VARCHAR(255),
    create_ts TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    insert_ts TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Foreign key constraints
    CONSTRAINT fk_project_manager FOREIGN KEY (project_manager_uuid) REFERENCES users(user_uuid) ON DELETE SET NULL,
    CONSTRAINT fk_finance_manager FOREIGN KEY (finance_manager_uuid) REFERENCES users(user_uuid) ON DELETE SET NULL
);

-- Project members table (many-to-many relationship between projects and users)
CREATE TABLE IF NOT EXISTS project_members (
    project_member_id SERIAL PRIMARY KEY,
    project_member_uuid TEXT DEFAULT gen_random_uuid()::text UNIQUE NOT NULL,
    project_uuid TEXT NOT NULL,
    user_uuid TEXT NOT NULL,
    role VARCHAR(100) DEFAULT 'MEMBER',
    added_by_uuid TEXT,
    added_by_name VARCHAR(255),
    added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    CONSTRAINT fk_project FOREIGN KEY (project_uuid) REFERENCES project_fact(project_uuid) ON DELETE CASCADE,
    CONSTRAINT fk_user FOREIGN KEY (user_uuid) REFERENCES users(user_uuid) ON DELETE CASCADE,
    CONSTRAINT unique_project_member UNIQUE(project_uuid, user_uuid)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_project_fact_uuid ON project_fact(project_uuid);
CREATE INDEX IF NOT EXISTS idx_project_fact_status ON project_fact(status);
CREATE INDEX IF NOT EXISTS idx_project_fact_manager ON project_fact(project_manager_uuid);
CREATE INDEX IF NOT EXISTS idx_project_fact_company ON project_fact(billing_company_uuid);
CREATE INDEX IF NOT EXISTS idx_project_members_project ON project_members(project_uuid);
CREATE INDEX IF NOT EXISTS idx_project_members_user ON project_members(user_uuid);

-- Add comments for documentation
COMMENT ON TABLE project_fact IS 'Main table storing project information';
COMMENT ON TABLE project_members IS 'Junction table for project-user relationships';
COMMENT ON COLUMN project_fact.project_id IS 'Human-readable project identifier';
COMMENT ON COLUMN project_fact.status IS 'Project status: ACTIVE, INACTIVE, COMPLETED, etc.';
