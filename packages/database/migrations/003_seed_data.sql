-- Migration: 003_seed_data.sql
-- Description: Seed database with demo data for testing
-- Created: 2026-01-19

-- =======================
-- 1. COMPANIES
-- =======================
INSERT INTO companies (id, name, domain, is_active) VALUES
    ('11111111-1111-1111-1111-111111111111', 'TechCorp Solutions', 'techcorp', true),
    ('22222222-2222-2222-2222-222222222222', 'BuildCo Construction', 'buildco', true);

-- =======================
-- 2. USERS (Super Admin + Company Admins + Employees)
-- =======================

-- Super Admin (can access all companies)
INSERT INTO users (id, company_id, email, password_hash, first_name, last_name, role, is_active) VALUES
    ('00000000-0000-0000-0000-000000000000', 
     '11111111-1111-1111-1111-111111111111', 
     'admin@system.com', 
     '$argon2id$v=19$m=65536,t=3,p=4$XXXXXXXXXXXXXXXXXXXX$YYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYY', -- password: admin123
     'System', 
     'Administrator', 
     'SUPER_ADMIN', 
     true);

-- TechCorp Users
INSERT INTO users (id, company_id, email, password_hash, first_name, last_name, role, is_active) VALUES
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 
     '11111111-1111-1111-1111-111111111111',
     'admin@techcorp.com',
     '$argon2id$v=19$m=65536,t=3,p=4$XXXXXXXXXXXXXXXXXXXX$YYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYY', -- password: admin123
     'John',
     'Smith',
     'COMPANY_ADMIN',
     true),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaab',
     '11111111-1111-1111-1111-111111111111',
     'sarah.johnson@techcorp.com',
     '$argon2id$v=19$m=65536,t=3,p=4$XXXXXXXXXXXXXXXXXXXX$YYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYY', -- password: password123
     'Sarah',
     'Johnson',
     'EMPLOYEE',
     true),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaac',
     '11111111-1111-1111-1111-111111111111',
     'mike.davis@techcorp.com',
     '$argon2id$v=19$m=65536,t=3,p=4$XXXXXXXXXXXXXXXXXXXX$YYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYY', -- password: password123
     'Mike',
     'Davis',
     'EMPLOYEE',
     true),
    ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaad',
     '11111111-1111-1111-1111-111111111111',
     'emily.wilson@techcorp.com',
     '$argon2id$v=19$m=65536,t=3,p=4$XXXXXXXXXXXXXXXXXXXX$YYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYY', -- password: password123
     'Emily',
     'Wilson',
     'EMPLOYEE',
     true);

-- BuildCo Users
INSERT INTO users (id, company_id, email, password_hash, first_name, last_name, role, is_active) VALUES
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
     '22222222-2222-2222-2222-222222222222',
     'admin@buildco.com',
     '$argon2id$v=19$m=65536,t=3,p=4$XXXXXXXXXXXXXXXXXXXX$YYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYY', -- password: admin123
     'Robert',
     'Taylor',
     'COMPANY_ADMIN',
     true),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
     '22222222-2222-2222-2222-222222222222',
     'james.brown@buildco.com',
     '$argon2id$v=19$m=65536,t=3,p=4$XXXXXXXXXXXXXXXXXXXX$YYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYY', -- password: password123
     'James',
     'Brown',
     'EMPLOYEE',
     true),
    ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
     '22222222-2222-2222-2222-222222222222',
     'lisa.martinez@buildco.com',
     '$argon2id$v=19$m=65536,t=3,p=4$XXXXXXXXXXXXXXXXXXXX$YYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYY', -- password: password123
     'Lisa',
     'Martinez',
     'EMPLOYEE',
     true);

-- Verify auto-generated employee codes
-- Expected: EMP001, EMP002, EMP003, EMP004 for TechCorp and EMP001, EMP002, EMP003 for BuildCo

-- =======================
-- 3. PROJECTS
-- =======================

-- TechCorp Projects
INSERT INTO projects (id, company_id, name, description, is_active) VALUES
    ('cccccccc-cccc-cccc-cccc-cccccccccccc',
     '11111111-1111-1111-1111-111111111111',
     'Mobile App Development',
     'iOS and Android app for customer portal',
     true),
    ('cccccccc-cccc-cccc-cccc-ccccccccccc1',
     '11111111-1111-1111-1111-111111111111',
     'Website Redesign',
     'Complete overhaul of company website',
     true),
    ('cccccccc-cccc-cccc-cccc-ccccccccccc2',
     '11111111-1111-1111-1111-111111111111',
     'Internal Tools',
     'Development of internal management tools',
     true);

-- BuildCo Projects
INSERT INTO projects (id, company_id, name, description, is_active) VALUES
    ('dddddddd-dddd-dddd-dddd-dddddddddddd',
     '22222222-2222-2222-2222-222222222222',
     'City Center Construction',
     'Downtown office building project',
     true),
    ('dddddddd-dddd-dddd-dddd-ddddddddddd1',
     '22222222-2222-2222-2222-222222222222',
     'Bridge Renovation',
     'Highway bridge repair and upgrade',
     true);

-- Expected project codes: PRO001, PRO002, PRO003 for TechCorp and PRO001, PRO002 for BuildCo

-- =======================
-- 4. WORKPLACES
-- =======================

-- TechCorp Workplaces
INSERT INTO workplaces (id, company_id, name, address, is_active) VALUES
    ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
     '11111111-1111-1111-1111-111111111111',
     'Main Office',
     '123 Tech Street, Silicon Valley, CA 94025',
     true),
    ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1',
     '11111111-1111-1111-1111-111111111111',
     'Remote Work',
     'Various locations - Work from home',
     true),
    ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee2',
     '11111111-1111-1111-1111-111111111111',
     'Client Site A',
     '456 Business Ave, San Francisco, CA 94102',
     true);

-- BuildCo Workplaces
INSERT INTO workplaces (id, company_id, name, address, is_active) VALUES
    ('ffffffff-ffff-ffff-ffff-ffffffffffff',
     '22222222-2222-2222-2222-222222222222',
     'Head Office',
     '789 Construction Blvd, Los Angeles, CA 90012',
     true),
    ('ffffffff-ffff-ffff-ffff-fffffffffff1',
     '22222222-2222-2222-2222-222222222222',
     'City Center Site',
     'Downtown LA Construction Zone',
     true),
    ('ffffffff-ffff-ffff-ffff-fffffffffff2',
     '22222222-2222-2222-2222-222222222222',
     'Bridge Site',
     'Highway 101 Bridge Location',
     true);

-- Expected workplace codes: LOC001, LOC002, LOC003 for both companies

-- =======================
-- 5. WORKING HOUR RULES
-- =======================

-- TechCorp Rules (Standard tech company hours)
INSERT INTO working_hour_rules (company_id, hour_type, start_time, end_time, multiplier) VALUES
    ('11111111-1111-1111-1111-111111111111', 'DAY', '06:00:00', '18:00:00', 1.00),
    ('11111111-1111-1111-1111-111111111111', 'EVENING', '18:00:00', '22:00:00', 1.25),
    ('11111111-1111-1111-1111-111111111111', 'NIGHT', '22:00:00', '06:00:00', 1.50);

-- BuildCo Rules (Construction industry hours)
INSERT INTO working_hour_rules (company_id, hour_type, start_time, end_time, multiplier) VALUES
    ('22222222-2222-2222-2222-222222222222', 'DAY', '07:00:00', '17:00:00', 1.00),
    ('22222222-2222-2222-2222-222222222222', 'EVENING', '17:00:00', '20:00:00', 1.50),
    ('22222222-2222-2222-2222-222222222222', 'NIGHT', '20:00:00', '07:00:00', 2.00);

-- =======================
-- 6. TIME ENTRIES
-- =======================

-- TechCorp Time Entries (Sarah Johnson - EMP002)
INSERT INTO time_entries (
    company_id, employee_id, project_id, workplace_id,
    entry_date, start_time, end_time, duration_minutes, status, is_locked
) VALUES
    -- Regular day shift
    ('11111111-1111-1111-1111-111111111111',
     'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaab',
     'cccccccc-cccc-cccc-cccc-cccccccccccc',
     'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
     '2026-01-15', '09:00:00', '17:30:00', 510, 'APPROVED', true),
    
    -- Evening work
    ('11111111-1111-1111-1111-111111111111',
     'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaab',
     'cccccccc-cccc-cccc-cccc-cccccccccccc',
     'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1',
     '2026-01-16', '14:00:00', '20:00:00', 360, 'APPROVED', false),
    
    -- Pending approval
    ('11111111-1111-1111-1111-111111111111',
     'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaab',
     'cccccccc-cccc-cccc-cccc-ccccccccccc1',
     'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeee1',
     '2026-01-18', '10:00:00', '15:00:00', 300, 'PENDING', false);

-- TechCorp Time Entries (Mike Davis - EMP003) - Midnight crossing split example
INSERT INTO time_entries (
    company_id, employee_id, project_id, workplace_id,
    entry_date, start_time, end_time, duration_minutes, status, is_split_entry
) VALUES
    -- Split entry part 1 (before midnight)
    ('11111111-1111-1111-1111-111111111111',
     'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaac',
     'cccccccc-cccc-cccc-cccc-ccccccccccc2',
     'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
     '2026-01-17', '22:00:00', '23:59:59', 120, 'PENDING', true),
    
    -- Split entry part 2 (after midnight)
    ('11111111-1111-1111-1111-111111111111',
     'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaac',
     'cccccccc-cccc-cccc-cccc-ccccccccccc2',
     'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
     '2026-01-18', '00:00:00', '02:00:00', 120, 'PENDING', true);

-- BuildCo Time Entries (James Brown - EMP001)
INSERT INTO time_entries (
    company_id, employee_id, project_id, workplace_id,
    entry_date, start_time, end_time, duration_minutes, status, notes
) VALUES
    -- Construction site work
    ('22222222-2222-2222-2222-222222222222',
     'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
     'dddddddd-dddd-dddd-dddd-dddddddddddd',
     'ffffffff-ffff-ffff-ffff-fffffffffff1',
     '2026-01-15', '07:00:00', '15:00:00', 480, 'APPROVED', 'City Center foundation work'),
    
    -- Overtime evening
    ('22222222-2222-2222-2222-222222222222',
     'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
     'dddddddd-dddd-dddd-dddd-dddddddddddd',
     'ffffffff-ffff-ffff-ffff-fffffffffff1',
     '2026-01-16', '07:00:00', '19:00:00', 720, 'PENDING', 'Extended shift for deadline'),
    
    -- Weekend work
    ('22222222-2222-2222-2222-222222222222',
     'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
     'dddddddd-dddd-dddd-dddd-ddddddddddd1',
     'ffffffff-ffff-ffff-ffff-fffffffffff2',
     '2026-01-18', '08:00:00', '16:00:00', 480, 'PENDING', 'Bridge inspection and repair');

-- BuildCo Time Entries (Lisa Martinez - EMP002)
INSERT INTO time_entries (
    company_id, employee_id, project_id, workplace_id,
    entry_date, start_time, end_time, duration_minutes, status
) VALUES
    -- Office work
    ('22222222-2222-2222-2222-222222222222',
     'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
     'dddddddd-dddd-dddd-dddd-dddddddddddd',
     'ffffffff-ffff-ffff-ffff-ffffffffffff',
     '2026-01-15', '08:00:00', '17:00:00', 540, 'APPROVED');

-- =======================
-- VERIFICATION QUERIES
-- =======================

-- Verify auto-generated codes
-- SELECT company_id, employee_code, first_name, last_name FROM users ORDER BY company_id, employee_code;
-- SELECT company_id, project_code, name FROM projects ORDER BY company_id, project_code;
-- SELECT company_id, workplace_code, name FROM workplaces ORDER BY company_id, workplace_code;

-- Check time entries by company
-- SELECT * FROM v_employee_dashboard WHERE company_id = '11111111-1111-1111-1111-111111111111';

-- Check pending approvals
-- SELECT * FROM v_pending_approvals;
