import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { authMiddleware } from '../middleware/auth.middleware';
import { tenantMiddleware } from '../middleware/tenant.middleware';
import { requireAdmin } from '../middleware/rbac.middleware';
import { reportService } from '../services/report.service';
import {
  generateCSV,
  employeeReportColumns,
  employeeSummaryColumns,
  projectReportColumns,
} from '../utils/csv-export';
import { z } from 'zod';

const reportRoutes = new Hono();

// All routes require authentication, tenant context, and admin role
reportRoutes.use('*', authMiddleware, tenantMiddleware, requireAdmin);

const reportQuerySchema = z.object({
  employeeId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  workplaceId: z.string().uuid().optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  format: z.enum(['json', 'csv']).optional().default('json'),
});

/**
 * GET /reports/employee-detail
 * Detailed employee time report
 */
reportRoutes.get(
  '/employee-detail',
  zValidator('query', reportQuerySchema),
  async (c) => {
    const companyId = c.get('companyId');
    const query = c.req.valid('query');
    
    try {
      const rules = await reportService.getWorkingHourRules(companyId);
      const report = await reportService.generateEmployeeReport(
        companyId,
        {
          employeeId: query.employeeId,
          projectId: query.projectId,
          workplaceId: query.workplaceId,
          startDate: query.startDate,
          endDate: query.endDate,
        },
        rules
      );
      
      if (query.format === 'csv') {
        const csv = generateCSV(report, employeeReportColumns);
        
        // Set CSV response headers
        c.header('Content-Type', 'text/csv');
        c.header('Content-Disposition', `attachment; filename="employee-report-${query.startDate}-${query.endDate}.csv"`);
        
        return c.body(csv);
      }
      
      return c.json({
        success: true,
        report,
        count: report.length,
        filters: {
          startDate: query.startDate,
          endDate: query.endDate,
          employeeId: query.employeeId,
          projectId: query.projectId,
        },
      });
    } catch (error: any) {
      return c.json({
        error: 'Failed to generate report',
        message: error.message,
      }, 500);
    }
  }
);

/**
 * GET /reports/employee-summary
 * Employee summary report (aggregated)
 */
reportRoutes.get(
  '/employee-summary',
  zValidator('query', reportQuerySchema),
  async (c) => {
    const companyId = c.get('companyId');
    const query = c.req.valid('query');
    
    try {
      const rules = await reportService.getWorkingHourRules(companyId);
      const summary = await reportService.generateEmployeeSummary(
        companyId,
        {
          employeeId: query.employeeId,
          projectId: query.projectId,
          workplaceId: query.workplaceId,
          startDate: query.startDate,
          endDate: query.endDate,
        },
        rules
      );
      
      if (query.format === 'csv') {
        const csv = generateCSV(summary, employeeSummaryColumns);
        
        c.header('Content-Type', 'text/csv');
        c.header('Content-Disposition', `attachment; filename="employee-summary-${query.startDate}-${query.endDate}.csv"`);
        
        return c.body(csv);
      }
      
      return c.json({
        success: true,
        summary,
        count: summary.length,
        period: {
          startDate: query.startDate,
          endDate: query.endDate,
        },
      });
    } catch (error: any) {
      return c.json({
        error: 'Failed to generate summary',
        message: error.message,
      }, 500);
    }
  }
);

/**
 * GET /reports/project
 * Project summary report
 */
reportRoutes.get(
  '/project',
  zValidator('query', reportQuerySchema),
  async (c) => {
    const companyId = c.get('companyId');
    const query = c.req.valid('query');
    
    try {
      const rules = await reportService.getWorkingHourRules(companyId);
      const projectReport = await reportService.generateProjectReport(
        companyId,
        {
          employeeId: query.employeeId,
          projectId: query.projectId,
          workplaceId: query.workplaceId,
          startDate: query.startDate,
          endDate: query.endDate,
        },
        rules
      );
      
      if (query.format === 'csv') {
        const csv = generateCSV(projectReport, projectReportColumns);
        
        c.header('Content-Type', 'text/csv');
        c.header('Content-Disposition', `attachment; filename="project-report-${query.startDate}-${query.endDate}.csv"`);
        
        return c.body(csv);
      }
      
      return c.json({
        success: true,
        projects: projectReport,
        count: projectReport.length,
        period: {
          startDate: query.startDate,
          endDate: query.endDate,
        },
      });
    } catch (error: any) {
      return c.json({
        error: 'Failed to generate project report',
        message: error.message,
      }, 500);
    }
  }
);

/**
 * GET /reports/daily
 * Daily breakdown report
 */
reportRoutes.get(
  '/daily',
  zValidator('query', reportQuerySchema),
  async (c) => {
    const companyId = c.get('companyId');
    const query = c.req.valid('query');
    
    try {
      const rules = await reportService.getWorkingHourRules(companyId);
      const detailedReport = await reportService.generateEmployeeReport(
        companyId,
        {
          employeeId: query.employeeId,
          projectId: query.projectId,
          workplaceId: query.workplaceId,
          startDate: query.startDate,
          endDate: query.endDate,
        },
        rules
      );
      
      // Group by date
      const dailyMap = new Map<string, {
        date: string;
        totalHours: number;
        dayHours: number;
        eveningHours: number;
        nightHours: number;
        entriesCount: number;
      }>();
      
      for (const row of detailedReport) {
        if (!dailyMap.has(row.date)) {
          dailyMap.set(row.date, {
            date: row.date,
            totalHours: 0,
            dayHours: 0,
            eveningHours: 0,
            nightHours: 0,
            entriesCount: 0,
          });
        }
        
        const daily = dailyMap.get(row.date)!;
        daily.totalHours += row.totalHours;
        daily.dayHours += row.dayMinutes / 60;
        daily.eveningHours += row.eveningMinutes / 60;
        daily.nightHours += row.nightMinutes / 60;
        daily.entriesCount++;
      }
      
      const dailyReport = Array.from(dailyMap.values()).sort((a, b) => 
        b.date.localeCompare(a.date)
      );
      
      if (query.format === 'csv') {
        const columns = [
          { key: 'date', header: 'Date' },
          { key: 'totalHours', header: 'Total Hours' },
          { key: 'dayHours', header: 'Day Hours' },
          { key: 'eveningHours', header: 'Evening Hours' },
          { key: 'nightHours', header: 'Night Hours' },
          { key: 'entriesCount', header: 'Entries' },
        ];
        
        const csv = generateCSV(dailyReport, columns);
        
        c.header('Content-Type', 'text/csv');
        c.header('Content-Disposition', `attachment; filename="daily-report-${query.startDate}-${query.endDate}.csv"`);
        
        return c.body(csv);
      }
      
      return c.json({
        success: true,
        daily: dailyReport,
        count: dailyReport.length,
      });
    } catch (error: any) {
      return c.json({
        error: 'Failed to generate daily report',
        message: error.message,
      }, 500);
    }
  }
);

export default reportRoutes;
