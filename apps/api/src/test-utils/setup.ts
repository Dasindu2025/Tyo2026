import { startTestDatabase, stopTestDatabase } from './test-db';
import { beforeAll, afterAll } from 'vitest';

/**
 * Global test setup
 * Runs before all tests
 */
beforeAll(async () => {
  await startTestDatabase();
});

/**
 * Global test teardown
 * Runs after all tests
 */
afterAll(async () => {
  await stopTestDatabase();
});
