import { db, timeEntries, users, projects, workplaces } from '@tyotrack/database';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import { calculateHourTypes, WorkingHourRule } from './time-entry-calculator.service';

export interface ReportFilters {
  employeeId?: string;
  projectId?: string;
  workplaceId?: string;
  startDate: string;
  endDate: string;
}

export interface EmployeeReportRow {
  employeeCode: string;
  employeeName: string;
  date: string;
  projectCode: string;
  projectName: string;
  workplaceCode: string;
  workplaceName: string;
  startTime: string;
  endTime: string;
  totalMinutes: number;
  totalHours: number;
  dayMinutes: number;
  eveningMinutes: number;
  nightMinutes: number;
  status: string;
  isSplitEntry: boolean;
}

export interface SummaryRow {
  employeeCode: string;
  employeeName: string;
  totalHours: number;
  dayHours: number;
  eveningHours: number;
  nightHours: number;
  daysWorked: number;
  entriesCount: number;
}

export class ReportService {
  /**
   * Generate detailed employee time report
   */
  async generateEmployeeReport(
    companyId: string,
    filters: ReportFilters,
    workingHourRules: WorkingHourRule[]
  ): Promise<EmployeeReportRow[]> {
    // Build query conditions
    const conditions = [eq(timeEntries.companyId, companyId)];
    
    if (filters.employeeId) {
      conditions.push(eq(timeEntries.employeeId, filters.employeeId));
    }
    
    if (filters.projectId) {
      conditions.push(eq(timeEntries.projectId, filters.projectId));
    }
    
    if (filters.workplaceId) {
      conditions.push(eq(timeEntries.workplaceId, filters.workplaceId));
    }
    
    conditions.push(gte(timeEntries.entryDate, filters.startDate));
    conditions.push(lte(timeEntries.entryDate, filters.endDate));
    
    // Fetch entries with related data
    const entries = await db.query.timeEntries.findMany({
      where: and(...conditions),
      orderBy: [desc(timeEntries.entryDate), desc(timeEntries.startTime)],
      with: {
        employee: {
          columns: {
            employeeCode: true,
            firstName: true,
            lastName: true,
          },
        },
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
    
    // Calculate hour types for each entry
    const reportRows: EmployeeReportRow[] = entries.map(entry => {
      const hourBreakdown = calculateHourTypes(
        entry.startTime,
        entry.endTime,
        workingHourRules
      );
      
      return {
        employeeCode: entry.employee.employeeCode,
        employeeName: `${entry.employee.firstName} ${entry.employee.lastName}`,
        date: entry.entryDate,
        projectCode: entry.project.projectCode,
        projectName: entry.project.name,
        workplaceCode: entry.workplace.workplaceCode,
        workplaceName: entry.workplace.name,
        startTime: entry.startTime,
        endTime: entry.endTime,
        totalMinutes: entry.durationMinutes,
        totalHours: entry.durationMinutes / 60,
        dayMinutes: hourBreakdown.dayMinutes,
        eveningMinutes: hourBreakdown.eveningMinutes,
        nightMinutes: hourBreakdown.nightMinutes,
        status: entry.status,
        isSplitEntry: entry.isSplitEntry,
      };
    });
    
    return reportRows;
  }
  
  /**
   * Generate summary report by employee
   */
  async generateEmployeeSummary(
    companyId: string,
    filters: ReportFilters,
    workingHourRules: WorkingHourRule[]
  ): Promise<SummaryRow[]> {
    const detailedReport = await this.generateEmployeeReport(companyId, filters, workingHourRules);
    
    // Group by employee
    const employeeMap = new Map<string, SummaryRow>();
    
    for (const row of detailedReport) {
      if (!employeeMap.has(row.employeeCode)) {
        employeeMap.set(row.employeeCode, {
          employeeCode: row.employeeCode,
          employeeName: row.employeeName,
          totalHours: 0,
          dayHours: 0,
          eveningHours: 0,
          nightHours: 0,
          daysWorked: 0,
          entriesCount: 0,
        });
      }
      
      const summary = employeeMap.get(row.employeeCode)!;
      summary.totalHours += row.totalHours;
      summary.dayHours += row.dayMinutes / 60;
      summary.eveningHours += row.eveningMinutes / 60;
      summary.nightHours += row.nightMinutes / 60;
      summary.entriesCount++;
    }
    
    // Calculate unique days worked
    for (const [code, summary] of employeeMap.entries()) {
      const uniqueDates = new Set(
        detailedReport
          .filter(r => r.employeeCode === code)
          .map(r => r.date)
      );
      summary.daysWorked = uniqueDates.size;
    }
    
    return Array.from(employeeMap.values());
  }
  
  /**
   * Generate project report
   */
  async generateProjectReport(
    companyId: string,
    filters: ReportFilters,
    workingHourRules: WorkingHourRule[]
  ) {
    const detailedReport = await this.generateEmployeeReport(companyId, filters, workingHourRules);
    
    // Group by project
    const projectMap = new Map<string, {
      projectCode: string;
      projectName: string;
      totalHours: number;
      employeesCount: number;
      entriesCount: number;
    }>();
    
    for (const row of detailedReport) {
      if (!projectMap.has(row.projectCode)) {
        projectMap.set(row.projectCode, {
          projectCode: row.projectCode,
          projectName: row.projectName,
          totalHours: 0,
          employeesCount: 0,
          entriesCount: 0,
        });
      }
      
      const project = projectMap.get(row.projectCode)!;
      project.totalHours += row.totalHours;
      project.entriesCount++;
    }
    
    // Calculate unique employees per project
    for (const [code, project] of projectMap.entries()) {
      const uniqueEmployees = new Set(
        detailedReport
          .filter(r => r.projectCode === code)
          .map(r => r.employeeCode)
      );
      project.employeesCount = uniqueEmployees.size;
    }
    
    return Array.from(projectMap.values());
  }
  
  /**
   * Get working hour rules for company
   */
  async getWorkingHourRules(companyId: string): Promise<WorkingHourRule[]> {
    const rules = await db.query.workingHourRules.findMany({
      where: eq(db.query.workingHourRules.companyId, companyId),
    });
    
    return rules.map(r => ({
      hourType: r.hourType as 'DAY' | 'EVENING' | 'NIGHT',
      startTime: r.startTime,
      endTime: r.endTime,
      multiplier: Number(r.multiplier),
    }));
  }
}

export const reportService = new ReportService();
