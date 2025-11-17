# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

BaakApp is a comprehensive fitness platform connecting personal trainers with their clients. Built as a Turborepo monorepo with React Native (mobile), Next.js (web), and Express (API).

## Common Commands

### Development

```bash
# Install dependencies
npm install

# Run all apps in development
npm run dev

# Run specific app
npm run dev --workspace=@baakapp/api     # Backend only
npm run dev --workspace=apps/web         # Web only
npm run dev --workspace=apps/mobile      # Mobile only
```

### Database

```bash
# Run migrations
npm run db:migrate

# Reset database
npm run db:reset --workspace=@baakapp/database

# Open Prisma Studio
npm run db:studio

# Seed database
npm run db:seed
```

### Testing

```bash
# Run all tests
npm run test

# Run specific package tests
npm run test --workspace=@baakapp/api
```

### Building

```bash
# Build all packages
npm run build

# Build specific package
npm run build --workspace=@baakapp/api
```

## Architecture

### Monorepo Structure

- **packages/api**: Express.js backend with JWT auth, Socket.io for real-time
- **packages/database**: Prisma ORM with PostgreSQL schema
- **packages/shared**: Shared TypeScript types, validation schemas, utilities
- **apps/web**: Next.js 14 web app with App Router
- **apps/mobile**: React Native app with Expo

### Key Design Patterns

#### Authentication Flow

- JWT tokens with refresh mechanism
- Stored in httpOnly cookies (web) / secure storage (mobile)
- Middleware validates tokens on protected routes
- Role-based access control (ADMIN, TRAINER, CLIENT)

#### Real-time Updates

- Socket.io for live notifications
- Room-based architecture (user-specific rooms)
- Event-driven updates for class bookings, workout assignments

#### Data Relationships

- **User <-> TrainerClient**: Many-to-many trainer-client relationships
- **Workout -> Exercise**: One-to-many nested exercises
- **Class -> Booking**: One-to-many with capacity constraints
- **User -> WorkoutCompletion**: Progress tracking with metrics

### API Structure

All API routes follow RESTful conventions:

- `/api/auth/*` - Authentication (public)
- `/api/users/*` - User management (protected)
- `/api/workouts/*` - Workout CRUD and assignments
- `/api/classes/*` - Class scheduling and bookings
- `/api/progress/*` - Progress tracking and analytics

### State Management

- **Web**: Zustand for global state, React Query for server state
- **Mobile**: Zustand + React Query with offline persistence
- **Optimistic Updates**: Used for better UX on mutations

## Development Setup

1. **Database**: Ensure PostgreSQL is running locally
2. **Environment**: Copy `.env.example` files in each package
3. **Dependencies**: Run `npm install` at root
4. **Database Setup**: Run `npm run db:migrate` then `npm run db:seed`
5. **Start Development**: Run `npm run dev`

## Key Files to Understand

- `packages/database/prisma/schema.prisma`: Complete data model
- `packages/api/src/middleware/auth.ts`: Authentication logic
- `packages/shared/src/types/*`: TypeScript interfaces
- `packages/api/src/routes/*`: API endpoint implementations

## Testing Credentials

After seeding:

- Admin: admin@baakapp.com / admin123456
- Trainer: john.trainer@baakapp.com / trainer123456
- Client: eduardo.client@example.com / client123456
