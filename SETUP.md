# Setup Guide

## Prerequisites

1. **Node.js 18+** installed
2. **A database**: choose **Supabase** or **PostgreSQL** (local or cloud) depending on the scale of your app (see [Database Options](#database-options) below).

## Installation Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment Variables

Create a `.env` file in the root directory:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/life_kpi?schema=public"

# NextAuth
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key-here"
```

**To generate NEXTAUTH_SECRET:**
```bash
openssl rand -base64 32
```

### 3. Set Up Database

```bash
# Generate Prisma Client
npm run db:generate

# Push schema to database (for development)
npm run db:push

# OR create a migration (for production)
npm run db:migrate
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## First Time Setup

1. Go to `/login`
2. Enter your email address (no password required for demo)
3. The system will automatically create your account
4. Start logging your KPIs!

## Database Options

You can use **Supabase** or **PostgreSQL** depending on the scale of your app:

- **Supabase** — Good for small to medium scale: quick setup, free tier, managed PostgreSQL, and built-in auth options. Ideal for personal use, demos, or small teams.
- **PostgreSQL** (self-hosted or other managed providers) — Good when you need full control, custom extensions, or expect higher scale. Use local PostgreSQL for development or a managed service (Render, Railway, Neon, etc.) for production.

### Supabase (recommended for most users)

1. Create a project at [supabase.com](https://supabase.com).
2. In **Project Settings → Database**, copy the connection string (URI).
3. Put it in `.env` as `DATABASE_URL` (use the **Session pooler** connection if you see IPv4 compatibility warnings).

### Local PostgreSQL

Install PostgreSQL locally and create a database:

```sql
CREATE DATABASE life_kpi;
```

Then update your `.env` file with the connection string.

### Other cloud PostgreSQL

- **Render**: Free PostgreSQL tier
- **Railway**: Free tier available
- **Neon**: Serverless PostgreSQL

## Production Deployment

### Vercel (Recommended)

1. Push your code to GitHub
2. Import project in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy!

### Other Options

- **Railway**: Good for full-stack apps
- **Render**: Simple deployment
- **Fly.io**: Global edge deployment

## Troubleshooting

### Database Connection Issues

- Verify your `DATABASE_URL` is correct
- Check if PostgreSQL is running
- Ensure database exists

### Authentication Issues

- Make sure `NEXTAUTH_SECRET` is set
- Verify `NEXTAUTH_URL` matches your deployment URL

### Build Errors

- Run `npm run db:generate` before building
- Ensure all environment variables are set
