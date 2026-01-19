import { getTestDB } from './test-db';

/**
 * Test fixture data
 */
export const fixtures = {
  companies: {
    acme: {
      name: 'Acme Corporation',
      code: 'ACME',
    },
    beta: {
      name: 'Beta Limited',
      code: 'BETA',
    },
  },
  
  users: {
    acmeAdmin: {
      email: 'admin@acme.com',
      password: 'password123',
      firstName: 'Admin',
      lastName: 'User',
      role: 'COMPANY_ADMIN',
    },
    acmeEmployee: {
      email: 'john@acme.com',
      password: 'password123',
      firstName: 'John',
      lastName: 'Doe',
      role: 'EMPLOYEE',
    },
    betaEmployee: {
      email: 'jane@beta.com',
      password: 'password123',
      firstName: 'Jane',
      lastName: 'Smith',
      role: 'EMPLOYEE',
    },
  },

  projects: {
    backend: {
      name: 'Backend API Development',
      description: 'Core API services',
    },
    frontend: {
      name: 'Frontend Application',
      description: 'User interface',
    },
  },

  workplaces: {
    office: {
      name: 'Main Office',
      address: '123 Main St, City, Country',
    },
    remote: {
      name: 'Remote Work',
      address: null,
    },
  },

  workingHours: [
    {
      hourType: 'DAY',
      startTime: '06:00:00',
      endTime: '18:00:00',
      multiplier: 1.0,
    },
    {
      hourType: 'EVENING',
      startTime: '18:00:00',
      endTime: '22:00:00',
      multiplier: 1.15,
    },
    {
      hourType: 'NIGHT',
      startTime: '22:00:00',
      endTime: '06:00:00',
      multiplier: 1.5,
    },
  ],
};

/**
 * Seed database with test fixtures
 */
export async function seedDatabase() {
  const sql = getTestDB();

  // Create companies
  const [acmeCo] = await sql`
    INSERT INTO companies (name, code)
    VALUES (${fixtures.companies.acme.name}, ${fixtures.companies.acme.code})
    RETURNING *
  `;

  const [betaCo] = await sql`
    INSERT INTO companies (name, code)
    VALUES (${fixtures.companies.beta.name}, ${fixtures.companies.beta.code})
    RETURNING *
  `;

  // Create users
  const [acmeAdmin] = await sql`
    INSERT INTO users (
      company_id, employee_code, email, password_hash,
      first_name, last_name, role, is_active
    )
    VALUES (
      ${acmeCo.id}, 'EMP001', ${fixtures.users.acmeAdmin.email},
      ${'$2a$10$hashed_password'},
      ${fixtures.users.acmeAdmin.firstName},
      ${fixtures.users.acmeAdmin.lastName},
      ${fixtures.users.acmeAdmin.role},
      true
    )
    RETURNING *
  `;

  const [acmeEmp] = await sql`
    INSERT INTO users (
      company_id, employee_code, email, password_hash,
      first_name, last_name, role, is_active
    )
    VALUES (
      ${acmeCo.id}, 'EMP002', ${fixtures.users.acmeEmployee.email},
      ${'$2a$10$hashed_password'},
      ${fixtures.users.acmeEmployee.firstName},
      ${fixtures.users.acmeEmployee.lastName},
      ${fixtures.users.acmeEmployee.role},
      true
    )
    RETURNING *
  `;

  const [betaEmp] = await sql`
    INSERT INTO users (
      company_id, employee_code, email, password_hash,
      first_name, last_name, role, is_active
    )
    VALUES (
      ${betaCo.id}, 'EMP001', ${fixtures.users.betaEmployee.email},
      ${'$2a$10$hashed_password'},
      ${fixtures.users.betaEmployee.firstName},
      ${fixtures.users.betaEmployee.lastName},
      ${fixtures.users.betaEmployee.role},
      true
    )
    RETURNING *
  `;

  // Create projects
  const [backendProj] = await sql`
    INSERT INTO projects (company_id, project_code, name, description, is_active)
    VALUES (
      ${acmeCo.id}, 'PRO001',
      ${fixtures.projects.backend.name},
      ${fixtures.projects.backend.description},
      true
    )
    RETURNING *
  `;

  const [frontendProj] = await sql`
    INSERT INTO projects (company_id, project_code, name, description, is_active)
    VALUES (
      ${acmeCo.id}, 'PRO002',
      ${fixtures.projects.frontend.name},
      ${fixtures.projects.frontend.description},
      true
    )
    RETURNING *
  `;

  // Create workplaces
  const [office] = await sql`
    INSERT INTO workplaces (company_id, workplace_code, name, address, is_active)
    VALUES (
      ${acmeCo.id}, 'LOC001',
      ${fixtures.workplaces.office.name},
      ${fixtures.workplaces.office.address},
      true
    )
    RETURNING *
  `;

  const [remote] = await sql`
    INSERT INTO workplaces (company_id, workplace_code, name, address, is_active)
    VALUES (
      ${acmeCo.id}, 'LOC002',
      ${fixtures.workplaces.remote.name},
      ${fixtures.workplaces.remote.address},
      true
    )
    RETURNING *
  `;

  // Create working hour rules
  for (const rule of fixtures.workingHours) {
    await sql`
      INSERT INTO working_hour_rules (
        company_id, hour_type, start_time, end_time, multiplier
      )
      VALUES (
        ${acmeCo.id},
        ${rule.hourType},
        ${rule.startTime},
        ${rule.endTime},
        ${rule.multiplier}
      )
    `;
  }

  return {
    companies: { acme: acmeCo, beta: betaCo },
    users: { acmeAdmin, acmeEmp, betaEmp },
    projects: { backend: backendProj, frontend: frontendProj },
    workplaces: { office, remote },
  };
}
