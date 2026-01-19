import { Context, Next } from 'hono';
import { verifyJWT } from '../utils/jwt';

/**
 * Authentication middleware
 * Verifies JWT token and attaches user information to request context
 */
export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: 'Unauthorized - No token provided' }, 401);
  }
  
  const token = authHeader.replace('Bearer ', '');
  
  try {
    const payload = await verifyJWT(token);
    
    // Attach user information to context
    c.set('userId', payload.userId);
    c.set('companyId', payload.companyId);
    c.set('role', payload.role);
    c.set('email', payload.email);
    
    await next();
  } catch (error) {
    return c.json({ error: 'Unauthorized - Invalid or expired token' }, 401);
  }
}

/**
 * Optional authentication middleware
 * Attaches user info if token is present, but doesn't require it
 */
export async function optionalAuthMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization');
  
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.replace('Bearer ', '');
    
    try {
      const payload = await verifyJWT(token);
      c.set('userId', payload.userId);
      c.set('companyId', payload.companyId);
      c.set('role', payload.role);
      c.set('email', payload.email);
    } catch (error) {
      // Ignore invalid tokens in optional auth
    }
  }
  
  await next();
}
