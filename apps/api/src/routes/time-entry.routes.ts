import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { authMiddleware } from '../middleware/auth.middleware';
import { tenantMiddleware } from '../middleware/tenant.middleware';
import { requireEmployee } from '../middleware/rbac.middleware';
import { 
  createTimeEntrySchema, 
  updateTimeEntrySchema,
  queryTimeEntriesSchema 
} from '../utils/time-entry-validation';
import { timeEntryService } from '../services/time-entry.service';

const timeEntryRoutes = new Hono();

// All routes require authentication and tenant context
timeEntryRoutes.use('*', authMiddleware, tenantMiddleware);

/**
 * POST /time-entries
 * Create a new time entry (with automatic midnight-split)
 */
timeEntryRoutes.post(
  '/',
  requireEmployee,
  zValidator('json', createTimeEntrySchema),
  async (c) => {
    const userId = c.get('userId');
    const companyId = c.get('companyId');
    const data = c.req.valid('json');
    
    try {
      const entries = await timeEntryService.createTimeEntry(userId, companyId, data);
      
      return c.json({
        success: true,
        message: entries.length > 1 
          ? 'Time entry created and split across midnight' 
          : 'Time entry created successfully',
        entries,
        wasSplit: entries.length > 1,
      }, 201);
    } catch (error: any) {
      return c.json({
        error: 'Failed to create time entry',
        message: error.message,
      }, 400);
    }
  }
);

/**
 * GET /time-entries
 * Get time entries with optional filters
 */
timeEntryRoutes.get(
  '/',
  requireEmployee,
  zValidator('query', queryTimeEntriesSchema),
  async (c) => {
    const userId = c.get('userId');
    const companyId = c.get('companyId');
    const query = c.req.valid('query');
    
    try {
      if (query.startDate && query.endDate) {
        const entries = await timeEntryService.getEntriesByDateRange(
          userId,
          companyId,
          query.startDate,
          query.endDate
        );
        
        return c.json({
          success: true,
          entries,
          count: entries.length,
        });
      }
      
      // Default: get current month
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth() + 1;
      const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
      const lastDay = new Date(year, month, 0).getDate();
      const endDate = `${year}-${month.toString().padStart(2, '0')}-${lastDay}`;
      
      const entries = await timeEntryService.getEntriesByDateRange(
        userId,
        companyId,
        startDate,
        endDate
      );
      
      return c.json({
        success: true,
        entries,
        count: entries.length,
      });
    } catch (error: any) {
      return c.json({
        error: 'Failed to fetch time entries',
        message: error.message,
      }, 500);
    }
  }
);

/**
 * GET /time-entries/summary/monthly/:year/:month
 * Get monthly summary
 */
timeEntryRoutes.get(
  '/summary/monthly/:year/:month',
  requireEmployee,
  async (c) => {
    const userId = c.get('userId');
    const companyId = c.get('companyId');
    const year = parseInt(c.req.param('year'));
    const month = parseInt(c.req.param('month'));
    
    if (isNaN(year) || isNaN(month) || month < 1 || month > 12) {
      return c.json({ error: 'Invalid year or month' }, 400);
    }
    
    try {
      const summary = await timeEntryService.getMonthlySummary(userId, companyId, year, month);
      
      return c.json({
        success: true,
        summary,
        period: { year, month },
      });
    } catch (error: any) {
      return c.json({
        error: 'Failed to fetch summary',
        message: error.message,
      }, 500);
    }
  }
);

/**
 * GET /time-entries/:id
 * Get a single time entry
 */
timeEntryRoutes.get(
  '/:id',
  requireEmployee,
  async (c) => {
    const id = c.req.param('id');
    const companyId = c.get('companyId');
    
    try {
      const entry = await timeEntryService.getEntryById(id, companyId);
      
      if (!entry) {
        return c.json({ error: 'Time entry not found' }, 404);
      }
      
      return c.json({
        success: true,
        entry,
      });
    } catch (error: any) {
      return c.json({
        error: 'Failed to fetch time entry',
        message: error.message,
      }, 500);
    }
  }
);

/**
 * PUT /time-entries/:id
 * Update a time entry
 */
timeEntryRoutes.put(
  '/:id',
  requireEmployee,
  zValidator('json', updateTimeEntrySchema),
  async (c) => {
    const id = c.req.param('id');
    const userId = c.get('userId');
    const companyId = c.get('companyId');
    const data = c.req.valid('json');
    
    try {
      const entries = await timeEntryService.updateTimeEntry(id, userId, companyId, data);
      
      return c.json({
        success: true,
        message: 'Time entry updated successfully',
        entries,
        wasSplit: entries.length > 1,
      });
    } catch (error: any) {
      return c.json({
        error: 'Failed to update time entry',
        message: error.message,
      }, 400);
    }
  }
);

/**
 * DELETE /time-entries/:id
 * Delete a time entry
 */
timeEntryRoutes.delete(
  '/:id',
  requireEmployee,
  async (c) => {
    const id = c.req.param('id');
    const userId = c.get('userId');
    const companyId = c.get('companyId');
    
    try {
      await timeEntryService.deleteTimeEntry(id, userId, companyId);
      
      return c.json({
        success: true,
        message: 'Time entry deleted successfully',
      });
    } catch (error: any) {
      return c.json({
        error: 'Failed to delete time entry',
        message: error.message,
      }, 400);
    }
  }
);

export default timeEntryRoutes;
