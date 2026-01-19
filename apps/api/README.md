# Tyotrack API

Backend API server for Tyotrack worktime management system.

## Tech Stack

- **Framework**: Hono (fast, lightweight web framework)
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: JWT with Argon2id password hashing
- **Validation**: Zod schemas

## Features

✅ JWT-based authentication  
✅ Argon2id password hashing  
✅ Role-based access control (RBAC)  
✅ Multi-tenant data isolation  
✅ Request validation with Zod  
✅ Auto-generated employee codes

## API Endpoints

### Authentication

```
POST   /api/auth/register    - Register new employee
POST   /api/auth/login       - Login with credentials
POST   /api/auth/logout      - Logout (token invalidation)
GET    /api/auth/me          - Get current user
POST   /api/auth/refresh     - Refresh access token
```

### Health Check

```
GET    /health              - API health status
```

## Environment Variables

Required in `.env`:

```bash
DATABASE_URL=postgresql://postgres:password@localhost:5432/tyotrack
JWT_SECRET=your-secret-key-change-in-production
API_PORT=3001
CORS_ORIGINS=http://localhost:3000
NODE_ENV=development
```

## Development

```bash
# Install dependencies
npm install

# Start dev server with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## Authentication Flow

### 1. Register

```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "companyId": "company-uuid",
    "email": "employee@company.com",
    "password": "SecurePass123!",
    "firstName": "John",
    "lastName": "Doe"
  }'
```

Response:

```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "employeeCode": "EMP001",
    "email": "employee@company.com",
    "role": "EMPLOYEE"
  },
  "token": "eyJhbGc...",
  "refreshToken": "eyJhbGc..."
}
```

### 2. Login

```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "employee@company.com",
    "password": "SecurePass123!",
    "companyDomain": "techcorp"
  }'
```

### 3. Access Protected Routes

```bash
curl -X GET http://localhost:3001/api/auth/me \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Middleware

### Authentication Middleware

Verifies JWT token and attaches user context:

```typescript
import { authMiddleware } from "./middleware/auth.middleware";

app.get("/protected", authMiddleware, (c) => {
  const userId = c.get("userId");
  const role = c.get("role");
  // ...
});
```

### Tenant Isolation Middleware

Ensures data is scoped to user's company:

```typescript
import { tenantMiddleware } from "./middleware/tenant.middleware";

app.get("/data", authMiddleware, tenantMiddleware, (c) => {
  const companyId = c.get("companyId");
  // All queries automatically filtered by companyId
});
```

### RBAC Middleware

Role-based access control:

```typescript
import { requireRole } from "./middleware/rbac.middleware";

// Only admins can access
app.get(
  "/admin/users",
  authMiddleware,
  requireRole("SUPER_ADMIN", "COMPANY_ADMIN"),
  handler,
);
```

## Security

- **Password Hashing**: Argon2id with 64MB memory cost, 3 iterations
- **JWT Tokens**: HS256 algorithm, 15-minute expiry
- **Refresh Tokens**: 7-day expiry
- **CORS**: Configured for allowed origins
- **Validation**: Zod schemas on all inputs

## Project Structure

```
apps/api/src/
├── routes/
│   └── auth.routes.ts       # Authentication endpoints
├── middleware/
│   ├── auth.middleware.ts   # JWT verification
│   ├── tenant.middleware.ts # Multi-tenant isolation
│   └── rbac.middleware.ts   # Role-based access
├── services/
│   └── user.service.ts      # User business logic
├── utils/
│   ├── password.ts          # Argon2id hashing
│   ├── jwt.ts               # JWT sign/verify
│   └── validation.ts        # Zod schemas
└── index.ts                 # Server entry point
```
