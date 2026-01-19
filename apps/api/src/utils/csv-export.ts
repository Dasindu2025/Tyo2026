/**
 * CSV Export Utility
 * Converts data to CSV format for download
 */

export interface CSVColumn {
  key: string;
  header: string;
  formatter?: (value: any) => string;
}

/**
 * Convert data to CSV string
 * @param data - Array of objects to export
 * @param columns - Column definitions
 * @returns CSV string
 */
export function generateCSV(data: any[], columns: CSVColumn[]): string {
  if (data.length === 0) {
    return '';
  }
  
  // Create header row
  const headers = columns.map(col => escapeCSVValue(col.header));
  const rows = [headers.join(',')];
  
  // Create data rows
  for (const item of data) {
    const values = columns.map(col => {
      let value = item[col.key];
      
      // Apply formatter if provided
      if (col.formatter) {
        value = col.formatter(value);
      }
      
      return escapeCSVValue(String(value ?? ''));
    });
    
    rows.push(values.join(','));
  }
  
  return rows.join('\n');
}

/**
 * Escape CSV value (handle commas, quotes, newlines)
 */
function escapeCSVValue(value: string): string {
  // If value contains comma, quote, or newline, wrap in quotes and escape quotes
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Format number to fixed decimal places
 */
export function formatNumber(decimals: number = 2) {
  return (value: number) => value.toFixed(decimals);
}

/**
 * Format time duration in minutes to HH:MM format
 */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
}

/**
 * Common column definitions for reports
 */
export const employeeReportColumns: CSVColumn[] = [
  { key: 'employeeCode', header: 'Employee Code' },
  { key: 'employeeName', header: 'Employee Name' },
  { key: 'date', header: 'Date' },
  { key: 'projectCode', header: 'Project Code' },
  { key: 'projectName', header: 'Project Name' },
  { key: 'workplaceCode', header: 'Workplace Code' },
  { key: 'workplaceName', header: 'Workplace Name' },
  { key: 'startTime', header: 'Start Time' },
  { key: 'endTime', header: 'End Time' },
  { key: 'totalHours', header: 'Total Hours', formatter: formatNumber(2) },
  { key: 'dayMinutes', header: 'Day Minutes' },
  { key: 'eveningMinutes', header: 'Evening Minutes' },
  { key: 'nightMinutes', header: 'Night Minutes' },
  { key: 'status', header: 'Status' },
  { key: 'isSplitEntry', header: 'Split Entry' },
];

export const employeeSummaryColumns: CSVColumn[] = [
  { key: 'employeeCode', header: 'Employee Code' },
  { key: 'employeeName', header: 'Employee Name' },
  { key: 'totalHours', header: 'Total Hours', formatter: formatNumber(2) },
  { key: 'dayHours', header: 'Day Hours', formatter: formatNumber(2) },
  { key: 'eveningHours', header: 'Evening Hours', formatter: formatNumber(2) },
  { key: 'nightHours', header: 'Night Hours', formatter: formatNumber(2) },
  { key: 'daysWorked', header: 'Days Worked' },
  { key: 'entriesCount', header: 'Total Entries' },
];

export const projectReportColumns: CSVColumn[] = [
  { key: 'projectCode', header: 'Project Code' },
  { key: 'projectName', header: 'Project Name' },
  { key: 'totalHours', header: 'Total Hours', formatter: formatNumber(2) },
  { key: 'employeesCount', header: 'Employees Count' },
  { key: 'entriesCount', header: 'Entries Count' },
];
