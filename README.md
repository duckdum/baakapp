# BaakApp - Fitness Training Platform

A comprehensive fitness platform connecting personal trainers with their clients, featuring workout tracking, class scheduling, and progress monitoring.

## Features

- 📅 **Class Scheduling**: Book and manage fitness classes
- 💪 **Workout Management**: Create, assign, and track workouts
- 📊 **Progress Tracking**: Monitor fitness journey with detailed analytics
- 👥 **Trainer-Client Relationships**: Connect trainers with their clients
- 📱 **Cross-Platform**: iOS, Android, and Web support
- 🔔 **Real-time Updates**: Live notifications for classes and workouts

## Tech Stack

- **Frontend**: React Native (Expo), Next.js 14, TypeScript
- **Backend**: Node.js, Express, Socket.io
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT with refresh tokens
- **Styling**: TailwindCSS
- **State Management**: Zustand
- **Data Fetching**: TanStack Query

## Project Structure

```
baakapp/
├── apps/
│   ├── web/          # Next.js web application
│   └── mobile/       # React Native mobile app
├── packages/
│   ├── api/          # Express backend API
│   ├── database/     # Prisma database schema
│   └── shared/       # Shared types and utilities
```

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm 9+

### Installation

1. Clone the repository:

```bash
git clone https://github.com/yourusername/baakapp.git
cd baakapp
```

2. Install dependencies:

```bash
npm install
```

3. Set up environment variables:

```bash
# Copy environment files
cp packages/api/.env.example packages/api/.env
cp packages/database/.env.example packages/database/.env
```

4. Set up the database:

```bash
# Run migrations
npm run db:migrate

# Seed the database
npm run db:seed
```

5. Start development servers:

```bash
npm run dev
```

This will start:

- API server at http://localhost:5001
- Web app at http://localhost:3000
- Mobile app with Expo

## Available Scripts

- `npm run dev` - Start all apps in development mode
- `npm run build` - Build all packages
- `npm run test` - Run tests
- `npm run lint` - Lint code
- `npm run db:migrate` - Run database migrations
- `npm run db:studio` - Open Prisma Studio
- `npm run db:seed` - Seed database with sample data

## API Documentation

### Authentication

```bash
# Register
POST /api/auth/register
{
  "email": "user@example.com",
  "password": "securepassword",
  "firstName": "John",
  "lastName": "Doe",
  "role": "CLIENT"
}

# Login
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "securepassword"
}
```

### Workouts

```bash
# Get user's workouts
GET /api/workouts/my-workouts

# Complete a workout
POST /api/workouts/:workoutId/complete
{
  "duration": 45,
  "notes": "Great session!"
}
```

### Classes

```bash
# Get available classes
GET /api/classes

# Book a class
POST /api/classes/:classId/book
```

## Testing

Default test accounts after seeding:

- **Admin**: admin@baakapp.com / admin123456
- **Trainer**: john.trainer@baakapp.com / trainer123456
- **Client**: eduardo.client@example.com / client123456

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License.

## Support

For support, email support@baakapp.com or open an issue on GitHub.
