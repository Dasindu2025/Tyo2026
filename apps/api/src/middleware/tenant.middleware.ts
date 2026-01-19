import { Context, Next } from 'hono';

/**
 * Tenant isolation middleware
 * Ensures all database queries are scoped to the authenticated user's company
 * Must be used after authMiddleware
 */
export async function tenantMiddleware(c: Context, next: Next) {
  const companyId = c.get('companyId');
  
  if (!companyId) {
    return c.json({ 
      error: 'Forbidden - Company context required. Please authenticate first.' 
    }, 403);
  }
  
  // Store company filter for database queries
  c.set('dbFilter', { companyId });
  
  await next();
}

/**
 * Validate that a resource belongs to the authenticated user's company
 * @param resourceCompanyId - Company ID of the resource being accessed
 * @param userCompanyId - Company ID of the authenticated user
 * @param role - User's role (SUPER_ADMIN can access all companies)
 * @returns true if access is allowed, false otherwise
 */
export function validateTenantAccess(
  resourceCompanyId: string,
  userCompanyId: string,
  role: string
): boolean {
  // Super admins can access all companies
  if (role === 'SUPER_ADMIN') {
    return true;
  }
  
  // Other users can only access their own company's data
  return resourceCompanyId === userCompanyId;
}
