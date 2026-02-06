# Life KPI Dashboard

A personal analytics tool that tracks life KPIs (sleep, focus, mood, exercise) and produces trends and insights.

## Features

- ⚡ Fast daily logging (≤ 30 seconds)
- 📊 Accurate time-series storage and querying
- 💡 Useful insights: trends, streaks, baseline drift, correlations
- 🔒 Privacy-first with export/import capability
- 🚀 Production-ready web app

## Tech Stack

- **Frontend**: Next.js 14 (React)
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL or Supabase (choose based on scale — see [SETUP.md](SETUP.md))
- **ORM**: Prisma
- **Charts**: Recharts
- **Auth**: NextAuth.js

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn
- A database: **PostgreSQL** (local or managed) or **Supabase**. Choose depending on the scale of your app (see [SETUP.md](SETUP.md)).

### Installation

1. Clone the repository and install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your database URL and NextAuth secret
```

3. Set up the database:
```bash
# Generate Prisma Client
npm run db:generate

# Push schema to database
npm run db:push

# Or run migrations
npm run db:migrate
```

4. Run the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
├── prisma/
│   └── schema.prisma          # Database schema
├── app/
│   ├── api/                    # API routes
│   │   ├── entries/            # Entry CRUD
│   │   ├── analytics/          # Analytics endpoints
│   │   └── auth/               # Authentication
│   ├── (pages)/                # Frontend pages
│   │   ├── login/              # Login page
│   │   ├── dashboard/          # Dashboard
│   │   ├── log/                # Daily log
│   │   ├── insights/           # Insights page
│   │   ├── history/            # History page
│   │   └── settings/           # Settings
│   └── layout.tsx              # Root layout
├── components/                 # React components
├── lib/                        # Utilities and helpers
└── types/                      # TypeScript types
```

## API Endpoints

### Entries
- `POST /api/entries` - Create entry
- `GET /api/entries?from=YYYY-MM-DD&to=YYYY-MM-DD` - Get entries
- `GET /api/entries/[id]` - Get entry by ID
- `PUT /api/entries/[id]` - Update entry
- `DELETE /api/entries/[id]` - Delete entry

### Analytics
- `GET /api/analytics/summary?window=7|30|90` - Get summary
- `GET /api/analytics/trends?metric=sleep_hours&window=90&smooth=7` - Get trends
- `GET /api/analytics/correlations?metrics=sleep_hours,mood_score` - Get correlations
- `GET /api/analytics/baseline?metric=focus_minutes` - Get baseline
- `GET /api/analytics/anomalies` - Get anomalies

### Export/Import
- `GET /api/export?format=csv|json` - Export data
- `POST /api/import` - Import data

## Development

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run db:studio` - Open Prisma Studio

## License

MIT
