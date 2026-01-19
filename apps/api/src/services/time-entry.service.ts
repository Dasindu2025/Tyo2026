import { db, timeEntries, workingHourRules, TimeEntry, InsertTimeEntry } from '@tyotrack/database';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import { splitMidnightEntry, calculateHourTypes, detectOverlap, WorkingHourRule } from './time-entry-calculator.service';
import { CreateTimeEntryInput } from '../utils/time-entry-validation';

export class TimeEntryService {
  /**
   * Create a new time entry with automatic midnight-split
   * @param userId - Employee creating the entry
   * @param companyId - Company context
   * @param data - Time entry data
   * @returns Created time entry (or entries if split)
   */
  async createTimeEntry(
    userId: string,
    companyId: string,
    data: CreateTimeEntryInput
  ): Promise<TimeEntry[]> {
    // 1. Check for overlapping entries on the same date
    const existingEntries = await this.getEntriesByDate(userId, data.entryDate);
    
    const overlap = detectOverlap(
      data.startTime,
      data.endTime,
      existingEntries.map(e => ({
        id: e.id,
        startTime: e.startTime,
        endTime: e.endTime,
      }))
    );
    
    if (overlap.hasOverlap) {
      throw new Error('Time entry overlaps with existing entry');
    }
    
    // 2. Check if entry crosses midnight and split if needed
    const split = splitMidnightEntry(data.entryDate, data.startTime, data.endTime);
    
    // 3. Get working hour rules for hour type calculation
    const rules = await this.getWorkingHourRules(companyId);
    
    // 4. Create entry/entries
    const createdEntries: TimeEntry[] = [];
    let originalEntryId: string | undefined;
    
    for (let i = 0; i < split.entries.length; i++) {
      const entry = split.entries[i];
      
      // Calculate hour types for this entry
      const hourBreakdown = calculateHourTypes(
        entry.startTime,
        entry.endTime,
        rules
      );
      
      const [created] = await db.insert(timeEntries).values({
        companyId,
        employeeId: userId,
        projectId: data.projectId,
        workplaceId: data.workplaceId,
        entryDate: entry.date,
        startTime: entry.startTime,
        endTime: entry.endTime,
        durationMinutes: entry.durationMinutes,
        status: 'PENDING',
        isLocked: false,
        isSplitEntry: entry.isSplitEntry,
        originalEntryId: i === 1 ? originalEntryId : undefined,
        notes: data.notes,
      }).returning();
      
      createdEntries.push(created);
      
      // Store first entry's ID for referencing in second entry
      if (i === 0 && split.entries.length > 1) {
        originalEntryId = created.id;
      }
    }
    
    return createdEntries;
  }
  
  /**
   * Get time entries for a specific date
   * @param userId - Employee ID
   * @param date - Entry date
   * @returns Array of time entries
   */
  async getEntriesByDate(userId: string, date: string): Promise<TimeEntry[]> {
    return await db.query.timeEntries.findMany({
      where: and(
        eq(timeEntries.employeeId, userId),
        eq(timeEntries.entryDate, date)
      ),
    });
  }
  
  /**
   * Get time entries for a date range
   */
  async getEntriesByDateRange(
    userId: string,
    companyId: string,
    startDate: string,
    endDate: string
  ): Promise<TimeEntry[]> {
    return await db.query.timeEntries.findMany({
      where: and(
        eq(timeEntries.employeeId, userId),
        eq(timeEntries.companyId, companyId),
        gte(timeEntries.entryDate, startDate),
        lte(timeEntries.entryDate, endDate)
      ),
      orderBy: [desc(timeEntries.entryDate), desc(timeEntries.startTime)],
    });
  }
  
  /**
   * Get a single time entry by ID
   */
  async getEntryById(id: string, companyId: string): Promise<TimeEntry | undefined> {
    return await db.query.timeEntries.findFirst({
      where: and(
        eq(timeEntries.id, id),
        eq(timeEntries.companyId, companyId)
      ),
    });
  }
  
  /**
   * Update a time entry
   * Note: If updating time that crosses midnight, will delete old and create new split entries
   */
  async updateTimeEntry(
    id: string,
    userId: string,
    companyId: string,
    data: Partial<CreateTimeEntryInput>
  ): Promise<TimeEntry[]> {
    // Get existing entry
    const existing = await this.getEntryById(id, companyId);
    
    if (!existing) {
      throw new Error('Time entry not found');
    }
    
    // Check if entry is locked
    if (existing.isLocked) {
      throw new Error('Cannot modify locked time entry');
    }
    
    // Check if entry belongs to user
    if (existing.employeeId !== userId) {
      throw new Error('Unauthorized to modify this entry');
    }
    
    // Merge data
    const updated = {
      ...existing,
      ...data,
    };
    
    // If time changed, check for overlaps and handle midnight split
    if (data.startTime || data.endTime) {
      const startTime = data.startTime || existing.startTime;
      const endTime = data.endTime || existing.endTime;
      const date = data.entryDate || existing.entryDate;
      
      // Check overlap (excluding current entry)
      const existingEntries = await this.getEntriesByDate(userId, date);
      const overlap = detectOverlap(
        startTime,
        endTime,
        existingEntries.map(e => ({ id: e.id, startTime: e.startTime, endTime: e.endTime })),
        id
      );
      
      if (overlap.hasOverlap) {
        throw new Error('Updated time overlaps with existing entry');
      }
      
      // Delete old entry
      await db.delete(timeEntries).where(eq(timeEntries.id, id));
      
      // Create new entry (with split if needed)
      return await this.createTimeEntry(userId, companyId, {
        projectId: updated.projectId,
        workplaceId: updated.workplaceId,
        entryDate: date,
        startTime,
        endTime,
        notes: updated.notes,
      });
    }
    
    // Simple update (no time change)
    const [updatedEntry] = await db
      .update(timeEntries)
      .set({
        projectId: data.projectId,
        workplaceId: data.workplaceId,
        notes: data.notes,
        updatedAt: new Date(),
      })
      .where(eq(timeEntries.id, id))
      .returning();
    
    return [updatedEntry];
  }
  
  /**
   * Delete a time entry
   */
  async deleteTimeEntry(id: string, userId: string, companyId: string): Promise<void> {
    const entry = await this.getEntryById(id, companyId);
    
    if (!entry) {
      throw new Error('Time entry not found');
    }
    
    if (entry.isLocked) {
      throw new Error('Cannot delete locked time entry');
    }
    
    if (entry.employeeId !== userId) {
      throw new Error('Unauthorized to delete this entry');
    }
    
    await db.delete(timeEntries).where(eq(timeEntries.id, id));
  }
  
  /**
   * Get working hour rules for a company
   */
  private async getWorkingHourRules(companyId: string): Promise<WorkingHourRule[]> {
    const rules = await db.query.workingHourRules.findMany({
      where: eq(workingHourRules.companyId, companyId),
    });
    
    return rules.map(r => ({
      hourType: r.hourType as 'DAY' | 'EVENING' | 'NIGHT',
      startTime: r.startTime,
      endTime: r.endTime,
      multiplier: Number(r.multiplier),
    }));
  }
  
  /**
   * Get monthly summary for employee
   */
  async getMonthlySummary(
    userId: string,
    companyId: string,
    year: number,
    month: number
  ) {
    const startDate = `${year}-${month.toString().padStart(2, '0')}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const endDate = `${year}-${month.toString().padStart(2, '0')}-${lastDay}`;
    
    const entries = await this.getEntriesByDateRange(userId, companyId, startDate, endDate);
    
    const totalMinutes = entries.reduce((sum, e) => sum + e.durationMinutes, 0);
    const totalHours = totalMinutes / 60;
    const daysWorked = new Set(entries.map(e => e.entryDate)).size;
    const avgHoursPerDay = daysWorked > 0 ? totalHours / daysWorked : 0;
    
    return {
      totalHours,
      totalMinutes,
      daysWorked,
      avgHoursPerDay,
      entriesCount: entries.length,
    };
  }
}

export const timeEntryService = new TimeEntryService();
