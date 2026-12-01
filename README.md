# Love Court

**Love Court** is a Cebu-focused tennis court booking and social matchmaking web application built for players and hobbyists across **Cebu City and Cebu Province**, Philippines (including Mandaue, Lapu-Lapu / Mactan, Talisay, Consolacion, Danao, Carcar, Moalboal, Toledo, and Bogo).

It combines real-time Cebu court discovery and reservation with **Love Explore**—a Bumble-inspired swipe experience for meeting hitting partners and tennis dates—alongside player statistics, Cebu rankings, kudos, friend connections, shared match feeds, and a directory of local coaches.

---

## Key Features

- **User Accounts & Roles (Player, Coach, Court Owner)**
  - Register or sign in as a **Tennis Player**, **Tennis Coach**, or **Court Owner** (`Register My Court`), manage your profile and edit settings, and unlock Love Explore, messaging, rankings, and booking workflows.
  - Guests browsing without logging in can explore the Cebu Courts map, while hovering over protected pages displays a blur prompt to log in or create an account.
- **Cebu Court Booking & Interactive Google Maps**
  - Discovers tennis venues strictly bounded to **Cebu City and Cebu Province** via Google Maps Platform Places API (New) alongside **Verified Partner Courts** pinned by court owners.
  - Prevents double-booking by graying out booked and admin-blocked time slots. Submitted reservations start as **Pending Request** until accepted or rejected by the court admin.
- **Court Registration, Admin Dashboard & Google Calendar Sync**
  - Court owners pin and verify their venue on the Cebu Google Map, accept or reject incoming booking requests (automatically sending a confirmation or rejection message to the player), message players directly, and block dates/slots on the Court Calendar with **Google Calendar OAuth** sync.
  - **Coaches** receive matching booking-request and calendar-management tools while retaining full access to **Love Explore**.
- **Love Explore (Swipe Matchmaking) & Direct Messaging**
  - Drag cards left or right to browse Cebu players by region, trigger mutual matches, and message your matches directly alongside court and coach inquiry threads.
- **Players, Rankings, Kudos & Shared Games**
  - Browse Cebu player rankings, inspect win/loss stats, award kudos badges, add friends, send play requests, and publish or join shared games.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Motion, Lucide Icons
- **Backend API:** Node.js + Express (`server.ts`) with scrypt password hashing, HMAC Bearer tokens, and PostgreSQL (`pg`)
- **Maps & Calendar:** Google Maps Platform (`@vis.gl/react-google-maps`, Places API New) & Google Calendar API (`firebase/auth` OAuth)
- **Database & Persistence:** Supabase PostgreSQL with Row Level Security

---

## Project Structure

```text
├── docs/
│   └── ARCHITECTURE.md          # System architecture & module overview
├── scripts/
│   └── bootstrap-supabase.mjs   # Applies supabase/schema.sql to Supabase PostgreSQL
├── supabase/
│   └── schema.sql               # PostgreSQL tables, RLS policies, and seed Cebu data
├── server.ts                    # Express API & Vite dev/production server on port 3000
├── src/
│   ├── assets/images/           # Generated court & portrait photography
│   ├── components/
│   │   ├── AuthView.tsx
│   │   ├── AvatarMedia.tsx
│   │   ├── CebuCourtsExplorer.tsx
│   │   ├── CoachesView.tsx
│   │   ├── CourtCalendarView.tsx
│   │   ├── LoveExploreView.tsx
│   │   ├── MessagesView.tsx
│   │   ├── MyHubView.tsx
│   │   ├── Navbar.tsx
│   │   ├── PlayersAndGamesView.tsx
│   │   ├── ProfileSettingsView.tsx
│   │   └── RegisterCourtView.tsx
│   ├── data/
│   │   └── cebuCommunityData.ts
│   ├── hooks/
│   │   └── useLoveCourtStore.ts
│   ├── lib/
│   │   ├── googleCalendar.ts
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
