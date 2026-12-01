import {useCallback, useEffect, useState} from 'react';
import {
  INITIAL_COACHES,
  INITIAL_PLAYERS,
  INITIAL_PLAY_REQUESTS,
  INITIAL_SHARED_GAMES,
} from '../data/cebuCommunityData';
import {
  AuthAccount,
  BlockedCalendarSlot,
  CebuRegion,
  CoachingSession,
  CoachProfile,
  CourtBooking,
  DirectMessage,
  KudosBadge,
  PlayRequest,
  PlayerProfile,
  RegisteredCourt,
  SharedGame,
  UserRole,
} from '../types/lovecourt';

export interface OccupiedSlotInfo {
  id: string;
  courtId: string;
  courtName: string;
  date: string;
  timeSlot: string;
  courtNumber: number;
  status: string;
}

interface StoreState {
  authToken: string | null;
  currentUser: AuthAccount | null;
  players: PlayerProfile[];
  coaches: CoachProfile[];
  registeredCourts: RegisteredCourt[];
  blockedSlots: BlockedCalendarSlot[];
  occupiedBookings: OccupiedSlotInfo[];
  bookings: CourtBooking[];
  coachingSessions: CoachingSession[];
  messages: DirectMessage[];
  swipedLeftIds: string[];
  swipedRightIds: string[];
  matchedIds: string[];
  friendIds: string[];
  playRequests: PlayRequest[];
  sharedGames: SharedGame[];
  isLoadingState: boolean;
}

function mapPlayerRow(r: Record<string, unknown>): PlayerProfile {
  return {
    id: String(r.id),
    accountId: r.account_id ? String(r.account_id) : undefined,
    name: String(r.name),
    age: Number(r.age ?? 25),
    municipality: String(r.municipality ?? 'Cebu City'),
    region: String(r.region ?? 'cebu_city') as Exclude<CebuRegion, 'all'>,
    ntrp: Number(r.ntrp ?? 3.5),
    playStyle: String(r.play_style ?? 'All-Court'),
    preferredHand: String(r.preferred_hand ?? 'Right-handed') as PlayerProfile['preferredHand'],
    homeCourt: String(r.home_court ?? 'Cebu City Courts'),
    wins: Number(r.wins ?? 0),
    losses: Number(r.losses ?? 0),
    rankingPoints: Number(r.ranking_points ?? 1000),
    kudosCount: Number(r.kudos_count ?? 0),
    topKudos: String(r.top_kudos ?? 'Friendly Rally') as KudosBadge,
    bio: String(r.bio ?? ''),
    courtDatePrompt: String(r.court_date_prompt ?? ''),
    lookingFor: String(r.looking_for ?? 'Cebu hitting partners'),
    avatarUrl: r.avatar_url ? String(r.avatar_url) : undefined,
    initials: String(r.initials ?? 'LC'),
    accentTone: (r.accent_tone === 'blue' ? 'blue' : 'green') as 'green' | 'blue',
    likesYouBack: Boolean(r.likes_you_back),
  };
}

function mapCoachRow(r: Record<string, unknown>): CoachProfile {
  return {
    id: String(r.id),
    accountId: r.account_id ? String(r.account_id) : undefined,
    name: String(r.name),
    municipality: String(r.municipality ?? 'Cebu City'),
    region: String(r.region ?? 'cebu_city') as Exclude<CebuRegion, 'all'>,
    certification: String(r.certification ?? ''),
    yearsExperience: Number(r.years_experience ?? 3),
    hourlyRatePhp: Number(r.hourly_rate_php ?? 750),
    specialties: Array.isArray(r.specialties) ? r.specialties.map(String) : [],
    trainingCourts: Array.isArray(r.training_courts) ? r.training_courts.map(String) : [],
    phone: String(r.phone ?? ''),
    email: String(r.email ?? ''),
    rating: Number(r.rating ?? 4.9),
    studentsCoached: Number(r.students_coached ?? 0),
    bio: String(r.bio ?? ''),
    availability: String(r.availability ?? ''),
    homeLat: r.home_lat ? Number(r.home_lat) : undefined,
    homeLng: r.home_lng ? Number(r.home_lng) : undefined,
    googlePlaceId: r.google_place_id ? String(r.google_place_id) : undefined,
    isVerified: Boolean(r.is_verified ?? true),
    avatarUrl: r.avatar_url ? String(r.avatar_url) : undefined,
    initials: String(r.initials ?? 'CO'),
  };
}

function mapRegisteredCourtRow(r: Record<string, unknown>): RegisteredCourt {
  return {
    id: String(r.id),
    ownerAccountId: String(r.owner_account_id),
    ownerName: String(r.owner_name),
    name: String(r.name),
    address: String(r.address),
    municipality: String(r.municipality),
    region: String(r.region) as Exclude<CebuRegion, 'all'>,
    lat: Number(r.lat),
    lng: Number(r.lng),
    googlePlaceId: r.google_place_id ? String(r.google_place_id) : undefined,
    verificationRef: String(r.verification_ref),
    isVerified: Boolean(r.is_verified ?? true),
    surfaceType: String(r.surface_type ?? 'Hard Court') as RegisteredCourt['surfaceType'],
    courtCount: Number(r.court_count ?? 2),
    hourlyRatePhp: Number(r.hourly_rate_php ?? 450),
    phone: String(r.phone ?? ''),
    email: String(r.email ?? ''),
    website: r.website ? String(r.website) : undefined,
    openingHours: String(r.opening_hours ?? '06:00 - 21:00 Daily'),
  };
}

function mapBookingRow(r: Record<string, unknown>): CourtBooking {
  return {
    id: String(r.id),
    userAccountId: r.user_account_id ? String(r.user_account_id) : undefined,
    userName: String(r.user_name ?? 'Cebu Player'),
    courtId: String(r.court_id),
    courtName: String(r.court_name),
    courtAddress: String(r.court_address),
    municipality: String(r.municipality),
    courtOwnerId: r.court_owner_id ? String(r.court_owner_id) : undefined,
    date: String(r.booking_date),
    timeSlot: String(r.time_slot),
    courtNumber: Number(r.court_number ?? 1),
    format: String(r.format ?? 'Singles') as CourtBooking['format'],
    invitedPlayerId: r.invited_player_id ? String(r.invited_player_id) : undefined,
    invitedPlayerName: r.invited_player_name ? String(r.invited_player_name) : undefined,
    totalPhp: Number(r.total_php ?? 450),
    status: String(r.status ?? 'pending') as CourtBooking['status'],
    adminNote: r.admin_note ? String(r.admin_note) : undefined,
    createdAt: String(r.created_at ?? new Date().toISOString()),
  };
}

function mapCoachingRow(r: Record<string, unknown>): CoachingSession {
  return {
    id: String(r.id),
    studentAccountId: r.student_account_id ? String(r.student_account_id) : undefined,
    studentName: String(r.student_name ?? 'Cebu Player'),
    coachId: String(r.coach_id),
    coachAccountId: r.coach_account_id ? String(r.coach_account_id) : undefined,
    coachName: String(r.coach_name),
    courtName: String(r.court_name),
    date: String(r.session_date),
    timeSlot: String(r.time_slot),
    focusArea: String(r.focus_area),
    ratePhp: Number(r.rate_php ?? 750),
    status: String(r.status ?? 'pending') as CoachingSession['status'],
    adminNote: r.admin_note ? String(r.admin_note) : undefined,
    createdAt: String(r.created_at ?? new Date().toISOString()),
  };
}

function mapBlockedRow(r: Record<string, unknown>): BlockedCalendarSlot {
  return {
    id: String(r.id),
    targetType: (r.target_type === 'coach' ? 'coach' : 'court') as 'court' | 'coach',
    targetId: String(r.target_id),
    blockedDate: String(r.blocked_date),
    timeSlot: String(r.time_slot),
    reason: String(r.reason ?? 'Blocked'),
    createdBy: String(r.created_by),
  };
}

function mapMessageRow(r: Record<string, unknown>): DirectMessage {
  return {
    id: String(r.id),
    threadKey: String(r.thread_key),
    threadType: String(r.thread_type ?? 'match') as DirectMessage['threadType'],
    threadTitle: String(r.thread_title ?? 'Conversation'),
    senderId: String(r.sender_id),
    senderName: String(r.sender_name),
    recipientId: String(r.recipient_id),
    recipientName: String(r.recipient_name),
    body: String(r.body),
    createdAt: String(r.created_at ?? new Date().toISOString()),
  };
}

function mapSharedGameRow(r: Record<string, unknown>): SharedGame {
  return {
    id: String(r.id),
    authorId: String(r.author_id),
    authorName: String(r.author_name),
    authorNtrp: Number(r.author_ntrp ?? 3.5),
    courtName: String(r.court_name),
    municipality: String(r.municipality),
    gameType: String(r.game_type) as SharedGame['gameType'],
    scoreOrTime: String(r.score_or_time),
    caption: String(r.caption),
    kudosCount: Number(r.kudos_count ?? 0),
    joinedByMe: Boolean(r.joined_by_me),
    kudosGivenByMe: Boolean(r.kudos_given_by_me),
    createdAt: String(r.created_label ?? 'Recently'),
  };
}

function mapPlayRequestRow(r: Record<string, unknown>): PlayRequest {
  return {
    id: String(r.id),
    playerId: String(r.player_id),
    playerName: String(r.player_name),
    playerMunicipality: String(r.player_municipality),
    direction: (r.direction === 'received' ? 'received' : 'sent') as PlayRequest['direction'],
    courtName: String(r.court_name),
    date: String(r.proposed_date),
    timeSlot: String(r.time_slot),
    message: String(r.message),
    status: String(r.status ?? 'pending') as PlayRequest['status'],
    createdAt: String(r.created_label ?? 'Recently'),
  };
}

export function useLoveCourtStore() {
  const [state, setState] = useState<StoreState>({
    authToken: null,
    currentUser: null,
    players: INITIAL_PLAYERS,
    coaches: INITIAL_COACHES,
    registeredCourts: [],
    blockedSlots: [],
    occupiedBookings: [],
    bookings: [],
    coachingSessions: [],
    messages: [],
    swipedLeftIds: [],
    swipedRightIds: [],
    matchedIds: [],
    friendIds: [],
    playRequests: INITIAL_PLAY_REQUESTS,
    sharedGames: INITIAL_SHARED_GAMES,
    isLoadingState: true,
  });

  const refreshState = useCallback(async (tokenOverride?: string | null) => {
    const token = tokenOverride !== undefined ? tokenOverride : state.authToken;
    try {
      const headers: HeadersInit = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch('/api/state', {headers});
      if (!res.ok) return;
      const data = (await res.json()) as Record<string, unknown[]>;

      const swipes = (data.swipes ?? []) as Record<string, unknown>[];
      const swipedLeftIds = swipes
        .filter((s) => s.direction === 'left')
        .map((s) => String(s.player_id));
      const swipedRightIds = swipes
        .filter((s) => s.direction === 'right')
        .map((s) => String(s.player_id));
      const matchedIds = swipes
        .filter((s) => Boolean(s.is_match))
        .map((s) => String(s.player_id));

      const friendIds = ((data.friendships ?? []) as Record<string, unknown>[]).map((f) =>
        String(f.player_id)
      );

      setState((prev) => ({
        ...prev,
        players:
          Array.isArray(data.players) && data.players.length > 0
            ? (data.players as Record<string, unknown>[]).map(mapPlayerRow)
            : INITIAL_PLAYERS,
        coaches:
          Array.isArray(data.coaches) && data.coaches.length > 0
            ? (data.coaches as Record<string, unknown>[]).map(mapCoachRow)
            : INITIAL_COACHES,
        registeredCourts: Array.isArray(data.registeredCourts)
          ? (data.registeredCourts as Record<string, unknown>[]).map(mapRegisteredCourtRow)
          : [],
        blockedSlots: Array.isArray(data.blockedSlots)
          ? (data.blockedSlots as Record<string, unknown>[]).map(mapBlockedRow)
          : [],
        occupiedBookings: Array.isArray(data.occupiedBookings)
          ? (data.occupiedBookings as Record<string, unknown>[]).map((b) => ({
              id: String(b.id),
              courtId: String(b.court_id),
              courtName: String(b.court_name),
              date: String(b.booking_date),
              timeSlot: String(b.time_slot),
              courtNumber: Number(b.court_number ?? 1),
              status: String(b.status),
            }))
          : [],
        bookings: Array.isArray(data.bookings)
          ? (data.bookings as Record<string, unknown>[]).map(mapBookingRow)
          : [],
        coachingSessions: Array.isArray(data.coachingSessions)
          ? (data.coachingSessions as Record<string, unknown>[]).map(mapCoachingRow)
          : [],
        messages: Array.isArray(data.messages)
          ? (data.messages as Record<string, unknown>[]).map(mapMessageRow)
          : [],
        swipedLeftIds,
        swipedRightIds,
        matchedIds,
        friendIds,
        playRequests: Array.isArray(data.playRequests)
          ? (data.playRequests as Record<string, unknown>[]).map(mapPlayRequestRow)
          : [],
        sharedGames:
          Array.isArray(data.sharedGames) && data.sharedGames.length > 0
            ? (data.sharedGames as Record<string, unknown>[]).map(mapSharedGameRow)
            : INITIAL_SHARED_GAMES,
        isLoadingState: false,
      }));
    } catch {
      setState((prev) => ({...prev, isLoadingState: false}));
    }
  }, [state.authToken]);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  const login = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{ok: boolean; error?: string; account?: AuthAccount}> => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({email, password}),
        });
        const data = (await res.json()) as {
          token?: string;
          account?: AuthAccount;
          error?: string;
        };
        if (!res.ok || !data.token || !data.account) {
          return {ok: false, error: data.error || 'Login failed.'};
        }
        setState((prev) => ({
          ...prev,
          authToken: data.token!,
          currentUser: data.account!,
        }));
        await refreshState(data.token);
        return {ok: true, account: data.account};
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Network error during login.',
        };
      }
    },
    [refreshState]
  );

  const register = useCallback(
    async (input: {
      email: string;
      password: string;
      role: UserRole;
      fullName: string;
      age?: number;
      municipality: string;
      region: Exclude<CebuRegion, 'all'>;
      ntrp?: number;
      playStyle?: string;
      preferredHand?: 'Right-handed' | 'Left-handed';
      bio?: string;
      courtDatePrompt?: string;
      phone?: string;
      certification?: string;
      hourlyRatePhp?: number;
      specialties?: string[];
    }): Promise<{ok: boolean; error?: string; account?: AuthAccount}> => {
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          token?: string;
          account?: AuthAccount;
          error?: string;
        };
        if (!res.ok || !data.token || !data.account) {
          return {ok: false, error: data.error || 'Registration failed.'};
        }
        setState((prev) => ({
          ...prev,
          authToken: data.token!,
          currentUser: data.account!,
        }));
        await refreshState(data.token);
        return {ok: true, account: data.account};
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Network error during registration.',
        };
      }
    },
    [refreshState]
  );

  const logout = useCallback(async () => {
    setState((prev) => ({
      ...prev,
      authToken: null,
      currentUser: null,
      bookings: [],
      coachingSessions: [],
      messages: [],
      swipedLeftIds: [],
      swipedRightIds: [],
      matchedIds: [],
      friendIds: [],
      playRequests: [],
    }));
    await refreshState(null);
  }, [refreshState]);

  const updateProfile = useCallback(
    async (
      updates: Partial<AuthAccount>
    ): Promise<{ok: boolean; error?: string; account?: AuthAccount}> => {
      if (!state.authToken) return {ok: false, error: 'Please log in first.'};
      try {
        const res = await fetch('/api/auth/profile', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.authToken}`,
          },
          body: JSON.stringify(updates),
        });
        const data = (await res.json()) as {account?: AuthAccount; error?: string};
        if (!res.ok || !data.account) {
          return {ok: false, error: data.error || 'Profile update failed.'};
        }
        setState((prev) => ({...prev, currentUser: data.account!}));
        await refreshState(state.authToken);
        return {ok: true, account: data.account};
      } catch (err) {
        return {ok: false, error: err instanceof Error ? err.message : 'Update failed.'};
      }
    },
    [state.authToken, refreshState]
  );

  const registerCourt = useCallback(
    async (input: {
      name: string;
      address: string;
      municipality: string;
      region: Exclude<CebuRegion, 'all'>;
      lat: number;
      lng: number;
      googlePlaceId?: string;
      verificationRef: string;
      surfaceType: 'Hard Court' | 'Shell / Clay' | 'Indoor Hard';
      courtCount: number;
      hourlyRatePhp: number;
      phone: string;
      email: string;
      website?: string;
      openingHours: string;
    }): Promise<{ok: boolean; error?: string; court?: RegisteredCourt}> => {
      if (!state.authToken) return {ok: false, error: 'Please log in first.'};
      try {
        const res = await fetch('/api/courts/register', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.authToken}`,
          },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          court?: Record<string, unknown>;
          account?: AuthAccount;
          token?: string;
          error?: string;
        };
        if (!res.ok || !data.court) {
          return {ok: false, error: data.error || 'Court registration failed.'};
        }
        const mappedCourt = mapRegisteredCourtRow(data.court);
        const nextToken = data.token ?? state.authToken;
        setState((prev) => ({
          ...prev,
          authToken: nextToken,
          currentUser: data.account ?? prev.currentUser,
          registeredCourts: [mappedCourt, ...prev.registeredCourts],
        }));
        await refreshState(nextToken);
        return {ok: true, court: mappedCourt};
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Court registration failed.',
        };
      }
    },
    [state.authToken, refreshState]
  );

  const isCourtSlotUnavailable = useCallback(
    (courtId: string, date: string, timeSlot: string, courtNumber?: number) => {
      const adminBlocked = state.blockedSlots.some(
        (b) =>
          b.targetType === 'court' &&
          b.targetId === courtId &&
          b.blockedDate === date &&
          b.timeSlot === timeSlot
      );
      if (adminBlocked) return {unavailable: true, reason: 'Blocked on Court Calendar'};

      const booked = state.occupiedBookings.some(
        (b) =>
          b.courtId === courtId &&
          b.date === date &&
          b.timeSlot === timeSlot &&
          b.status === 'confirmed' &&
          (courtNumber === undefined || b.courtNumber === courtNumber)
      );
      if (booked) return {unavailable: true, reason: 'Already Booked'};

      return {unavailable: false, reason: ''};
    },
    [state.blockedSlots, state.occupiedBookings]
  );

  const isCoachSlotUnavailable = useCallback(
    (coachId: string, date: string, timeSlot: string) => {
      const blocked = state.blockedSlots.some(
        (b) =>
          b.targetType === 'coach' &&
          b.targetId === coachId &&
          b.blockedDate === date &&
          b.timeSlot === timeSlot
      );
      if (blocked) return {unavailable: true, reason: 'Coach Unavailable / Blocked'};
      return {unavailable: false, reason: ''};
    },
    [state.blockedSlots]
  );

  const createBooking = useCallback(
    async (input: {
      courtId: string;
      courtName: string;
      courtAddress: string;
      municipality: string;
      courtOwnerId?: string;
      date: string;
      timeSlot: string;
      courtNumber: number;
      format: CourtBooking['format'];
      invitedPlayerId?: string;
      invitedPlayerName?: string;
      totalPhp: number;
    }): Promise<{ok: boolean; booking?: CourtBooking; error?: string}> => {
      if (!state.authToken) {
        return {ok: false, error: 'Please log in to request a court booking.'};
      }
      try {
        const res = await fetch('/api/bookings', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.authToken}`,
          },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          booking?: Record<string, unknown>;
          error?: string;
        };
        if (!res.ok || !data.booking) {
          return {ok: false, error: data.error || 'Booking request failed.'};
        }
        const mapped = mapBookingRow(data.booking);
        await refreshState(state.authToken);
        return {ok: true, booking: mapped};
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Failed to submit booking request.',
        };
      }
    },
    [state.authToken, refreshState]
  );

  const decideBooking = useCallback(
    async (
      bookingId: string,
      decision: 'confirmed' | 'rejected' | 'cancelled',
      note?: string
    ): Promise<{ok: boolean; error?: string}> => {
      if (!state.authToken) return {ok: false, error: 'Authentication required.'};
      try {
        const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}/decision`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.authToken}`,
          },
          body: JSON.stringify({decision, note}),
        });
        const data = (await res.json()) as {error?: string};
        if (!res.ok) {
          return {ok: false, error: data.error || 'Failed to update booking.'};
        }
        await refreshState(state.authToken);
        return {ok: true};
      } catch (err) {
        return {ok: false, error: err instanceof Error ? err.message : 'Update failed.'};
      }
    },
    [state.authToken, refreshState]
  );

  const bookCoachingSession = useCallback(
    async (input: {
      coachId: string;
      coachAccountId?: string;
      coachName: string;
      courtName: string;
      date: string;
      timeSlot: string;
      focusArea: string;
      ratePhp: number;
    }): Promise<{ok: boolean; session?: CoachingSession; error?: string}> => {
      if (!state.authToken) {
        return {ok: false, error: 'Please log in to request a coaching session.'};
      }
      try {
        const res = await fetch('/api/coaching-sessions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.authToken}`,
          },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          session?: Record<string, unknown>;
          error?: string;
        };
        if (!res.ok || !data.session) {
          return {ok: false, error: data.error || 'Coaching request failed.'};
        }
        const mapped = mapCoachingRow(data.session);
        await refreshState(state.authToken);
        return {ok: true, session: mapped};
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Coaching request failed.',
        };
      }
    },
    [state.authToken, refreshState]
  );

  const decideCoachingSession = useCallback(
    async (
      sessionId: string,
      decision: 'confirmed' | 'rejected' | 'cancelled',
      note?: string
    ): Promise<{ok: boolean; error?: string}> => {
      if (!state.authToken) return {ok: false, error: 'Authentication required.'};
      try {
        const res = await fetch(
          `/api/coaching-sessions/${encodeURIComponent(sessionId)}/decision`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${state.authToken}`,
            },
            body: JSON.stringify({decision, note}),
          }
        );
        const data = (await res.json()) as {error?: string};
        if (!res.ok) return {ok: false, error: data.error || 'Failed to update session.'};
        await refreshState(state.authToken);
        return {ok: true};
      } catch (err) {
        return {ok: false, error: err instanceof Error ? err.message : 'Update failed.'};
      }
    },
    [state.authToken, refreshState]
  );

  const blockCalendarSlot = useCallback(
    async (input: {
      targetType: 'court' | 'coach';
      targetId: string;
      blockedDate: string;
      timeSlot: string;
      reason?: string;
    }): Promise<{ok: boolean; error?: string}> => {
      if (!state.authToken) return {ok: false, error: 'Authentication required.'};
      try {
        const res = await fetch('/api/calendar/block', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.authToken}`,
          },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {error?: string};
        if (!res.ok) return {ok: false, error: data.error || 'Could not block slot.'};
        await refreshState(state.authToken);
        return {ok: true};
      } catch (err) {
        return {ok: false, error: err instanceof Error ? err.message : 'Block failed.'};
      }
    },
    [state.authToken, refreshState]
  );

  const unblockCalendarSlot = useCallback(
    async (blockId: string): Promise<{ok: boolean; error?: string}> => {
      if (!state.authToken) return {ok: false, error: 'Authentication required.'};
      try {
        const res = await fetch(`/api/calendar/block/${encodeURIComponent(blockId)}`, {
          method: 'DELETE',
          headers: {Authorization: `Bearer ${state.authToken}`},
        });
        const data = (await res.json()) as {error?: string};
        if (!res.ok) return {ok: false, error: data.error || 'Could not unblock slot.'};
        await refreshState(state.authToken);
        return {ok: true};
      } catch (err) {
        return {ok: false, error: err instanceof Error ? err.message : 'Unblock failed.'};
      }
    },
    [state.authToken, refreshState]
  );

  const sendMessage = useCallback(
    async (input: {
      threadKey: string;
      threadType: 'match' | 'court' | 'coach';
      threadTitle: string;
      recipientId: string;
      recipientName: string;
      body: string;
    }): Promise<{ok: boolean; message?: DirectMessage; error?: string}> => {
      if (!state.authToken) return {ok: false, error: 'Please log in to send messages.'};
      try {
        const res = await fetch('/api/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.authToken}`,
          },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          message?: Record<string, unknown>;
          error?: string;
        };
        if (!res.ok || !data.message) {
          return {ok: false, error: data.error || 'Failed to send message.'};
        }
        const mapped = mapMessageRow(data.message);
        setState((prev) => ({
          ...prev,
          messages: [...prev.messages, mapped],
        }));
        return {ok: true, message: mapped};
      } catch (err) {
        return {ok: false, error: err instanceof Error ? err.message : 'Send failed.'};
      }
    },
    [state.authToken]
  );

  const swipePlayer = useCallback(
    (
      playerId: string,
      direction: 'left' | 'right'
    ): {isMatch: boolean; player?: PlayerProfile} => {
      const target = state.players.find((p) => p.id === playerId);
      const isMatch = direction === 'right' && Boolean(target?.likesYouBack);

      setState((prev) => ({
        ...prev,
        swipedLeftIds:
          direction === 'left'
            ? Array.from(new Set([...prev.swipedLeftIds, playerId]))
            : prev.swipedLeftIds,
        swipedRightIds:
          direction === 'right'
            ? Array.from(new Set([...prev.swipedRightIds, playerId]))
            : prev.swipedRightIds,
        matchedIds: isMatch
          ? Array.from(new Set([...prev.matchedIds, playerId]))
          : prev.matchedIds,
      }));

      if (state.authToken) {
        void fetch('/api/swipes', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.authToken}`,
          },
          body: JSON.stringify({playerId, direction, isMatch}),
        });
      }

      return {isMatch, player: target};
    },
    [state.players, state.authToken]
  );

  const resetExploreDeck = useCallback(() => {
    setState((prev) => ({
      ...prev,
      swipedLeftIds: [],
      swipedRightIds: [],
    }));
    if (state.authToken) {
      void fetch('/api/swipes/reset', {
        method: 'POST',
        headers: {Authorization: `Bearer ${state.authToken}`},
      });
    }
  }, [state.authToken]);

  const toggleFriend = useCallback(
    (playerId: string) => {
      setState((prev) => {
        if (prev.friendIds.includes(playerId)) return prev;
        return {...prev, friendIds: [...prev.friendIds, playerId]};
      });
      if (state.authToken) {
        void fetch('/api/friends', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.authToken}`,
          },
          body: JSON.stringify({playerId}),
        });
      }
    },
    [state.authToken]
  );

  const giveKudos = useCallback(
    (playerId: string, badge: KudosBadge) => {
      setState((prev) => ({
        ...prev,
        players: prev.players.map((p) =>
          p.id === playerId
            ? {
                ...p,
                kudosCount: p.kudosCount + 1,
                rankingPoints: p.rankingPoints + 15,
                topKudos: badge,
              }
            : p
        ),
      }));
      if (state.authToken) {
        void fetch('/api/kudos', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.authToken}`,
          },
          body: JSON.stringify({playerId, badge}),
        });
      }
    },
    [state.authToken]
  );

  const sendPlayRequest = useCallback(
    (input: {
      playerId: string;
      playerName: string;
      playerMunicipality: string;
      courtName: string;
      date: string;
      timeSlot: string;
      message: string;
    }) => {
      const request: PlayRequest = {
        id: `pr-${Date.now()}`,
        ...input,
        direction: 'sent',
        status: 'pending',
        createdAt: 'Just now',
      };
      setState((prev) => ({
        ...prev,
        playRequests: [request, ...prev.playRequests],
      }));
      if (state.authToken) {
        void fetch('/api/play-requests', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.authToken}`,
          },
          body: JSON.stringify(input),
        });
      }
    },
    [state.authToken]
  );

  const respondToPlayRequest = useCallback(
    (requestId: string, status: 'accepted' | 'declined') => {
      setState((prev) => ({
        ...prev,
        playRequests: prev.playRequests.map((r) =>
          r.id === requestId ? {...r, status} : r
        ),
      }));
      if (state.authToken) {
        void fetch(`/api/play-requests/${encodeURIComponent(requestId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.authToken}`,
          },
          body: JSON.stringify({status}),
        });
      }
    },
    [state.authToken]
  );

  const shareGame = useCallback(
    (input: {
      courtName: string;
      municipality: string;
      gameType: 'Completed Match' | 'Open Rally Invite';
      scoreOrTime: string;
      caption: string;
    }) => {
      const newPost: SharedGame = {
        id: `sg-${Date.now()}`,
        authorId: state.currentUser?.id ?? 'me',
        authorName: state.currentUser?.fullName ?? 'Cebu Player',
        authorNtrp: state.currentUser?.ntrp ?? 3.5,
        ...input,
        kudosCount: 1,
        joinedByMe: true,
        kudosGivenByMe: false,
        createdAt: 'Just now',
      };
      setState((prev) => ({
        ...prev,
        sharedGames: [newPost, ...prev.sharedGames],
      }));
      if (state.authToken) {
        void fetch('/api/shared-games', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${state.authToken}`,
          },
          body: JSON.stringify(input),
        });
      }
    },
    [state.authToken, state.currentUser]
  );

  const toggleJoinSharedGame = useCallback((gameId: string) => {
    setState((prev) => ({
      ...prev,
      sharedGames: prev.sharedGames.map((g) =>
        g.id === gameId ? {...g, joinedByMe: !g.joinedByMe} : g
      ),
    }));
  }, []);

  const toggleKudosSharedGame = useCallback((gameId: string) => {
    setState((prev) => ({
      ...prev,
      sharedGames: prev.sharedGames.map((g) => {
        if (g.id !== gameId) return g;
        const nextGiven = !g.kudosGivenByMe;
        return {
          ...g,
          kudosGivenByMe: nextGiven,
          kudosCount: nextGiven ? g.kudosCount + 1 : Math.max(0, g.kudosCount - 1),
        };
      }),
    }));
  }, []);

  return {
    ...state,
    refreshState,
    login,
    register,
    logout,
    updateProfile,
    registerCourt,
    isCourtSlotUnavailable,
    isCoachSlotUnavailable,
    createBooking,
    decideBooking,
    bookCoachingSession,
    decideCoachingSession,
    blockCalendarSlot,
    unblockCalendarSlot,
    sendMessage,
    swipePlayer,
    resetExploreDeck,
    toggleFriend,
    giveKudos,
    sendPlayRequest,
    respondToPlayRequest,
    shareGame,
    toggleJoinSharedGame,
    toggleKudosSharedGame,
  };
}
