# Auto-Code Generation System

Complete implementation guide for sequential code generation (EMP001, PRO001, LOC001).

## Quick Start

### Using Database Triggers (Recommended)

Codes are **automatically generated** when creating entities:

```typescript
// Create user - code auto-generated
const user = await userService.createUser({
  companyId: "uuid",
  email: "employee@company.com",
  password: "SecurePass123!",
  firstName: "John",
  lastName: "Doe",
  // employeeCode will be EMP001, EMP002, etc.
});
```

### Using Application Service

```typescript
import { generateCode, getNextCode } from "@/services/code-generator.service";

// Generate and reserve code
const code = await generateCode("employee", companyId);
// → 'EMP001'

// Preview next code (doesn't reserve)
const nextCode = await getNextCode("project", companyId);
// → 'PRO003'
```

## Protection

### Prevent Code Editing

```typescript
import { preventCodeEdit } from "@/middleware/code-protection.middleware";

app.put(
  "/users/:id",
  authMiddleware,
  preventCodeEdit(["employee_code"]),
  handler,
);
```

## Features

- ✅ Auto-generated on INSERT
- ✅ Unique per company
- ✅ Cannot be edited
- ✅ Concurrency-safe
- ✅ Multi-tenant isolated

## Code Formats

- **Employees**: `EMP001`, `EMP002`, `EMP003`...
- **Projects**: `PRO001`, `PRO002`, `PRO003`...
- **Workplaces**: `LOC001`, `LOC002`, `LOC003`...

## See Full Documentation

[Complete Auto-Code Generation Guide](./AUTO_CODE_GENERATION.md)
