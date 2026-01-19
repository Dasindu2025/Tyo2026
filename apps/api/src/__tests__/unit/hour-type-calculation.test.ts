import { describe, it, expect } from 'vitest';
import { calculateHourTypes } from '../../services/time-entry-calculator.service';

const testWorkingHourRules = [
  { hourType: 'DAY', startTime: '06:00', endTime: '18:00', multiplier: 1.0 },
  { hourType: 'EVENING', startTime: '18:00', endTime: '22:00', multiplier: 1.15 },
  { hourType: 'NIGHT', startTime: '22:00', endTime: '06:00', multiplier: 1.5 },
];

describe('Hour Type Calculation', () => {
  describe('Pure Hour Types', () => {
    it('should calculate pure day hours', () => {
      const result = calculateHourTypes('08:00', '16:00', testWorkingHourRules);
      
      expect(result.dayMinutes).toBe(480); // 8 hours
      expect(result.eveningMinutes).toBe(0);
      expect(result.nightMinutes).toBe(0);
    });

    it('should calculate pure evening hours', () => {
      const result = calculateHourTypes('18:00', '22:00', testWorkingHourRules);
      
      expect(result.dayMinutes).toBe(0);
      expect(result.eveningMinutes).toBe(240); // 4 hours
      expect(result.nightMinutes).toBe(0);
    });

    it('should calculate pure night hours (before midnight)', () => {
      const result = calculateHourTypes('22:00', '23:59', testWorkingHourRules);
      
      expect(result.dayMinutes).toBe(0);
      expect(result.eveningMinutes).toBe(0);
      expect(result.nightMinutes).toBe(120);
    });

    it('should calculate pure night hours (after midnight)', () => {
      const result = calculateHourTypes('00:00', '06:00', testWorkingHourRules);
      
      expect(result.dayMinutes).toBe(0);
      expect(result.eveningMinutes).toBe(0);
      expect(result.nightMinutes).toBe(360); // 6 hours
    });
  });

  describe('Mixed Hour Types', () => {
    it('should calculate day + evening hours', () => {
      const result = calculateHourTypes('16:00', '20:00', testWorkingHourRules);
      
      expect(result.dayMinutes).toBe(120); // 16:00-18:00 = 2 hours
      expect(result.eveningMinutes).toBe(120); // 18:00-20:00 = 2 hours
      expect(result.nightMinutes).toBe(0);
    });

    it('should calculate evening + night hours', () => {
      const result = calculateHourTypes('20:00', '23:00', testWorkingHourRules);
      
      expect(result.dayMinutes).toBe(0);
      expect(result.eveningMinutes).toBe(120); // 20:00-22:00 = 2 hours
      expect(result.nightMinutes).toBe(60); // 22:00-23:00 = 1 hour
    });

    it('should calculate all three hour types', () => {
      const result = calculateHourTypes('17:00', '23:00', testWorkingHourRules);
      
      expect(result.dayMinutes).toBe(60); // 17:00-18:00 = 1 hour
      expect(result.eveningMinutes).toBe(240); // 18:00-22:00 = 4 hours
      expect(result.nightMinutes).toBe(60); // 22:00-23:00 = 1 hour
    });
  });

  describe('Boundary Cases', () => {
    it('should handle exact boundary times', () => {
      const result = calculateHourTypes('18:00', '18:00', testWorkingHourRules);
      
      // Should be 0 duration, all zeros
      expect(result.dayMinutes).toBe(0);
      expect(result.eveningMinutes).toBe(0);
      expect(result.nightMinutes).toBe(0);
    });

    it('should handle 1 minute at boundary', () => {
      const result = calculateHourTypes('17:59', '18:01', testWorkingHourRules);
      
      expect(result.dayMinutes).toBe(1); // 17:59-18:00
      expect(result.eveningMinutes).toBe(1); // 18:00-18:01
    });

    it('should correctly categorize time at exact rule start', () => {
      const result = calculateHourTypes('06:00', '07:00', testWorkingHourRules);
      
      expect(result.dayMinutes).toBe(60);
      expect(result.eveningMinutes).toBe(0);
      expect(result.nightMinutes).toBe(0);
    });

    it('should correctly categorize time at exact rule end', () => {
      const result = calculateHourTypes('17:00', '18:00', testWorkingHourRules);
      
      expect(result.dayMinutes).toBe(60);
      expect(result.eveningMinutes).toBe(0);
    });
  });

  describe('Night Hours Spanning Midnight', () => {
    it('should handle night hours before midnight', () => {
      const result = calculateHourTypes('22:00', '23:00', testWorkingHourRules);
      
      expect(result.nightMinutes).toBe(60);
    });

    it('should handle night hours after midnight', () => {
      const result = calculateHourTypes('00:00', '05:00', testWorkingHourRules);
      
      expect(result.nightMinutes).toBe(300); // 5 hours
    });

    it('should handle boundary at midnight', () => {
      const result = calculateHourTypes('05:00', '06:00', testWorkingHourRules);
      
      expect(result.nightMinutes).toBe(60);
      expect(result.dayMinutes).toBe(0);
    });
  });

  describe('Full Shifts', () => {
    it('should calculate standard 8-hour day shift', () => {
      const result = calculateHourTypes('09:00', '17:00', testWorkingHourRules);
      
      expect(result.dayMinutes).toBe(480);
      expect(result.eveningMinutes).toBe(0);
      expect(result.nightMinutes).toBe(0);
    });

    it('should calculate evening shift', () => {
      const result = calculateHourTypes('14:00', '22:00', testWorkingHourRules);
      
      expect(result.dayMinutes).toBe(240); // 14:00-18:00 = 4 hours
      expect(result.eveningMinutes).toBe(240); // 18:00-22:00 = 4 hours
      expect(result.nightMinutes).toBe(0);
    });

    it('should calculate overnight shift (part 1)', () => {
      // Night shift: 22:00 - 23:59 (first day)
      const result = calculateHourTypes('22:00', '23:59', testWorkingHourRules);
      
      expect(result.nightMinutes).toBe(120);
    });

    it('should calculate overnight shift (part 2)', () => {
      // Night shift: 00:00 - 06:00 (second day)
      const result = calculateHourTypes('00:00', '06:00', testWorkingHourRules);
      
      expect(result.nightMinutes).toBe(360);
    });
  });

  describe('Custom Working Hour Rules', () => {
    it('should work with different rule boundaries', () => {
      const customRules = [
        { hourType: 'DAY', startTime: '08:00', endTime: '20:00', multiplier: 1.0 },
        { hourType: 'NIGHT', startTime: '20:00', endTime: '08:00', multiplier: 1.5 },
      ];

      const result = calculateHourTypes('19:00', '21:00', customRules);
      
      expect(result.dayMinutes).toBe(60); // 19:00-20:00
      expect(result.nightMinutes).toBe(60); // 20:00-21:00
    });

    it('should handle single rule type (all day)', () => {
      const singleRule = [
        { hourType: 'DAY', startTime: '00:00', endTime: '23:59', multiplier: 1.0 },
      ];

      const result = calculateHourTypes('10:00', '14:00', singleRule);
      
      expect(result.dayMinutes).toBe(240);
    });
  });
});
