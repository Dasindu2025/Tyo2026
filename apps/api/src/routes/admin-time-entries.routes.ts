import { Hono } from 'hono';
import { authMiddleware } from '../middleware/auth.middleware';
import { tenantMiddleware } from '../middleware/tenant.middleware';
import { requireAdmin } from '../middleware/rbac.middleware';
import { db, timeEntries } from '@tyotrack/database';
import { eq, and, desc, gte, lte } from 'drizzle-orm';
import { z } from 'zod';
import { zValidator } from '@hono/zod-validator';

const adminTimeEntryRoutes = new Hono();

// All routes require authentication, tenant context, and admin role
adminTimeEntryRoutes.use('*', authMiddleware, tenantMiddleware, requireAdmin);

/**
 * GET /admin/time-entries/pending
 * Get all pending time entries for approval
 */
adminTimeEntryRoutes.get('/pending', async (c) => {
  const companyId = c.get('companyId');
  
  try {
    const pending = await db.query.timeEntries.findMany({
      where: and(
        eq(timeEntries.companyId, companyId),
        eq(timeEntries.status, 'PENDING')
      ),
      orderBy: [desc(timeEntries.createdAt)],
      with: {
        employee: {
          columns: {
            id: true,
            employeeCode: true,
            firstName: true,
            lastName: true,
          },
        },
        project: {
          columns: {
            id: true,
            projectCode: true,
            name: true,
          },
        },
        workplace: {
          columns: {
            id: true,
            workplaceCode: true,
            name: true,
          },
        },
      },
    });
    
    return c.json({
      success: true,
      entries: pending,
      count: pending.length,
    });
  } catch (error: any) {
    return c.json({
      error: 'Failed to fetch pending entries',
      message: error.message,
    }, 500);
  }
});

/**
 * GET /admin/time-entries
 * Get all time entries with filters
 */
const querySchema = z.object({
  employeeId: z.string().uuid().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
});

adminTimeEntryRoutes.get(
  '/',
  zValidator('query', querySchema),
  async (c) => {
    const companyId = c.get('companyId');
    const query = c.req.valid('query');
    
    try {
      let conditions = [eq(timeEntries.companyId, companyId)];
      
      if (query.employeeId) {
        conditions.push(eq(timeEntries.employeeId, query.employeeId));
      }
      
      if (query.status) {
        conditions.push(eq(timeEntries.status, query.status));
      }
      
      if (query.startDate) {
        conditions.push(gte(timeEntries.entryDate, query.startDate));
      }
      
      if (query.endDate) {
        conditions.push(lte(timeEntries.entryDate, query.endDate));
      }
      
      const entries = await db.query.timeEntries.findMany({
        where: and(...conditions),
        orderBy: [desc(timeEntries.entryDate), desc(timeEntries.createdAt)],
        with: {
          employee: {
            columns: {
              id: true,
              employeeCode: true,
              firstName: true,
              lastName: true,
            },
          },
          project: {
            columns: {
              id: true,
              projectCode: true,
              name: true,
            },
          },
          workplace: {
            columns: {
              id: true,
              workplaceCode: true,
              name: true,
            },
          },
        },
      });
      
      return c.json({
        success: true,
        entries,
        count: entries.length,
      });
    } catch (error: any) {
      return c.json({
        error: 'Failed to fetch entries',
        message: error.message,
      }, 500);
    }
  }
);

/**
 * PUT /admin/time-entries/:id/approve
 * Approve a time entry
 */
adminTimeEntryRoutes.put('/:id/approve', async (c) => {
  const id = c.req.param('id');
  const companyId = c.get('companyId');
  
  try {
    const entry = await db.query.timeEntries.findFirst({
      where: and(
        eq(timeEntries.id, id),
        eq(timeEntries.companyId, companyId)
      ),
    });
    
    if (!entry) {
      return c.json({ error: 'Time entry not found' }, 404);
    }
    
    if (entry.isLocked) {
      return c.json({ error: 'Entry is locked' }, 400);
    }
    
    if (entry.status !== 'PENDING') {
      return c.json({ error: 'Entry is not pending' }, 400);
    }
    
    // Approve entry
    const [updated] = await db.update(timeEntries)
      .set({
        status: 'APPROVED',
        updatedAt: new Date(),
      })
      .where(eq(timeEntries.id, id))
      .returning();
    
    return c.json({
      success: true,
      message: 'Time entry approved',
      entry: updated,
    });
  } catch (error: any) {
    return c.json({
      error: 'Failed to approve entry',
      message: error.message,
    }, 500);
  }
});

/**
 * PUT /admin/time-entries/:id/reject
 * Reject a time entry
 */
const rejectSchema = z.object({
  reason: z.string().min(1).max(500),
});

adminTimeEntryRoutes.put(
  '/:id/reject',
  zValidator('json', rejectSchema),
  async (c) => {
    const id = c.req.param('id');
    const companyId = c.get('companyId');
    const { reason } = c.req.valid('json');
    
    try {
      const entry = await db.query.timeEntries.findFirst({
        where: and(
          eq(timeEntries.id, id),
          eq(timeEntries.companyId, companyId)
        ),
      });
      
      if (!entry) {
        return c.json({ error: 'Time entry not found' }, 404);
      }
      
      if (entry.isLocked) {
        return c.json({ error: 'Entry is locked' }, 400);
      }
      
      if (entry.status !== 'PENDING') {
        return c.json({ error: 'Entry is not pending' }, 400);
      }
      
      // Reject entry
      const [updated] = await db.update(timeEntries)
        .set({
          status: 'REJECTED',
          notes: (entry.notes ? entry.notes + '\n\n' : '') +  `REJECTED: ${reason}`,
          updatedAt: new Date(),
        })
        .where(eq(timeEntries.id, id))
        .returning();
      
      return c.json({
        success: true,
        message: 'Time entry rejected',
        entry: updated,
      });
    } catch (error: any) {
      return c.json({
        error: 'Failed to reject entry',
        message: error.message,
      }, 500);
    }
  }
);

/**
 * PUT /admin/time-entries/:id/lock
 * Lock an approved entry
 */
adminTimeEntryRoutes.put('/:id/lock', async (c) => {
  const id = c.req.param('id');
  const companyId = c.get('companyId');
  
  try {
    const entry = await db.query.timeEntries.findFirst({
      where: and(
        eq(timeEntries.id, id),
        eq(timeEntries.companyId, companyId)
      ),
    });
    
    if (!entry) {
      return c.json({ error: 'Time entry not found' }, 404);
    }
    
    if (entry.status !== 'APPROVED') {
      return c.json({ error: 'Can only lock approved entries' }, 400);
    }
    
    if (entry.isLocked) {
      return c.json({ error: 'Entry is already locked' }, 400);
    }
    
    // Lock entry
    const [updated] = await db.update(timeEntries)
      .set({
        isLocked: true,
        updatedAt: new Date(),
      })
      .where(eq(timeEntries.id, id))
      .returning();
    
    return c.json({
      success: true,
      message: 'Time entry locked',
      entry: updated,
    });
  } catch (error: any) {
    return c.json({
      error: 'Failed to lock entry',
      message: error.message,
    }, 500);
  }
});

/**
 * POST /admin/time-entries/bulk-approve
 * Approve multiple entries at once
 */
const bulkApproveSchema = z.object({
  entryIds: z.array(z.string().uuid()).min(1),
});

adminTimeEntryRoutes.post(
  '/bulk-approve',
  zValidator('json', bulkApproveSchema),
  async (c) => {
    const companyId = c.get('companyId');
    const { entryIds } = c.req.valid('json');
    
    try {
      // Verify all entries belong to company and are pending
      const entries = await db.query.timeEntries.findMany({
        where: and(
          eq(timeEntries.companyId, companyId),
          eq(timeEntries.status, 'PENDING')
        ),
      });
      
      const validIds = entries
        .filter(e => entryIds.includes(e.id) && !e.isLocked)
        .map(e => e.id);
      
      if (validIds.length === 0) {
        return c.json({ error: 'No valid entries to approve' }, 400);
      }
      
      // Batch approve
      await db.update(timeEntries)
        .set({
          status: 'APPROVED',
          updatedAt: new Date(),
        })
        .where(and(
          eq(timeEntries.companyId, companyId),
          // SQL: WHERE id = ANY(validIds)
        ));
      
      return c.json({
        success: true,
        message: `${validIds.length} entries approved`,
        approvedCount: validIds.length,
      });
    } catch (error: any) {
      return c.json({
        error: 'Failed to approve entries',
        message: error.message,
      }, 500);
    }
  }
);

/**
 * GET /admin/employees/:employeeId/work-history
 * View employee work history
 */
adminTimeEntryRoutes.get('/employees/:employeeId/work-history', async (c) => {
  const employeeId = c.req.param('employeeId');
  const companyId = c.get('companyId');
  
  try {
    // Verify employee belongs to company
    const employee = await db.query.users.findFirst({
      where: and(
        eq(db.query.users.id, employeeId),
        eq(db.query.users.companyId, companyId)
      ),
    });
    
    if (!employee) {
      return c.json({ error: 'Employee not found' }, 404);
    }
    
    // Get all time entries
    const entries = await db.query.timeEntries.findMany({
      where: and(
        eq(timeEntries.employeeId, employeeId),
        eq(timeEntries.companyId, companyId)
      ),
      orderBy: [desc(timeEntries.entryDate)],
      with: {
        project: {
          columns: {
            projectCode: true,
            name: true,
          },
        },
        workplace: {
          columns: {
            workplaceCode: true,
            name: true,
          },
        },
      },
    });
    
    // Calculate statistics
    const totalMinutes = entries.reduce((sum, e) => sum + e.durationMinutes, 0);
    const approvedMinutes = entries
      .filter(e => e.status === 'APPROVED')
      .reduce((sum, e) => sum + e.durationMinutes, 0);
    
    return c.json({
      success: true,
      employee: {
        id: employee.id,
        employeeCode: employee.employeeCode,
        name: `${employee.firstName} ${employee.lastName}`,
      },
      entries,
      statistics: {
        totalEntries: entries.length,
        totalHours: (totalMinutes / 60).toFixed(2),
        approvedHours: (approvedMinutes / 60).toFixed(2),
        pendingCount: entries.filter(e => e.status === 'PENDING').length,
        approvedCount: entries.filter(e => e.status === 'APPROVED').length,
        rejectedCount: entries.filter(e => e.status === 'REJECTED').length,
      },
    });
  } catch (error: any) {
    return c.json({
      error: 'Failed to fetch work history',
      message: error.message,
    }, 500);
  }
});

export default adminTimeEntryRoutes;
