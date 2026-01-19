# Test README

## Running Tests

### Install Dependencies

```bash
cd apps/api
npm install
```

### Run All Tests

```bash
npm test
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Run Tests with UI

```bash
npm run test:ui
```

### Generate Coverage Report

```bash
npm run test:coverage
```

## Test Structure

### Unit Tests (`src/__tests__/unit/`)

- **midnight-split.test.ts**: Tests for time entry midnight-crossing logic
- **hour-type-calculation.test.ts**: Tests for day/evening/night hour calculations
- **overlap-detection.test.ts**: Tests for time entry overlap detection

### Integration Tests (`src/__tests__/integration/`)

- **time-entry.test.ts**: Full CRUD operations for time entries
- **approval-workflow.test.ts**: Approval/rejection workflow tests
- **multi-company-isolation.test.ts**: Multi-tenancy data isolation tests

### Test Utilities (`src/test-utils/`)

- **test-db.ts**: TestContainers setup for PostgreSQL
- **fixtures.ts**: Test data seeding and factory functions
- **setup.ts**: Global test setup and teardown

## Test Data

Tests use isolated PostgreSQL containers via TestContainers. Each test suite:

1. Starts a fresh PostgreSQL container
2. Runs migrations
3. Seeds test data
4. Runs tests
5. Cleans up database
6. Stops container

## Coverage Targets

- Lines: 80%
- Functions: 80%
- Branches: 80%
- Statements: 80%

## Writing Tests

### Unit Test Example

```typescript
import { describe, it, expect } from "vitest";
import { yourFunction } from "../path/to/module";

describe("Your Feature", () => {
  it("should do something", () => {
    const result = yourFunction(input);
    expect(result).toBe(expected);
  });
});
```

### Integration Test Example

```typescript
import { describe, it, expect, beforeEach } from "vitest";
import { cleanDatabase, seedDatabase } from "../../test-utils/fixtures";

describe("Your Integration Test", () => {
  beforeEach(async () => {
    await cleanDatabase();
    await seedDatabase();
  });

  it("should work with database", async () => {
    // Your test code
  });
});
```

## CI/CD

Tests are run automatically in CI/CD pipeline:

- Unit tests: On every commit
- Integration tests: On pull requests
- E2E tests: Before deployment

## Troubleshooting

### Docker Issues

Make sure Docker is running for TestContainers to work.

### Slow Tests

Integration tests use Docker containers and may be slow. Use focused tests (`it.only`) during development.

### Port Conflicts

TestContainers automatically assigns random ports to avoid conflicts.
