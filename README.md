# Tyotrack - Worktime Management System

Enterprise-grade worktime tracking system with advanced features including midnight-split logic, multi-company isolation, and comprehensive reporting.

## Features

- ⏰ **Time Entry Management** - Log work hours with automatic midnight-splitting
- 📊 **Hour Type Calculations** - Day/Evening/Night hours with configurable multipliers
- ✅ **Approval Workflow** - Admin review and approval system
- 📈 **Comprehensive Reports** - Detailed reports with CSV export
- 🏢 **Multi-Company Support** - Complete data isolation between companies
- 🔒 **Security** - JWT authentication, role-based access control
- 📱 **Responsive Design** - Works on desktop and mobile

## Quick Start

### Local Development

```bash
# Clone repository
git clone https://github.com/yourusername/tyotrack.git
cd tyotrack

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start database
docker-compose up -d postgres

# Run migrations
cd packages/database && npm run migrate

# Start API (Terminal 1)
cd apps/api && npm run dev

# Start Web (Terminal 2)
cd apps/web && npm run dev
```

Visit: http://localhost:3001

### Production Deployment

```bash
# Build and deploy with Docker
docker-compose build
docker-compose up -d

# Run migrations
docker-compose exec api npm run db:migrate
```

See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) for complete guide.

## Documentation

- 📚 **[API Documentation](./docs/api_documentation.md)** - All endpoints with examples
- 🚀 **[Deployment Guide](./docs/DEPLOYMENT.md)** - Production setup
- 👥 **[Employee Manual](./docs/employee_manual.md)** - User guide for employees
- 👨‍💼 **[Admin Manual](./docs/admin_manual.md)** - Admin operations guide
- 💻 **[Developer Docs](./docs/DEVELOPER.md)** - Architecture and development

## Testing

```bash
# Run all tests
npm test

# With coverage
npm run test:coverage

# Integration tests
npm run test:integration
```

## Tech Stack

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Backend**: Hono, TypeScript, PostgreSQL, Redis
- **Infrastructure**: Docker, GitHub Actions, Nginx

## Project Structure

```
tyotrack/
├── apps/
│   ├── api/              # Backend API (Hono)
│   └── web/              # Frontend (Next.js)
├── packages/
│   └── database/         # Migrations & schema
├── docs/                 # Documentation
└── .github/workflows/    # CI/CD
```

## Key Features Explained

### Midnight-Split Logic

Automatically splits time entries that cross midnight into two separate entries:

```
Input:  Jan 20, 22:00 → Jan 21, 02:00
Output: Entry 1: Jan 20, 22:00-23:59 (2h)
        Entry 2: Jan 21, 00:00-02:00 (2h)
```

### Hour Type Calculation

Calculates Day/Evening/Night hours based on configurable rules:

```
Work: 5:00 PM - 11:00 PM
→ Day: 1h (5-6 PM) × 1.0
→ Evening: 4h (6-10 PM) × 1.15
→ Night: 1h (10-11 PM) × 1.5
```

### Multi-Company Support

Complete data isolation with auto-generated codes per company:

- Employee codes: EMP001, EMP002...
- Project codes: PRO001, PRO002...
- Workplace codes: LOC001, LOC002...

## License

MIT

## Support

- **Issues**: https://github.com/yourusername/tyotrack/issues
- **Email**: support@tyotrack.com
- **Docs**: https://docs.tyotrack.com
