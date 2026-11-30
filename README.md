# Love Court

**Love Court** is a Cebu-focused tennis court booking and social matchmaking web application built for players and hobbyists across **Cebu City and Cebu Province**, Philippines (including Mandaue, Lapu-Lapu / Mactan, Talisay, Consolacion, Danao, Carcar, Moalboal, Toledo, and Bogo).

It combines real-time Cebu court discovery and reservation with **Love Explore**—a Bumble-inspired swipe experience for meeting hitting partners and tennis dates—alongside player statistics, Cebu rankings, kudos, friend connections, shared match feeds, and a directory of local coaches.

---

## Key Features

- **Cebu Court Booking & Interactive Google Maps**
  - Discovers tennis venues strictly bounded to **Cebu City and Cebu Province** via the Google Maps Places API (New).
  - Toggle seamlessly between **Split View**, **Map Only**, and **List Only**, filter by Cebu region, click interactive map pins, inspect full court profiles (address, phone number, website, opening hours, photos), and reserve court time slots.
- **Love Explore (Swipe Matchmaking)**
  - Drag cards left or right (or use Pass / Like buttons) to browse Cebu players by region, view NTRP skill ratings and court-date prompts, trigger mutual matches, and send play requests directly.
- **Players, Rankings, Kudos & Shared Games**
  - Browse Cebu player rankings (`tabular-nums` leaderboard), inspect win/loss stats, award kudos badges (`Great Sportsmanship`, `Killer Serve`, `Friendly Rally`, `Clutch Partner`), add friends, send play requests, and publish or join shared games.
- **Registered Cebu Coaches**
  - Explore local coaches across Metro Cebu and Cebu Province with certifications, specialties, rates, contact details, and 1-on-1 training session booking.
- **My Hub**
  - Manage confirmed court reservations, incoming/outgoing play requests, coaching sessions, and connected friends/matches in one view.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Lucide Icons
- **Maps & Places:** Google Maps Platform (`@vis.gl/react-google-maps`, Maps JavaScript API, Places API New)
- **Database & Persistence:** Supabase PostgreSQL with Row Level Security (`@supabase/supabase-js`) + `localStorage` offline resilience

---

## Project Structure

```text
├── docs/
│   └── ARCHITECTURE.md          # System architecture & module overview
├── scripts/
│   └── bootstrap-supabase.mjs   # One-time script to apply schema.sql to Supabase PostgreSQL
├── supabase/
│   └── schema.sql               # PostgreSQL tables, RLS policies, and seed Cebu data
├── src/
│   ├── assets/images/           # Generated court & portrait photography
│   ├── components/
│   │   ├── AvatarMedia.tsx
│   │   ├── CebuCourtsExplorer.tsx
│   │   ├── CoachesView.tsx
│   │   ├── LoveExploreView.tsx
│   │   ├── MyHubView.tsx
│   │   ├── Navbar.tsx
│   │   └── PlayersAndGamesView.tsx
│   ├── data/
│   │   └── cebuCommunityData.ts
│   ├── hooks/
│   │   └── useLoveCourtStore.ts
│   ├── lib/
│   │   └── supabaseClient.ts
│   ├── types/
│   │   └── lovecourt.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── index.html
├── metadata.json
├── package.json
└── vite.config.ts
```

---

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your credentials (never commit `.env`):

```env
VITE_GOOGLE_MAPS_API_KEY="your_google_maps_api_key"
VITE_SUPABASE_URL="https://your-project.supabase.co"
VITE_SUPABASE_ANON_KEY="your_supabase_publishable_key"

# Only needed when running scripts/bootstrap-supabase.mjs
PGHOST="db.your-project.supabase.co"
PGPORT="5432"
PGUSER="postgres"
PGPASSWORD="your_postgres_password"
PGDATABASE="postgres"
```

### 3. Initialize Supabase Schema & Seed Data
```bash
node scripts/bootstrap-supabase.mjs
```
Alternatively, run the SQL inside `supabase/schema.sql` directly in the Supabase SQL Editor.

### 4. Run Locally
```bash
npm run dev
```
The app runs at `http://localhost:3000`.

### 5. Typecheck & Production Build
```bash
npm run lint
npm run build
```

---

## Architecture & Database

- Detailed component and data-flow documentation: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- Relational PostgreSQL schema and RLS policies: [`supabase/schema.sql`](supabase/schema.sql)

---

## License

Code authored for **Love Court** is released under the [Apache 2.0 License](https://www.apache.org/licenses/LICENSE-2.0). Google Maps features are subject to the [Google Maps Platform Terms of Service](https://cloud.google.com/maps-platform/terms).
