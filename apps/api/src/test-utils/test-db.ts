import { PostgreSqlContainer, StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { sql } from '../db';
import { readFileSync } from 'fs';
import { join } from 'path';

let container: StartedPostgreSqlContainer | null = null;

/**
 * Start PostgreSQL TestContainer and run migrations
 */
export async function startTestDatabase() {
  if (container) {
    return container;
  }

  console.log('Starting PostgreSQL TestContainer...');
  
  container = await new PostgreSqlContainer('postgres:16-alpine')
    .withDatabase('tyotrack_test')
    .withUsername('test')
    .withPassword('test')
    .start();

  // Set DATABASE_URL for the test container
  process.env.DATABASE_URL = container.getConnectionUri();

  // Run migrations
  await runMigrations();

  console.log('Test database ready!');
  return container;
}

/**
 * Stop and cleanup test database
 */
export async function stopTestDatabase() {
  if (container) {
    await container.stop();
    container = null;
  }
}

/**
 * Run database migrations
 */
async function runMigrations() {
  const migrationsPath = join(__dirname, '../../migrations');
  
  const migrations = [
    '001_create_schema.sql',
    '002_helper_functions.sql',
  ];

  for (const migration of migrations) {
    const migrationSQL = readFileSync(join(migrationsPath, migration), 'utf-8');
    await sql.unsafe(migrationSQL);
  }
}

/**
 * Clean all tables for fresh test state
 */
export async function cleanDatabase() {
  await sql`
    TRUNCATE TABLE 
      time_entries,
      working_hour_rules,
      projects,
      workplaces,
      users,
      companies
    RESTART IDENTITY CASCADE
  `;
}

/**
 * Get test database connection
 */
export function getTestDB() {
  return sql;
}
