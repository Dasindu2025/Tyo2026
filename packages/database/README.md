# Database Package

PostgreSQL database schema and migrations for Tyotrack using Drizzle ORM.

## Schema

All tables are defined in `src/schema/index.ts` using Drizzle ORM:

- **companies** - Multi-tenant root table
- **users** - Employees with auto-generated codes (EMP001...)
- **projects** - Projects with auto-generated codes (PRO001...)
- **workplaces** - Work locations with auto-generated codes (LOC001...)
- **time_entries** - Time tracking with midnight-split support
- **working_hour_rules** - Day/evening/night hour type definitions
- **audit_logs** - Complete change tracking

## Usage

### Run Migrations

```bash
npm run db:migrate
```

This will run all SQL migrations in order:

1. `001_create_schema.sql` - Create all tables
2. `002_helper_functions.sql` - Auto-code generation & audit triggers
3. `003_seed_data.sql` - Demo data for 2 companies

### Development

```bash
# Generate migrations from schema changes
npm run db:generate

# Open Drizzle Studio (database GUI)
npm run db:studio
```

### Use in Code

```typescript
import { db, users, companies } from "@tyotrack/database";

// Query examples
const allUsers = await db.select().from(users);
const company = await db
  .select()
  .from(companies)
  .where(eq(companies.id, companyId));
```

## Environment Variables

Required in `.env`:

```
DATABASE_URL=postgresql://postgres:password@localhost:5432/tyotrack
```
