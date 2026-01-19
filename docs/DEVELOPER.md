# Tyotrack Developer Documentation

## Architecture Overview

Tyotrack is a full-stack worktime management system built with modern technologies:

```
┌─────────────────────────────────────────────┐
│              Client (Browser)               │
│         Next.js 14 (App Router)            │
└────────────────┬────────────────────────────┘
                 │ HTTPS
                 ▼
┌─────────────────────────────────────────────┐
│           Nginx Reverse Proxy               │
│      (SSL Termination, Load Balancing)      │
└─────────┬──────────────┬────────────────────┘
          │              │
          ▼              ▼
┌──────────────┐  ┌──────────────┐
│   Web (3001) │  │  API (3000)  │
│   Next.js    │  │    Hono      │
└──────────────┘  └──────┬───────┘
                         │
         ┌───────────────┼───────────────┐
         ▼               ▼               ▼
   ┌──────────┐   ┌──────────┐   ┌──────────┐
   │PostgreSQL│   │  Redis   │   │  Sentry  │
   │   (DB)   │   │ (Cache)  │   │  (Logs)  │
   └──────────┘   └──────────┘   └──────────┘
```

## Tech Stack

### Frontend

- **Framework**: Next.js 14 (App Router, React Server Components)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **State**: React Hooks, Context API
- **HTTP Client**: Fetch API
- **Forms**: React Hook Form + Zod validation

### Backend

- **Framework**: Hono (lightweight, fast web framework)
- **Language**: TypeScript
- **Database**: PostgreSQL 16
- **ORM**: Drizzle ORM
- **Cache**: Redis
- **Auth**: JWT (jsonwebtoken)
- **Validation**: Zod

### Infrastructure

- **Container**: Docker + Docker Compose
- **CI/CD**: GitHub Actions
- **Reverse Proxy**: Nginx
- **Monitoring**: Sentry, Prometheus (optional)

---

## Project Structure

```
tyotrack/
├── apps/
│   ├── api/                    # Backend API
│   │   ├── src/
│   │   │   ├── routes/         # API route handlers
│   │   │   ├── services/       # Business logic
│   │   │   ├── middleware/     # Auth, validation
│   │   │   ├── utils/          # Helper functions
│   │   │   ├── __tests__/      # Test suites
│   │   │   └── index.ts        # Entry point
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   └── web/                    # Frontend Next.js
│       ├── src/
│       │   ├── app/            # App Router pages
│       │   │   ├── dashboard/  # Employee area
│       │   │   ├── admin/      # Admin area
│       │   │   └── layout.tsx
│       │   ├── components/     # Reusable components
│       │   ├── lib/            # Utilities, API client
│       │   └── types/          # TypeScript types
│       ├── public/             # Static assets
│       ├── Dockerfile
│       └── package.json
│
├── packages/
│   └── database/               # Shared database schema
│       ├── migrations/         # SQL migrations
│       ├── schema.ts           # Drizzle schema
│       └── seed.ts             # Seed data
│
├── docs/                       # Documentation
├── .github/workflows/          # CI/CD pipelines
├── docker-compose.yml
└── package.json
```

---

## Local Development Setup

### Prerequisites

- Node.js 20+
- npm 10+
- Docker Desktop (for database)
- Git

### Initial Setup

```bash
# Clone repository
git clone https://github.com/yourusername/tyotrack.git
cd tyotrack

# Install dependencies
npm install

# Copy environment files
cp .env.example .env

# Edit .env with your settings
nano .env
```

### Database Setup

```bash
# Start PostgreSQL with Docker
docker-compose up -d postgres

# Run migrations
cd packages/database
npm run migrate

# Seed database (optional)
npm run seed
```

### Running Services

**Terminal 1 - API:**

```bash
cd apps/api
npm run dev
# API runs on http://localhost:3000
```

**Terminal 2 - Web:**

```bash
cd apps/web
npm run dev
# Web runs on http://localhost:3001
```

### Testing

```bash
# Unit tests
npm test

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# Coverage
npm run test:coverage
```

---

## Database Schema

### Core Tables

**users**

```sql
- id (uuid, PK)
- company_id (uuid, FK)
- employee_code (varchar) -- Auto-generated: EMP001
- email (varchar, unique)
- password_hash (varchar)
- first_name, last_name
- role (enum: EMPLOYEE, COMPANY_ADMIN)
- is_active (boolean)
- created_at, updated_at
```

**time_entries**

```sql
- id (uuid, PK)
- user_id (uuid, FK)
- company_id (uuid, FK)
- project_id (uuid, FK)
- workplace_id (uuid, FK)
- entry_date (date)
- start_time (time)
- end_time (time)
- duration_minutes (integer)
- day_minutes, evening_minutes, night_minutes (integer)
- status (enum: PENDING, APPROVED, REJECTED)
- is_locked (boolean)
- is_split_entry (boolean)
- notes (text)
- created_at, updated_at
```

**projects**

```sql
- id (uuid, PK)
- company_id (uuid, FK)
- project_code (varchar) -- Auto-generated: PRO001
- name (varchar)
- description (text)
- is_active (boolean)
```

**workplaces**

```sql
- id (uuid, PK)
- company_id (uuid, FK)
- workplace_code (varchar) -- Auto-generated: LOC001
- name (varchar)
- address (text)
- is_active (boolean)
```

**working_hour_rules**

```sql
- id (uuid, PK)
- company_id (uuid, FK)
- hour_type (enum: DAY, EVENING, NIGHT)
- start_time (time)
- end_time (time)
- multiplier (decimal)
```

### Indexes

See `packages/database/migrations/004_performance_indexes.sql` for all indexes.

---

## API Design

### Authentication

All endpoints use JWT Bearer tokens:

```typescript
// Middleware
export const authMiddleware = async (c: Context, next: Next) => {
  const token = c.req.header("Authorization")?.replace("Bearer ", "");

  if (!token) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const decoded = jwt.verify(token, process.env.JWT_SECRET!);
  c.set("user", decoded);

  await next();
};
```

### Route Structure

```typescript
// apps/api/src/routes/time-entry.routes.ts
import { Hono } from "hono";

const app = new Hono();

app.get("/", authMiddleware, async (c) => {
  // GET /api/time-entries
});

app.post("/", authMiddleware, async (c) => {
  // POST /api/time-entries
});

export default app;
```

### Validation

Using Zod:

```typescript
import { z } from "zod";

const createTimeEntrySchema = z.object({
  projectId: z.string().uuid(),
  workplaceId: z.string().uuid(),
  entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  notes: z.string().max(500).optional(),
});

// Usage
const body = await c.req.json();
const validated = createTimeEntrySchema.parse(body);
```

---

## Frontend Architecture

### App Router Structure

```
app/
├── (auth)/
│   ├── login/          # Login page
│   └── layout.tsx      # Auth layout
│
├── dashboard/          # Employee area
│   ├── page.tsx        # Main dashboard
│   ├── time-entries/   # Time entry form
│   ├── history/        # Work history
│   └── layout.tsx      # Dashboard layout
│
└── admin/              # Admin area
    ├── dashboard/      # Admin dashboard
    ├── users/          # User management
    ├── projects/       # Project management
    ├── approvals/      # Approval workflow
    ├── reports/        # Report generation
    └── layout.tsx      # Admin layout
```

### API Client

```typescript
// lib/api.ts
export class ApiClient {
  private baseUrl: string;
  private token: string | null;

  async get<T>(endpoint: string): Promise<T> {
    const res = await fetch(`${this.baseUrl}${endpoint}`, {
      headers: this.getHeaders(),
    });
    return res.json();
  }

  async post<T>(endpoint: string, data: any): Promise<T> {
    const res = await fetch(`${this.baseUrl}${endpoint}`, {
      method: "POST",
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    });
    return res.json();
  }

  private getHeaders() {
    return {
      "Content-Type": "application/json",
      ...(this.token && { Authorization: `Bearer ${this.token}` }),
    };
  }
}
```

### State Management

Using React Context:

```typescript
// contexts/AuthContext.tsx
export const AuthContext = createContext<AuthState>({});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    setToken(res.token);
    setUser(res.user);
    localStorage.setItem('token', res.token);
  };

  return (
    <AuthContext.Provider value={{ user, token, login }}>
      {children}
    </AuthContext.Provider>
  );
}
```

---

## Key Features Implementation

### Midnight-Split Logic

```typescript
// services/time-entry-calculator.service.ts
export function splitMidnightEntry(
  entryDate: string,
  startTime: string,
  endTime: string,
) {
  const start = parseTime(startTime);
  const end = parseTime(endTime);

  if (end <= start) {
    // Crosses midnight
    const today = new Date(entryDate);
    const tomorrow = addDays(today, 1);

    return {
      doesCrossMidnight: true,
      entries: [
        {
          entryDate: format(today, "yyyy-MM-dd"),
          startTime: startTime,
          endTime: "23:59",
          durationMinutes: calculateMinutes(start, 1440), // Till end of day
        },
        {
          entryDate: format(tomorrow, "yyyy-MM-dd"),
          startTime: "00:00",
          endTime: endTime,
          durationMinutes: end,
        },
      ],
    };
  }

  // Single entry
  return {
    doesCrossMidnight: false,
    entries: [
      {
        entryDate,
        startTime,
        endTime,
        durationMinutes: end - start,
      },
    ],
  };
}
```

### Hour Type Calculation

```typescript
export function calculateHourTypes(
  startTime: string,
  endTime: string,
  rules: WorkingHourRule[],
) {
  const start = parseTime(startTime);
  const end = parseTime(endTime);

  let dayMinutes = 0;
  let eveningMinutes = 0;
  let nightMinutes = 0;

  for (const rule of rules) {
    const ruleStart = parseTime(rule.startTime);
    const ruleEnd = parseTime(rule.endTime);

    // Calculate overlap
    const overlapStart = Math.max(start, ruleStart);
    const overlapEnd = Math.min(end, ruleEnd);

    if (overlapStart < overlapEnd) {
      const minutes = overlapEnd - overlapStart;

      switch (rule.hourType) {
        case "DAY":
          dayMinutes += minutes;
          break;
        case "EVENING":
          eveningMinutes += minutes;
          break;
        case "NIGHT":
          nightMinutes += minutes;
          break;
      }
    }
  }

  return { dayMinutes, eveningMinutes, nightMinutes };
}
```

---

## Code Style & Standards

### TypeScript

```typescript
// Use strict mode
"strict": true

// Type everything
interface TimeEntry {
  id: string;
  userId: string;
  entryDate: string;
  startTime: string;
  endTime: string;
}

// Avoid 'any'
function process(data: unknown) {
  if (isTimeEntry(data)) {
    // Type guard
  }
}
```

### Naming Conventions

- **Files**: `kebab-case.ts`
- **Components**: `PascalCase.tsx`
- **Functions**: `camelCase`
- **Constants**: `UPPER_SNAKE_CASE`
- **Types/Interfaces**: `PascalCase`

### Linting

```bash
npm run lint        # ESLint
npm run format      # Prettier
```

---

## Testing Strategy

### Unit Tests

Test pure functions in isolation:

```typescript
describe("splitMidnightEntry", () => {
  it("should split entry crossing midnight", () => {
    const result = splitMidnightEntry("2026-01-20", "22:00", "02:00");
    expect(result.doesCrossMidnight).toBe(true);
    expect(result.entries).toHaveLength(2);
  });
});
```

### Integration Tests

Test API endpoints with database:

```typescript
describe("Time Entry API", () => {
  beforeEach(async () => {
    await cleanDatabase();
    await seedDatabase();
  });

  it("should create time entry", async () => {
    const res = await request(app)
      .post("/api/time-entries")
      .set("Authorization", `Bearer ${token}`)
      .send({
        projectId: "uuid",
        startTime: "09:00",
        endTime: "17:00",
      });

    expect(res.status).toBe(201);
  });
});
```

---

## Deployment

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) for full guide.

**Quick Deploy:**

```bash
# Build images
docker-compose build

# Start services
docker-compose up -d

# Run migrations
docker-compose exec api npm run db:migrate
```

---

## Performance Optimization

### Database Queries

```typescript
// BAD: N+1 query
const entries = await db.timeEntries.findMany();
for (const entry of entries) {
  const user = await db.users.findFirst({ where: { id: entry.userId } });
}

// GOOD: Join
const entries = await db
  .select()
  .from(timeEntries)
  .leftJoin(users, eq(timeEntries.userId, users.id));
```

### Caching

```typescript
// Cache expensive reports
const cacheKey = `report:${companyId}:${startDate}`;
const cached = await redis.get(cacheKey);

if (cached) return JSON.parse(cached);

const report = await generateReport(companyId, startDate, endDate);
await redis.setex(cacheKey, 3600, JSON.stringify(report));

return report;
```

---

## Troubleshooting

### Common Issues

**Port conflicts:**

```bash
# Check what's using port
lsof -i :3000

# Kill process
kill -9 <PID>
```

**Database connection:**

```bash
# Check DATABASE_URL
echo $DATABASE_URL

# Test connection
docker-compose exec db psql -U postgres
```

**Build errors:**

```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

---

## Contributing

1. Fork repository
2. Create feature branch: `git checkout -b feature/my-feature`
3. Commit changes: `git commit -m 'Add feature'`
4. Run tests: `npm test`
5. Push: `git push origin feature/my-feature`
6. Create Pull Request

### Commit Messages

```
feat: Add user authentication
fix: Resolve midnight split bug
docs: Update API documentation
test: Add time entry tests
refactor: Improve query performance
```

---

## Resources

- **API Docs**: [api_documentation.md](./api_documentation.md)
- **Deployment**: [DEPLOYMENT.md](./DEPLOYMENT.md)
- **User Manuals**: [employee_manual.md](./employee_manual.md), [admin_manual.md](./admin_manual.md)
- **Database Schema**: [001_create_schema.sql](../packages/database/migrations/)
