-- =====================================================
-- NOVE Availability-Aware Task Assignment System - Database Schema
-- =====================================================
-- Description: Database schema for availability tracking, 
--              assignment rules, and approval workflows
-- Created: December 14, 2025
-- Table prefix: op_ (consistent with OpenProject module)
-- =====================================================

-- =====================================================
-- AVAILABILITY WINDOWS
-- =====================================================

CREATE TABLE IF NOT EXISTS op_availability_windows (
    id SERIAL PRIMARY KEY,
    availability_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    user_uuid VARCHAR(255) REFERENCES users(user_uuid) ON DELETE CASCADE,
    source VARCHAR(50) NOT NULL DEFAULT 'manual', -- google_calendar, manual, public_holiday, weekend
    start_at TIMESTAMP WITH TIME ZONE NOT NULL,
    end_at TIMESTAMP WITH TIME ZONE NOT NULL,
    event_type VARCHAR(50) NOT NULL DEFAULT 'other', -- out_of_office, time_off, sick_leave, vacation, meeting, other
    title VARCHAR(255),
    description TEXT,
    google_event_id VARCHAR(255), -- for calendar sync
    google_calendar_id VARCHAR(255), -- calendar source
    is_all_day BOOLEAN DEFAULT false,
    confidence_level INTEGER DEFAULT 100, -- 0-100, how confident we are about this unavailability
    is_recurring BOOLEAN DEFAULT false,
    recurrence_rule TEXT, -- RRULE format for recurring events
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- PUBLIC HOLIDAYS
-- =====================================================

CREATE TABLE IF NOT EXISTS op_public_holidays (
    id SERIAL PRIMARY KEY,
    holiday_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    name VARCHAR(255) NOT NULL,
    holiday_date DATE NOT NULL,
    country_code VARCHAR(5) NOT NULL DEFAULT 'FI', -- ISO country code
    region VARCHAR(100), -- optional regional specification
    is_recurring BOOLEAN DEFAULT true, -- yearly recurring
    year INTEGER, -- NULL for recurring, specific year for one-time
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(holiday_date, country_code, region)
);

-- =====================================================
-- ASSIGNMENT RULES
-- =====================================================

CREATE TABLE IF NOT EXISTS op_assignment_rules (
    id SERIAL PRIMARY KEY,
    rule_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE, -- NULL for global rules
    allow_weekend_assignment BOOLEAN DEFAULT false,
    allow_holiday_assignment BOOLEAN DEFAULT false,
    require_approval_for_unavailable BOOLEAN DEFAULT true,
    approval_timeout_hours INTEGER DEFAULT 8,
    auto_reject_on_timeout BOOLEAN DEFAULT false,
    notify_on_conflict BOOLEAN DEFAULT true,
    created_by_uuid VARCHAR(255) REFERENCES users(user_uuid),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- ASSIGNMENT APPROVAL REQUESTS
-- =====================================================

CREATE TABLE IF NOT EXISTS op_assignment_approval_requests (
    id SERIAL PRIMARY KEY,
    request_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    work_package_id INTEGER REFERENCES op_work_packages(id) ON DELETE CASCADE,
    project_id INTEGER REFERENCES op_projects(id) ON DELETE CASCADE,
    assignee_uuid VARCHAR(255) REFERENCES users(user_uuid) ON DELETE CASCADE,
    requester_uuid VARCHAR(255) REFERENCES users(user_uuid),
    conflict_type VARCHAR(50) NOT NULL, -- weekend, holiday, leave, calendar_event
    conflict_details JSONB, -- detailed info about the conflict
    status VARCHAR(50) DEFAULT 'pending', -- pending, approved, rejected, expired, cancelled
    expires_at TIMESTAMP WITH TIME ZONE,
    approved_by_uuid VARCHAR(255) REFERENCES users(user_uuid),
    approved_at TIMESTAMP,
    rejected_by_uuid VARCHAR(255) REFERENCES users(user_uuid),
    rejected_at TIMESTAMP,
    rejection_reason TEXT,
    cancelled_by_uuid VARCHAR(255) REFERENCES users(user_uuid),
    cancelled_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- NOTIFICATION EVENTS
-- =====================================================

CREATE TABLE IF NOT EXISTS op_notification_events (
    id SERIAL PRIMARY KEY,
    event_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    event_type VARCHAR(100) NOT NULL, -- assignment_conflict, approval_requested, approval_accepted, approval_rejected, deadline_warning
    source_type VARCHAR(50) NOT NULL, -- work_package, approval_request, project
    source_id INTEGER NOT NULL,
    source_uuid VARCHAR(255),
    recipient_uuid VARCHAR(255) REFERENCES users(user_uuid) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    metadata JSONB, -- additional event data
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMP,
    is_dismissed BOOLEAN DEFAULT false,
    dismissed_at TIMESTAMP,
    action_url VARCHAR(500), -- link to relevant page
    created_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- CALENDAR SYNC TOKENS
-- =====================================================

CREATE TABLE IF NOT EXISTS op_calendar_sync_tokens (
    id SERIAL PRIMARY KEY,
    sync_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    user_uuid VARCHAR(255) REFERENCES users(user_uuid) ON DELETE CASCADE,
    calendar_id VARCHAR(255) NOT NULL,
    sync_token TEXT, -- Google Calendar sync token for incremental sync
    channel_id VARCHAR(255), -- Watch channel ID
    resource_id VARCHAR(255), -- Watch resource ID
    expiration_time TIMESTAMP WITH TIME ZONE,
    last_sync_at TIMESTAMP,
    sync_status VARCHAR(50) DEFAULT 'active', -- active, paused, failed
    error_message TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(user_uuid, calendar_id)
);

-- =====================================================
-- USER CALENDAR SETTINGS
-- =====================================================

CREATE TABLE IF NOT EXISTS op_user_calendar_settings (
    id SERIAL PRIMARY KEY,
    settings_uuid VARCHAR(255) UNIQUE NOT NULL DEFAULT gen_random_uuid()::text,
    user_uuid VARCHAR(255) REFERENCES users(user_uuid) ON DELETE CASCADE UNIQUE,
    google_calendar_sync_enabled BOOLEAN DEFAULT false,
    sync_primary_calendar BOOLEAN DEFAULT true,
    calendars_to_sync JSONB DEFAULT '[]'::jsonb, -- array of calendar IDs to sync
    out_of_office_keywords JSONB DEFAULT '["Out of Office", "OOO", "Vacation", "Leave", "Time Off", "Sick", "Holiday", "PTO"]'::jsonb,
    default_country_code VARCHAR(5) DEFAULT 'FI',
    working_days JSONB DEFAULT '[1, 2, 3, 4, 5]'::jsonb, -- Monday=1 to Sunday=7
    working_hours_start TIME DEFAULT '09:00',
    working_hours_end TIME DEFAULT '17:00',
    timezone VARCHAR(50) DEFAULT 'Europe/Helsinki',
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

-- Availability windows indexes
CREATE INDEX IF NOT EXISTS idx_availability_user ON op_availability_windows(user_uuid);
CREATE INDEX IF NOT EXISTS idx_availability_dates ON op_availability_windows(start_at, end_at);
CREATE INDEX IF NOT EXISTS idx_availability_source ON op_availability_windows(source);
CREATE INDEX IF NOT EXISTS idx_availability_google_event ON op_availability_windows(google_event_id);

-- Public holidays indexes
CREATE INDEX IF NOT EXISTS idx_holidays_date ON op_public_holidays(holiday_date);
CREATE INDEX IF NOT EXISTS idx_holidays_country ON op_public_holidays(country_code);

-- Assignment rules indexes
CREATE INDEX IF NOT EXISTS idx_assignment_rules_project ON op_assignment_rules(project_id);

-- Approval requests indexes
CREATE INDEX IF NOT EXISTS idx_approval_requests_assignee ON op_assignment_approval_requests(assignee_uuid);
CREATE INDEX IF NOT EXISTS idx_approval_requests_requester ON op_assignment_approval_requests(requester_uuid);
CREATE INDEX IF NOT EXISTS idx_approval_requests_wp ON op_assignment_approval_requests(work_package_id);
CREATE INDEX IF NOT EXISTS idx_approval_requests_status ON op_assignment_approval_requests(status);
CREATE INDEX IF NOT EXISTS idx_approval_requests_expires ON op_assignment_approval_requests(expires_at);

-- Notification events indexes
CREATE INDEX IF NOT EXISTS idx_notification_events_recipient ON op_notification_events(recipient_uuid);
CREATE INDEX IF NOT EXISTS idx_notification_events_type ON op_notification_events(event_type);
CREATE INDEX IF NOT EXISTS idx_notification_events_unread ON op_notification_events(recipient_uuid, is_read) WHERE is_read = false;
CREATE INDEX IF NOT EXISTS idx_notification_events_created ON op_notification_events(created_at DESC);

-- Calendar sync tokens indexes
CREATE INDEX IF NOT EXISTS idx_calendar_sync_user ON op_calendar_sync_tokens(user_uuid);
CREATE INDEX IF NOT EXISTS idx_calendar_sync_channel ON op_calendar_sync_tokens(channel_id);

-- =====================================================
-- TRIGGERS FOR UPDATED_AT
-- =====================================================

CREATE OR REPLACE FUNCTION update_availability_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_availability_windows_updated ON op_availability_windows;
CREATE TRIGGER trigger_availability_windows_updated
    BEFORE UPDATE ON op_availability_windows
    FOR EACH ROW EXECUTE FUNCTION update_availability_timestamp();

DROP TRIGGER IF EXISTS trigger_assignment_rules_updated ON op_assignment_rules;
CREATE TRIGGER trigger_assignment_rules_updated
    BEFORE UPDATE ON op_assignment_rules
    FOR EACH ROW EXECUTE FUNCTION update_availability_timestamp();

DROP TRIGGER IF EXISTS trigger_approval_requests_updated ON op_assignment_approval_requests;
CREATE TRIGGER trigger_approval_requests_updated
    BEFORE UPDATE ON op_assignment_approval_requests
    FOR EACH ROW EXECUTE FUNCTION update_availability_timestamp();

DROP TRIGGER IF EXISTS trigger_calendar_sync_updated ON op_calendar_sync_tokens;
CREATE TRIGGER trigger_calendar_sync_updated
    BEFORE UPDATE ON op_calendar_sync_tokens
    FOR EACH ROW EXECUTE FUNCTION update_availability_timestamp();

DROP TRIGGER IF EXISTS trigger_user_calendar_settings_updated ON op_user_calendar_settings;
CREATE TRIGGER trigger_user_calendar_settings_updated
    BEFORE UPDATE ON op_user_calendar_settings
    FOR EACH ROW EXECUTE FUNCTION update_availability_timestamp();
