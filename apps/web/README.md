# Tyotrack - Frontend Application

Modern Next.js 15 frontend for the Tyotrack worktime management system.

## Features

- 📱 **Responsive Design** - Works on desktop and mobile
- 🔐 **Dual Authentication** - Separate portals for employees and admins
- 📅 **Monthly Calendar** - Interactive calendar showing worked hours
- ⏱️ **Time Entry Management** - Create, view, and manage time entries
- 📊 **Dashboards** - Employee and admin dashboards with statistics
- 🎨 **Modern UI** - Tailwind CSS with clean, professional design

## Getting Started

### Installation

```bash
# Install dependencies
npm install

# Set environment variables
cp .env.example .env.local
# Edit .env.local with your API URL
```

### Environment Variables

Create `.env.local`:

```bash
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Project Structure

```
src/
├── app/
│   ├── page.tsx                 # Landing page
│   ├── login/page.tsx           # Employee login
│   ├── admin/
│   │   └── login/page.tsx       # Admin login
│   ├── dashboard/
│   │   ├── layout.tsx           # Employee layout
│   │   ├── page.tsx             # Employee dashboard
│   │   ├── time-entries/        # Time entry pages
│   │   └── new-entry/           # Create entry
│   └── admin/dashboard/
│       ├── layout.tsx           # Admin layout
│       ├── page.tsx             # Admin dashboard
│       ├── users/               # User management
│       ├── projects/            # Project management
│       └── approvals/           # Approval workflow
├── components/
│   └── MonthlyCalendar.tsx      # Calendar component
└── globals.css                  # Global styles
```

## Routes

### Public

- `/` - Landing page
- `/login` - Employee login
- `/admin/login` - Admin login

### Employee Portal (Protected)

- `/dashboard` - Dashboard with calendar
- `/dashboard/time-entries` - View all entries
- `/dashboard/new-entry` - Create new entry

### Admin Panel (Protected)

- `/admin/dashboard` - Admin overview
- `/admin/users` - Employee management
- `/admin/projects` - Project management
- `/admin/workplaces` - Workplace management
- `/admin/approvals` - Time entry approvals
- `/admin/reports` - Generate reports

## Components

### MonthlyCalendar

Interactive calendar showing worked hours per day with:

- Month navigation
- Day/Pending/Approved status colors
- Click day to view details
- Total hours display
- Entry count badges

**Usage:**

```tsx
import MonthlyCalendar from "@/components/MonthlyCalendar";

<MonthlyCalendar />;
```

## Authentication

Uses localStorage for token storage:

```typescript
// Login
localStorage.setItem('token', data.token);
localStorage.setItem('user', JSON.stringify(data.user));

// Protected routes check
const token = localStorage.getItem('token');
if (!token) router.push('/login');

// API calls
headers: {
  'Authorization': `Bearer ${token}`
}
```

## Styling

- **Tailwind CSS** for utility-first styling
- **CSS Variables** for theme customization
- **Responsive** breakpoints: `sm`, `md`, `lg`

## Build

```bash
npm run build
npm start
```

## Production Deployment

### Vercel (Recommended)

```bash
vercel
```

### Docker

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## API Integration

All API calls use `process.env.NEXT_PUBLIC_API_URL`:

```typescript
const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/endpoint`, {
  headers: {
    Authorization: `Bearer ${token}`,
  },
});
```
