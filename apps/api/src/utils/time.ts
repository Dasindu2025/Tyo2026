/**
 * Date and time utility functions for time entry calculations
 */

/**
 * Check if a time range crosses midnight
 * @param startTime - Start time (HH:MM format)
 * @param endTime - End time (HH:MM format)
 * @returns true if range crosses midnight
 */
export function crossesMidnight(startTime: string, endTime: string): boolean {
  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);
  
  const startMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;
  
  return endMinutes <= startMinutes;
}

/**
 * Calculate duration between two times in minutes
 * @param startTime - Start time (HH:MM)
 * @param endTime - End time (HH:MM)
 * @param crossesMidnight - Whether the range crosses midnight
 * @returns Duration in minutes
 */
export function calculateDuration(
  startTime: string,
  endTime: string,
  crossesMidnight: boolean = false
): number {
  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);
  
  const startMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;
  
  if (crossesMidnight) {
    // Minutes until midnight + minutes after midnight
    return (24 * 60 - startMinutes) + endMinutes;
  }
  
  return endMinutes - startMinutes;
}

/**
 * Add days to a date
 * @param date - Date string (YYYY-MM-DD)
 * @param days - Number of days to add
 * @returns New date string
 */
export function addDays(date: string, days: number): string {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

/**
 * Format time to HH:MM
 * @param hours - Hour (0-23)
 * @param minutes - Minute (0-59)
 * @returns Formatted time string
 */
export function formatTime(hours: number, minutes: number): string {
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
}

/**
 * Convert time string to minutes since midnight
 * @param time - Time string (HH:MM)
 * @returns Minutes since midnight
 */
export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Convert minutes to time string
 * @param minutes - Minutes since midnight
 * @returns Time string (HH:MM)
 */
export function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return formatTime(hours, mins);
}

/**
 * Check if a date is in the future
 * @param date - Date string (YYYY-MM-DD)
 * @returns true if date is in the future
 */
export function isFutureDate(date: string): boolean {
  const inputDate = new Date(date);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  inputDate.setHours(0, 0, 0, 0);
  
  return inputDate > today;
}

/**
 * Get current date in YYYY-MM-DD format
 * @returns Current date string
 */
export function getCurrentDate(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Check if two time ranges overlap
 * @param start1 - First range start time
 * @param end1 - First range end time
 * @param start2 - Second range start time
 * @param end2 - Second range end time
 * @returns true if ranges overlap
 */
export function timeRangesOverlap(
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean {
  const s1 = timeToMinutes(start1);
  const e1 = timeToMinutes(end1);
  const s2 = timeToMinutes(start2);
  const e2 = timeToMinutes(end2);
  
  // Handle midnight crossing
  const crosses1 = e1 < s1;
  const crosses2 = e2 < s2;
  
  if (crosses1 && crosses2) {
    // Both cross midnight - they overlap
    return true;
  }
  
  if (crosses1) {
    // First crosses midnight: overlaps if second starts before midnight or ends after midnight
    return s2 >= s1 || e2 <= e1;
  }
  
  if (crosses2) {
    // Second crosses midnight: overlaps if first starts before midnight or ends after midnight  
    return s1 >= s2 || e1 <= e2;
  }
  
  // Neither crosses midnight: standard overlap check
  return s1 < e2 && s2 < e1;
}
