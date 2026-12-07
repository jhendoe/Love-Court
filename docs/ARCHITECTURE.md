# Love Court — System Architecture

## 1. Overview
**Love Court** is a dual-purpose Cebu Tennis Court Booking & Social Matchmaking platform serving players, coaches, and court owners across **Cebu City and Cebu Province** (Mandaue, Lapu-Lapu / Mactan, Talisay, Consolacion, Danao, Carcar, Toledo, Moalboal, and Bogo).

---

## 2. Layered Architecture

```mermaid
flowchart LR
  UI["React 19 + Tailwind CSS v4<br/>(src/components/*)"]
  Router["History API Router<br/>(src/lib/router.ts)"]
  Maps["@vis.gl/react-google-maps<br/>Maps JS API + Places API (New)"]
  GCal["Google Calendar OAuth<br/>(src/lib/googleCalendar.ts)"]
  Store["Reactive Store Hook<br/>(src/hooks/useLoveCourtStore.ts)"]
  Service["Typed HTTP API Service<br/>(src/services/loveCourtApi.ts)"]
  Server["Node.js + Express API &amp; SPA Host<br/>(server.ts)"]
  DB["Supabase PostgreSQL + RLS<br/>(supabase/schema.sql)"]

  UI --> Router
  UI --> Maps
  UI --> GCal
  UI --> Store
  Store --> Service
  Service --> Server
  Server --> DB
```

### Separation of Responsibilities
- **Domain Models (`src/types/lovecourt.ts`)**: Shared TypeScript interfaces for courts, accounts, bookings, coaching sessions, calendar blocks, direct messages, swipes, friendships, play requests, kudos logs, and shared games.
- **API Service Layer (`src/services/loveCourtApi.ts`)**: Typed `requestJson` HTTP client (`ApiResult<T>`) encapsulating all `/api/*` endpoints, Bearer auth headers, and structured error handling.
- **State Management (`src/hooks/useLoveCourtStore.ts`)**: Coordinates optimistic UI updates, server synchronization, loading/retry error state (`isLoadingState`, `stateError`), and double-booking conflict checks.
- **URL & Fallback Routing (`src/lib/router.ts` + `server.ts`)**: Maps browser URLs (`/courts`, `/explore`, `/players`, `/coaches`, `/calendar`, `/messages`, `/hub`, `/profile`, `/settings`, `/register-court`, `/login`) via History API while `server.ts` serves `dist/index.html` for all non-API routes so hard refreshes never return 404.
- **UI Components (`src/components/*`)**: Modular feature views focused purely on presentation, form validation, and user feedback:
  - `Navbar.tsx` — Single-row responsive header navigation and guest lock indicators.
  - `AuthView.tsx` — Login and role-aware Registration (`player`, `coach`, `court_owner`).
  - `CebuCourtsExplorer.tsx` — Cebu-bounded Google Maps discovery, verified partner courts, court contact profiles, and conflict-checked booking flow.
  - `RegisterCourtView.tsx` — Google Maps Cebu pin & Place ID verification wizard for court owners.
  - `LoveExploreView.tsx` — Bumble-style swipe deck with mutual match detection and direct messaging.
  - `PlayersAndGamesView.tsx` — Cebu player stats, leaderboard rankings, kudos awarding, play requests, and shared match feed.
  - `CoachesView.tsx` — Verified Cebu coaches directory and 1-on-1 training session booking.
  - `CourtCalendarView.tsx` — Shared court/coach availability grid with role-based block controls and Google Calendar OAuth sync.
  - `MessagesView.tsx` — Direct messaging threads for matches, court inquiries, and coaching inquiries.
  - `MyHubView.tsx` — Consolidated dashboard with Court CRUD, booking/coaching request approval workflows, and personal schedules.
  - `ProfileSettingsView.tsx` — Profile editing, account settings, and role upgrade triggers.

---

## 3. Security & Database Design (`supabase/schema.sql` & `server.ts`)
- **Passwords & Sessions**: Passwords are salted and hashed with Node `crypto.scryptSync`. Authenticated API routes require signed HMAC-SHA256 Bearer tokens held in React memory (never persisted in `localStorage` or `sessionStorage`).
- **Row Level Security (RLS)**: Public read-only `SELECT` policies apply only to public directory/feed tables (`lc_players`, `lc_coaches`, `lc_registered_courts`, `lc_blocked_slots`, `lc_shared_games`). Private tables (`lc_accounts`, `lc_bookings`, `lc_coaching_sessions`, `lc_messages`, `lc_swipes`, `lc_friendships`, `lc_play_requests`, `lc_kudos_logs`) lock out anonymous direct table mutations and enforce ownership checks in Express API routes.
- **Indexes & Constraints**: Composite unique constraints prevent duplicate swipes, duplicate friendships, and conflicting calendar blocks, while indexes speed up booking conflict checks and message thread lookups.

---

## 4. Google Maps Cebu Bounding Strategy
Court discovery queries Google Maps **Places API (New)** (`Place.searchByText`) with `locationRestriction` strictly bounded to Cebu Island (`9.40°N–11.30°N`, `123.30°E–124.10°E`, `region: 'ph'`), validating coordinates server-side on `POST /api/courts/register` so only Cebu City and Cebu Province venues can be pinned.
