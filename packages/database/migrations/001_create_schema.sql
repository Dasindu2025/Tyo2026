-- Migration: 001_create_schema.sql
-- Description: Initial schema for Worktime Management System
-- Created: 2026-01-19

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =======================
-- 1. COMPANIES TABLE
-- =======================
CREATE TABLE companies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(100) UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes for companies
CREATE INDEX idx_companies_domain ON companies(domain);
CREATE INDEX idx_companies_active ON companies(is_active) WHERE is_active = true;

COMMENT ON TABLE companies IS 'Root tenant table for multi-company isolation';
COMMENT ON COLUMN companies.domain IS 'Unique subdomain or identifier for company';

-- =======================
-- 2. USERS TABLE
-- =======================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    employee_code VARCHAR(20) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('SUPER_ADMIN', 'COMPANY_ADMIN', 'EMPLOYEE')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    
    -- Unique constraints per company
    CONSTRAINT uq_users_company_employee_code UNIQUE (company_id, employee_code),
    CONSTRAINT uq_users_company_email UNIQUE (company_id, email)
);

-- Indexes for users
CREATE INDEX idx_users_company_id ON users(company_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_employee_code ON users(employee_code);
CREATE INDEX idx_users_active ON users(is_active) WHERE is_active = true;

COMMENT ON TABLE users IS 'Employee accounts with auto-generated employee codes';
COMMENT ON COLUMN users.employee_code IS 'Auto-generated code: EMP001, EMP002, etc.';

-- =======================
-- 3. PROJECTS TABLE
-- =======================
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    project_code VARCHAR(20) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    
    -- Unique constraints per company
    CONSTRAINT uq_projects_company_code UNIQUE (company_id, project_code),
    CONSTRAINT uq_projects_company_name UNIQUE (company_id, name)
);

-- Indexes for projects
CREATE INDEX idx_projects_company_id ON projects(company_id);
CREATE INDEX idx_projects_active ON projects(is_active) WHERE is_active = true;

COMMENT ON TABLE projects IS 'Projects with auto-generated project codes';
COMMENT ON COLUMN projects.project_code IS 'Auto-generated code: PRO001, PRO002, etc.';

-- =======================
-- 4. WORKPLACES TABLE
-- =======================
CREATE TABLE workplaces (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    workplace_code VARCHAR(20) NOT NULL,
    name VARCHAR(255) NOT NULL,
    address TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    
    -- Unique constraints per company
    CONSTRAINT uq_workplaces_company_code UNIQUE (company_id, workplace_code),
    CONSTRAINT uq_workplaces_company_name UNIQUE (company_id, name)
);

-- Indexes for workplaces
CREATE INDEX idx_workplaces_company_id ON workplaces(company_id);
CREATE INDEX idx_workplaces_active ON workplaces(is_active) WHERE is_active = true;

COMMENT ON TABLE workplaces IS 'Work locations with auto-generated workplace codes';
COMMENT ON COLUMN workplaces.workplace_code IS 'Auto-generated code: LOC001, LOC002, etc.';

-- =======================
-- 5. TIME_ENTRIES TABLE
-- =======================
CREATE TABLE time_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE RESTRICT,
    workplace_id UUID NOT NULL REFERENCES workplaces(id) ON DELETE RESTRICT,
    entry_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    is_locked BOOLEAN NOT NULL DEFAULT false,
    is_split_entry BOOLEAN NOT NULL DEFAULT false,
    original_entry_id UUID REFERENCES time_entries(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes for time_entries
CREATE INDEX idx_time_entries_company_id ON time_entries(company_id);
CREATE INDEX idx_time_entries_employee_id ON time_entries(employee_id);
CREATE INDEX idx_time_entries_project_id ON time_entries(project_id);
CREATE INDEX idx_time_entries_workplace_id ON time_entries(workplace_id);
CREATE INDEX idx_time_entries_entry_date ON time_entries(entry_date);
CREATE INDEX idx_time_entries_status ON time_entries(status);
CREATE INDEX idx_time_entries_employee_date ON time_entries(employee_id, entry_date DESC);

COMMENT ON TABLE time_entries IS 'Time tracking entries with midnight-split support';
COMMENT ON COLUMN time_entries.is_split_entry IS 'True if entry was auto-split from midnight crossing';
COMMENT ON COLUMN time_entries.original_entry_id IS 'References original entry if this is a split';

-- =======================
-- 6. WORKING_HOUR_RULES TABLE
-- =======================
CREATE TABLE working_hour_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    hour_type VARCHAR(20) NOT NULL CHECK (hour_type IN ('DAY', 'EVENING', 'NIGHT')),
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    multiplier DECIMAL(3,2) NOT NULL DEFAULT 1.00 CHECK (multiplier >= 1.00),
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
    
    -- Prevent duplicate rules
    CONSTRAINT uq_working_hour_rules UNIQUE (company_id, hour_type, start_time, end_time)
);

-- Indexes for working_hour_rules
CREATE INDEX idx_working_hour_rules_company_id ON working_hour_rules(company_id);

COMMENT ON TABLE working_hour_rules IS 'Defines day/evening/night hour types and pay multipliers';

-- =======================
-- 7. AUDIT_LOGS TABLE
-- =======================
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    action VARCHAR(20) NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'DELETE')),
    old_values JSONB,
    new_values JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Indexes for audit_logs
CREATE INDEX idx_audit_logs_company_id ON audit_logs(company_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);

COMMENT ON TABLE audit_logs IS 'Complete audit trail for compliance and change tracking';
COMMENT ON COLUMN audit_logs.old_values IS 'JSON snapshot of record before change';
COMMENT ON COLUMN audit_logs.new_values IS 'JSON snapshot of record after change';

-- =======================
-- UPDATED_AT TRIGGERS
-- =======================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables with updated_at
CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_workplaces_updated_at BEFORE UPDATE ON workplaces
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_time_entries_updated_at BEFORE UPDATE ON time_entries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_working_hour_rules_updated_at BEFORE UPDATE ON working_hour_rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
