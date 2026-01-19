import { Context, Next, MiddlewareHandler } from 'hono';

/**
 * Role-based access control middleware
 * Restricts route access based on user roles
 * 
 * @param allowedRoles - Array of roles that can access the route
 * @returns Middleware handler
 * 
 * @example
 * app.get('/admin/users', requireRole('SUPER_ADMIN', 'COMPANY_ADMIN'), handler);
 */
export function requireRole(...allowedRoles: string[]): MiddlewareHandler {
  return async (c: Context, next: Next) => {
    const role = c.get('role');
    
    if (!role) {
      return c.json({ 
        error: 'Forbidden - Authentication required' 
      }, 403);
    }
    
    if (!allowedRoles.includes(role)) {
      return c.json({ 
        error: `Forbidden - Requires one of: ${allowedRoles.join(', ')}`,
        userRole: role,
        requiredRoles: allowedRoles
      }, 403);
    }
    
    await next();
  };
}

/**
 * Predefined middleware for common role combinations
 */
export const requireAdmin = requireRole('SUPER_ADMIN', 'COMPANY_ADMIN');
export const requireSuperAdmin = requireRole('SUPER_ADMIN');
export const requireEmployee = requireRole('EMPLOYEE', 'COMPANY_ADMIN', 'SUPER_ADMIN');

/**
 * Check if user has specific permission
 * More granular than role-based checks
 */
export function hasPermission(
  role: string,
  resource: string,
  action: 'create' | 'read' | 'update' | 'delete'
): boolean {
  const permissions: Record<string, Record<string, string[]>> = {
    SUPER_ADMIN: {
      '*': ['create', 'read', 'update', 'delete'], // All permissions
    },
    COMPANY_ADMIN: {
      users: ['create', 'read', 'update', 'delete'],
      projects: ['create', 'read', 'update', 'delete'],
      workplaces: ['create', 'read', 'update', 'delete'],
      timeEntries: ['create', 'read', 'update', 'delete'],
      workingHours: ['create', 'read', 'update', 'delete'],
    },
    EMPLOYEE: {
      timeEntries: ['create', 'read', 'update'], // Can't delete
      projects: ['read'],
      workplaces: ['read'],
      users: ['read'], // Can read own profile
    },
  };
  
  const rolePermissions = permissions[role];
  if (!rolePermissions) return false;
  
  // Check wildcard permission (SUPER_ADMIN)
  if (rolePermissions['*']?.includes(action)) return true;
  
  // Check specific resource permission
  return rolePermissions[resource]?.includes(action) || false;
}
