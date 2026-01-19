-- Performance Optimization Indexes
-- Run this migration to add indexes for common query patterns

-- Time Entries - Most frequently queried table
CREATE INDEX IF NOT EXISTS idx_time_entries_user_date 
ON time_entries(user_id, entry_date DESC);

CREATE INDEX IF NOT EXISTS idx_time_entries_company_status 
ON time_entries(company_id, status) 
WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_time_entries_project_date 
ON time_entries(project_id, entry_date DESC) 
WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_time_entries_company_date_range 
ON time_entries(company_id, entry_date DESC) 
WHERE is_active = true;

-- Users - Lookup optimization
CREATE INDEX IF NOT EXISTS idx_users_company_email 
ON users(company_id, email) 
WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_users_company_active 
ON users(company_id, is_active);

CREATE INDEX IF NOT EXISTS idx_users_employee_code 
ON users(company_id, employee_code) 
WHERE is_active = true;

-- Projects - Filtering
CREATE INDEX IF NOT EXISTS idx_projects_company_active 
ON projects(company_id, is_active);

CREATE INDEX IF NOT EXISTS idx_projects_code 
ON projects(company_id, project_code) 
WHERE is_active = true;

-- Workplaces - Filtering
CREATE INDEX IF NOT EXISTS idx_workplaces_company_active 
ON workplaces(company_id, is_active);

CREATE INDEX IF NOT EXISTS idx_workplaces_code 
ON workplaces(company_id, workplace_code) 
WHERE is_active = true;

-- Working Hour Rules - Company lookup
CREATE INDEX IF NOT EXISTS idx_working_hours_company 
ON working_hour_rules(company_id);

-- Audit Logs - Historical queries
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity 
ON audit_logs(entity_type, entity_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_company 
ON audit_logs(company_id, created_at DESC);

-- Composite index for common report queries
CREATE INDEX IF NOT EXISTS idx_time_entries_report 
ON time_entries(company_id, user_id, entry_date DESC, status) 
WHERE is_active = true;

-- Add statistics to help query planner
ANALYZE time_entries;
ANALYZE users;
ANALYZE projects;
ANALYZE workplaces;

-- Verify indexes were created
SELECT 
    schemaname,
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;
