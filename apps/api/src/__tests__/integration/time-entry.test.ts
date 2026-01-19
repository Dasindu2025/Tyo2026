import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import { Hono } from 'hono';
import { cleanDatabase, seedDatabase } from '../../test-utils/fixtures';
import timeEntryRoutes from '../../routes/time-entry.routes';

describe('Time Entry Integration Tests', () => {
  let app: Hono;
  let testData: any;
  let authToken: string;

  beforeEach(async () => {
    await cleanDatabase();
    testData = await seedDatabase();

    // Create app instance
    app = new Hono();
    app.route('/api/time-entries', timeEntryRoutes);

    // Get auth token for employee
    authToken = generateTestToken(testData.users.acmeEmp.id, testData.companies.acme.id);
  });

  afterEach(async () => {
    await cleanDatabase();
  });

  describe('POST /api/time-entries', () => {
    it('should create a normal time entry', async () => {
      const response = await request(app.fetch.bind(app))
        .post('/api/time-entries')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          projectId: testData.projects.backend.id,
          workplaceId: testData.workplaces.office.id,
          entryDate: '2026-01-20',
          startTime: '09:00',
          endTime: '17:00',
          notes: 'Backend development',
        });

      expect(response.status).toBe(201);
      expect(response.body.entry).toBeDefined();
      expect(response.body.entry.status).toBe('PENDING');
      expect(response.body.entry.durationMinutes).toBe(480);
    });

    it('should auto-split entry crossing midnight', async () => {
      const response = await request(app.fetch.bind(app))
        .post('/api/time-entries')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          projectId: testData.projects.backend.id,
          workplaceId: testData.workplaces.office.id,
          entryDate: '2026-01-20',
          startTime: '22:00',
          endTime: '02:00',
          notes: 'Night shift',
        });

      expect(response.status).toBe(201);
      
      // Should create 2 entries
      const entriesResponse = await request(app.fetch.bind(app))
        .get('/api/time-entries?startDate=2026-01-20&endDate=2026-01-21')
        .set('Authorization', `Bearer ${authToken}`);

      expect(entriesResponse.body.entries).toHaveLength(2);
      expect(entriesResponse.body.entries[0].isSplitEntry).toBe(true);
      expect(entriesResponse.body.entries[1].isSplitEntry).toBe(true);
    });

    it('should reject overlapping time entries', async () => {
      // Create first entry
      await request(app.fetch.bind(app))
        .post('/api/time-entries')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          projectId: testData.projects.backend.id,
          workplaceId: testData.workplaces.office.id,
          entryDate: '2026-01-20',
          startTime: '09:00',
          endTime: '12:00',
        });

      // Try to create overlapping entry
      const response = await request(app.fetch.bind(app))
        .post('/api/time-entries')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          projectId: testData.projects.backend.id,
          workplaceId: testData.workplaces.office.id,
          entryDate: '2026-01-20',
          startTime: '10:00',
          endTime: '13:00',
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toContain('overlap');
    });

    it('should calculate hour types correctly', async () => {
      const response = await request(app.fetch.bind(app))
        .post('/api/time-entries')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          projectId: testData.projects.backend.id,
          workplaceId: testData.workplaces.office.id,
          entryDate: '2026-01-20',
          startTime: '17:00',
          endTime: '23:00',
        });

      expect(response.status).toBe(201);
      expect(response.body.entry.dayMinutes).toBe(60); // 17:00-18:00
      expect(response.body.entry.eveningMinutes).toBe(240); // 18:00-22:00
      expect(response.body.entry.nightMinutes).toBe(60); // 22:00-23:00
    });
  });

  describe('GET /api/time-entries', () => {
    beforeEach(async () => {
      // Create test entries
      await request(app.fetch.bind(app))
        .post('/api/time-entries')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          projectId: testData.projects.backend.id,
          workplaceId: testData.workplaces.office.id,
          entryDate: '2026-01-20',
          startTime: '09:00',
          endTime: '17:00',
        });
    });

    it('should list time entries for the user', async () => {
      const response = await request(app.fetch.bind(app))
        .get('/api/time-entries')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.entries).toHaveLength(1);
    });

    it('should filter by date range', async () => {
      const response = await request(app.fetch.bind(app))
        .get('/api/time-entries?startDate=2026-01-20&endDate=2026-01-20')
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.entries).toHaveLength(1);
    });

    it('should filter by project', async () => {
      const response = await request(app.fetch.bind(app))
        .get(`/api/time-entries?projectId=${testData.projects.backend.id}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.entries).toHaveLength(1);
    });
  });

  describe('PUT /api/time-entries/:id', () => {
    let entryId: string;

    beforeEach(async () => {
      const createResponse = await request(app.fetch.bind(app))
        .post('/api/time-entries')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          projectId: testData.projects.backend.id,
          workplaceId: testData.workplaces.office.id,
          entryDate: '2026-01-20',
          startTime: '09:00',
          endTime: '12:00',
        });

      entryId = createResponse.body.entry.id;
    });

    it('should update time entry and recalculate hours', async () => {
      const response = await request(app.fetch.bind(app))
        .put(`/api/time-entries/${entryId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          startTime: '09:00',
          endTime: '17:00', // Extended to 8 hours
        });

      expect(response.status).toBe(200);
      expect(response.body.entry.durationMinutes).toBe(480);
    });

    it('should not allow updating approved entries', async () => {
      // TODO: First approve the entry via admin endpoint
      // Then try to update as employee
      // Should fail with 403 or appropriate error
    });
  });

  describe('DELETE /api/time-entries/:id', () => {
    let entryId: string;

    beforeEach(async () => {
      const createResponse = await request(app.fetch.bind(app))
        .post('/api/time-entries')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          projectId: testData.projects.backend.id,
          workplaceId: testData.workplaces.office.id,
          entryDate: '2026-01-20',
          startTime: '09:00',
          endTime: '12:00',
        });

      entryId = createResponse.body.entry.id;
    });

    it('should delete time entry', async () => {
      const response = await request(app.fetch.bind(app))
        .delete(`/api/time-entries/${entryId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);

      // Verify deletion
      const getResponse = await request(app.fetch.bind(app))
        .get('/api/time-entries')
        .set('Authorization', `Bearer ${authToken}`);

      expect(getResponse.body.entries).toHaveLength(0);
    });
  });
});

/**
 * Helper to generate test JWT token
 */
function generateTestToken(userId: string, companyId: string): string {
  // Simplified for tests - in reality use proper JWT signing
  return Buffer.from(JSON.stringify({ userId, companyId })).toString('base64');
}
