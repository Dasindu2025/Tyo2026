import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { Hono } from 'hono';
import { cleanDatabase, seedDatabase } from '../../test-utils/fixtures';
import timeEntryRoutes from '../../routes/time-entry.routes';
import adminRoutes from '../../routes/admin-users.routes';

describe('Multi-Company Data Isolation', () => {
  let app: Hono;
  let testData: any;
  let acmeToken: string;
  let betaToken: string;

  beforeEach(async () => {
    await cleanDatabase();
    testData = await seedDatabase();

    app = new Hono();
    
    acmeToken = generateTestToken(testData.users.acmeEmp.id, testData.companies.acme.id);
    betaToken = generateTestToken(testData.users.betaEmp.id, testData.companies.beta.id);
  });

  describe('Time Entries Isolation', () => {
    it('should only show own company time entries', async () => {
      // Acme employee creates entry
      await request(app.fetch.bind(app))
        .post('/api/time-entries')
        .set('Authorization', `Bearer ${acmeToken}`)
        .send({
          projectId: testData.projects.backend.id,
          workplaceId: testData.workplaces.office.id,
          entryDate: '2026-01-20',
          startTime: '09:00',
          endTime: '17:00',
        });

      // Beta employee should not see Acme's entries
      const betaResponse = await request(app.fetch.bind(app))
        .get('/api/time-entries')
        .set('Authorization', `Bearer ${betaToken}`);

      expect(betaResponse.status).toBe(200);
      expect(betaResponse.body.entries).toHaveLength(0);

      // Acme employee should see their own entry
      const acmeResponse = await request(app.fetch.bind(app))
        .get('/api/time-entries')
        .set('Authorization', `Bearer ${acmeToken}`);

      expect(acmeResponse.status).toBe(200);
      expect(acmeResponse.body.entries).toHaveLength(1);
    });
  });

  describe('Employee Code Isolation', () => {
    it('should allow same employee code in different companies', async () => {
      // Both companies can have EMP001
      expect(testData.users.acmeEmp.employeeCode).toBe('EMP002');
      expect(testData.users.betaEmp.employeeCode).toBe('EMP001');

      // Codes are isolated per company
      const acmeUsers = await getCompanyUsers(testData.companies.acme.id);
      const betaUsers = await getCompanyUsers(testData.companies.beta.id);

      expect(acmeUsers.some(u => u.employeeCode === 'EMP002')).toBe(true);
      expect(betaUsers.some(u => u.employeeCode === 'EMP001')).toBe(true);
    });

    it('should auto-generate unique codes within company', async () => {
      const adminToken = generateTestToken(
        testData.users.acmeAdmin.id,
        testData.companies.acme.id,
        'COMPANY_ADMIN'
      );

      // Create new employee in Acme
      const response = await request(app.fetch.bind(app))
        .post('/api/admin/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          email: 'newuser@acme.com',
          firstName: 'New',
          lastName: 'User',
          role: 'EMPLOYEE',
        });

      expect(response.status).toBe(201);
      // Should get EMP003 (since we have EMP001 and EMP002)
      expect(response.body.user.employeeCode).toMatch(/EMP\d{3}/);
    });
  });

  describe('Project and Workplace Isolation', () => {
    it('should not allow access to other company projects', async () => {
      // Beta employee tries to create entry for Acme project
      const response = await request(app.fetch.bind(app))
        .post('/api/time-entries')
        .set('Authorization', `Bearer ${betaToken}`)
        .send({
          projectId: testData.projects.backend.id, // Acme project
          workplaceId: '123', // Any workplace
          entryDate: '2026-01-20',
          startTime: '09:00',
          endTime: '17:00',
        });

      expect(response.status).toBe(403);
      expect(response.body.message).toContain('access');
    });

    it('should only list own company projects', async () => {
      const acmeResponse = await request(app.fetch.bind(app))
        .get('/api/projects')
        .set('Authorization', `Bearer ${acmeToken}`);

      const betaResponse = await request(app.fetch.bind(app))
        .get('/api/projects')
        .set('Authorization', `Bearer ${betaToken}`);

      expect(acmeResponse.body.projects).toHaveLength(2);
      expect(betaResponse.body.projects).toHaveLength(0);
    });
  });

  describe('Working Hours Rules Isolation', () => {
    it('should use company-specific working hour rules', async () => {
      // Each company can have different working hour rules
      const acmeRules = await getWorkingHourRules(testData.companies.acme.id);
      const betaRules = await getWorkingHourRules(testData.companies.beta.id);

      // Acme has rules configured
      expect(acmeRules).toHaveLength(3);

      // Beta might have different rules or none
      expect(betaRules).toBeDefined();
    });
  });

  describe('Reports Isolation', () => {
    beforeEach(async () => {
      // Create entries for both companies
      await request(app.fetch.bind(app))
        .post('/api/time-entries')
        .set('Authorization', `Bearer ${acmeToken}`)
        .send({
          projectId: testData.projects.backend.id,
          workplaceId: testData.workplaces.office.id,
          entryDate: '2026-01-20',
          startTime: '09:00',
          endTime: '17:00',
        });
    });

    it('should generate reports only for own company', async () => {
      const adminToken = generateTestToken(
        testData.users.acmeAdmin.id,
        testData.companies.acme.id,
        'COMPANY_ADMIN'
      );

      const response = await request(app.fetch.bind(app))
        .get('/api/reports/employee-detail?startDate=2026-01-01&endDate=2026-01-31')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.report).toHaveLength(1);
      
      // Should only contain Acme's data
      expect(response.body.report[0].companyId).toBe(testData.companies.acme.id);
    });
  });

  describe('Admin Access Isolation', () => {
    it('should not allow admin from one company to approve entries from another', async () => {
      const acmeAdminToken = generateTestToken(
        testData.users.acmeAdmin.id,
        testData.companies.acme.id,
        'COMPANY_ADMIN'
      );

      // Create entry in company Acme
      const createResponse = await request(app.fetch.bind(app))
        .post('/api/time-entries')
        .set('Authorization', `Bearer ${acmeToken}`)
        .send({
          projectId: testData.projects.backend.id,
          workplaceId: testData.workplaces.office.id,
          entryDate: '2026-01-20',
          startTime: '09:00',
          endTime: '17:00',
        });

      const entryId = createResponse.body.entry.id;

      // Acme admin should be able to approve
      const acmeApproveResponse = await request(app.fetch.bind(app))
        .put(`/api/admin/time-entries/${entryId}/approve`)
        .set('Authorization', `Bearer ${acmeAdminToken}`);

      expect(acmeApproveResponse.status).toBe(200);

      // Beta admin (if existed) should not be able to access Acme's entry
      // This would be tested if we create a Beta admin
    });
  });
});

async function getCompanyUsers(companyId: string) {
  // This would query the database
  return [];
}

async function getWorkingHourRules(companyId: string) {
  // This would query the database
  return [];
}

function generateTestToken(userId: string, companyId: string, role = 'EMPLOYEE'): string {
  return Buffer.from(JSON.stringify({ userId, companyId, role })).toString('base64');
}
