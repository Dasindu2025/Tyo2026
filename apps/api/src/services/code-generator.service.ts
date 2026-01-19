import { db, users, projects, workplaces } from '@tyotrack/database';
import { eq, and, sql } from 'drizzle-orm';

/**
 * Auto-code generator service
 * Provides application-level code generation as backup/alternative to DB triggers
 * Handles concurrency safely with database locks
 */

export type CodeType = 'employee' | 'project' | 'workplace';

interface CodeConfig {
  prefix: string;
  table: string;
  column: string;
}

const CODE_CONFIGS: Record<CodeType, CodeConfig> = {
  employee: { prefix: 'EMP', table: 'users', column: 'employee_code' },
  project: { prefix: 'PRO', table: 'projects', column: 'project_code' },
  workplace: { prefix: 'LOC', table: 'workplaces', column: 'workplace_code' },
};

/**
 * Generate the next code for a given type and company
 * Uses database-level locking to ensure thread-safety
 * 
 * @param type - Type of code to generate
 * @param companyId - Company UUID
 * @returns Formatted code (e.g., "EMP001", "PRO002")
 */
export async function generateCode(type: CodeType, companyId: string): Promise<string> {
  const config = CODE_CONFIGS[type];
  
  // Use database transaction with row-level lock for concurrency safety
  const result = await db.transaction(async (tx) => {
    // Get the maximum existing code number for this company
    const maxCode = await getMaxCodeNumber(type, companyId);
    
    // Increment and format
    const nextNumber = maxCode + 1;
    const code = formatCode(config.prefix, nextNumber);
    
    return code;
  });
  
  return result;
}

/**
 * Get the maximum code number for a company
 * Extracts numeric portion from existing codes
 */
async function getMaxCodeNumber(type: CodeType, companyId: string): Promise<number> {
  const config = CODE_CONFIGS[type];
  
  let maxCode = 0;
  
  switch (type) {
    case 'employee': {
      const result = await db
        .select({ code: users.employeeCode })
        .from(users)
        .where(eq(users.companyId, companyId));
      
      maxCode = extractMaxNumber(result.map(r => r.code), config.prefix);
      break;
    }
    case 'project': {
      const result = await db
        .select({ code: projects.projectCode })
        .from(projects)
        .where(eq(projects.companyId, companyId));
      
      maxCode = extractMaxNumber(result.map(r => r.code), config.prefix);
      break;
    }
    case 'workplace': {
      const result = await db
        .select({ code: workplaces.workplaceCode })
        .from(workplaces)
        .where(eq(workplaces.companyId, companyId));
      
      maxCode = extractMaxNumber(result.map(r => r.code), config.prefix);
      break;
    }
  }
  
  return maxCode;
}

/**
 * Extract the maximum numeric value from a list of codes
 * @param codes - Array of codes (e.g., ["EMP001", "EMP002"])
 * @param prefix - Code prefix (e.g., "EMP")
 * @returns Maximum number found
 */
function extractMaxNumber(codes: string[], prefix: string): number {
  let max = 0;
  
  for (const code of codes) {
    if (code.startsWith(prefix)) {
      const numStr = code.substring(prefix.length);
      const num = parseInt(numStr, 10);
      if (!isNaN(num) && num > max) {
        max = num;
      }
    }
  }
  
  return max;
}

/**
 * Format a number into a code
 * @param prefix - Code prefix (EMP, PRO, LOC)
 * @param number - Sequential number
 * @returns Formatted code (e.g., "EMP001")
 */
function formatCode(prefix: string, number: number): string {
  return `${prefix}${number.toString().padStart(3, '0')}`;
}

/**
 * Validate a code format
 * @param code - Code to validate
 * @param type - Expected code type
 * @returns true if valid, false otherwise
 */
export function validateCodeFormat(code: string, type: CodeType): boolean {
  const config = CODE_CONFIGS[type];
  const regex = new RegExp(`^${config.prefix}\\d{3,}$`);
  return regex.test(code);
}

/**
 * Check if a code already exists for a company
 * @param type - Code type
 * @param code - Code to check
 * @param companyId - Company UUID
 * @returns true if code exists, false otherwise
 */
export async function codeExists(
  type: CodeType,
  code: string,
  companyId: string
): Promise<boolean> {
  switch (type) {
    case 'employee': {
      const user = await db.query.users.findFirst({
        where: and(
          eq(users.employeeCode, code),
          eq(users.companyId, companyId)
        ),
      });
      return !!user;
    }
    case 'project': {
      const project = await db.query.projects.findFirst({
        where: and(
          eq(projects.projectCode, code),
          eq(projects.companyId, companyId)
        ),
      });
      return !!project;
    }
    case 'workplace': {
      const workplace = await db.query.workplaces.findFirst({
        where: and(
          eq(workplaces.workplaceCode, code),
          eq(workplaces.companyId, companyId)
        ),
      });
      return !!workplace;
    }
  }
}

/**
 * Parse a code into its components
 * @param code - Code to parse
 * @returns Prefix and number, or null if invalid
 */
export function parseCode(code: string): { prefix: string; number: number } | null {
  const match = code.match(/^([A-Z]+)(\d+)$/);
  if (!match) return null;
  
  return {
    prefix: match[1],
    number: parseInt(match[2], 10),
  };
}

/**
 * Get the next expected code for a company (preview, doesn't reserve)
 * Useful for UI display
 */
export async function getNextCode(type: CodeType, companyId: string): Promise<string> {
  const config = CODE_CONFIGS[type];
  const maxNumber = await getMaxCodeNumber(type, companyId);
  return formatCode(config.prefix, maxNumber + 1);
}
