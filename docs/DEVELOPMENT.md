# Development Guide

This guide covers setting up your local development environment and common development workflows.

## Prerequisites

- [Bun](https://bun.sh/) >= 1.0 (or Node.js >= 18)
- [PostgreSQL](https://www.postgresql.org/) >= 14
- [Git](https://git-scm.com/)

## Initial Setup

### 1. Clone and Install

```bash
git clone https://github.com/ncklrs/clonear.git
cd clonear
bun install
```

### 2. Set Up PostgreSQL

**Option A: Local PostgreSQL**

```bash
# macOS with Homebrew
brew install postgresql@16
brew services start postgresql@16
createdb clonear
```

**Option B: Docker**

```bash
docker run --name clonear-db \
  -e POSTGRES_DB=clonear \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=password \
  -p 5432:5432 \
  -d postgres:16
```

### 3. Configure Environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/clonear
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=generate-with-openssl-rand-base64-32
```

Generate a secure secret:

```bash
openssl rand -base64 32
```

### 4. Initialize Database

```bash
# Push schema to database
bun run db:push

# Seed with sample data (optional)
bun run db:seed
```

### 5. Start Development Server

```bash
bun dev
```

Visit [http://localhost:3000](http://localhost:3000)

---

## Development Workflows

### Database Changes

When modifying the database schema:

1. **Edit the schema** in `src/lib/db/schema.ts`

2. **Generate migration** (for production):
   ```bash
   bun run db:generate
   ```

3. **Apply changes** (development):
   ```bash
   bun run db:push
   ```

4. **View database** with Drizzle Studio:
   ```bash
   bun run db:studio
   ```

### Adding a New API Route

1. Create route file:
   ```
   src/app/api/[resource]/route.ts
   ```

2. Implement handlers:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server';
   import { db } from '@/lib/db';
   import * as schema from '@/lib/db/schema';

   export async function GET(request: NextRequest) {
     const data = await db.query.resource.findMany();
     return NextResponse.json(data);
   }

   export async function POST(request: NextRequest) {
     const body = await request.json();
     // Validate and insert
     return NextResponse.json(result, { status: 201 });
   }
   ```

### Adding a New Component

1. Create component file:
   ```
   src/components/[feature]/ComponentName.tsx
   ```

2. Follow the pattern:
   ```typescript
   'use client';

   import { useState } from 'react';

   interface ComponentNameProps {
     // Props
   }

   export function ComponentName({ ...props }: ComponentNameProps) {
     // Implementation
   }
   ```

3. Export from barrel file if exists:
   ```typescript
   // src/components/[feature]/index.ts
   export { ComponentName } from './ComponentName';
   ```

### Working with Zustand Stores

Create or modify stores in `src/store/`:

```typescript
import { create } from 'zustand';

interface MyStore {
  value: string;
  setValue: (v: string) => void;
}

export const useMyStore = create<MyStore>((set) => ({
  value: '',
  setValue: (v) => set({ value: v }),
}));
```

Use in components:

```typescript
const { value, setValue } = useMyStore();
```

---

## Available Scripts

| Script | Description |
|--------|-------------|
| `bun dev` | Start development server |
| `bun run build` | Production build |
| `bun start` | Start production server |
| `bun run lint` | Run ESLint |
| `bun run db:generate` | Generate migrations |
| `bun run db:migrate` | Run migrations |
| `bun run db:push` | Push schema (dev) |
| `bun run db:studio` | Open Drizzle Studio |
| `bun run db:seed` | Seed database |

---

## Testing

### Manual Testing

1. Start the dev server
2. Use Drizzle Studio to inspect data
3. Test API endpoints with curl or Postman

```bash
# Example: List issues
curl http://localhost:3000/api/issues

# Example: Create issue
curl -X POST http://localhost:3000/api/issues \
  -H "Content-Type: application/json" \
  -d '{"title":"Test issue","teamId":"team-1"}'
```

---

## Debugging

### Next.js Debug Mode

```bash
NODE_OPTIONS='--inspect' bun dev
```

Then open Chrome DevTools at `chrome://inspect`.

### Database Queries

Add logging to see generated SQL:

```typescript
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

const client = postgres(process.env.DATABASE_URL!, {
  debug: (connection, query, params) => {
    console.log('Query:', query);
    console.log('Params:', params);
  },
});
```

### API Route Debugging

```typescript
export async function GET(request: NextRequest) {
  console.log('Request URL:', request.url);
  console.log('Search params:', Object.fromEntries(request.nextUrl.searchParams));

  // ... rest of handler
}
```

---

## Common Issues

### "Cannot find module" errors

```bash
# Clear Next.js cache
rm -rf .next
bun dev
```

### Database connection errors

1. Check PostgreSQL is running:
   ```bash
   pg_isready
   ```

2. Verify DATABASE_URL in `.env.local`

3. Check database exists:
   ```bash
   psql -l | grep clonear
   ```

### Build errors after schema changes

```bash
# Regenerate types
bun run db:generate

# Clear and rebuild
rm -rf .next node_modules/.cache
bun dev
```

---

## Code Style

### TypeScript

- Use strict TypeScript (`strict: true` in tsconfig)
- Prefer interfaces over types for objects
- Use `unknown` instead of `any` where possible

### Components

- Use functional components with hooks
- Keep components focused (single responsibility)
- Extract reusable logic to custom hooks

### API Routes

- Validate all input
- Return appropriate status codes
- Include error messages in responses

### Database

- Use snake_case for column names
- Define relations in schema
- Use transactions for multi-table operations

---

## Git Workflow

1. Create feature branch:
   ```bash
   git checkout -b feature/my-feature
   ```

2. Make changes and commit:
   ```bash
   git add .
   git commit -m "Add my feature"
   ```

3. Push and create PR:
   ```bash
   git push origin feature/my-feature
   ```

### Commit Message Format

```
type: short description

- Detail 1
- Detail 2
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`
