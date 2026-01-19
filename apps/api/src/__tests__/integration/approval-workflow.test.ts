import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { Hono } from 'hono';
import { cleanDatabase, seedDatabase } from '../../test-utils/fixtures';
import adminTimeEntryRoutes from '../../routes/admin-time-entries.routes';

describe('Approval Workflow Integration Tests', () => {
  let app: Hono;
  let testData: any;
  let adminToken: string;
  let employeeToken: string;
  let entryId: string;

  beforeEach(async () => {
    await cleanDatabase();
    testData = await seedDatabase();

    app = new Hono();
    app.route('/api/admin/time-entries', adminTimeEntryRoutes);

    adminToken = generateTestToken(testData.users.acmeAdmin.id, testData.companies.acme.id, 'COMPANY_ADMIN');
    employeeToken = generateTestToken(testData.users.acmeEmp.id, testData.companies.acme.id, 'EMPLOYEE');

    // Create a test entry
    const createResponse = await createTimeEntry(employeeToken,testData);
    entryId = createResponse.id;
  });

  describe('Submission and Status', () => {
    it('should create entry with PENDING status', async () => {
      const response = await request(app.fetch.bind(app))
        .get(`/api/admin/time-entries/${entryId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.entry.status).toBe('PENDING');
      expect(response.body.entry.isLocked).toBe(false);
    });
  });

  describe('Approval', () => {
    it('should approve entry and lock it', async () => {
      const response = await request(app.fetch.bind(app))
        .put(`/api/admin/time-entries/${entryId}/approve`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.entry.status).toBe('APPROVED');
      expect(response.body.entry.isLocked).toBe(true);
    });

    it('should prevent editing approved entry', async () => {
      // First approve
      await request(app.fetch.bind(app))
        .put(`/api/admin/time-entries/${entryId}/approve`)
        .set('Authorization', `Bearer ${adminToken}`);

      // Try to edit
      const editResponse = await request(app.fetch.bind(app))
        .put(`/api/time-entries/${entryId}`)
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          startTime: '10:00',
          endTime: '18:00',
        });

      expect(editResponse.status).toBe(403);
      expect(editResponse.body.message).toContain('approved');
    });
  });

  describe('Rejection', () => {
    it('should reject entry with reason', async () => {
      const response = await request(app.fetch.bind(app))
        .put(`/api/admin/time-entries/${entryId}/reject`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          reason: 'Incorrect project code',
        });

      expect(response.status).toBe(200);
      expect(response.body.entry.status).toBe('REJECTED');
      expect(response.body.entry.rejectionReason).toBe('Incorrect project code');
    });

    it('should allow editing rejected entry', async () => {
      // First reject
      await request(app.fetch.bind(app))
        .put(`/api/admin/time-entries/${entryId}/reject`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          reason: 'Wrong time',
        });

      // Employee can edit rejected entry
      const editResponse = await request(app.fetch.bind(app))
        .put(`/api/time-entries/${entryId}`)
        .set('Authorization', `Bearer ${employeeToken}`)
        .send({
          startTime: '09:00',
          endTime: '17:00',
        });

      expect(editResponse.status).toBe(200);
      expect(editResponse.body.entry.status).toBe('PENDING'); // Reset to pending
    });
  });

  describe('Bulk Approval', () => {
    let entryIds: string[];

    beforeEach(async () => {
      // Create multiple entries
      const entry1 = await createTimeEntry(employeeToken, testData);
      const entry2 = await createTimeEntry(employeeToken, testData, {
        entryDate: '2026-01-21',
        startTime: '10:00',
        endTime: '15:00',
      });
      
      entryIds = [entry1.id, entry2.id];
    });

    it('should approve multiple entries at once', async () => {
      const response = await request(app.fetch.bind(app))
        .post('/api/admin/time-entries/bulk-approve')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          entryIds,
        });

      expect(response.status).toBe(200);
      expect(response.body.approved).toBe(entryIds.length);

      // Verify all are approved
      for (const id of entryIds) {
        const entry = await request(app.fetch.bind(app))
          .get(`/api/admin/time-entries/${id}`)
          .set('Authorization', `Bearer ${adminToken}`);

        expect(entry.body.entry.status).toBe('APPROVED');
      }
    });
  });

  describe('Pending Approvals View', () => {
    beforeEach(async () => {
      // Create approved and rejected entries
      const approved = await createTimeEntry(employeeToken, testData);
      await request(app.fetch.bind(app))
        .put(`/api/admin/time-entries/${approved.id}/approve`)
        .set('Authorization', `Bearer ${adminToken}`);

      const rejected = await createTimeEntry(employeeToken, testData, {
        entryDate: '2026-01-22',
      });
      await request(app.fetch.bind(app))
        .put(`/api/admin/time-entries/${rejected.id}/reject`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason: 'Test' });
    });

    it('should list only pending entries', async () => {
      const response = await request(app.fetch.bind(app))
        .get('/api/admin/time-entries/pending')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.entries).toHaveLength(1); // Only the original pending entry
      expect(response.body.entries[0].status).toBe('PENDING');
    });
  });
});

async function createTimeEntry(token: string, testData: any, overrides = {}) {
  const defaults = {
    projectId: testData.projects.backend.id,
    workplaceId: testData.workplaces.office.id,
    entryDate: '2026-01-20',
    startTime: '09:00',
    endTime: '17:00',
  };

  // This would be a real API call in actual implementation
  return { id: Math.random().toString(), ...defaults, ...overrides };
}

function generateTestToken(userId: string, companyId: string, role: string): string {
  return Buffer.from(JSON.stringify({ userId, companyId, role })).toString('base64');
}
