import { Context, Next } from 'hono';

/**
 * Middleware to prevent editing of auto-generated codes
 * Applies to employee_code, project_code, and workplace_code fields
 * 
 * Usage:
 * app.put('/users/:id', authMiddleware, preventCodeEdit(['employee_code']), handler)
 */
export function preventCodeEdit(codeFields: string[]): (c: Context, next: Next) => Promise<Response | void> {
  return async (c: Context, next: Next) => {
    const body = await c.req.json();
    
    // Check if any code field is being modified
    for (const field of codeFields) {
      if (body[field] !== undefined) {
        return c.json({
          error: 'Forbidden',
          message: `${field} cannot be modified after creation`,
        }, 403);
      }
    }
    
    await next();
  };
}

/**
 * Validate that codes are not being modified in update requests
 * More generic version that checks multiple code types
 */
export async function validateNoCodeModification(c: Context, next: Next) {
  const body = await c.req.json();
  
  const protectedFields = [
    'employee_code',
    'employeeCode',
    'project_code',
    'projectCode',
    'workplace_code',
    'workplaceCode',
  ];
  
  const attemptedFields = protectedFields.filter(field => body[field] !== undefined);
  
  if (attemptedFields.length > 0) {
    return c.json({
      error: 'Forbidden',
      message: 'Auto-generated codes cannot be modified',
      attemptedFields,
    }, 403);
  }
  
  await next();
}

/**
 * Middleware to strip code fields from request body
 * Use this as a safety measure to silently remove code modification attempts
 */
export async function stripCodeFields(c: Context, next: Next) {
  const body = await c.req.json();
  
  // Remove all code fields
  delete body.employee_code;
  delete body.employeeCode;
  delete body.project_code;
  delete body.projectCode;
  delete body.workplace_code;
  delete body.workplaceCode;
  
  // Update request with cleaned body
  c.req.json = async () => body;
  
  await next();
}
