import { 
  splitMidnightEntry, 
  calculateHourTypes, 
  detectOverlap,
  WorkingHourRule 
} from '../services/time-entry-calculator.service';
import { crossesMidnight, calculateDuration, timeRangesOverlap } from '../utils/time';

describe('Time Entry Calculator Service', () => {
  
  describe('splitMidnightEntry', () => {
    test('should not split entry within same day', () => {
      const result = splitMidnightEntry('2026-01-19', '09:00', '17:00');
      
      expect(result.entries).toHaveLength(1);
      expect(result.entries[0].isSplitEntry).toBe(false);
      expect(result.entries[0].date).toBe('2026-01-19');
      expect(result.totalMinutes).toBe(480); // 8 hours
    });
    
    test('should split entry crossing midnight', () => {
      const result = splitMidnightEntry('2026-01-18', '21:00', '02:00');
      
      expect(result.entries).toHaveLength(2);
      
      // First entry (Saturday 21:00 - 23:59:59)
      expect(result.entries[0].date).toBe('2026-01-18');
      expect(result.entries[0].startTime).toBe('21:00');
      expect(result.entries[0].endTime).toBe('23:59:59');
      expect(result.entries[0].isSplitEntry).toBe(true);
      expect(result.entries[0].durationMinutes).toBe(179); // ~3 hours
      
      // Second entry (Sunday 00:00 - 02:00)
      expect(result.entries[1].date).toBe('2026-01-19');
      expect(result.entries[1].startTime).toBe('00:00:00');
      expect(result.entries[1].endTime).toBe('02:00');
      expect(result.entries[1].isSplitEntry).toBe(true);
      expect(result.entries[1].durationMinutes).toBe(120); // 2 hours
      
      // Total duration
      expect(result.totalMinutes).toBe(299); // ~5 hours total
    });
    
    test('should handle edge case: 23:00 to 01:00', () => {
      const result = splitMidnightEntry('2026-01-18', '23:00', '01:00');
      
      expect(result.entries).toHaveLength(2);
      expect(result.entries[0].durationMinutes).toBe(59); // 23:00-23:59
      expect(result.entries[1].durationMinutes).toBe(60); // 00:00-01:00
      expect(result.totalMinutes).toBe(119); // ~2 hours
    });
  });
  
  describe('calculateHourTypes', () => {
    const workingHourRules: WorkingHourRule[] = [
      { hourType: 'DAY', startTime: '06:00', endTime: '18:00', multiplier: 1.0 },
      { hourType: 'EVENING', startTime: '18:00', endTime: '22:00', multiplier: 1.25 },
      { hourType: 'NIGHT', startTime: '22:00', endTime: '06:00', multiplier: 1.5 },
    ];
    
    test('should calculate all day hours', () => {
      const result = calculateHourTypes('09:00', '17:00', workingHourRules);
      
      expect(result.dayMinutes).toBe(480); // 8 hours
      expect(result.eveningMinutes).toBe(0);
      expect(result.nightMinutes).toBe(0);
      expect(result.totalMinutes).toBe(480);
    });
    
    test('should calculate mixed day and evening hours', () => {
      const result = calculateHourTypes('16:00', '20:00', workingHourRules);
      
      expect(result.dayMinutes).toBe(120); // 16:00-18:00 (2 hours)
      expect(result.eveningMinutes).toBe(120); // 18:00-20:00 (2 hours)
      expect(result.nightMinutes).toBe(0);
      expect(result.totalMinutes).toBe(240);
    });
    
    test('should calculate all night hours', () => {
      const result = calculateHourTypes('22:00', '04:00', workingHourRules);
      
      expect(result.dayMinutes).toBe(0);
      expect(result.eveningMinutes).toBe(0);
      expect(result.nightMinutes).toBe(360); // 6 hours (crosses midnight)
      expect(result.totalMinutes).toBe(360);
    });
    
    test('should calculate complex mix: day + evening + night', () => {
      const result = calculateHourTypes('17:00', '23:00', workingHourRules);
      
      expect(result.dayMinutes).toBe(60); // 17:00-18:00
      expect(result.eveningMinutes).toBe(240); // 18:00-22:00 (4 hours)
      expect(result.nightMinutes).toBe(60); // 22:00-23:00
      expect(result.totalMinutes).toBe(360);
    });
    
    test('should calculate compensated hours with multipliers', () => {
      const result = calculateHourTypes('17:00', '23:00', workingHourRules);
      
      // Day: 60 min * 1.0 = 60
      // Evening: 240 min * 1.25 = 300
      // Night: 60 min * 1.5 = 90
      // Total: 450 min = 7.5 hours compensated
      expect(result.compensatedHours).toBeCloseTo(7.5, 1);
    });
  });
  
  describe('detectOverlap', () => {
    const existingEntries = [
      { id: '1', startTime: '09:00', endTime: '12:00' },
      { id: '2', startTime: '14:00', endTime: '17:00' },
    ];
    
    test('should detect no overlap for non-overlapping time', () => {
      const result = detectOverlap('08:00', '09:00', existingEntries);
      expect(result.hasOverlap).toBe(false);
    });
    
    test('should detect overlap with existing entry', () => {
      const result = detectOverlap('10:00', '11:00', existingEntries);
      expect(result.hasOverlap).toBe(true);
      expect(result.overlappingEntry?.id).toBe('1');
    });
    
    test('should detect partial overlap at start', () => {
      const result = detectOverlap('08:00', '10:00', existingEntries);
      expect(result.hasOverlap).toBe(true);
    });
    
    test('should detect partial overlap at end', () => {
      const result = detectOverlap('11:00', '13:00', existingEntries);
      expect(result.hasOverlap).toBe(true);
    });
    
    test('should not detect overlap when time is adjacent', () => {
      const result = detectOverlap('12:00', '14:00', existingEntries);
      expect(result.hasOverlap).toBe(false);
    });
    
    test('should exclude specified entry ID', () => {
      const result = detectOverlap('10:00', '11:00', existingEntries, '1');
      expect(result.hasOverlap).toBe(false); // Excludes entry 1
    });
    
    test('should detect overlap with midnight-crossing entries', () => {
      const midnightEntries = [
        { id: '3', startTime: '22:00', endTime: '02:00' },
      ];
      
      const result1 = detectOverlap('23:00', '01:00', midnightEntries);
      expect(result1.hasOverlap).toBe(true);
      
      const result2 = detectOverlap('00:00', '04:00', midnightEntries);
      expect(result2.hasOverlap).toBe(true);
    });
  });
  
  describe('Time utility functions', () => {
    test('crossesMidnight should detect midnight crossing', () => {
      expect(crossesMidnight('23:00', '02:00')).toBe(true);
      expect(crossesMidnight('09:00', '17:00')).toBe(false);
      expect(crossesMidnight('00:00', '23:59')).toBe(false);
    });
    
    test('calculateDuration should calculate correct minutes', () => {
      expect(calculateDuration('09:00', '17:00')).toBe(480); // 8 hours
      expect(calculateDuration('23:00', '02:00', true)).toBe(180); // 3 hours crossing midnight
    });
    
    test('timeRangesOverlap should detect overlaps correctly', () => {
      expect(timeRangesOverlap('09:00', '12:00', '10:00', '11:00')).toBe(true);
      expect(timeRangesOverlap('09:00', '12:00', '13:00', '14:00')).toBe(false);
      expect(timeRangesOverlap('09:00', '12:00', '12:00', '14:00')).toBe(false);
    });
  });
});

// Integration tests
describe('Time Entry Integration Tests', () => {
  test('Complete midnight-split scenario', () => {
    // Saturday 21:00 PM - Sunday 02:00 AM
    const result = splitMidnightEntry('2026-01-18', '21:00', '02:00');
    
    expect(result.entries).toHaveLength(2);
    
    // Verify Saturday entry
    expect(result.entries[0].date).toBe('2026-01-18');
    expect(result.entries[0].durationMinutes).toBe(179); // 21:00-23:59
    
    // Verify Sunday entry
    expect(result.entries[1].date).toBe('2026-01-19');
    expect(result.entries[1].durationMinutes).toBe(120); // 00:00-02:00
    
    // Calculate hour types for each entry
    const rules: WorkingHourRule[] = [
      { hourType: 'DAY', startTime: '06:00', endTime: '18:00', multiplier: 1.0 },
      { hourType: 'EVENING', startTime: '18:00', endTime: '22:00', multiplier: 1.25 },
      { hourType: 'NIGHT', startTime: '22:00', endTime: '06:00', multiplier: 1.5 },
    ];
    
    const saturdayHours = calculateHourTypes('21:00', '23:59:59', rules);
    const sundayHours = calculateHourTypes('00:00:00', '02:00', rules);
    
    // Saturday should be evening + night
    expect(saturdayHours.eveningMinutes).toBe(60); // 21:00-22:00
    expect(saturdayHours.nightMinutes).toBeGreaterThan(0); // 22:00-23:59
    
    // Sunday should be all night
    expect(sundayHours.nightMinutes).toBe(120); // 00:00-02:00 (all night)
  });
});

export {};
