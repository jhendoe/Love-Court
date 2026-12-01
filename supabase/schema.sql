-- Love Court — Live Supabase PostgreSQL Schema & Seed Data
-- Covers Cebu Players, Coaches, Registered Courts (Google Maps verified),
-- Pending/Confirmed/Rejected Bookings, Blocked Calendar Slots,
-- Love Explore Swipes/Matches, Play Requests, Kudos, Shared Games, and Messaging.

create extension if not exists "pgcrypto";

-- 1. User Accounts (Player, Coach, Court Owner)
create table if not exists public.lc_accounts (
  id text primary key,
  email text unique not null,
  password_hash text not null,
  role text not null check (role in ('player', 'coach', 'court_owner')),
  full_name text not null,
  age int not null default 25 check (age >= 18 and age <= 99),
  municipality text not null default 'Cebu City',
  region text not null default 'cebu_city' check (region in ('cebu_city', 'metro_north', 'mactan', 'south_cebu', 'north_cebu')),
  ntrp numeric(2,1) not null default 3.5,
  play_style text not null default 'All-Court',
  preferred_hand text not null default 'Right-handed' check (preferred_hand in ('Right-handed', 'Left-handed')),
  home_court text not null default 'Cebu City Hardcourts',
  bio text not null default '',
  court_date_prompt text not null default '',
  phone text not null default '',
  certification text not null default '',
  hourly_rate_php int not null default 750,
  specialties text[] not null default array['Stroke Mechanics', 'Footwork'],
  availability text not null default 'Mon–Sat · 06:00–19:00',
  notifications_enabled boolean not null default true,
  show_in_love_explore boolean not null default true,
  avatar_url text,
  initials text not null default 'LC',
  created_at timestamptz not null default now()
);

-- 2. Cebu Players Directory & Rankings
create table if not exists public.lc_players (
  id text primary key,
  account_id text,
  name text not null,
  age int not null check (age >= 18 and age <= 99),
  municipality text not null,
  region text not null check (region in ('cebu_city', 'metro_north', 'mactan', 'south_cebu', 'north_cebu')),
  ntrp numeric(2,1) not null default 3.5,
  play_style text not null,
  preferred_hand text not null check (preferred_hand in ('Right-handed', 'Left-handed')),
  home_court text not null,
  wins int not null default 0,
  losses int not null default 0,
  ranking_points int not null default 1000,
  kudos_count int not null default 0,
  top_kudos text not null default 'Friendly Rally',
  bio text not null,
  court_date_prompt text not null,
  looking_for text not null,
  avatar_url text,
  initials text not null,
  accent_tone text not null check (accent_tone in ('green', 'blue')),
  likes_you_back boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.lc_players add column if not exists account_id text;

-- 3. Registered Cebu Tennis Coaches
create table if not exists public.lc_coaches (
  id text primary key,
  account_id text,
  name text not null,
  municipality text not null,
  region text not null check (region in ('cebu_city', 'metro_north', 'mactan', 'south_cebu', 'north_cebu')),
  certification text not null,
  years_experience int not null,
  hourly_rate_php int not null,
  specialties text[] not null,
  training_courts text[] not null,
  phone text not null,
  email text not null,
  rating numeric(2,1) not null default 4.9,
  students_coached int not null default 0,
  bio text not null,
  availability text not null,
  home_lat double precision,
  home_lng double precision,
  google_place_id text,
  is_verified boolean not null default true,
  avatar_url text,
  initials text not null,
  created_at timestamptz not null default now()
);

alter table public.lc_coaches add column if not exists account_id text;
alter table public.lc_coaches add column if not exists home_lat double precision;
alter table public.lc_coaches add column if not exists home_lng double precision;
alter table public.lc_coaches add column if not exists google_place_id text;
alter table public.lc_coaches add column if not exists is_verified boolean not null default true;

-- 4. Registered & Google-Maps-Verified Cebu Courts
create table if not exists public.lc_registered_courts (
  id text primary key,
  owner_account_id text not null references public.lc_accounts(id) on delete cascade,
  owner_name text not null,
  name text not null,
  address text not null,
  municipality text not null,
  region text not null check (region in ('cebu_city', 'metro_north', 'mactan', 'south_cebu', 'north_cebu')),
  lat double precision not null,
  lng double precision not null,
  google_place_id text,
  verification_ref text not null,
  is_verified boolean not null default true,
  surface_type text not null default 'Hard Court' check (surface_type in ('Hard Court', 'Shell / Clay', 'Indoor Hard')),
  court_count int not null default 2,
  hourly_rate_php int not null default 450,
  phone text not null,
  email text not null,
  website text,
  opening_hours text not null default '06:00 - 21:00 Daily',
  created_at timestamptz not null default now()
);

-- 5. Court Bookings (with Pending / Confirmed / Rejected / Cancelled workflow)
create table if not exists public.lc_bookings (
  id text primary key,
  user_key text not null default 'cebu-member',
  user_account_id text,
  user_name text not null default 'Cebu Player',
  court_id text not null,
  court_name text not null,
  court_address text not null,
  municipality text not null,
  court_owner_id text,
  booking_date text not null,
  time_slot text not null,
  court_number int not null default 1,
  format text not null check (format in ('Singles', 'Doubles', 'Mixed Doubles', 'Practice')),
  invited_player_id text,
  invited_player_name text,
  total_php int not null,
  status text not null default 'pending',
  admin_note text,
  created_at timestamptz not null default now()
);

alter table public.lc_bookings drop constraint if exists lc_bookings_status_check;
alter table public.lc_bookings add constraint lc_bookings_status_check
  check (status in ('pending', 'confirmed', 'rejected', 'cancelled'));

alter table public.lc_bookings add column if not exists user_account_id text;
alter table public.lc_bookings add column if not exists user_name text not null default 'Cebu Player';
alter table public.lc_bookings add column if not exists court_owner_id text;
alter table public.lc_bookings add column if not exists admin_note text;

-- 6. Blocked Calendar Slots (Court Admin & Coach Admin date/slot blocks)
create table if not exists public.lc_blocked_slots (
  id text primary key,
  target_type text not null check (target_type in ('court', 'coach')),
  target_id text not null,
  blocked_date text not null,
  time_slot text not null,
  reason text not null default 'Blocked by Admin',
  created_by text not null,
  created_at timestamptz not null default now(),
  unique (target_type, target_id, blocked_date, time_slot)
);

-- 7. Love Explore Swipes & Matches
create table if not exists public.lc_swipes (
  id uuid primary key default gen_random_uuid(),
  user_key text not null default 'cebu-member',
  player_id text not null references public.lc_players(id) on delete cascade,
  direction text not null check (direction in ('left', 'right')),
  is_match boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_key, player_id)
);

-- 8. Friendships
create table if not exists public.lc_friendships (
  id uuid primary key default gen_random_uuid(),
  user_key text not null default 'cebu-member',
  player_id text not null references public.lc_players(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_key, player_id)
);

-- 9. Play Requests
create table if not exists public.lc_play_requests (
  id text primary key,
  user_key text not null default 'cebu-member',
  player_id text not null references public.lc_players(id) on delete cascade,
  player_name text not null,
  player_municipality text not null,
  direction text not null check (direction in ('sent', 'received')),
  court_name text not null,
  proposed_date text not null,
  time_slot text not null,
  message text not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_label text not null default 'Just now',
  created_at timestamptz not null default now()
);

-- 10. Coaching Sessions (with Pending / Confirmed / Rejected / Cancelled workflow)
create table if not exists public.lc_coaching_sessions (
  id text primary key,
  user_key text not null default 'cebu-member',
  student_account_id text,
  student_name text not null default 'Cebu Player',
  coach_id text not null references public.lc_coaches(id) on delete cascade,
  coach_account_id text,
  coach_name text not null,
  court_name text not null,
  session_date text not null,
  time_slot text not null,
  focus_area text not null,
  rate_php int not null,
  status text not null default 'pending',
  admin_note text,
  created_at timestamptz not null default now()
);

alter table public.lc_coaching_sessions drop constraint if exists lc_coaching_sessions_status_check;
alter table public.lc_coaching_sessions add constraint lc_coaching_sessions_status_check
  check (status in ('pending', 'confirmed', 'rejected', 'cancelled'));

alter table public.lc_coaching_sessions add column if not exists student_account_id text;
alter table public.lc_coaching_sessions add column if not exists student_name text not null default 'Cebu Player';
alter table public.lc_coaching_sessions add column if not exists coach_account_id text;
alter table public.lc_coaching_sessions add column if not exists admin_note text;

-- 11. Kudos Logs
create table if not exists public.lc_kudos_logs (
  id text primary key,
  user_key text not null default 'cebu-member',
  player_id text not null references public.lc_players(id) on delete cascade,
  badge text not null check (badge in ('Great Sportsmanship', 'Killer Serve', 'Friendly Rally', 'Clutch Partner')),
  created_at timestamptz not null default now()
);

-- 12. Shared Games Feed
create table if not exists public.lc_shared_games (
  id text primary key,
  author_id text not null,
  author_name text not null,
  author_ntrp numeric(2,1) not null default 3.5,
  court_name text not null,
  municipality text not null,
  game_type text not null check (game_type in ('Completed Match', 'Open Rally Invite')),
  score_or_time text not null,
  caption text not null,
  kudos_count int not null default 0,
  joined_by_me boolean not null default false,
  kudos_given_by_me boolean not null default false,
  created_label text not null default 'Just now',
  created_at timestamptz not null default now()
);

-- 13. Direct Messages (Love Explore Matches, Court Inquiries, Coach Inquiries, Booking Notifications)
create table if not exists public.lc_messages (
  id text primary key,
  thread_key text not null,
  thread_type text not null check (thread_type in ('match', 'court', 'coach', 'system')),
  thread_title text not null,
  sender_id text not null,
  sender_name text not null,
  recipient_id text not null,
  recipient_name text not null,
  body text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_lc_messages_thread_key on public.lc_messages(thread_key, created_at);

-- Enable Row Level Security
alter table public.lc_accounts enable row level security;
alter table public.lc_players enable row level security;
alter table public.lc_coaches enable row level security;
alter table public.lc_registered_courts enable row level security;
alter table public.lc_bookings enable row level security;
alter table public.lc_blocked_slots enable row level security;
alter table public.lc_swipes enable row level security;
alter table public.lc_friendships enable row level security;
alter table public.lc_play_requests enable row level security;
alter table public.lc_coaching_sessions enable row level security;
alter table public.lc_kudos_logs enable row level security;
alter table public.lc_shared_games enable row level security;
alter table public.lc_messages enable row level security;

-- Policies (lc_accounts stays server-only via Express; public tables allow app queries)
drop policy if exists "lc_players_read" on public.lc_players;
create policy "lc_players_read" on public.lc_players for select to anon, authenticated using (true);
drop policy if exists "lc_players_update" on public.lc_players;
create policy "lc_players_update" on public.lc_players for update to anon, authenticated using (true) with check (true);

drop policy if exists "lc_coaches_read" on public.lc_coaches;
create policy "lc_coaches_read" on public.lc_coaches for select to anon, authenticated using (true);

drop policy if exists "lc_registered_courts_read" on public.lc_registered_courts;
create policy "lc_registered_courts_read" on public.lc_registered_courts for select to anon, authenticated using (true);

drop policy if exists "lc_bookings_read" on public.lc_bookings;
create policy "lc_bookings_read" on public.lc_bookings for select to anon, authenticated using (true);

drop policy if exists "lc_blocked_slots_read" on public.lc_blocked_slots;
create policy "lc_blocked_slots_read" on public.lc_blocked_slots for select to anon, authenticated using (true);

drop policy if exists "lc_swipes_all" on public.lc_swipes;
create policy "lc_swipes_all" on public.lc_swipes for all to anon, authenticated using (true) with check (true);

drop policy if exists "lc_friendships_all" on public.lc_friendships;
create policy "lc_friendships_all" on public.lc_friendships for all to anon, authenticated using (true) with check (true);

drop policy if exists "lc_play_requests_all" on public.lc_play_requests;
create policy "lc_play_requests_all" on public.lc_play_requests for all to anon, authenticated using (true) with check (true);

drop policy if exists "lc_coaching_sessions_read" on public.lc_coaching_sessions;
create policy "lc_coaching_sessions_read" on public.lc_coaching_sessions for select to anon, authenticated using (true);

drop policy if exists "lc_kudos_logs_all" on public.lc_kudos_logs;
create policy "lc_kudos_logs_all" on public.lc_kudos_logs for all to anon, authenticated using (true) with check (true);

drop policy if exists "lc_shared_games_all" on public.lc_shared_games;
create policy "lc_shared_games_all" on public.lc_shared_games for all to anon, authenticated using (true) with check (true);

-- Seed Cebu Players
insert into public.lc_players (
  id, name, age, municipality, region, ntrp, play_style, preferred_hand, home_court,
  wins, losses, ranking_points, kudos_count, top_kudos, bio, court_date_prompt,
  looking_for, avatar_url, initials, accent_tone, likes_you_back
) values
  ('pl-1', 'Camille Villareal', 25, 'Cebu City (Lahug)', 'cebu_city', 4.0, 'Aggressive Baseliner', 'Right-handed', 'Baseline & Lahug Courts',
   28, 9, 1840, 64, 'Friendly Rally',
   'Architect by day, top-spin forehand addict after 5 PM. Always down for singles sets or sunset mixed doubles followed by cold buko juice.',
   'Two competitive sets under floodlights, then halo-halo or ramen nearby.',
   'Mixed doubles partner & consistent hitting dates',
   '/src/assets/images/player_portrait_1_1796048508009.jpg', 'CV', 'green', true),
  ('pl-2', 'Rafael "Rafa" Cañete', 27, 'Mandaue City', 'metro_north', 4.5, 'Serve & Volley', 'Right-handed', 'Mandaue & Consolacion Courts',
   34, 7, 2120, 81, 'Killer Serve',
   'Former CESAFI collegiate player working in tech. Looking for high-tempo hitting partners around Mandaue, Cebu City, or weekend trips to Danao.',
   'Tiebreak challenge—loser treats post-match iced coffee.',
   '4.0+ singles sparring & doubles chemistry',
   '/src/assets/images/player_portrait_2_1796048509380.jpg', 'RC', 'blue', true),
  ('pl-3', 'Bea Alcántara', 24, 'Lapu-Lapu (Mactan)', 'mactan', 3.5, 'Counterpuncher', 'Left-handed', 'Mactan Resort Courts',
   19, 11, 1510, 52, 'Great Sportsmanship',
   'Lefty slice specialist living on Mactan Island. Love early morning rallies by the sea breeze before work and weekend coastal court hopping.',
   '6:30 AM Mactan hit while the court is still cool, then sea-view breakfast.',
   'Mactan & Cebu City rally buddies and meaningful sparks',
   '/src/assets/images/player_portrait_3_1796048509376.jpg', 'BA', 'green', true),
  ('pl-4', 'Marco Osmeña', 29, 'Talisay City', 'south_cebu', 4.0, 'All-Court Tactician', 'Right-handed', 'Talisay & SRP South Courts',
   24, 12, 1730, 47, 'Clutch Partner',
   'Weekend warrior bridging Talisay and Carcar courts. Big fan of long baseline cross-court drills and organized Cebu province mini-tournaments.',
   'South Cebu road trip: hit in Carcar or Moalboal, lechon stop on the way back.',
   'South Cebu tennis crew & mixed doubles dates',
   null, 'MO', 'blue', false),
  ('pl-5', 'Trisha Cabahug', 23, 'Danao City', 'north_cebu', 3.5, 'Baseline Retriever', 'Right-handed', 'Danao & Compostela Courts',
   16, 8, 1490, 39, 'Friendly Rally',
   'Med student from North Cebu trying to keep footwork sharp on weekends. Super welcoming to 3.0–4.0 players visiting Danao or Liloan.',
   'Chill 90-minute rally with zero ego and plenty of laughs.',
   'North Cebu hitting partners & social mixers',
   null, 'TC', 'green', true),
  ('pl-6', 'Anton Pineda', 31, 'Cebu City (Banilad)', 'cebu_city', 5.0, 'Big Server / Net Rusher', 'Right-handed', 'Banilad & Talamban Courts',
   41, 6, 2340, 93, 'Killer Serve',
   'Club ladder regular in Banilad. Always happy to warm up newer players or push 4.5+ rivals in three-setters.',
   'Fast doubles rotation followed by grilled dinner in Banilad.',
   'Competitive ladder matches & doubles partners',
   null, 'AP', 'blue', false),
  ('pl-7', 'Sofia Mendoza', 26, 'Moalboal', 'south_cebu', 3.0, 'Steady Doubles Player', 'Right-handed', 'Moalboal & Barili Courts',
   14, 10, 1290, 34, 'Great Sportsmanship',
   'Dive instructor & tennis hobbyist in Moalboal! If you are ever down south for the weekend, bring your racket—let us rally before sunset.',
   'Late afternoon court hit in Moalboal then sunset by Panagsama.',
   'Weekend travelers & friendly mixed rallies',
   null, 'SM', 'green', true),
  ('pl-8', 'Jude Magno', 28, 'Bogo City', 'north_cebu', 4.0, 'Topspin Grinder', 'Right-handed', 'Bogo City Municipal Courts',
   22, 9, 1680, 44, 'Clutch Partner',
   'Representing North Cebu! Organizing weekend inter-town friendlies between Bogo, Sogod, and Danao.',
   'Sunday morning doubles followed by Cebuano breakfast.',
   'Province-wide inter-club matches',
   null, 'JM', 'blue', true)
on conflict (id) do nothing;

-- Seed Registered Cebu Coaches
insert into public.lc_coaches (
  id, name, municipality, region, certification, years_experience, hourly_rate_php,
  specialties, training_courts, phone, email, rating, students_coached, bio, availability, avatar_url, initials
) values
  ('co-1', 'Coach Miguel "Miggy" Soriano', 'Cebu City', 'cebu_city', 'ITF Level 2 & PHILTA Certified Coach', 12, 950,
   array['Serve Mechanics', 'Singles Tactics', 'Footwork & Split-Step'],
   array['Cebu City Sports & Club Courts', 'Banilad Hardcourts'],
   '+63 917 555 0142', 'miggy.soriano@lovecourt.ph', 4.9, 185,
   'Former national Davis Cup training squad sparring partner. Specializes in fixing serve toss consistency and building high-percentage baseline patterns for adult league players.',
   'Tue–Sun · 06:00–11:00 & 16:00–20:00',
   '/src/assets/images/coach_portrait_1_1796048509240.jpg', 'MS'),
  ('co-2', 'Coach Clarisse Ybañez', 'Mandaue & Mactan', 'mactan', 'PTR Professional & CESAFI Former Varsity Captain', 8, 800,
   array['Beginner Foundations', 'Doubles Net Play', 'Topspin Forehand'],
   array['Mandaue City Courts', 'Lapu-Lapu / Mactan Courts'],
   '+63 917 555 0198', 'clarisse.ybanez@lovecourt.ph', 4.9, 140,
   'Patient, structured coaching for beginners stepping onto the court for the first time and intermediate players sharpening volley reflexes and doubles communication.',
   'Mon–Sat · 06:00–10:00 & 15:00–19:00',
   '/src/assets/images/coach_portrait_2_1796048510284.jpg', 'CY'),
  ('co-3', 'Coach Carlo Kintanar', 'Talisay & South Cebu', 'south_cebu', 'PHILTA Level 1 & Junior Development Specialist', 10, 750,
   array['One-Handed & Two-Handed Backhand', 'Match Conditioning', 'Return of Serve'],
   array['Talisay City Courts', 'Carcar & Minglanilla Courts'],
   '+63 918 555 0274', 'carlo.kintanar@lovecourt.ph', 4.8, 112,
   'Travels across South Cebu municipalities running weekend stroke clinics and private video-analyzed hitting sessions.',
   'Wed–Sun · 06:00–18:00', null, 'CK'),
  ('co-4', 'Coach Danica Tudtud', 'Danao & North Cebu', 'north_cebu', 'PTR Associate Instructor', 6, 650,
   array['Cardio Tennis', 'Consistency Drills', 'Mixed Doubles Strategy'],
   array['Danao City Courts', 'Consolacion & Liloan Courts'],
   '+63 927 555 0311', 'danica.tudtud@lovecourt.ph', 4.8, 88,
   'High-energy group clinics and 1-on-1 consistency training tailored for North Cebu hobbyists preparing for town fiesta tournaments.',
   'Thu–Mon · 06:30–10:30 & 16:00–19:30', null, 'DT')
on conflict (id) do nothing;

-- Seed Initial Shared Games
insert into public.lc_shared_games (
  id, author_id, author_name, author_ntrp, court_name, municipality,
  game_type, score_or_time, caption, kudos_count, joined_by_me, kudos_given_by_me, created_label
) values
  ('sg-1', 'pl-1', 'Camille Villareal', 4.0, 'Cebu City Tennis Court', 'Cebu City',
   'Completed Match', '6-4, 3-6, 10-7',
   'Super tight super-tiebreak under the lights! Thanks @Rafa for pushing every second serve.',
   14, false, false, '2 hours ago'),
  ('sg-2', 'pl-3', 'Bea Alcántara', 3.5, 'Mactan / Lapu-Lapu Court', 'Lapu-Lapu City',
   'Open Rally Invite', 'Sat · 07:00 - 09:00',
   'Looking for 1 more player (3.0–4.0) for friendly mixed doubles in Mactan. New Wilson US Open balls ready!',
   9, false, false, '5 hours ago'),
  ('sg-3', 'pl-4', 'Marco Osmeña', 4.0, 'South Cebu Provincial Court', 'Talisay / Carcar',
   'Completed Match', '7-5, 6-3',
   'Sunday morning shell-court grind down south. Great footwork practice before the Carcar open.',
   11, false, false, 'Yesterday')
on conflict (id) do nothing;
