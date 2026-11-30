# Love Court — System Architecture

## 1. Overview
**Love Court** is a dual-purpose Cebu Tennis Court Booking & Social Matchmaking platform serving players and coaches across **Cebu City and Cebu Province** (Mandaue, Lapu-Lapu / Mactan, Talisay, Consolacion, Danao, Carcar, Toledo, Moalboal, Bogo).

## 2. Architecture Layers
```mermaid
flowchart LR
  UI["React 19 + Tailwind CSS v4<br/>(Love Court Web Client)"]
  Maps["@vis.gl/react-google-maps<br/>Maps JS API + Places API (New)"]
  Store["Domain Store & State<br/>(useLoveCourtStore + localStorage)"]
  API["Optional C# Blazor / ASP.NET Core BFF<br/>or Express API Layer"]
  DB["Supabase PostgreSQL + Auth + RLS<br/>(supabase/schema.sql)"]

  UI --> Maps
  UI --> Store
  Store -.-> API
  API -.-> DB
```

## 3. Module Structure
- `src/types/lovecourt.ts` — Domain entities (`CourtPlace`, `CourtBooking`, `PlayerProfile`, `CoachProfile`, `PlayRequest`, `SharedGame`, `KudosLog`).
- `src/data/cebuCommunityData.ts` — Seed Cebu players, registered coaches, rankings, and shared game feed.
- `src/hooks/useLoveCourtStore.ts` — Reactive state machine and persistent storage for bookings, Love Explore swipes/matches, friendships, play requests, kudos, and coaching sessions.
- `src/components/Navbar.tsx` — Single-row 3-zone top bar navigation (`Courts`, `Love Explore`, `Players`, `Coaches`, `My Hub`).
- `src/components/CebuCourtsExplorer.tsx` — Cebu-bounded Google Maps integration (`Place.searchByText`, `AdvancedMarker`, `InfoWindow`), map/list view toggle, court profile drawer with contact information, and court booking flow.
- `src/components/LoveExploreView.tsx` — Bumble-style swipe deck with drag gestures, pass/like controls, mutual match detection, and direct court invite flow.
- `src/components/PlayersAndGamesView.tsx` — Cebu player rankings leaderboard, player profile inspection, kudos awarding, friend requests, play requests, and shared game feed.
- `src/components/CoachesView.tsx` — Registered Cebu coach directory, full coach profiles, and 1-on-1 training session booking.
- `src/components/MyHubView.tsx` — Consolidated personal schedule (court bookings, coaching sessions, play requests, friends/matches, and share-a-game publisher).
- `supabase/schema.sql` — Relational PostgreSQL schema and Row Level Security policies designed for Supabase deployment.

## 4. Google Maps Cebu Bounding Strategy
Court discovery queries Google Maps **Places API (New)** (`Place.searchByText`) with `locationRestriction` strictly bounded to Cebu Island (`9.40°N–11.30°N`, `123.30°E–124.10°E`, `region: 'ph'`), filtered so only venues located in Cebu City and Cebu Province municipalities are pinned and displayed.
