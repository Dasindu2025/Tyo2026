# Auto-Code Generation System

Complete implementation of auto-generated sequential codes (EMP001, PRO001, LOC001) with multi-tenant isolation and concurrency safety.

---

## Architecture

### Dual-Layer Implementation

**1. Database Triggers (Primary)**

- PostgreSQL functions in `002_helper_functions.sql`
- Automatic code generation on INSERT
- Database-level uniqueness constraints
- Maximum performance and reliability

**2. Application Layer (Backup/Utility)**

- TypeScript service in `code-generator.service.ts`
- Explicit code generation and validation
- Preview next codes for UI
- Testing and verification

---

## Database Layer

### Functions

```sql
-- Auto-generate employee code
SELECT generate_employee_code('company-uuid');
-- Returns: 'EMP001', 'EMP002', etc.

-- Auto-generate project code
SELECT generate_project_code('company-uuid');
-- Returns: 'PRO001', 'PRO002', etc.

-- Auto-generate workplace code
SELECT generate_workplace_code('company-uuid');
-- Returns: 'LOC001', 'LOC002', etc.
```

### Triggers

Codes are auto-generated on INSERT if not provided:

```sql
-- When creating a user
INSERT INTO users (company_id, email, first_name, last_name)
VALUES (...);
-- employee_code automatically set to EMP001, EMP002, etc.
```

### Constraints

```sql
-- Unique per company
UNIQUE (company_id, employee_code)
UNIQUE (company_id, project_code)
UNIQUE (company_id, workplace_code)
```

---

## Application Layer

### Code Generator Service

```typescript
import {
  generateCode,
  getNextCode,
  validateCodeFormat,
  codeExists,
} from "./services/code-generator.service";

// Generate next code (reserves it)
const code = await generateCode("employee", companyId);
// → 'EMP001'

// Preview next code (doesn't reserve)
const nextCode = await getNextCode("project", companyId);
// → 'PRO003'

// Validate format
const isValid = validateCodeFormat("EMP001", "employee");
// → true

// Check if code exists
const exists = await codeExists("employee", "EMP001", companyId);
// → true/false

// Parse code
const { prefix, number } = parseCode("EMP123");
// → { prefix: 'EMP', number: 123 }
```

### Code Protection Middleware

Prevents editing of auto-generated codes:

```typescript
import {
  preventCodeEdit,
  validateNoCodeModification,
} from "./middleware/code-protection.middleware";

// Prevent specific fields
app.put(
  "/users/:id",
  authMiddleware,
  preventCodeEdit(["employee_code"]),
  updateUserHandler,
);

// Validate all code fields
app.put(
  "/projects/:id",
  authMiddleware,
  validateNoCodeModification,
  updateProjectHandler,
);
```

**Behavior:**

- Returns 403 Forbidden if code field modification attempted
- Protects: `employee_code`, `project_code`, `workplace_code`
- Works with both snake_case and camelCase field names

---

## Concurrency Safety

### Database-Level Locking

PostgreSQL ensures atomicity:

```sql
-- Each function call is atomic
SELECT generate_employee_code(company_id);

-- Even under concurrent load:
-- Request 1: EMP001
-- Request 2: EMP002
-- Request 3: EMP003
-- (Never duplicates)
```

### Application-Level Transactions

Code generator uses database transactions:

```typescript
// Safe under concurrent requests
const code = await db.transaction(async (tx) => {
  const maxCode = await getMaxCodeNumber(type, companyId);
  return formatCode(prefix, maxCode + 1);
});
```

### Testing Concurrency

```typescript
// Generate 10 codes simultaneously
const promises = Array(10)
  .fill(null)
  .map(() => generateCode("employee", companyId));

const codes = await Promise.all(promises);
// All codes are unique: EMP001-EMP010
```

---

## Multi-Tenant Isolation

### Unique Per Company

Same code numbers can exist in different companies:

**TechCorp (company_id: 1111...):**

- EMP001: Sarah Johnson
- EMP002: Mike Davis
- PRO001: Mobile App

**BuildCo (company_id: 2222...):**

- EMP001: James Brown
- EMP002: Lisa Martinez
- PRO001: City Center

### Enforcement

Database constraints ensure isolation:

```sql
UNIQUE (company_id, employee_code)
```

Application validates company context:

```typescript
// Always scoped to company
const code = await generateCode("employee", currentUser.companyId);
```

---

## Usage Examples

### Creating a User

**Database trigger handles it automatically:**

```typescript
await userService.createUser({
  companyId: "uuid",
  email: "new@employee.com",
  password: "SecurePass123!",
  firstName: "New",
  lastName: "Employee",
  // employee_code will be auto-generated
});

// Result: { ..., employeeCode: 'EMP005' }
```

### Creating a Project

```typescript
await db.insert(projects).values({
  companyId: "uuid",
  name: "New Project",
  description: "Project description",
  // project_code auto-generated
});

// Result: { ..., projectCode: 'PRO004' }
```

### UI Preview

Show next code before creation:

```typescript
// In your frontend form
const nextCode = await getNextCode("employee", companyId);
// Display: "Next employee code will be: EMP006"
```

### Validation

```typescript
// Validate user input
if (!validateCodeFormat(inputCode, "employee")) {
  throw new Error("Invalid employee code format");
}

// Check for duplicates
if (await codeExists("employee", inputCode, companyId)) {
  throw new Error("Employee code already exists");
}
```

---

## Error Handling

### Duplicate Code

```typescript
// Database constraint violation
try {
  await db.insert(users).values({
    companyId: "uuid",
    employeeCode: "EMP001", // Already exists
    // ...
  });
} catch (error) {
  if (error.code === "23505") {
    // PostgreSQL unique violation
    return res.json({ error: "Employee code already exists" }, 409);
  }
}
```

### Invalid Format

```typescript
if (!validateCodeFormat(code, "employee")) {
  return res.json(
    {
      error: "Invalid code format. Expected: EMP001",
      pattern: "EMP + 3+ digits",
    },
    400,
  );
}
```

### Code Modification Attempt

```typescript
// Middleware catches it
PUT /users/uuid { "employeeCode": "EMP999" }

// Response: 403 Forbidden
{
  "error": "Forbidden",
  "message": "Auto-generated codes cannot be modified"
}
```

---

## Testing

### Unit Tests

```bash
npm test -- code-generator.test.ts
```

**Test Coverage:**

- ✅ Code format validation
- ✅ Sequential numbering
- ✅ Concurrency safety (10+ parallel requests)
- ✅ Multi-tenant isolation
- ✅ Duplicate prevention
- ✅ Parse and validation utilities

### Integration Tests

```typescript
// Test database trigger
test('auto-generates code on user creation', async () => {
  const user = await userService.createUser({...});
  expect(user.employeeCode).toMatch(/^EMP\d{3,}$/);
});

// Test concurrency
test('handles 100 concurrent requests', async () => {
  const codes = await Promise.all(
    Array(100).fill(null).map(() => generateCode('employee', companyId))
  );
  expect(new Set(codes).size).toBe(100); // All unique
});
```

---

## Best Practices

### ✅ DO

- Rely on database triggers for production
- Use application service for testing/validation
- Always scope codes by company
- Validate codes before manual insertion
- Use transactions for code generation

### ❌ DON'T

- Never allow code editing after creation
- Don't generate codes client-side
- Don't assume codes are globally unique
- Don't skip company context validation
- Don't manually set codes unless necessary

---

## Troubleshooting

### Code Gaps

**Issue:** Codes skip numbers (EMP001, EMP003, EMP007...)

**Cause:** Deleted records or failed transactions

**Solution:** Normal behavior, codes don't need to be contiguous

### Concurrent Duplicates

**Issue:** Same code generated twice

**Cause:** Missing transaction or lock

**Solution:** Ensure database triggers are active, or use transactional application code

### Wrong Company Codes

**Issue:** Employee has code from another company

**Cause:** Company context not enforced

**Solution:** Always validate `company_id` matches authenticated user

---

## Summary

**What's Implemented:**

✅ Database triggers for automatic code generation  
✅ Application service for explicit generation  
✅ Validation and format checking  
✅ Code protection middleware  
✅ Concurrency-safe transactions  
✅ Multi-tenant isolation  
✅ Comprehensive test suite

**Code Formats:**

- Employees: `EMP001`, `EMP002`, `EMP003`...
- Projects: `PRO001`, `PRO002`, `PRO003`...
- Workplaces: `LOC001`, `LOC002`, `LOC003`...

**Safety Guarantees:**

- ✅ Unique per company
- ✅ Cannot be edited
- ✅ Thread-safe generation
- ✅ Atomic database operations
