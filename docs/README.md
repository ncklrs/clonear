# Clonear Documentation

Welcome to the Clonear documentation. This guide covers the architecture, database schema, and API reference for the Clonear project management application.

## Contents

- [Architecture Overview](ARCHITECTURE.md) - System design and component overview
- [Database Schema](DATABASE.md) - Complete PostgreSQL schema reference
- [API Reference](API.md) - REST API endpoints and usage
- [Development Guide](DEVELOPMENT.md) - Local development setup and workflows

## Quick Links

### Getting Started
1. Clone the repository
2. Install dependencies with `bun install`
3. Set up PostgreSQL and configure `DATABASE_URL`
4. Run `bun run db:push` to create tables
5. Run `bun run db:seed` to add sample data
6. Start the dev server with `bun dev`

### Key Technologies
- **Next.js 16** - React framework with App Router
- **Drizzle ORM** - Type-safe database access
- **PostgreSQL** - Production database
- **Zustand** - Client state management
- **Tailwind CSS** - Styling

### Project Structure
```
src/
├── app/          # Next.js pages and API routes
├── components/   # React components
├── hooks/        # Custom React hooks
├── lib/          # Utilities and database
├── store/        # Zustand stores
└── types/        # TypeScript definitions
```

## Contributing

See the main [README](../README.md) for contribution guidelines.
