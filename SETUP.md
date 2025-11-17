# BaakApp Setup Guide

## Prerequisites

### Required Software

1. **Node.js** (v18 or higher)
   ```bash
   # Check version
   node --version
   ```

2. **PostgreSQL** (v14 or higher)
   ```bash
   # macOS
   brew install postgresql
   brew services start postgresql

   # Ubuntu/Debian
   sudo apt-get install postgresql postgresql-contrib
   sudo systemctl start postgresql
   ```

3. **Git**
   ```bash
   git --version
   ```

## Initial Setup

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/baakapp.git
cd baakapp
```

### 2. Install Dependencies

```bash
# Install all dependencies
npm install
```

### 3. Database Setup

#### Option A: Using Docker (Recommended)

```bash
# Start PostgreSQL and Redis with Docker Compose
docker-compose up -d

# Containers will be available at:
# - PostgreSQL: localhost:5433 (user: baakapp_user, password: baakapp_password)
# - Redis: localhost:6380
```

#### Option B: Manual PostgreSQL Setup

```bash
# Connect to PostgreSQL
psql -U postgres

# Create database and user
CREATE DATABASE baakapp_dev;
CREATE USER baakapp_user WITH ENCRYPTED PASSWORD 'baakapp_password';
GRANT ALL PRIVILEGES ON DATABASE baakapp_dev TO baakapp_user;
\q
```

#### Configure Database Connection

```bash
# Copy environment file
cp packages/database/.env.example packages/database/.env

# Edit the DATABASE_URL in packages/database/.env
# Note: We use port 5433 to avoid conflicts with existing PostgreSQL installations
DATABASE_URL="postgresql://baakapp_user:baakapp_password@localhost:5433/baakapp_dev"
```

#### Run Migrations

```bash
# Generate Prisma client
npm run db:generate --workspace=@baakapp/database

# Run migrations
npm run db:migrate

# Seed database with sample data
npm run db:seed
```

### 4. Configure API Environment

```bash
# Copy API environment file
cp packages/api/.env.example packages/api/.env

# Edit packages/api/.env with your values
# Important: Change JWT_SECRET and JWT_REFRESH_SECRET in production!
# Note: Redis is configured to use port 6380 to avoid conflicts
# Note: PostgreSQL is configured to use port 5433 to avoid conflicts
```

### 5. Configure Web App (Optional)

```bash
# Copy web environment file
cp apps/web/.env.example apps/web/.env

# The default values should work for local development
```

### 6. Configure Mobile App (Optional)

```bash
# Copy mobile environment file
cp apps/mobile/.env.example apps/mobile/.env

# Update API_URL if your backend is not on localhost:5000
```

## Running the Application

### Development Mode

```bash
# Run all applications
npm run dev

# Or run individually:
npm run dev --workspace=@baakapp/api      # Backend only
npm run dev --workspace=apps/web          # Web only
npm run dev --workspace=apps/mobile       # Mobile only
```

### Access Points

- **API**: http://localhost:5001
- **Web App**: http://localhost:3000
- **Mobile App**: Use Expo Go app on your phone
- **Prisma Studio**: `npm run db:studio`

## Common Issues & Solutions

### Port Already in Use

```bash
# Kill process on port 5001 (API)
lsof -ti:5001 | xargs kill -9

# Kill process on port 3000 (Web)
lsof -ti:3000 | xargs kill -9

# Note: We use port 5001 for API to avoid conflicts with macOS AirPlay Receiver
```

### Database Connection Failed

1. Ensure PostgreSQL is running:
   ```bash
   # macOS
   brew services list

   # Linux
   sudo systemctl status postgresql
   ```

2. Verify database credentials in `.env` files

3. Check if database exists:
   ```bash
   psql -U postgres -l
   ```

### Prisma Client Not Generated

```bash
# Generate Prisma client
cd packages/database
npx prisma generate
```

### Mobile App Not Loading

1. Ensure your phone is on the same network as your computer
2. Update `API_URL` in `apps/mobile/.env` to your computer's IP address:
   ```bash
   # Find your IP address
   # macOS/Linux
   ifconfig | grep inet

   # Then update .env
   API_URL=http://YOUR_IP_ADDRESS:5001
   ```

## Next Steps

### For Web Development

1. Navigate to `apps/web`
2. Install additional UI components as needed
3. Start building features in `app/` directory

### For Mobile Development

1. Navigate to `apps/mobile`
2. Install Expo Go on your phone
3. Scan QR code after running `npm run dev`

### For API Development

1. Navigate to `packages/api`
2. Add new routes in `src/routes/`
3. Update Prisma schema if needed
4. Run migrations after schema changes

## Deployment

### Database (Production)

Consider using:
- [Supabase](https://supabase.com)
- [Neon](https://neon.tech)
- [Railway](https://railway.app)

### Backend API

Recommended platforms:
- [Railway](https://railway.app)
- [Render](https://render.com)
- [Fly.io](https://fly.io)

### Web App

Deploy to:
- [Vercel](https://vercel.com) (recommended for Next.js)
- [Netlify](https://netlify.com)

### Mobile App

Build with Expo EAS:
```bash
cd apps/mobile
npx eas build
```

## Additional Resources

- [Turborepo Documentation](https://turbo.build/repo/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [Expo Documentation](https://docs.expo.dev)