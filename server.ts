import 'dotenv/config';
import crypto from 'crypto';
import express, {NextFunction, Request, Response} from 'express';
import fs from 'fs';
import path from 'path';
import pg from 'pg';
import {createServer as createViteServer} from 'vite';

const {Pool} = pg;

const pool = new Pool({
  host: process.env.PGHOST,
  port: Number(process.env.PGPORT || 5432),
  user: process.env.PGUSER,
  password: process.env.PGPASSWORD,
  database: process.env.PGDATABASE,
  ssl: process.env.PGHOST ? {rejectUnauthorized: false} : undefined,
});

const TOKEN_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const CEBU_BOUNDS = {
  south: 9.4,
  west: 123.3,
  north: 11.3,
  east: 124.1,
};

interface TokenPayload {
  sub: string;
  email: string;
  role: 'player' | 'coach' | 'court_owner';
  exp: number;
}

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function signToken(payload: Omit<TokenPayload, 'exp'>): string {
  const fullPayload: TokenPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const body = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(body)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (!parsed.sub || !parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractAuth(req: AuthedRequest): TokenPayload | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return verifyToken(token);
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const auth = extractAuth(req);
  if (!auth) {
    res.status(401).json({error: 'Please log in to perform this action.'});
    return;
  }
  req.auth = auth;
  next();
}

function mapAccountRow(r: Record<string, unknown>) {
  return {
    id: String(r.id),
    email: String(r.email),
    role: String(r.role),
    fullName: String(r.full_name),
    age: Number(r.age ?? 25),
    municipality: String(r.municipality ?? 'Cebu City'),
    region: String(r.region ?? 'cebu_city'),
    ntrp: Number(r.ntrp ?? 3.5),
    playStyle: String(r.play_style ?? 'All-Court'),
    preferredHand: String(r.preferred_hand ?? 'Right-handed'),
    homeCourt: String(r.home_court ?? 'Cebu City Hardcourts'),
    bio: String(r.bio ?? ''),
    courtDatePrompt: String(r.court_date_prompt ?? ''),
    phone: String(r.phone ?? ''),
    certification: String(r.certification ?? ''),
    hourlyRatePhp: Number(r.hourly_rate_php ?? 750),
    specialties: Array.isArray(r.specialties) ? r.specialties : [],
    availability: String(r.availability ?? 'Mon–Sat · 06:00–19:00'),
    notificationsEnabled: Boolean(r.notifications_enabled ?? true),
    showInLoveExplore: Boolean(r.show_in_love_explore ?? true),
    avatarUrl: r.avatar_url ? String(r.avatar_url) : undefined,
    initials: String(r.initials ?? 'LC'),
  };
}

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'LC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  // --- Auth Endpoints ---
  app.post('/api/auth/register', async (req, res) => {
    try {
      const {
        email,
        password,
        role,
        fullName,
        age,
        municipality,
        region,
        ntrp,
        playStyle,
        preferredHand,
        bio,
        courtDatePrompt,
        phone,
        certification,
        hourlyRatePhp,
        specialties,
      } = req.body as Record<string, unknown>;

      if (
        typeof email !== 'string' ||
        !email.includes('@') ||
        typeof password !== 'string' ||
        password.length < 6 ||
        typeof fullName !== 'string' ||
        !fullName.trim()
      ) {
        res.status(400).json({
          error: 'Valid email, full name, and password (6+ chars) are required.',
        });
        return;
      }

      const validRole =
        role === 'player' || role === 'coach' || role === 'court_owner'
          ? role
          : 'player';

      const cleanEmail = email.trim().toLowerCase();
      const existing = await pool.query(
        'select id from public.lc_accounts where email = $1',
        [cleanEmail]
      );
      if (existing.rows.length > 0) {
        res.status(409).json({error: 'An account with this email already exists.'});
        return;
      }

      const id = `acc-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const initials = makeInitials(fullName);
      const validRegion =
        typeof region === 'string' &&
        ['cebu_city', 'metro_north', 'mactan', 'south_cebu', 'north_cebu'].includes(region)
          ? region
          : 'cebu_city';
      const cleanMun =
        typeof municipality === 'string' && municipality.trim()
          ? municipality.trim()
          : 'Cebu City';
      const cleanAge = Math.min(99, Math.max(18, Number(age) || 25));
      const cleanNtrp = Math.min(7.0, Math.max(1.5, Number(ntrp) || 3.5));
      const cleanHand =
        preferredHand === 'Left-handed' ? 'Left-handed' : 'Right-handed';
      const cleanBio =
        typeof bio === 'string' && bio.trim()
          ? bio.trim()
          : 'Cebu tennis enthusiast ready to rally and meet new players.';
      const cleanPrompt =
        typeof courtDatePrompt === 'string' && courtDatePrompt.trim()
          ? courtDatePrompt.trim()
          : 'Sunset rally followed by iced coffee in Cebu.';
      const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
      const cleanCert =
        typeof certification === 'string' && certification.trim()
          ? certification.trim()
          : 'PTR / PHILTA Cebu Coach';
      const cleanRate = Math.max(200, Number(hourlyRatePhp) || 750);
      const cleanSpecs =
        Array.isArray(specialties) && specialties.length > 0
          ? specialties.map(String)
          : ['Serve Mechanics', 'Footwork & Tactics'];

      const passwordHash = hashPassword(password);

      const insertRes = await pool.query(
        `insert into public.lc_accounts (
          id, email, password_hash, role, full_name, age, municipality, region,
          ntrp, play_style, preferred_hand, home_court, bio, court_date_prompt,
          phone, certification, hourly_rate_php, specialties, initials
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
        returning *`,
        [
          id,
          cleanEmail,
          passwordHash,
          validRole,
          fullName.trim(),
          cleanAge,
          cleanMun,
          validRegion,
          cleanNtrp,
          typeof playStyle === 'string' && playStyle.trim()
            ? playStyle.trim()
            : 'All-Court',
          cleanHand,
          `${cleanMun} Courts`,
          cleanBio,
          cleanPrompt,
          cleanPhone,
          cleanCert,
          cleanRate,
          cleanSpecs,
          initials,
        ]
      );

      // Add Player or Coach profile to community directories so Love Explore & Coaches reflect them
      if (validRole === 'player' || validRole === 'coach') {
        await pool.query(
          `insert into public.lc_players (
            id, account_id, name, age, municipality, region, ntrp, play_style,
            preferred_hand, home_court, wins, losses, ranking_points, kudos_count,
            top_kudos, bio, court_date_prompt, looking_for, initials, accent_tone, likes_you_back
          ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,0,0,1200,1,'Friendly Rally',$11,$12,$13,$14,$15,true)`,
          [
            `pl-${id}`,
            id,
            fullName.trim(),
            cleanAge,
            cleanMun,
            validRegion,
            cleanNtrp,
            typeof playStyle === 'string' && playStyle.trim()
              ? playStyle.trim()
              : 'All-Court',
            cleanHand,
            `${cleanMun} Courts`,
            cleanBio,
            cleanPrompt,
            validRole === 'coach'
              ? 'Coaching students & Love Explore rallies'
              : 'Cebu hitting partners & court dates',
            initials,
            validRole === 'coach' ? 'blue' : 'green',
          ]
        );
      }

      if (validRole === 'coach') {
        await pool.query(
          `insert into public.lc_coaches (
            id, account_id, name, municipality, region, certification, years_experience,
            hourly_rate_php, specialties, training_courts, phone, email, rating,
            students_coached, bio, availability, initials
          ) values ($1,$2,$3,$4,$5,$6,3,$7,$8,$9,$10,$11,5.0,0,$12,'Mon–Sat · 06:00–19:00',$13)`,
          [
            `co-${id}`,
            id,
            fullName.trim(),
            cleanMun,
            validRegion,
            cleanCert,
            cleanRate,
            cleanSpecs,
            [`${cleanMun} Courts`],
            cleanPhone || '+63 917 555 0100',
            cleanEmail,
            cleanBio,
            initials,
          ]
        );
      }

      const account = mapAccountRow(insertRes.rows[0]);
      const token = signToken({
        sub: account.id,
        email: account.email,
        role: account.role as TokenPayload['role'],
      });

      res.status(201).json({token, account});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Registration failed.',
      });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const {email, password} = req.body as {email?: string; password?: string};
      if (!email || !password) {
        res.status(400).json({error: 'Email and password are required.'});
        return;
      }
      const result = await pool.query(
        'select * from public.lc_accounts where email = $1',
        [email.trim().toLowerCase()]
      );
      if (result.rows.length === 0) {
        res.status(401).json({error: 'Invalid email or password.'});
        return;
      }
      const row = result.rows[0];
      if (!verifyPassword(password, String(row.password_hash))) {
        res.status(401).json({error: 'Invalid email or password.'});
        return;
      }
      const account = mapAccountRow(row);
      const token = signToken({
        sub: account.id,
        email: account.email,
        role: account.role as TokenPayload['role'],
      });
      res.json({token, account});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Login failed.',
      });
    }
  });

  app.get('/api/auth/me', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const result = await pool.query(
        'select * from public.lc_accounts where id = $1',
        [req.auth!.sub]
      );
      if (result.rows.length === 0) {
        res.status(404).json({error: 'Account not found.'});
        return;
      }
      res.json({account: mapAccountRow(result.rows[0])});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load profile.',
      });
    }
  });

  app.patch('/api/auth/profile', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      const {
        fullName,
        age,
        municipality,
        region,
        ntrp,
        playStyle,
        preferredHand,
        homeCourt,
        bio,
        courtDatePrompt,
        phone,
        certification,
        hourlyRatePhp,
        availability,
        notificationsEnabled,
        showInLoveExplore,
      } = req.body as Record<string, unknown>;

      const currentRes = await pool.query(
        'select * from public.lc_accounts where id = $1',
        [userId]
      );
      if (currentRes.rows.length === 0) {
        res.status(404).json({error: 'Account not found.'});
        return;
      }
      const cur = currentRes.rows[0];

      const nextName =
        typeof fullName === 'string' && fullName.trim()
          ? fullName.trim()
          : String(cur.full_name);
      const nextAge =
        age !== undefined ? Math.min(99, Math.max(18, Number(age) || 25)) : Number(cur.age);
      const nextMun =
        typeof municipality === 'string' && municipality.trim()
          ? municipality.trim()
          : String(cur.municipality);
      const nextRegion =
        typeof region === 'string' &&
        ['cebu_city', 'metro_north', 'mactan', 'south_cebu', 'north_cebu'].includes(region)
          ? region
          : String(cur.region);
      const nextNtrp =
        ntrp !== undefined ? Math.min(7.0, Math.max(1.5, Number(ntrp) || 3.5)) : Number(cur.ntrp);
      const nextStyle =
        typeof playStyle === 'string' && playStyle.trim()
          ? playStyle.trim()
          : String(cur.play_style);
      const nextHand =
        preferredHand === 'Left-handed' || preferredHand === 'Right-handed'
          ? preferredHand
          : String(cur.preferred_hand);
      const nextHomeCourt =
        typeof homeCourt === 'string' && homeCourt.trim()
          ? homeCourt.trim()
          : String(cur.home_court);
      const nextBio = typeof bio === 'string' ? bio.trim() : String(cur.bio);
      const nextPrompt =
        typeof courtDatePrompt === 'string'
          ? courtDatePrompt.trim()
          : String(cur.court_date_prompt);
      const nextPhone = typeof phone === 'string' ? phone.trim() : String(cur.phone);
      const nextCert =
        typeof certification === 'string'
          ? certification.trim()
          : String(cur.certification);
      const nextRate =
        hourlyRatePhp !== undefined
          ? Math.max(200, Number(hourlyRatePhp) || 750)
          : Number(cur.hourly_rate_php);
      const nextAvail =
        typeof availability === 'string' && availability.trim()
          ? availability.trim()
          : String(cur.availability);
      const nextNotify =
        typeof notificationsEnabled === 'boolean'
          ? notificationsEnabled
          : Boolean(cur.notifications_enabled);
      const nextShowExplore =
        typeof showInLoveExplore === 'boolean'
          ? showInLoveExplore
          : Boolean(cur.show_in_love_explore);

      const updated = await pool.query(
        `update public.lc_accounts set
          full_name = $1, age = $2, municipality = $3, region = $4, ntrp = $5,
          play_style = $6, preferred_hand = $7, home_court = $8, bio = $9,
          court_date_prompt = $10, phone = $11, certification = $12,
          hourly_rate_php = $13, availability = $14,
          notifications_enabled = $15, show_in_love_explore = $16,
          initials = $17
        where id = $18 returning *`,
        [
          nextName,
          nextAge,
          nextMun,
          nextRegion,
          nextNtrp,
          nextStyle,
          nextHand,
          nextHomeCourt,
          nextBio,
          nextPrompt,
          nextPhone,
          nextCert,
          nextRate,
          nextAvail,
          nextNotify,
          nextShowExplore,
          makeInitials(nextName),
          userId,
        ]
      );

      await pool.query(
        `update public.lc_players set
          name = $1, age = $2, municipality = $3, region = $4, ntrp = $5,
          play_style = $6, preferred_hand = $7, home_court = $8, bio = $9,
          court_date_prompt = $10, initials = $11
        where account_id = $12`,
        [
          nextName,
          nextAge,
          nextMun,
          nextRegion,
          nextNtrp,
          nextStyle,
          nextHand,
          nextHomeCourt,
          nextBio,
          nextPrompt,
          makeInitials(nextName),
          userId,
        ]
      );

      await pool.query(
        `update public.lc_coaches set
          name = $1, municipality = $2, region = $3, certification = $4,
          hourly_rate_php = $5, phone = $6, bio = $7, availability = $8, initials = $9
        where account_id = $10`,
        [
          nextName,
          nextMun,
          nextRegion,
          nextCert,
          nextRate,
          nextPhone,
          nextBio,
          nextAvail,
          makeInitials(nextName),
          userId,
        ]
      );

      res.json({account: mapAccountRow(updated.rows[0])});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to update profile.',
      });
    }
  });

  // --- Full State Hydration ---
  app.get('/api/state', async (req: AuthedRequest, res) => {
    try {
      const auth = extractAuth(req);
      const userId = auth?.sub ?? null;

      const [
        playersRes,
        coachesRes,
        regCourtsRes,
        gamesRes,
        blockedRes,
        allConfirmedBookingsRes,
      ] = await Promise.all([
        pool.query('select * from public.lc_players order by ranking_points desc'),
        pool.query('select * from public.lc_coaches order by rating desc'),
        pool.query('select * from public.lc_registered_courts order by created_at desc'),
        pool.query('select * from public.lc_shared_games order by created_at desc'),
        pool.query('select * from public.lc_blocked_slots order by blocked_date asc'),
        pool.query(
          `select id, court_id, court_name, booking_date, time_slot, court_number, status
           from public.lc_bookings where status in ('confirmed', 'pending')`
        ),
      ]);

      let bookings: unknown[] = [];
      let coachingSessions: unknown[] = [];
      let messages: unknown[] = [];
      let swipes: unknown[] = [];
      let friendships: unknown[] = [];
      let playRequests: unknown[] = [];

      if (userId) {
        const [bRes, csRes, msgRes, swRes, frRes, prRes] = await Promise.all([
          pool.query(
            `select * from public.lc_bookings
             where user_account_id = $1 or court_owner_id = $1
             order by created_at desc`,
            [userId]
          ),
          pool.query(
            `select * from public.lc_coaching_sessions
             where student_account_id = $1 or coach_account_id = $1
             order by created_at desc`,
            [userId]
          ),
          pool.query(
            `select * from public.lc_messages
             where sender_id = $1 or recipient_id = $1
             order by created_at asc`,
            [userId]
          ),
          pool.query('select * from public.lc_swipes where user_key = $1', [userId]),
          pool.query('select * from public.lc_friendships where user_key = $1', [userId]),
          pool.query(
            'select * from public.lc_play_requests where user_key = $1 order by created_at desc',
            [userId]
          ),
        ]);
        bookings = bRes.rows;
        coachingSessions = csRes.rows;
        messages = msgRes.rows;
        swipes = swRes.rows;
        friendships = frRes.rows;
        playRequests = prRes.rows;
      }

      res.json({
        players: playersRes.rows,
        coaches: coachesRes.rows,
        registeredCourts: regCourtsRes.rows,
        sharedGames: gamesRes.rows,
        blockedSlots: blockedRes.rows,
        occupiedBookings: allConfirmedBookingsRes.rows,
        bookings,
        coachingSessions,
        messages,
        swipes,
        friendships,
        playRequests,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to fetch state.',
      });
    }
  });

  // --- Register & Verify Court via Google Maps Pin ---
  app.post('/api/courts/register', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      const {
        name,
        address,
        municipality,
        region,
        lat,
        lng,
        googlePlaceId,
        verificationRef,
        surfaceType,
        courtCount,
        hourlyRatePhp,
        phone,
        email,
        website,
        openingHours,
      } = req.body as Record<string, unknown>;

      const latNum = Number(lat);
      const lngNum = Number(lng);
      if (
        !Number.isFinite(latNum) ||
        !Number.isFinite(lngNum) ||
        latNum < CEBU_BOUNDS.south ||
        latNum > CEBU_BOUNDS.north ||
        lngNum < CEBU_BOUNDS.west ||
        lngNum > CEBU_BOUNDS.east
      ) {
        res.status(400).json({
          error: 'Court pin must be placed strictly inside Cebu Province bounds.',
        });
        return;
      }

      if (
        typeof name !== 'string' ||
        !name.trim() ||
        typeof address !== 'string' ||
        !address.trim() ||
        typeof verificationRef !== 'string' ||
        !verificationRef.trim()
      ) {
        res.status(400).json({
          error: 'Court name, Cebu address, and verification reference are required.',
        });
        return;
      }

      const accRes = await pool.query(
        'select full_name, email, phone from public.lc_accounts where id = $1',
        [userId]
      );
      const owner = accRes.rows[0];
      const courtId = `rc-${Date.now()}`;
      const validRegion =
        typeof region === 'string' &&
        ['cebu_city', 'metro_north', 'mactan', 'south_cebu', 'north_cebu'].includes(region)
          ? region
          : 'cebu_city';
      const validSurface =
        surfaceType === 'Shell / Clay' || surfaceType === 'Indoor Hard'
          ? surfaceType
          : 'Hard Court';

      const inserted = await pool.query(
        `insert into public.lc_registered_courts (
          id, owner_account_id, owner_name, name, address, municipality, region,
          lat, lng, google_place_id, verification_ref, is_verified, surface_type,
          court_count, hourly_rate_php, phone, email, website, opening_hours
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,true,$12,$13,$14,$15,$16,$17,$18)
        returning *`,
        [
          courtId,
          userId,
          String(owner?.full_name ?? 'Cebu Court Owner'),
          name.trim(),
          address.trim(),
          typeof municipality === 'string' && municipality.trim()
            ? municipality.trim()
            : 'Cebu City',
          validRegion,
          latNum,
          lngNum,
          typeof googlePlaceId === 'string' ? googlePlaceId : null,
          verificationRef.trim(),
          validSurface,
          Math.max(1, Math.min(20, Number(courtCount) || 2)),
          Math.max(100, Number(hourlyRatePhp) || 450),
          typeof phone === 'string' && phone.trim()
            ? phone.trim()
            : String(owner?.phone || '+63 32 555 0100'),
          typeof email === 'string' && email.trim()
            ? email.trim()
            : String(owner?.email || 'court@lovecourt.ph'),
          typeof website === 'string' && website.trim() ? website.trim() : null,
          typeof openingHours === 'string' && openingHours.trim()
            ? openingHours.trim()
            : '06:00 - 21:00 Daily',
        ]
      );

      // Promote account role to court_owner if player clicked Register Your Court
      const updatedAccRes = await pool.query(
        `update public.lc_accounts
         set role = case when role = 'player' then 'court_owner' else role end
         where id = $1
         returning *`,
        [userId]
      );
      const updatedAccount = updatedAccRes.rows[0]
        ? mapAccountRow(updatedAccRes.rows[0])
        : undefined;
      const refreshedToken = updatedAccount
        ? signToken({
            sub: updatedAccount.id,
            email: updatedAccount.email,
            role: updatedAccount.role as TokenPayload['role'],
          })
        : undefined;

      res.status(201).json({
        court: inserted.rows[0],
        account: updatedAccount,
        token: refreshedToken,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Court registration failed.',
      });
    }
  });

  app.patch('/api/courts/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      const courtId = req.params.id;
      const existing = await pool.query(
        'select * from public.lc_registered_courts where id = $1 and owner_account_id = $2',
        [courtId, userId]
      );
      if (existing.rows.length === 0) {
        res.status(404).json({error: 'Registered court not found or access denied.'});
        return;
      }
      const cur = existing.rows[0];
      const {hourlyRatePhp, courtCount, phone, openingHours, surfaceType} = req.body as Record<
        string,
        unknown
      >;
      const nextRate =
        hourlyRatePhp !== undefined
          ? Math.max(100, Number(hourlyRatePhp) || Number(cur.hourly_rate_php))
          : Number(cur.hourly_rate_php);
      const nextCount =
        courtCount !== undefined
          ? Math.max(1, Math.min(20, Number(courtCount) || Number(cur.court_count)))
          : Number(cur.court_count);
      const nextPhone =
        typeof phone === 'string' && phone.trim() ? phone.trim() : String(cur.phone);
      const nextHours =
        typeof openingHours === 'string' && openingHours.trim()
          ? openingHours.trim()
          : String(cur.opening_hours);
      const nextSurface =
        surfaceType === 'Hard Court' ||
        surfaceType === 'Shell / Clay' ||
        surfaceType === 'Indoor Hard'
          ? surfaceType
          : String(cur.surface_type);

      const updated = await pool.query(
        `update public.lc_registered_courts
         set hourly_rate_php = $1, court_count = $2, phone = $3, opening_hours = $4, surface_type = $5
         where id = $6 and owner_account_id = $7 returning *`,
        [nextRate, nextCount, nextPhone, nextHours, nextSurface, courtId, userId]
      );
      res.json({court: updated.rows[0]});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to update court.',
      });
    }
  });

  app.delete('/api/courts/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const result = await pool.query(
        'delete from public.lc_registered_courts where id = $1 and owner_account_id = $2 returning id',
        [req.params.id, req.auth!.sub]
      );
      if (result.rows.length === 0) {
        res.status(404).json({error: 'Court not found or access denied.'});
        return;
      }
      res.json({ok: true});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to delete court.',
      });
    }
  });

  // --- Create Pending Booking Request (Prevents Double-Booking) ---
  app.post('/api/bookings', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      const {
        courtId,
        courtName,
        courtAddress,
        municipality,
        courtOwnerId,
        date,
        timeSlot,
        courtNumber,
        format,
        invitedPlayerId,
        invitedPlayerName,
        totalPhp,
      } = req.body as Record<string, unknown>;

      if (
        typeof courtId !== 'string' ||
        typeof courtName !== 'string' ||
        typeof date !== 'string' ||
        typeof timeSlot !== 'string'
      ) {
        res.status(400).json({error: 'Missing required booking fields.'});
        return;
      }

      const courtNum = Math.max(1, Number(courtNumber) || 1);

      // Check existing confirmed booking on same court + date + timeSlot + courtNumber
      const conflictBooking = await pool.query(
        `select id from public.lc_bookings
         where court_id = $1 and booking_date = $2 and time_slot = $3
           and court_number = $4 and status = 'confirmed'`,
        [courtId, date, timeSlot, courtNum]
      );
      if (conflictBooking.rows.length > 0) {
        res.status(409).json({
          error: 'This date and time slot is already booked. Please pick an open slot.',
        });
        return;
      }

      // Check admin blocked slot
      const conflictBlock = await pool.query(
        `select id from public.lc_blocked_slots
         where target_type = 'court' and target_id = $1
           and blocked_date = $2 and time_slot = $3`,
        [courtId, date, timeSlot]
      );
      if (conflictBlock.rows.length > 0) {
        res.status(409).json({
          error: 'This date and time slot is blocked on the court calendar.',
        });
        return;
      }

      const accRes = await pool.query(
        'select full_name from public.lc_accounts where id = $1',
        [userId]
      );
      const userName = String(accRes.rows[0]?.full_name ?? 'Cebu Player');
      const bookingId = `bk-${Date.now()}`;

      const inserted = await pool.query(
        `insert into public.lc_bookings (
          id, user_key, user_account_id, user_name, court_id, court_name,
          court_address, municipality, court_owner_id, booking_date, time_slot,
          court_number, format, invited_player_id, invited_player_name, total_php, status
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'pending')
        returning *`,
        [
          bookingId,
          userId,
          userId,
          userName,
          courtId,
          courtName,
          typeof courtAddress === 'string' ? courtAddress : 'Cebu, Philippines',
          typeof municipality === 'string' ? municipality : 'Cebu City',
          typeof courtOwnerId === 'string' && courtOwnerId ? courtOwnerId : null,
          date,
          timeSlot,
          courtNum,
          typeof format === 'string' ? format : 'Singles',
          typeof invitedPlayerId === 'string' && invitedPlayerId ? invitedPlayerId : null,
          typeof invitedPlayerName === 'string' && invitedPlayerName
            ? invitedPlayerName
            : null,
          Number(totalPhp) || 450,
        ]
      );

      res.status(201).json({booking: inserted.rows[0]});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Booking creation failed.',
      });
    }
  });

  // --- Court Admin Accept / Reject / User Cancel Booking ---
  app.patch('/api/bookings/:id/decision', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      const bookingId = req.params.id;
      const {decision, note} = req.body as {
        decision?: 'confirmed' | 'rejected' | 'cancelled';
        note?: string;
      };

      if (
        decision !== 'confirmed' &&
        decision !== 'rejected' &&
        decision !== 'cancelled'
      ) {
        res.status(400).json({error: 'Invalid booking decision.'});
        return;
      }

      const bkRes = await pool.query(
        'select * from public.lc_bookings where id = $1',
        [bookingId]
      );
      if (bkRes.rows.length === 0) {
        res.status(404).json({error: 'Booking not found.'});
        return;
      }
      const bk = bkRes.rows[0];

      if (decision === 'cancelled') {
        if (bk.user_account_id !== userId) {
          res.status(403).json({error: 'Only the requester can cancel this booking.'});
          return;
        }
      } else {
        // Must be the court owner (or registered court owner)
        if (bk.court_owner_id && bk.court_owner_id !== userId) {
          res.status(403).json({error: 'Only the registered court admin can decide this request.'});
          return;
        }
        if (decision === 'confirmed') {
          const conflict = await pool.query(
            `select id from public.lc_bookings
             where court_id = $1 and booking_date = $2 and time_slot = $3
               and court_number = $4 and status = 'confirmed' and id <> $5`,
            [bk.court_id, bk.booking_date, bk.time_slot, bk.court_number, bookingId]
          );
          if (conflict.rows.length > 0) {
            res.status(409).json({
              error: 'Another booking is already confirmed for this court slot.',
            });
            return;
          }
        }
      }

      const cleanNote = typeof note === 'string' ? note.trim() : '';
      const updated = await pool.query(
        `update public.lc_bookings set status = $1, admin_note = $2 where id = $3 returning *`,
        [decision, cleanNote || null, bookingId]
      );

      // Automatically send confirmation or rejection message to the requesting player
      if ((decision === 'confirmed' || decision === 'rejected') && bk.user_account_id) {
        const adminRes = await pool.query(
          'select full_name from public.lc_accounts where id = $1',
          [userId]
        );
        const adminName = String(adminRes.rows[0]?.full_name ?? bk.court_name);
        const msgId = `msg-${Date.now()}`;
        const threadKey = `court:${bk.court_id}:${bk.user_account_id}`;
        const bodyText =
          decision === 'confirmed'
            ? `Confirmed: Your booking for ${bk.court_name} (Court #${bk.court_number}) on ${bk.booking_date} (${bk.time_slot}) is approved.${cleanNote ? ` Note: ${cleanNote}` : ''}`
            : `Declined: Your booking request for ${bk.court_name} on ${bk.booking_date} (${bk.time_slot}) could not be accommodated.${cleanNote ? ` Reason: ${cleanNote}` : ''}`;

        await pool.query(
          `insert into public.lc_messages (
            id, thread_key, thread_type, thread_title, sender_id, sender_name,
            recipient_id, recipient_name, body
          ) values ($1,$2,'court',$3,$4,$5,$6,$7,$8)`,
          [
            msgId,
            threadKey,
            `${bk.court_name} · ${bk.user_name}`,
            userId,
            adminName,
            bk.user_account_id,
            bk.user_name,
            bodyText,
          ]
        );
      }

      res.json({booking: updated.rows[0]});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to update booking.',
      });
    }
  });

  // --- Coaching Session Request & Decision ---
  app.post('/api/coaching-sessions', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      const {coachId, coachAccountId, coachName, courtName, date, timeSlot, focusArea, ratePhp} =
        req.body as Record<string, unknown>;

      if (
        typeof coachId !== 'string' ||
        typeof coachName !== 'string' ||
        typeof date !== 'string' ||
        typeof timeSlot !== 'string'
      ) {
        res.status(400).json({error: 'Missing required coaching session fields.'});
        return;
      }

      const conflict = await pool.query(
        `select id from public.lc_coaching_sessions
         where coach_id = $1 and session_date = $2 and time_slot = $3 and status = 'confirmed'`,
        [coachId, date, timeSlot]
      );
      const blocked = await pool.query(
        `select id from public.lc_blocked_slots
         where target_type = 'coach' and target_id = $1 and blocked_date = $2 and time_slot = $3`,
        [coachId, date, timeSlot]
      );
      if (conflict.rows.length > 0 || blocked.rows.length > 0) {
        res.status(409).json({
          error: 'This coach time slot is already booked or blocked.',
        });
        return;
      }

      const accRes = await pool.query(
        'select full_name from public.lc_accounts where id = $1',
        [userId]
      );
      const studentName = String(accRes.rows[0]?.full_name ?? 'Cebu Player');
      const sessionId = `cs-${Date.now()}`;

      const inserted = await pool.query(
        `insert into public.lc_coaching_sessions (
          id, user_key, student_account_id, student_name, coach_id, coach_account_id,
          coach_name, court_name, session_date, time_slot, focus_area, rate_php, status
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'pending')
        returning *`,
        [
          sessionId,
          userId,
          userId,
          studentName,
          coachId,
          typeof coachAccountId === 'string' && coachAccountId ? coachAccountId : null,
          coachName,
          typeof courtName === 'string' ? courtName : 'Cebu City Courts',
          date,
          timeSlot,
          typeof focusArea === 'string' ? focusArea : 'Stroke Mechanics',
          Number(ratePhp) || 750,
        ]
      );

      res.status(201).json({session: inserted.rows[0]});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to request coaching session.',
      });
    }
  });

  app.patch('/api/coaching-sessions/:id/decision', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      const sessionId = req.params.id;
      const {decision, note} = req.body as {
        decision?: 'confirmed' | 'rejected' | 'cancelled';
        note?: string;
      };
      if (decision !== 'confirmed' && decision !== 'rejected' && decision !== 'cancelled') {
        res.status(400).json({error: 'Invalid coaching decision.'});
        return;
      }

      const csRes = await pool.query(
        'select * from public.lc_coaching_sessions where id = $1',
        [sessionId]
      );
      if (csRes.rows.length === 0) {
        res.status(404).json({error: 'Coaching session not found.'});
        return;
      }
      const cs = csRes.rows[0];
      if (decision !== 'cancelled' && cs.coach_account_id && cs.coach_account_id !== userId) {
        res.status(403).json({error: 'Only the assigned coach can accept or reject this request.'});
        return;
      }

      const cleanNote = typeof note === 'string' ? note.trim() : '';
      const updated = await pool.query(
        `update public.lc_coaching_sessions set status = $1, admin_note = $2 where id = $3 returning *`,
        [decision, cleanNote || null, sessionId]
      );

      if ((decision === 'confirmed' || decision === 'rejected') && cs.student_account_id) {
        const msgId = `msg-${Date.now()}`;
        const threadKey = `coach:${cs.coach_id}:${cs.student_account_id}`;
        const bodyText =
          decision === 'confirmed'
            ? `Coaching Confirmed: ${cs.coach_name} accepted your ${cs.focus_area} session at ${cs.court_name} on ${cs.session_date} (${cs.time_slot}).${cleanNote ? ` Note: ${cleanNote}` : ''}`
            : `Coaching Declined: ${cs.coach_name} cannot make ${cs.session_date} (${cs.time_slot}).${cleanNote ? ` Reason: ${cleanNote}` : ''}`;

        await pool.query(
          `insert into public.lc_messages (
            id, thread_key, thread_type, thread_title, sender_id, sender_name,
            recipient_id, recipient_name, body
          ) values ($1,$2,'coach',$3,$4,$5,$6,$7,$8)`,
          [
            msgId,
            threadKey,
            `${cs.coach_name} · ${cs.student_name}`,
            userId,
            cs.coach_name,
            cs.student_account_id,
            cs.student_name,
            bodyText,
          ]
        );
      }

      res.json({session: updated.rows[0]});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to update coaching session.',
      });
    }
  });

  // --- Calendar Blocked Slots (Court Owners & Coaches Only) ---
  app.post('/api/calendar/block', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      if (req.auth!.role === 'player') {
        res.status(403).json({
          error: 'Players have view-only calendar access. Only court owners and coaches can block slots.',
        });
        return;
      }

      const {targetType, targetId, blockedDate, timeSlot, reason} = req.body as Record<
        string,
        unknown
      >;
      if (
        (targetType !== 'court' && targetType !== 'coach') ||
        typeof targetId !== 'string' ||
        typeof blockedDate !== 'string' ||
        typeof timeSlot !== 'string'
      ) {
        res.status(400).json({error: 'Invalid calendar block payload.'});
        return;
      }

      const blockId = `blk-${Date.now()}`;
      const inserted = await pool.query(
        `insert into public.lc_blocked_slots (
          id, target_type, target_id, blocked_date, time_slot, reason, created_by
        ) values ($1,$2,$3,$4,$5,$6,$7)
        on conflict (target_type, target_id, blocked_date, time_slot)
        do update set reason = excluded.reason
        returning *`,
        [
          blockId,
          targetType,
          targetId,
          blockedDate,
          timeSlot,
          typeof reason === 'string' && reason.trim() ? reason.trim() : 'Blocked on Schedule',
          userId,
        ]
      );
      res.status(201).json({block: inserted.rows[0]});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to block calendar slot.',
      });
    }
  });

  app.delete('/api/calendar/block/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      if (req.auth!.role === 'player') {
        res.status(403).json({error: 'Only court owners and coaches can unblock calendar slots.'});
        return;
      }
      await pool.query(
        'delete from public.lc_blocked_slots where id = $1 and created_by = $2',
        [req.params.id, userId]
      );
      res.json({ok: true});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to unblock slot.',
      });
    }
  });

  // --- Direct Messages (Love Explore Matches, Court Inquiries, Coach Inquiries) ---
  app.post('/api/messages', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      const {threadKey, threadType, threadTitle, recipientId, recipientName, body} =
        req.body as Record<string, unknown>;

      if (
        typeof threadKey !== 'string' ||
        typeof recipientId !== 'string' ||
        typeof body !== 'string' ||
        !body.trim()
      ) {
        res.status(400).json({error: 'Message recipient and text are required.'});
        return;
      }

      const accRes = await pool.query(
        'select full_name from public.lc_accounts where id = $1',
        [userId]
      );
      const senderName = String(accRes.rows[0]?.full_name ?? 'Love Court User');
      const validType =
        threadType === 'match' || threadType === 'court' || threadType === 'coach'
          ? threadType
          : 'match';
      const msgId = `msg-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;

      const inserted = await pool.query(
        `insert into public.lc_messages (
          id, thread_key, thread_type, thread_title, sender_id, sender_name,
          recipient_id, recipient_name, body
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *`,
        [
          msgId,
          threadKey,
          validType,
          typeof threadTitle === 'string' && threadTitle.trim()
            ? threadTitle.trim()
            : String(recipientName || 'Conversation'),
          userId,
          senderName,
          recipientId,
          typeof recipientName === 'string' ? recipientName : 'Member',
          body.trim(),
        ]
      );

      res.status(201).json({message: inserted.rows[0]});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to send message.',
      });
    }
  });

  // --- Community Actions (Swipes, Friends, Kudos, Play Requests, Shared Games) ---
  app.post('/api/swipes', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      const {playerId, direction, isMatch} = req.body as {
        playerId?: string;
        direction?: 'left' | 'right';
        isMatch?: boolean;
      };
      if (!playerId || (direction !== 'left' && direction !== 'right')) {
        res.status(400).json({error: 'Invalid swipe data.'});
        return;
      }
      await pool.query(
        `insert into public.lc_swipes (user_key, player_id, direction, is_match)
         values ($1,$2,$3,$4)
         on conflict (user_key, player_id)
         do update set direction = excluded.direction, is_match = excluded.is_match`,
        [userId, playerId, direction, Boolean(isMatch)]
      );
      res.json({ok: true});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Swipe failed.',
      });
    }
  });

  app.post('/api/swipes/reset', requireAuth, async (req: AuthedRequest, res) => {
    try {
      await pool.query(
        'delete from public.lc_swipes where user_key = $1 and is_match = false',
        [req.auth!.sub]
      );
      res.json({ok: true});
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Reset failed.',
      });
    }
  });

  app.post('/api/friends', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const {playerId} = req.body as {playerId?: string};
      if (!playerId) {
        res.status(400).json({error: 'playerId required.'});
        return;
      }
      await pool.query(
        `insert into public.lc_friendships (user_key, player_id)
         values ($1,$2) on conflict (user_key, player_id) do nothing`,
        [req.auth!.sub, playerId]
      );
      res.json({ok: true});
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Friend add failed.'});
    }
  });

  app.post('/api/kudos', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const {playerId, badge} = req.body as {playerId?: string; badge?: string};
      if (!playerId || !badge) {
        res.status(400).json({error: 'playerId and badge required.'});
        return;
      }
      await pool.query(
        `update public.lc_players
         set kudos_count = kudos_count + 1,
             ranking_points = ranking_points + 15,
             top_kudos = $1
         where id = $2`,
        [badge, playerId]
      );
      await pool.query(
        `insert into public.lc_kudos_logs (id, user_key, player_id, badge)
         values ($1,$2,$3,$4)`,
        [`kd-${Date.now()}`, req.auth!.sub, playerId, badge]
      );
      res.json({ok: true});
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Kudos failed.'});
    }
  });

  app.post('/api/play-requests', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      const {playerId, playerName, playerMunicipality, courtName, date, timeSlot, message} =
        req.body as Record<string, unknown>;
      if (
        typeof playerId !== 'string' ||
        !playerId.trim() ||
        typeof playerName !== 'string' ||
        !playerName.trim() ||
        typeof courtName !== 'string' ||
        !courtName.trim() ||
        typeof date !== 'string' ||
        !date.trim() ||
        typeof timeSlot !== 'string' ||
        !timeSlot.trim()
      ) {
        res.status(400).json({error: 'Player, court, date, and time slot are required.'});
        return;
      }
      const id = `pr-${Date.now()}`;
      const inserted = await pool.query(
        `insert into public.lc_play_requests (
          id, user_key, player_id, player_name, player_municipality, direction,
          court_name, proposed_date, time_slot, message, status, created_label
        ) values ($1,$2,$3,$4,$5,'sent',$6,$7,$8,$9,'pending','Just now') returning *`,
        [
          id,
          userId,
          playerId.trim(),
          playerName.trim(),
          typeof playerMunicipality === 'string' && playerMunicipality.trim()
            ? playerMunicipality.trim()
            : 'Cebu',
          courtName.trim(),
          date.trim(),
          timeSlot.trim(),
          typeof message === 'string' ? message.trim() : '',
        ]
      );
      res.status(201).json({playRequest: inserted.rows[0]});
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Play request failed.'});
    }
  });

  app.patch('/api/play-requests/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const {status} = req.body as {status?: 'accepted' | 'declined'};
      if (status !== 'accepted' && status !== 'declined') {
        res.status(400).json({error: 'Invalid status.'});
        return;
      }
      await pool.query(
        'update public.lc_play_requests set status = $1 where id = $2 and user_key = $3',
        [status, req.params.id, req.auth!.sub]
      );
      res.json({ok: true});
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Update failed.'});
    }
  });

  app.post('/api/shared-games', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const userId = req.auth!.sub;
      const {courtName, municipality, gameType, scoreOrTime, caption} = req.body as Record<
        string,
        unknown
      >;
      if (
        typeof courtName !== 'string' ||
        !courtName.trim() ||
        typeof municipality !== 'string' ||
        !municipality.trim() ||
        typeof scoreOrTime !== 'string' ||
        !scoreOrTime.trim() ||
        typeof caption !== 'string' ||
        !caption.trim()
      ) {
        res.status(400).json({error: 'Court name, municipality, score/time, and notes are required.'});
        return;
      }
      const accRes = await pool.query(
        'select full_name, ntrp from public.lc_accounts where id = $1',
        [userId]
      );
      const authorName = String(accRes.rows[0]?.full_name ?? 'Cebu Player');
      const authorNtrp = Number(accRes.rows[0]?.ntrp ?? 3.5);
      const id = `sg-${Date.now()}`;

      const inserted = await pool.query(
        `insert into public.lc_shared_games (
          id, author_id, author_name, author_ntrp, court_name, municipality,
          game_type, score_or_time, caption, kudos_count, joined_by_me, kudos_given_by_me, created_label
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,1,true,false,'Just now') returning *`,
        [
          id,
          userId,
          authorName,
          authorNtrp,
          courtName.trim(),
          municipality.trim(),
          gameType === 'Open Rally Invite' ? 'Open Rally Invite' : 'Completed Match',
          scoreOrTime.trim(),
          caption.trim(),
        ]
      );
      res.status(201).json({sharedGame: inserted.rows[0]});
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Share game failed.'});
    }
  });

  app.post('/api/shared-games/:id/join', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const updated = await pool.query(
        `update public.lc_shared_games
         set joined_by_me = not joined_by_me
         where id = $1 returning *`,
        [req.params.id]
      );
      if (updated.rows.length === 0) {
        res.status(404).json({error: 'Shared game not found.'});
        return;
      }
      res.json({sharedGame: updated.rows[0]});
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Could not join game.'});
    }
  });

  app.post('/api/shared-games/:id/kudos', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const updated = await pool.query(
        `update public.lc_shared_games
         set kudos_given_by_me = not kudos_given_by_me,
             kudos_count = case when kudos_given_by_me then greatest(0, kudos_count - 1) else kudos_count + 1 end
         where id = $1 returning *`,
        [req.params.id]
      );
      if (updated.rows.length === 0) {
        res.status(404).json({error: 'Shared game not found.'});
        return;
      }
      res.json({sharedGame: updated.rows[0]});
    } catch (err) {
      res.status(500).json({error: err instanceof Error ? err.message : 'Could not update kudos.'});
    }
  });

  // Catch unknown API routes dynamically with request context before SPA fallback
  app.all('/api/*', (req, res) => {
    res.status(404).json({
      error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
      status: 404,
      method: req.method,
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
      availableEndpoints: [
        '/api/health',
        '/api/state',
        '/api/auth/login',
        '/api/auth/register',
        '/api/auth/profile',
        '/api/courts/register',
        '/api/bookings',
        '/api/coaching-sessions',
        '/api/calendar/block',
        '/api/messages',
        '/api/shared-games',
      ],
    });
  });

  // --- Vite Dev Middleware or Static Production Build with Dynamic SPA Routing ---
  const isProd = process.env.NODE_ENV === 'production';
  const validSpaPaths = new Set([
    '/',
    '/courts',
    '/explore',
    '/players',
    '/coaches',
    '/calendar',
    '/messages',
    '/hub',
    '/profile',
    '/settings',
    '/register-court',
    '/login',
    '/register',
    '/auth',
  ]);

  if (!isProd) {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      const normalized = req.path.trim().toLowerCase().replace(/\/+$/, '') || '/';
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        const statusCode = validSpaPaths.has(normalized) ? 200 : 404;
        res.status(statusCode).sendFile(indexFile);
      } else {
        res.status(404).json({
          error: `Frontend build not found for ${req.originalUrl}. Run npm run build first.`,
          status: 404,
          path: req.originalUrl,
        });
      }
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Love Court server running on http://0.0.0.0:${port}`);
  });
}

void startServer();
