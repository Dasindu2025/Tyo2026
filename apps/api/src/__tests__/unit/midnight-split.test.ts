import { describe, it, expect } from 'vitest';
import { splitMidnightEntry } from '../../services/time-entry-calculator.service';

describe('Midnight-Split Calculation', () => {
  describe('Single Entry (No Split)', () => {
    it('should return single entry for same-day time range', () => {
      const result = splitMidnightEntry('2026-01-20', '09:00', '17:00');
      
      expect(result.doesCrossMidnight).toBe(false);
      expect(result.entries).toHaveLength(1);
      expect(result.entries[0]).toEqual({
        entryDate: '2026-01-20',
        startTime: '09:00',
        endTime: '17:00',
        durationMinutes: 480,
      });
    });

    it('should handle edge case: 00:00 to 23:59', () => {
      const result = splitMidnightEntry('2026-01-20', '00:00', '23:59');
      
      expect(result.doesCrossMidnight).toBe(false);
      expect(result.entries).toHaveLength(1);
      expect(result.entries[0].durationMinutes).toBe(1439);
    });
  });

  describe('Split Entry (Crosses Midnight)', () => {
    it('should split entry crossing midnight', () => {
      const result = splitMidnightEntry('2026-01-20', '22:00', '02:00');
      
      expect(result.doesCrossMidnight).toBe(true);
      expect(result.entries).toHaveLength(2);

      // First entry: Jan 20, 22:00 - 23:59
      expect(result.entries[0]).toEqual({
        entryDate: '2026-01-20',
        startTime: '22:00',
        endTime: '23:59',
        durationMinutes: 120,
      });

      // Second entry: Jan 21, 00:00 - 02:00
      expect(result.entries[1]).toEqual({
        entryDate: '2026-01-21',
        startTime: '00:00',
        endTime: '02:00',
        durationMinutes: 120,
      });
    });

    it('should handle full 24-hour entry', () => {
      const result = splitMidnightEntry('2026-01-20', '00:00', '00:00');
      
      expect(result.doesCrossMidnight).toBe(true);
      expect(result.entries).toHaveLength(2);
      
      const totalMinutes = result.entries.reduce((sum, e) => sum + e.durationMinutes, 0);
      expect(totalMinutes).toBe(1440); // 24 hours
    });

    it('should handle midnight boundary exactly', () => {
      const result = splitMidnightEntry('2026-01-20', '23:00', '01:00');
      
      expect(result.doesCrossMidnight).toBe(true);
      expect(result.entries).toHaveLength(2);

      // First entry: 23:00 - 23:59 = 60 minutes
      expect(result.entries[0].durationMinutes).toBe(60);
      
      // Second entry: 00:00 - 01:00 = 60 minutes
      expect(result.entries[1].durationMinutes).toBe(60);
    });

    it('should handle entry ending exactly at midnight', () => {
      const result = splitMidnightEntry('2026-01-20', '20:00', '00:00');
      
      expect(result.doesCrossMidnight).toBe(true);
      expect(result.entries).toHaveLength(2);

      // First entry: 20:00 - 23:59
      expect(result.entries[0]).toMatchObject({
        entryDate: '2026-01-20',
        startTime: '20:00',
        endTime: '23:59',
      });

      // Second entry: 00:00 - 00:00 (1 minute)
      expect(result.entries[1]).toMatchObject({
        entryDate: '2026-01-21',
        startTime: '00:00',
        endTime: '00:00',
        durationMinutes: 1,
      });
    });
  });

  describe('Date Calculations', () => {
    it('should correctly increment date for next-day entry', () => {
      const result = splitMidnightEntry('2026-01-31', '23:00', '01:00');
      
      expect(result.entries[0].entryDate).toBe('2026-01-31');
      expect(result.entries[1].entryDate).toBe('2026-02-01');
    });

    it('should handle month transition', () => {
      const result = splitMidnightEntry('2026-12-31', '23:00', '01:00');
      
      expect(result.entries[0].entryDate).toBe('2026-12-31');
      expect(result.entries[1].entryDate).toBe('2027-01-01');
    });
  });

  describe('Edge Cases', () => {
    it('should handle 1 minute before midnight', () => {
      const result = splitMidnightEntry('2026-01-20', '23:59', '00:30');
      
      expect(result.doesCrossMidnight).toBe(true);
      expect(result.entries[0].durationMinutes).toBe(1);
      expect(result.entries[1].durationMinutes).toBe(30);
    });

    it('should handle very short overnight entry', () => {
      const result = splitMidnightEntry('2026-01-20', '23:59', '00:01');
      
      expect(result.doesCrossMidnight).toBe(true);
      expect(result.entries).toHaveLength(2);
      expect(result.entries[0].durationMinutes).toBe(1);
      expect(result.entries[1].durationMinutes).toBe(1);
    });
  });
});
