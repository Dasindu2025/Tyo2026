import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { authMiddleware } from '../middleware/auth.middleware';
import { tenantMiddleware } from '../middleware/tenant.middleware';
import { requireAdmin } from '../middleware/rbac.middleware';
import { preventCodeEdit } from '../middleware/code-protection.middleware';
import { userService } from '../services/user.service';
import { registerSchema } from '../utils/validation';
import { z } from 'zod';

const adminUserRoutes = new Hono();

// All routes require authentication, tenant context, and admin role
adminUserRoutes.use('*', authMiddleware, tenantMiddleware, requireAdmin);

/**
 * GET /admin/users
 * List all users in the company
 */
adminUserRoutes.get('/', async (c) => {
  const companyId = c.get('companyId');
  
  try {
    const users = await userService.getUsersByCompany(companyId);
    
    // Remove password hashes
    const sanitized = users.map(({ passwordHash, ...user }) => user);
    
    return c.json({
      success: true,
      users: sanitized,
      count: sanitized.length,
    });
  } catch (error: any) {
    return c.json({
      error: 'Failed to fetch users',
      message: error.message,
    }, 500);
  }
});

/**
 * GET /admin/users/:id
 * Get a single user
 */
adminUserRoutes.get('/:id', async (c) => {
  const id = c.req.param('id');
  const companyId = c.get('companyId');
  
  try {
    const user = await userService.findById(id);
    
    if (!user || user.companyId !== companyId) {
      return c.json({ error: 'User not found' }, 404);
    }
    
    const { passwordHash, ...sanitized } = user;
    
    return c.json({
      success: true,
      user: sanitized,
    });
  } catch (error: any) {
    return c.json({
      error: 'Failed to fetch user',
      message: error.message,
    }, 500);
  }
});

/**
 * POST /admin/users
 * Create a new employee (admin can set role)
 */
const createUserSchema = registerSchema.extend({
  role: z.enum(['EMPLOYEE', 'COMPANY_ADMIN']).optional(),
});

adminUserRoutes.post(
  '/',
  zValidator('json', createUserSchema),
  async (c) => {
    const companyId = c.get('companyId');
    const data = c.req.valid('json');
    
    try {
      // Check if email exists
      const exists = await userService.emailExists(data.email, companyId);
      if (exists) {
        return c.json({ error: 'Email already exists' }, 400);
      }
      
      // Create user with specified or default role
      const user = await userService.createUser({
        companyId,
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName,
        role: data.role || 'EMPLOYEE',
        isActive: true,
      });
      
      const { passwordHash, ...sanitized } = user;
      
      return c.json({
        success: true,
        message: 'User created successfully',
        user: sanitized,
      }, 201);
    } catch (error: any) {
      return c.json({
        error: 'Failed to create user',
        message: error.message,
      }, 500);
    }
  }
);

/**
 * PUT /admin/users/:id
 * Update user (cannot change employee code)
 */
const updateUserSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  role: z.enum(['EMPLOYEE', 'COMPANY_ADMIN']).optional(),
  isActive: z.boolean().optional(),
});

adminUserRoutes.put(
  '/:id',
  preventCodeEdit(['employee_code', 'employeeCode']),
  zValidator('json', updateUserSchema),
  async (c) => {
    const id = c.req.param('id');
    const companyId = c.get('companyId');
    const data = c.req.valid('json');
    
    try {
      // Verify user belongs to company
      const user = await userService.findById(id);
      if (!user || user.companyId !== companyId) {
        return c.json({ error: 'User not found' }, 404);
      }
      
      // Update user
      const updated = await userService.updateUser(id, data);
      
      if (!updated) {
        return c.json({ error: 'Failed to update user' }, 500);
      }
      
      const { passwordHash, ...sanitized } = updated;
      
      return c.json({
        success: true,
        message: 'User updated successfully',
        user: sanitized,
      });
    } catch (error: any) {
      return c.json({
        error: 'Failed to update user',
        message: error.message,
      }, 500);
    }
  }
);

/**
 * DELETE /admin/users/:id
 * Deactivate a user (soft delete)
 */
adminUserRoutes.delete('/:id', async (c) => {
  const id = c.req.param('id');
  const companyId = c.get('companyId');
  
  try {
    const user = await userService.findById(id);
    if (!user || user.companyId !== companyId) {
      return c.json({ error: 'User not found' }, 404);
    }
    
    // Soft delete by deactivating
    await userService.updateUser(id, { isActive: false });
    
    return c.json({
      success: true,
      message: 'User deactivated successfully',
    });
  } catch (error: any) {
    return c.json({
      error: 'Failed to deactivate user',
      message: error.message,
    }, 500);
  }
});

export default adminUserRoutes;
