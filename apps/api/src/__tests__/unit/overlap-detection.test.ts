import { describe, it, expect } from 'vitest';
import { detectOverlap } from '../../services/time-entry-calculator.service';

describe('Overlap Detection', () => {
  const existingEntries = [
    {
      id: '1',
      entryDate: '2026-01-20',
      startTime: '09:00',
      endTime: '12:00',
    },
    {
      id: '2',
      entryDate: '2026-01-20',
      startTime: '14:00',
      endTime: '17:00',
    },
    {
      id: '3',
      entryDate: '2026-01-21',
      startTime: '10:00',
      endTime: '15:00',
    },
  ];

  describe('No Overlap Scenarios', () => {
    it('should detect no overlap for different dates', () => {
      const result = detectOverlap(
        '2026-01-22',
        '09:00',
       '12:00',
        existingEntries
      );

      expect(result.hasOverlap).toBe(false);
      expect(result.overlappingEntry).toBeUndefined();
    });

    it('should detect no overlap for time before existing entries', () => {
      const result = detectOverlap(
        '2026-01-20',
        '07:00',
        '08:00',
        existingEntries
      );

      expect(result.hasOverlap).toBe(false);
    });

    it('should detect no overlap for time after existing entries', () => {
      const result = detectOverlap(
        '2026-01-20',
        '18:00',
        '20:00',
        existingEntries
      );

      expect(result.hasOverlap).toBe(false);
    });

    it('should detect no overlap for time between existing entries', () => {
      const result = detectOverlap(
        '2026-01-20',
        '12:30',
        '13:30',
        existingEntries
      );

      expect(result.hasOverlap).toBe(false);
    });

    it('should detect no overlap for adjacent entries (end = start)', () => {
      const result = detectOverlap(
        '2026-01-20',
        '12:00',
        '14:00',
        existingEntries
      );

      expect(result.hasOverlap).toBe(false);
    });
  });

  describe('Overlap Scenarios', () => {
    it('should detect complete overlap (exact same time)', () => {
      const result = detectOverlap(
        '2026-01-20',
        '09:00',
        '12:00',
        existingEntries
      );

      expect(result.hasOverlap).toBe(true);
      expect(result.overlappingEntry).toBeDefined();
      expect(result.overlappingEntry?.id).toBe('1');
    });

    it('should detect partial overlap (start within existing)', () => {
      const result = detectOverlap(
        '2026-01-20',
        '10:00',
        '13:00',
        existingEntries
      );

      expect(result.hasOverlap).toBe(true);
      expect(result.overlappingEntry?.id).toBe('1');
    });

    it('should detect partial overlap (end within existing)', () => {
      const result = detectOverlap(
        '2026-01-20',
        '08:00',
        '10:00',
        existingEntries
      );

      expect(result.hasOverlap).toBe(true);
      expect(result.overlappingEntry?.id).toBe('1');
    });

    it('should detect entry contained within existing', () => {
      const result = detectOverlap(
        '2026-01-20',
        '10:00',
        '11:00',
        existingEntries
      );

      expect(result.hasOverlap).toBe(true);
      expect(result.overlappingEntry?.id).toBe('1');
    });

    it('should detect entry containing existing', () => {
      const result = detectOverlap(
        '2026-01-20',
        '08:00',
        '13:00',
        existingEntries
      );

      expect(result.hasOverlap).toBe(true);
      expect(result.overlappingEntry?.id).toBe('1');
    });

    it('should detect overlap with second entry', () => {
      const result = detectOverlap(
        '2026-01-20',
        '15:00',
        '18:00',
        existingEntries
      );

      expect(result.hasOverlap).toBe(true);
      expect(result.overlappingEntry?.id).toBe('2');
    });

    it('should detect overlap on different date', () => {
      const result = detectOverlap(
        '2026-01-21',
        '14:00',
        '16:00',
        existingEntries
      );

      expect(result.hasOverlap).toBe(true);
      expect(result.overlappingEntry?.id).toBe('3');
    });
  });

  describe('Exclude Current Entry (for Updates)', () => {
    it('should not detect overlap with itself when updating', () => {
      const result = detectOverlap(
        '2026-01-20',
        '09:00',
        '12:00',
        existingEntries,
        '1' // Exclude ID 1
      );

      expect(result.hasOverlap).toBe(false);
    });

    it('should still detect overlap with other entries when excluding self', () => {
      const result = detectOverlap(
        '2026-01-20',
        '09:00',
        '15:00', // Overlaps with both entry 1 and 2
        existingEntries,
        '1' // Exclude ID 1
      );

      expect(result.hasOverlap).toBe(true);
      expect(result.overlappingEntry?.id).toBe('2'); // Should detect overlap with entry 2
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty existing entries', () => {
      const result = detectOverlap(
        '2026-01-20',
        '09:00',
        '12:00',
        []
      );

      expect(result.hasOverlap).toBe(false);
    });

    it('should handle single minute overlap', () => {
      const result = detectOverlap(
        '2026-01-20',
        '11:59',
        '13:00',
        existingEntries
      );

      expect(result.hasOverlap).toBe(true);
      expect(result.overlappingEntry?.id).toBe('1');
    });

    it('should handle midnight boundary', () => {
      const midnightEntries = [
        {
          id: '4',
          entryDate: '2026-01-20',
          startTime: '22:00',
          endTime: '23:59',
        },
      ];

      const result = detectOverlap(
        '2026-01-20',
        '23:00',
        '23:59',
        midnightEntries
      );

      expect(result.hasOverlap).toBe(true);
      expect(result.overlappingEntry?.id).toBe('4');
    });

    it('should handle consecutive entries without overlap', () => {
      const consecutiveEntries = [
        {
          id: '5',
          entryDate: '2026-01-20',
          startTime: '08:00',
          endTime: '12:00',
        },
        {
          id: '6',
          entryDate: '2026-01-20',
          startTime: '12:00', // Starts exactly when previous ends
          endTime: '16:00',
        },
      ];

      const result = detectOverlap(
        '2026-01-20',
        '12:00',
        '16:00',
        consecutiveEntries,
        '6'
      );

      expect(result.hasOverlap).toBe(false);
    });
  });

  describe('Multiple Overlaps', () => {
    it('should return first overlapping entry when multiple overlaps exist', () => {
      const multipleEntries = [
        {
          id: '7',
          entryDate: '2026-01-20',
          startTime: '09:00',
          endTime: '12:00',
        },
        {
          id: '8',
          entryDate: '2026-01-20',
          startTime: '11:00',
          endTime: '14:00',
        },
      ];

      const result = detectOverlap(
        '2026-01-20',
        '10:00',
        '13:00',
        multipleEntries
      );

      expect(result.hasOverlap).toBe(true);
      expect(result.overlappingEntry?.id).toBe('7'); // First match
    });
  });
});
