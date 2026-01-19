-- Migration: 002_helper_functions.sql
-- Description: Auto-code generation and helper functions
-- Created: 2026-01-19

-- =======================
-- AUTO-CODE GENERATION FUNCTIONS
-- =======================

-- Generate employee code (EMP001, EMP002, etc.)
CREATE OR REPLACE FUNCTION generate_employee_code(p_company_id UUID)
RETURNS VARCHAR(20) AS $$
DECLARE
    next_num INTEGER;
BEGIN
    -- Get the next sequential number for this company
    SELECT COALESCE(MAX(CAST(SUBSTRING(employee_code FROM 4) AS INTEGER)), 0) + 1
    INTO next_num
    FROM users
    WHERE company_id = p_company_id;
    
    -- Return formatted code: EMP001, EMP002, ...
    RETURN 'EMP' || LPAD(next_num::TEXT, 3, '0');
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION generate_employee_code IS 'Generates next employee code (EMP001, EMP002...) for a company';

-- Generate project code (PRO001, PRO002, etc.)
CREATE OR REPLACE FUNCTION generate_project_code(p_company_id UUID)
RETURNS VARCHAR(20) AS $$
DECLARE
    next_num INTEGER;
BEGIN
    SELECT COALESCE(MAX(CAST(SUBSTRING(project_code FROM 4) AS INTEGER)), 0) + 1
    INTO next_num
    FROM projects
    WHERE company_id = p_company_id;
    
    RETURN 'PRO' || LPAD(next_num::TEXT, 3, '0');
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION generate_project_code IS 'Generates next project code (PRO001, PRO002...) for a company';

-- Generate workplace code (LOC001, LOC002, etc.)
CREATE OR REPLACE FUNCTION generate_workplace_code(p_company_id UUID)
RETURNS VARCHAR(20) AS $$
DECLARE
    next_num INTEGER;
BEGIN
    SELECT COALESCE(MAX(CAST(SUBSTRING(workplace_code FROM 4) AS INTEGER)), 0) + 1
    INTO next_num
    FROM workplaces
    WHERE company_id = p_company_id;
    
    RETURN 'LOC' || LPAD(next_num::TEXT, 3, '0');
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION generate_workplace_code IS 'Generates next workplace code (LOC001, LOC002...) for a company';

-- =======================
-- AUTO-CODE TRIGGERS
-- =======================

-- Trigger to auto-generate employee_code if not provided
CREATE OR REPLACE FUNCTION trigger_generate_employee_code()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.employee_code IS NULL OR NEW.employee_code = '' THEN
        NEW.employee_code := generate_employee_code(NEW.company_id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auto_generate_employee_code
    BEFORE INSERT ON users
    FOR EACH ROW
    EXECUTE FUNCTION trigger_generate_employee_code();

-- Trigger to auto-generate project_code if not provided
CREATE OR REPLACE FUNCTION trigger_generate_project_code()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.project_code IS NULL OR NEW.project_code = '' THEN
        NEW.project_code := generate_project_code(NEW.company_id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auto_generate_project_code
    BEFORE INSERT ON projects
    FOR EACH ROW
    EXECUTE FUNCTION trigger_generate_project_code();

-- Trigger to auto-generate workplace_code if not provided
CREATE OR REPLACE FUNCTION trigger_generate_workplace_code()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.workplace_code IS NULL OR NEW.workplace_code = '' THEN
        NEW.workplace_code := generate_workplace_code(NEW.company_id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auto_generate_workplace_code
    BEFORE INSERT ON workplaces
    FOR EACH ROW
    EXECUTE FUNCTION trigger_generate_workplace_code();

-- =======================
-- MIDNIGHT-SPLIT HELPER FUNCTION
-- =======================

-- Function to calculate duration in minutes between two times
CREATE OR REPLACE FUNCTION calculate_duration_minutes(
    p_start_time TIME,
    p_end_time TIME,
    p_crosses_midnight BOOLEAN DEFAULT false
)
RETURNS INTEGER AS $$
DECLARE
    duration_minutes INTEGER;
BEGIN
    IF p_crosses_midnight THEN
        -- Calculate: (midnight - start) + (end - midnight)
        duration_minutes := 
            EXTRACT(EPOCH FROM ('23:59:59'::TIME - p_start_time)) / 60 +
            EXTRACT(EPOCH FROM (p_end_time - '00:00:00'::TIME)) / 60;
    ELSE
        -- Normal calculation
        duration_minutes := EXTRACT(EPOCH FROM (p_end_time - p_start_time)) / 60;
    END IF;
    
    RETURN CEIL(duration_minutes);
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION calculate_duration_minutes IS 'Calculates duration in minutes, handling midnight crossing';

-- =======================
-- AUDIT LOG TRIGGERS
-- =======================

-- Generic function to log changes to audit_logs
CREATE OR REPLACE FUNCTION audit_log_changes()
RETURNS TRIGGER AS $$
DECLARE
    v_company_id UUID;
    v_user_id UUID;
    v_old_values JSONB;
    v_new_values JSONB;
BEGIN
    -- Extract company_id from the record (assumes all tables have company_id)
    IF TG_OP = 'DELETE' THEN
        v_company_id := OLD.company_id;
    ELSE
        v_company_id := NEW.company_id;
    END IF;
    
    -- Get current user from session (set via SET LOCAL in application)
    v_user_id := NULLIF(current_setting('app.current_user_id', true), '')::UUID;
    
    -- Prepare old and new values as JSON
    IF TG_OP = 'DELETE' THEN
        v_old_values := to_jsonb(OLD);
        v_new_values := NULL;
    ELSIF TG_OP = 'INSERT' THEN
        v_old_values := NULL;
        v_new_values := to_jsonb(NEW);
    ELSE -- UPDATE
        v_old_values := to_jsonb(OLD);
        v_new_values := to_jsonb(NEW);
    END IF;
    
    -- Insert audit log
    INSERT INTO audit_logs (
        company_id,
        user_id,
        entity_type,
        entity_id,
        action,
        old_values,
        new_values
    ) VALUES (
        v_company_id,
        v_user_id,
        TG_TABLE_NAME,
        CASE 
            WHEN TG_OP = 'DELETE' THEN OLD.id
            ELSE NEW.id
        END,
        TG_OP,
        v_old_values,
        v_new_values
    );
    
    -- Return appropriate record
    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    ELSE
        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION audit_log_changes IS 'Automatically logs all changes to audit_logs table';

-- Apply audit triggers to key tables
CREATE TRIGGER audit_users_changes
    AFTER INSERT OR UPDATE OR DELETE ON users
    FOR EACH ROW EXECUTE FUNCTION audit_log_changes();

CREATE TRIGGER audit_projects_changes
    AFTER INSERT OR UPDATE OR DELETE ON projects
    FOR EACH ROW EXECUTE FUNCTION audit_log_changes();

CREATE TRIGGER audit_workplaces_changes
    AFTER INSERT OR UPDATE OR DELETE ON workplaces
    FOR EACH ROW EXECUTE FUNCTION audit_log_changes();

CREATE TRIGGER audit_time_entries_changes
    AFTER INSERT OR UPDATE OR DELETE ON time_entries
    FOR EACH ROW EXECUTE FUNCTION audit_log_changes();

CREATE TRIGGER audit_working_hour_rules_changes
    AFTER INSERT OR UPDATE OR DELETE ON working_hour_rules
    FOR EACH ROW EXECUTE FUNCTION audit_log_changes();

-- =======================
-- UTILITY VIEWS
-- =======================

-- View for employee dashboard (join common data)
CREATE OR REPLACE VIEW v_employee_dashboard AS
SELECT 
    te.id,
    te.company_id,
    te.employee_id,
    u.employee_code,
    u.first_name || ' ' || u.last_name AS employee_name,
    te.entry_date,
    te.start_time,
    te.end_time,
    te.duration_minutes,
    p.project_code,
    p.name AS project_name,
    w.workplace_code,
    w.name AS workplace_name,
    te.status,
    te.is_locked,
    te.is_split_entry,
    te.notes,
    te.created_at
FROM time_entries te
JOIN users u ON te.employee_id = u.id
JOIN projects p ON te.project_id = p.id
JOIN workplaces w ON te.workplace_id = w.id;

COMMENT ON VIEW v_employee_dashboard IS 'Denormalized view for employee dashboard queries';

-- View for admin approval queue
CREATE OR REPLACE VIEW v_pending_approvals AS
SELECT 
    te.id,
    te.company_id,
    u.employee_code,
    u.first_name || ' ' || u.last_name AS employee_name,
    te.entry_date,
    te.start_time,
    te.end_time,
    te.duration_minutes,
    ROUND(te.duration_minutes / 60.0, 2) AS duration_hours,
    p.project_code,
    p.name AS project_name,
    w.workplace_code,
    w.name AS workplace_name,
    te.status,
    te.created_at,
    te.updated_at
FROM time_entries te
JOIN users u ON te.employee_id = u.id
JOIN projects p ON te.project_id = p.id
JOIN workplaces w ON te.workplace_id = w.id
WHERE te.status = 'PENDING'
ORDER BY te.created_at ASC;

COMMENT ON VIEW v_pending_approvals IS 'View for admin approval queue with pending entries';
