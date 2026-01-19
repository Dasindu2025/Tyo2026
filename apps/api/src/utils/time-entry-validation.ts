import { z } from 'zod';
import { isFutureDate } from './time';

/**
 * Time format validation (HH:MM)
 */
const timeFormatRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;

export const timeSchema = z.string()
  .regex(timeFormatRegex, 'Time must be in HH:MM format (24-hour)')
  .refine((time) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours >= 0 && hours < 24 && minutes >= 0 && minutes < 60;
  }, 'Invalid time value');

/**
 * Date format validation (YYYY-MM-DD)
 */
export const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
  .refine((date) => !isFutureDate(date), 'Cannot create entries for future dates');

/**
 * Create time entry schema
 */
export const createTimeEntrySchema = z.object({
  projectId: z.string().uuid('Invalid project ID'),
  workplaceId: z.string().uuid('Invalid workplace ID'),
  entryDate: dateSchema,
  startTime: timeSchema,
  endTime: timeSchema,
  notes: z.string().max(1000).optional(),
}).refine((data) => {
  // Validate that start and end times are different
  return data.startTime !== data.endTime;
}, {
  message: 'Start time and end time must be different',
  path: ['endTime'],
});

/**
 * Update time entry schema (same as create but all fields optional except ID)
 */
export const updateTimeEntrySchema = z.object({
  projectId: z.string().uuid().optional(),
  workplaceId: z.string().uuid().optional(),
  entryDate: dateSchema.optional(),
  startTime: timeSchema.optional(),
  endTime: timeSchema.optional(),
  notes: z.string().max(1000).optional(),
}).refine((data) => {
  // If both times are provided, validate they're different
  if (data.startTime && data.endTime) {
    return data.startTime !== data.endTime;
  }
  return true;
}, {
  message: 'Start time and end time must be different',
});

/**
 * Query time entries schema
 */
export const queryTimeEntriesSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  projectId: z.string().uuid().optional(),
  workplaceId: z.string().uuid().optional(),
  status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
  limit: z.string().transform(Number).pipe(z.number().min(1).max(100)).optional(),
  offset: z.string().transform(Number).pipe(z.number().min(0)).optional(),
});

export type CreateTimeEntryInput = z.infer<typeof createTimeEntrySchema>;
export type UpdateTimeEntryInput = z.infer<typeof updateTimeEntrySchema>;
export type QueryTimeEntriesInput = z.infer<typeof queryTimeEntriesSchema>;
