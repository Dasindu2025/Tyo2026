import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { prettyJSON } from 'hono/pretty-json';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

// Import routes
import authRoutes from './routes/auth.routes';
import timeEntryRoutes from './routes/time-entry.routes';
import adminUserRoutes from './routes/admin-users.routes';
import adminProjectRoutes from './routes/admin-projects.routes';
import adminWorkplaceRoutes from './routes/admin-workplaces.routes';
import adminTimeEntryRoutes from './routes/admin-time-entries.routes';
import reportRoutes from './routes/reports.routes';

const app = new Hono();

// Middleware
app.use('*', logger());
app.use('*', prettyJSON());
app.use('*', cors({
  origin: process.env.CORS_ORIGINS?.split(',') || ['http://localhost:3000'],
  credentials: true,
}));

// Health check
app.get('/health', (c) => {
  return c.json({ 
    status: 'ok',
    timestamp: new Date().toISOString(),
    service: 'tyotrack-api',
  });
});

// API Routes
app.route('/api/auth', authRoutes);
app.route('/api/time-entries', timeEntryRoutes);

// Admin Routes
app.route('/api/admin/users', adminUserRoutes);
app.route('/api/admin/projects', adminProjectRoutes);
app.route('/api/admin/workplaces', adminWorkplaceRoutes);
app.route('/api/admin/time-entries', adminTimeEntryRoutes);

// Report Routes
app.route('/api/reports', reportRoutes);

// 404 handler
app.notFound((c) => {
  return c.json({ error: 'Not Found' }, 404);
});

// Error handler
app.onError((err, c) => {
  console.error('Server error:', err);
  return c.json({ 
    error: 'Internal Server Error',
    message: err.message,
  }, 500);
});

// Start server
const port = parseInt(process.env.API_PORT || '3001');

console.log(`🚀 Tyotrack API starting on port ${port}...`);

export default {
  port,
  fetch: app.fetch,
};
