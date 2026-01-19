import { Hono } from 'hono';
import { zValidator } from '@hono/zod-validator';
import { registerSchema, loginSchema } from '../utils/validation';
import { userService } from '../services/user.service';
import { signJWT, signRefreshToken } from '../utils/jwt';
import { authMiddleware } from '../middleware/auth.middleware';

const authRoutes = new Hono();

/**
 * POST /auth/register
 * Register a new employee
 */
authRoutes.post('/register', zValidator('json', registerSchema), async (c) => {
  const data = c.req.valid('json');
  
  try {
    // Check if email already exists in company
    const exists = await userService.emailExists(data.email, data.companyId);
    if (exists) {
      return c.json({ 
        error: 'Email already registered in this company' 
      }, 400);
    }
    
    // Create user (employee_code auto-generated)
    const user = await userService.createUser({
      companyId: data.companyId,
      email: data.email,
      password: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
      role: 'EMPLOYEE', // New registrations are always employees
      isActive: true,
    });
    
    // Generate JWT token
    const token = await signJWT({
      userId: user.id,
      companyId: user.companyId,
      role: user.role,
      email: user.email,
    });
    
    // Generate refresh token
    const refreshToken = await signRefreshToken({
      userId: user.id,
      companyId: user.companyId,
      role: user.role,
      email: user.email,
    });
    
    // Remove password hash from response
    const { passwordHash, ...userWithoutPassword } = user;
    
    return c.json({
      success: true,
      message: 'Registration successful',
      user: userWithoutPassword,
      token,
      refreshToken,
    }, 201);
    
  } catch (error: any) {
    console.error('Registration error:', error);
    return c.json({ 
      error: 'Registration failed',
      details: error.message 
    }, 500);
  }
});

/**
 * POST /auth/login
 * Login with email and password
 */
authRoutes.post('/login', zValidator('json', loginSchema), async (c) => {
  const { email, password, companyDomain } = c.req.valid('json');
  
  try {
    // If company domain provided, find company first
    let companyId: string | undefined;
    
    if (companyDomain) {
      const company = await userService.getCompanyByDomain(companyDomain);
      if (!company) {
        return c.json({ error: 'Company not found' }, 404);
      }
      companyId = company.id;
    } else {
      // For single-tenant or when company ID is already known
      // This would need to be passed from frontend
      return c.json({ 
        error: 'Company domain is required for multi-tenant login' 
      }, 400);
    }
    
    // Verify credentials
    const user = await userService.verifyCredentials(email, password, companyId);
    
    if (!user) {
      return c.json({ 
        error: 'Invalid email or password' 
      }, 401);
    }
    
    // Generate tokens
    const token = await signJWT({
      userId: user.id,
      companyId: user.companyId,
      role: user.role,
      email: user.email,
    });
    
    const refreshToken = await signRefreshToken({
      userId: user.id,
      companyId: user.companyId,
      role: user.role,
      email: user.email,
    });
    
    // Remove password hash from response
    const { passwordHash, ...userWithoutPassword } = user;
    
    return c.json({
      success: true,
      message: 'Login successful',
      user: userWithoutPassword,
      token,
      refreshToken,
    }, 200);
    
  } catch (error: any) {
    console.error('Login error:', error);
    return c.json({ 
      error: 'Login failed',
      details: error.message 
    }, 500);
  }
});

/**
 * POST /auth/logout
 * Logout (client-side token deletion for JWT)
 */
authRoutes.post('/logout', authMiddleware, async (c) => {
  // For JWT, logout is handled client-side by deleting the token
  // This endpoint is mainly for audit logging
  
  const userId = c.get('userId');
  
  return c.json({
    success: true,
    message: 'Logged out successfully',
  }, 200);
});

/**
 * GET /auth/me
 * Get current authenticated user
 */
authRoutes.get('/me', authMiddleware, async (c) => {
  const userId = c.get('userId');
  
  try {
    const user = await userService.findById(userId);
    
    if (!user) {
      return c.json({ error: 'User not found' }, 404);
    }
    
    // Remove password hash
    const { passwordHash, ...userWithoutPassword } = user;
    
    return c.json({
      success: true,
      user: userWithoutPassword,
    }, 200);
    
  } catch (error: any) {
    return c.json({ 
      error: 'Failed to fetch user',
      details: error.message 
    }, 500);
  }
});

/**
 * POST /auth/refresh
 * Refresh access token using refresh token
 */
authRoutes.post('/refresh', async (c) => {
  const { refreshToken } = await c.req.json();
  
  if (!refreshToken) {
    return c.json({ error: 'Refresh token required' }, 400);
  }
  
  try {
    const { verifyJWT } = await import('../utils/jwt');
    const payload = await verifyJWT(refreshToken);
    
    // Issue new access token
    const newToken = await signJWT({
      userId: payload.userId,
      companyId: payload.companyId,
      role: payload.role,
      email: payload.email,
    });
    
    return c.json({
      success: true,
      token: newToken,
    }, 200);
    
  } catch (error) {
    return c.json({ error: 'Invalid refresh token' }, 401);
  }
});

export default authRoutes;
