# Architecture Overview

Clonear is a full-stack project management application built with Next.js 16 and the App Router architecture.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client (Browser)                          │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐ │
│  │   React     │  │   Zustand   │  │   Tailwind CSS          │ │
│  │ Components  │  │   Stores    │  │   + Radix UI            │ │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Next.js 16 Server                           │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    App Router                            │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐  │   │
│  │  │   Pages     │  │ API Routes  │  │   Middleware    │  │   │
│  │  │ (RSC/Client)│  │  (REST)     │  │   (Auth)        │  │   │
│  │  └─────────────┘  └─────────────┘  └─────────────────┘  │   │
│  └─────────────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                   Data Layer                             │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────────┐  │   │
│  │  │ Drizzle ORM │  │  NextAuth   │  │   Utilities     │  │   │
│  │  │  (Type-safe)│  │   (Auth)    │  │   (lib/)        │  │   │
│  │  └─────────────┘  └─────────────┘  └─────────────────┘  │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                        PostgreSQL                                │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  27 Tables with Foreign Keys and Indexes                 │   │
│  │  - Core: teams, users, issues, projects                  │   │
│  │  - Planning: cycles, milestones, initiatives             │   │
│  │  - Social: comments, activities, asks                    │   │
│  │  - Integration: github_*, dashboards                     │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

## Directory Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # REST API endpoints
│   │   ├── issues/        # Issue CRUD operations
│   │   ├── projects/      # Project management
│   │   ├── cycles/        # Sprint cycles
│   │   ├── teams/         # Team management
│   │   ├── users/         # User management
│   │   ├── labels/        # Label management
│   │   ├── initiatives/   # Strategic initiatives
│   │   ├── milestones/    # Project milestones
│   │   ├── comments/      # Issue comments
│   │   ├── activities/    # Activity feed
│   │   ├── insights/      # Analytics APIs
│   │   ├── dashboards/    # Custom dashboards
│   │   ├── asks/          # External requests
│   │   ├── github/        # GitHub integration
│   │   └── auth/          # NextAuth handlers
│   ├── login/             # Login page
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Main application page
│   └── globals.css        # Global styles
│
├── components/             # React Components
│   ├── issues/            # Issue-related components
│   │   ├── IssueList.tsx  # List view
│   │   ├── IssueBoard.tsx # Kanban board
│   │   ├── IssueDetail.tsx# Issue detail panel
│   │   └── CreateIssue.tsx# Issue creation modal
│   ├── projects/          # Project components
│   │   ├── ProjectsList.tsx
│   │   ├── ProjectTimeline.tsx
│   │   └── ProjectDocEditor.tsx
│   ├── cycles/            # Cycle components
│   ├── insights/          # Analytics components
│   │   ├── MetricsView.tsx
│   │   ├── ChartWidgets.tsx
│   │   └── DashboardBuilder.tsx
│   ├── asks/              # Asks management
│   ├── settings/          # Settings panels
│   ├── layout/            # Layout components
│   │   ├── Sidebar.tsx
│   │   ├── Header.tsx
│   │   └── Navigation.tsx
│   └── modals/            # Modal dialogs
│
├── hooks/                  # Custom React Hooks
│   ├── useIssues.ts       # Issue data fetching
│   ├── useProjects.ts     # Project data fetching
│   ├── useKeyboard.ts     # Keyboard navigation
│   └── useDebounce.ts     # Debounce utility
│
├── lib/                    # Utilities
│   ├── db/                # Database layer
│   │   ├── index.ts       # Drizzle client
│   │   ├── schema.ts      # Database schema
│   │   └── seed.ts        # Seed script
│   ├── auth.ts            # NextAuth configuration
│   └── utils.ts           # Helper functions
│
├── store/                  # State Management
│   ├── app.ts             # App-wide state
│   ├── issues.ts          # Issue state
│   └── filters.ts         # Filter state
│
└── types/                  # TypeScript Definitions
    ├── issue.ts
    ├── project.ts
    └── api.ts
```

## Key Components

### Frontend Architecture

#### React Components

Components follow a feature-based organization:

```typescript
// Example: IssueList component structure
src/components/issues/
├── IssueList.tsx          # Main list container
├── IssueListItem.tsx      # Individual item
├── IssueListHeader.tsx    # List header with filters
├── IssueListEmpty.tsx     # Empty state
└── index.ts               # Barrel export
```

#### State Management (Zustand)

```typescript
// src/store/issues.ts
import { create } from 'zustand';

interface IssueStore {
  selectedIssueId: string | null;
  setSelectedIssue: (id: string | null) => void;
  viewMode: 'list' | 'board';
  setViewMode: (mode: 'list' | 'board') => void;
}

export const useIssueStore = create<IssueStore>((set) => ({
  selectedIssueId: null,
  setSelectedIssue: (id) => set({ selectedIssueId: id }),
  viewMode: 'list',
  setViewMode: (mode) => set({ viewMode: mode }),
}));
```

#### Data Fetching Pattern

```typescript
// Custom hook pattern for data fetching
export function useIssues(filters: IssueFilters) {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(filters);
    fetch(`/api/issues?${params}`)
      .then(res => res.json())
      .then(data => {
        setIssues(data);
        setLoading(false);
      });
  }, [filters]);

  return { issues, loading };
}
```

### Backend Architecture

#### API Route Pattern

```typescript
// src/app/api/issues/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { eq, and } from 'drizzle-orm';
import * as schema from '@/lib/db/schema';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const teamId = searchParams.get('teamId');

  const issues = await db.query.issues.findMany({
    where: teamId ? eq(schema.issues.team_id, teamId) : undefined,
    with: {
      assignee: true,
      project: true,
      labels: { with: { label: true } },
    },
  });

  return NextResponse.json(issues);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const id = generateId();

  await db.insert(schema.issues).values({
    id,
    ...body,
  });

  return NextResponse.json({ id }, { status: 201 });
}
```

#### Database Layer (Drizzle ORM)

```typescript
// src/lib/db/index.ts
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

const client = postgres(process.env.DATABASE_URL!);
export const db = drizzle(client, { schema });
```

### Authentication Flow

```
┌─────────┐     ┌─────────────┐     ┌──────────┐
│ Browser │────▶│ NextAuth.js │────▶│  GitHub  │
└─────────┘     └─────────────┘     └──────────┘
     │                │                   │
     │                │◀──────────────────┘
     │                │   OAuth callback
     │◀───────────────┘
     │     Session cookie
     │
     ▼
┌─────────────────────────────────────────────┐
│              Protected Routes               │
│  (API routes check session via middleware)  │
└─────────────────────────────────────────────┘
```

## Data Flow

### Issue Creation Flow

```
1. User fills CreateIssue form
           │
           ▼
2. Form submits POST /api/issues
           │
           ▼
3. API route validates input
           │
           ▼
4. Generate unique ID and identifier
           │
           ▼
5. Insert into database via Drizzle
           │
           ▼
6. Create activity log entry
           │
           ▼
7. Return created issue
           │
           ▼
8. Optimistic UI update in client
```

### Real-time Updates

Currently uses optimistic updates with polling. Future: WebSocket support.

```typescript
// Optimistic update pattern
const createIssue = async (data: CreateIssueInput) => {
  // 1. Optimistically add to local state
  const tempId = `temp-${Date.now()}`;
  setIssues(prev => [...prev, { ...data, id: tempId }]);

  // 2. Make API call
  const response = await fetch('/api/issues', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  const created = await response.json();

  // 3. Replace temp with real data
  setIssues(prev =>
    prev.map(i => i.id === tempId ? created : i)
  );
};
```

## Performance Considerations

### Database Optimization

- Indexes on frequently queried columns (`team_id`, `status`, `assignee_id`)
- Composite indexes for common filter combinations
- Connection pooling via postgres.js
- Query optimization with Drizzle's type-safe API

### Frontend Optimization

- React Server Components for initial page load
- Client-side state management with Zustand (minimal re-renders)
- Virtual scrolling for large lists
- Debounced search inputs
- Optimistic UI updates

### Caching Strategy

- Browser caching for static assets
- SWR-like patterns for data fetching
- Stale-while-revalidate approach

## Security

### Authentication

- NextAuth.js with GitHub OAuth
- Session-based authentication
- HTTP-only cookies

### API Security

- Input validation on all endpoints
- SQL injection prevention via Drizzle ORM
- CSRF protection via NextAuth

### Data Access

- Team-scoped data access
- User-based permissions (owner, admin, member)
