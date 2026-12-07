import {AuthAccount, CebuRegion, CourtBooking, KudosBadge, UserRole} from '../types/lovecourt';

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {},
  token?: string | null
): Promise<ApiResult<T>> {
  try {
    const headers = new Headers(options.headers);
    if (!headers.has('Content-Type') && options.body) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    const res = await fetch(url, {...options, headers});
    const text = await res.text();
    let parsed: Record<string, unknown> = {};
    if (text) {
      try {
        parsed = JSON.parse(text) as Record<string, unknown>;
      } catch {
        parsed = {};
      }
    }

    if (!res.ok) {
      const msg =
        typeof parsed.error === 'string' && parsed.error.trim()
          ? parsed.error
          : `Request failed (${res.status})`;
      return {ok: false, error: msg};
    }

    return {ok: true, data: parsed as T};
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error. Please try again.',
    };
  }
}

export const loveCourtApi = {
  fetchState: (token?: string | null) =>
    requestJson<Record<string, unknown[]>>('/api/state', {method: 'GET'}, token),

  login: (email: string, password: string) =>
    requestJson<{token: string; account: AuthAccount}>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({email, password}),
    }),

  register: (input: {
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
  }) =>
    requestJson<{token: string; account: AuthAccount}>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  updateProfile: (token: string, updates: Partial<AuthAccount>) =>
    requestJson<{account: AuthAccount}>(
      '/api/auth/profile',
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      },
      token
    ),

  registerCourt: (
    token: string,
    input: {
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
    }
  ) =>
    requestJson<{
      court: Record<string, unknown>;
      account?: AuthAccount;
      token?: string;
    }>(
      '/api/courts/register',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      token
    ),

  updateCourt: (
    token: string,
    courtId: string,
    updates: {
      hourlyRatePhp?: number;
      courtCount?: number;
      phone?: string;
      openingHours?: string;
      surfaceType?: 'Hard Court' | 'Shell / Clay' | 'Indoor Hard';
    }
  ) =>
    requestJson<{court: Record<string, unknown>}>(
      `/api/courts/${encodeURIComponent(courtId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(updates),
      },
      token
    ),

  deleteCourt: (token: string, courtId: string) =>
    requestJson<{ok: boolean}>(
      `/api/courts/${encodeURIComponent(courtId)}`,
      {method: 'DELETE'},
      token
    ),

  createBooking: (
    token: string,
    input: {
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
    }
  ) =>
    requestJson<{booking: Record<string, unknown>}>(
      '/api/bookings',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      token
    ),

  decideBooking: (
    token: string,
    bookingId: string,
    decision: 'confirmed' | 'rejected' | 'cancelled',
    note?: string
  ) =>
    requestJson<{booking: Record<string, unknown>}>(
      `/api/bookings/${encodeURIComponent(bookingId)}/decision`,
      {
        method: 'PATCH',
        body: JSON.stringify({decision, note}),
      },
      token
    ),

  bookCoachingSession: (
    token: string,
    input: {
      coachId: string;
      coachAccountId?: string;
      coachName: string;
      courtName: string;
      date: string;
      timeSlot: string;
      focusArea: string;
      ratePhp: number;
    }
  ) =>
    requestJson<{session: Record<string, unknown>}>(
      '/api/coaching-sessions',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      token
    ),

  decideCoachingSession: (
    token: string,
    sessionId: string,
    decision: 'confirmed' | 'rejected' | 'cancelled',
    note?: string
  ) =>
    requestJson<{session: Record<string, unknown>}>(
      `/api/coaching-sessions/${encodeURIComponent(sessionId)}/decision`,
      {
        method: 'PATCH',
        body: JSON.stringify({decision, note}),
      },
      token
    ),

  blockCalendarSlot: (
    token: string,
    input: {
      targetType: 'court' | 'coach';
      targetId: string;
      blockedDate: string;
      timeSlot: string;
      reason?: string;
    }
  ) =>
    requestJson<{block: Record<string, unknown>}>(
      '/api/calendar/block',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      token
    ),

  unblockCalendarSlot: (token: string, blockId: string) =>
    requestJson<{ok: boolean}>(
      `/api/calendar/block/${encodeURIComponent(blockId)}`,
      {method: 'DELETE'},
      token
    ),

  sendMessage: (
    token: string,
    input: {
      threadKey: string;
      threadType: 'match' | 'court' | 'coach';
      threadTitle: string;
      recipientId: string;
      recipientName: string;
      body: string;
    }
  ) =>
    requestJson<{message: Record<string, unknown>}>(
      '/api/messages',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      token
    ),

  recordSwipe: (
    token: string,
    playerId: string,
    direction: 'left' | 'right',
    isMatch: boolean
  ) =>
    requestJson<{ok: boolean}>(
      '/api/swipes',
      {
        method: 'POST',
        body: JSON.stringify({playerId, direction, isMatch}),
      },
      token
    ),

  resetSwipes: (token: string) =>
    requestJson<{ok: boolean}>('/api/swipes/reset', {method: 'POST'}, token),

  addFriend: (token: string, playerId: string) =>
    requestJson<{ok: boolean}>(
      '/api/friends',
      {
        method: 'POST',
        body: JSON.stringify({playerId}),
      },
      token
    ),

  giveKudos: (token: string, playerId: string, badge: KudosBadge) =>
    requestJson<{ok: boolean}>(
      '/api/kudos',
      {
        method: 'POST',
        body: JSON.stringify({playerId, badge}),
      },
      token
    ),

  sendPlayRequest: (
    token: string,
    input: {
      playerId: string;
      playerName: string;
      playerMunicipality: string;
      courtName: string;
      date: string;
      timeSlot: string;
      message: string;
    }
  ) =>
    requestJson<{playRequest: Record<string, unknown>}>(
      '/api/play-requests',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      token
    ),

  respondPlayRequest: (token: string, requestId: string, status: 'accepted' | 'declined') =>
    requestJson<{ok: boolean}>(
      `/api/play-requests/${encodeURIComponent(requestId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({status}),
      },
      token
    ),

  shareGame: (
    token: string,
    input: {
      courtName: string;
      municipality: string;
      gameType: 'Completed Match' | 'Open Rally Invite';
      scoreOrTime: string;
      caption: string;
    }
  ) =>
    requestJson<{sharedGame: Record<string, unknown>}>(
      '/api/shared-games',
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
      token
    ),

  toggleJoinSharedGame: (token: string, gameId: string) =>
    requestJson<{sharedGame: Record<string, unknown>}>(
      `/api/shared-games/${encodeURIComponent(gameId)}/join`,
      {method: 'POST'},
      token
    ),

  toggleKudosSharedGame: (token: string, gameId: string) =>
    requestJson<{sharedGame: Record<string, unknown>}>(
      `/api/shared-games/${encodeURIComponent(gameId)}/kudos`,
      {method: 'POST'},
      token
    ),
};
