import { crossesMidnight, calculateDuration, addDays, timeToMinutes } from '../utils/time';

export interface TimeEntry {
  date: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  isSplitEntry: boolean;
  originalEntryId?: string;
}

export interface SplitTimeEntry {
  entries: TimeEntry[];
  totalMinutes: number;
}

/**
 * Split a time entry that crosses midnight into two separate entries
 * 
 * Example:
 * Input: Saturday 21:00 - Sunday 02:00
 * Output:
 * - Entry 1: Saturday 21:00 - 23:59 (179 minutes)
 * - Entry 2: Sunday 00:00 - 02:00 (120 minutes)
 * 
 * @param date - Entry date (YYYY-MM-DD)
 * @param startTime - Start time (HH:MM)
 * @param endTime - End time (HH:MM)
 * @returns Array of split entries
 */
export function splitMidnightEntry(
  date: string,
  startTime: string,
  endTime: string
): SplitTimeEntry {
  const doesCrossMidnight = crossesMidnight(startTime, endTime);
  
  if (!doesCrossMidnight) {
    // No split needed - return single entry
    const durationMinutes = calculateDuration(startTime, endTime, false);
    return {
      entries: [
        {
          date,
          startTime,
          endTime,
          durationMinutes,
          isSplitEntry: false,
        },
      ],
      totalMinutes: durationMinutes,
    };
  }
  
  // Calculate duration for first part (until midnight)
  const firstDuration = calculateDuration(startTime, '23:59:59', false);
  
  // Calculate duration for second part (after midnight)
  const secondDuration = calculateDuration('00:00:00', endTime, false);
  
  const nextDate = addDays(date, 1);
  
  return {
    entries: [
      {
        date,
        startTime,
        endTime: '23:59:59',
        durationMinutes: firstDuration,
        isSplitEntry: true,
      },
      {
        date: nextDate,
        startTime: '00:00:00',
        endTime,
        durationMinutes: secondDuration,
        isSplitEntry: true,
      },
    ],
    totalMinutes: firstDuration + secondDuration,
  };
}

/**
 * Calculate hours by type (day/evening/night)
 * Based on company-defined working hour rules
 * 
 * @param startTime - Entry start time
 * @param endTime - Entry end time
 * @param workingHourRules - Array of working hour rules from database
 * @returns Object with minutes per hour type
 */
export interface WorkingHourRule {
  hourType: 'DAY' | 'EVENING' | 'NIGHT';
  startTime: string;
  endTime: string;
  multiplier: number;
}

export interface HourTypeBreakdown {
  dayMinutes: number;
  eveningMinutes: number;
  nightMinutes: number;
  totalMinutes: number;
  compensatedHours: number; // Weighted by multipliers
}

export function calculateHourTypes(
  startTime: string,
  endTime: string,
  workingHourRules: WorkingHourRule[]
): HourTypeBreakdown {
  const startMinutes = timeToMinutes(startTime);
  const endMinutes = timeToMinutes(endTime);
  
  const breakdown: HourTypeBreakdown = {
    dayMinutes: 0,
    eveningMinutes: 0,
    nightMinutes: 0,
    totalMinutes: 0,
    compensatedHours: 0,
  };
  
  // Handle midnight crossing
  const crosses = endMinutes < startMinutes;
  const totalDuration = crosses
    ? (24 * 60 - startMinutes) + endMinutes
    : endMinutes - startMinutes;
  
  breakdown.totalMinutes = totalDuration;
  
  // For each minute in the entry, determine which hour type it belongs to
  for (let i = 0; i < totalDuration; i++) {
    const currentMinute = (startMinutes + i) % (24 * 60);
    
    // Find which rule this minute falls into
    const rule = findApplicableRule(currentMinute, workingHourRules);
    
    if (rule) {
      if (rule.hourType === 'DAY') {
        breakdown.dayMinutes++;
      } else if (rule.hourType === 'EVENING') {
        breakdown.eveningMinutes++;
      } else if (rule.hourType === 'NIGHT') {
        breakdown.nightMinutes++;
      }
    }
  }
  
  // Calculate compensated hours (weighted by multipliers)
  let compensatedMinutes = 0;
  for (const rule of workingHourRules) {
    let minutes = 0;
    if (rule.hourType === 'DAY') minutes = breakdown.dayMinutes;
 else if (rule.hourType === 'EVENING') minutes = breakdown.eveningMinutes;
    else if (rule.hourType === 'NIGHT') minutes = breakdown.nightMinutes;
    
    compensatedMinutes += minutes * rule.multiplier;
  }
  
  breakdown.compensatedHours = compensatedMinutes / 60;
  
  return breakdown;
}

/**
 * Find which working hour rule applies to a specific minute of the day
 * @param minuteOfDay - Minute since midnight (0-1439)
 * @param rules - Working hour rules
 * @returns Applicable rule or undefined
 */
function findApplicableRule(
  minuteOfDay: number,
  rules: WorkingHourRule[]
): WorkingHourRule | undefined {
  for (const rule of rules) {
    const ruleStart = timeToMinutes(rule.startTime);
    const ruleEnd = timeToMinutes(rule.endTime);
    
    // Handle midnight crossing rules
    if (ruleEnd < ruleStart) {
      // Rule crosses midnight (e.g., 22:00 - 06:00)
      if (minuteOfDay >= ruleStart || minuteOfDay < ruleEnd) {
        return rule;
      }
    } else {
      // Normal rule (e.g., 06:00 - 18:00)
      if (minuteOfDay >= ruleStart && minuteOfDay < ruleEnd) {
        return rule;
      }
    }
  }
  
  return undefined;
}

/**
 * Validate that a time entry doesn't overlap with existing entries
 * @param date - Entry date
 * @param startTime - Entry start time
 * @param endTime - Entry end time
 * @param existingEntries - Array of existing entries for the same date
 * @param excludeId - Optional entry ID to exclude (for updates)
 * @returns true if no overlap, false if overlap detected
 */
export interface ExistingEntry {
  id: string;
  startTime: string;
  endTime: string;
}

export function detectOverlap(
  startTime: string,
  endTime: string,
  existingEntries: ExistingEntry[],
  excludeId?: string
): { hasOverlap: boolean; overlappingEntry?: ExistingEntry } {
  const newStart = timeToMinutes(startTime);
  const newEnd = timeToMinutes(endTime);
  const newCrosses = newEnd < newStart;
  
  for (const entry of existingEntries) {
    // Skip if this is the entry being updated
    if (excludeId && entry.id === excludeId) {
      continue;
    }
    
    const existingStart = timeToMinutes(entry.startTime);
    const existingEnd = timeToMinutes(entry.endTime);
    const existingCrosses = existingEnd < existingStart;
    
    // Check for overlap
    if (newCrosses && existingCrosses) {
      // Both cross midnight - they overlap
      return { hasOverlap: true, overlappingEntry: entry };
    }
    
    if (newCrosses) {
      // New entry crosses midnight
      if (existingStart >= newStart || existingEnd <= newEnd) {
        return { hasOverlap: true, overlappingEntry: entry };
      }
    }
    
    if (existingCrosses) {
      // Existing entry crosses midnight
      if (newStart >= existingStart || newEnd <= existingEnd) {
        return { hasOverlap: true, overlappingEntry: entry };
      }
    }
    
    // Neither crosses midnight - standard overlap check
    if (newStart < existingEnd && existingStart < newEnd) {
      return { hasOverlap: true, overlappingEntry: entry };
    }
  }
  
  return { hasOverlap: false };
}
