import {useCallback, useEffect, useState} from 'react';
import {
  INITIAL_COACHES,
  INITIAL_PLAYERS,
  INITIAL_PLAY_REQUESTS,
  INITIAL_SHARED_GAMES,
} from '../data/cebuCommunityData';
import {isSupabaseConfigured, supabase} from '../lib/supabaseClient';
import {
  CebuRegion,
  CoachingSession,
  CoachProfile,
  CourtBooking,
  KudosBadge,
  KudosLog,
  PlayRequest,
  PlayerProfile,
  SharedGame,
} from '../types/lovecourt';

interface PersistedState {
  bookings: CourtBooking[];
  players: PlayerProfile[];
  coaches: CoachProfile[];
  swipedLeftIds: string[];
  swipedRightIds: string[];
  matchedIds: string[];
  friendIds: string[];
  pendingFriendIds: string[];
  playRequests: PlayRequest[];
  coachingSessions: CoachingSession[];
  sharedGames: SharedGame[];
  kudosLogs: KudosLog[];
}

const STORAGE_KEY = 'love_court_cebu_state_v1';
const USER_KEY = 'cebu-member';

function loadFallbackState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        bookings: parsed.bookings ?? [],
        players: parsed.players ?? INITIAL_PLAYERS,
        coaches: parsed.coaches ?? INITIAL_COACHES,
        swipedLeftIds: parsed.swipedLeftIds ?? [],
        swipedRightIds: parsed.swipedRightIds ?? [],
        matchedIds: parsed.matchedIds ?? ['pl-3'],
        friendIds: parsed.friendIds ?? ['pl-3'],
        pendingFriendIds: parsed.pendingFriendIds ?? [],
        playRequests: parsed.playRequests ?? INITIAL_PLAY_REQUESTS,
        coachingSessions: parsed.coachingSessions ?? [],
        sharedGames: parsed.sharedGames ?? INITIAL_SHARED_GAMES,
        kudosLogs: parsed.kudosLogs ?? [],
      };
    }
  } catch {
    // Fallback to clean seed state
  }
  return {
    bookings: [],
    players: INITIAL_PLAYERS,
    coaches: INITIAL_COACHES,
    swipedLeftIds: [],
    swipedRightIds: [],
    matchedIds: ['pl-3'],
    friendIds: ['pl-3'],
    pendingFriendIds: [],
    playRequests: INITIAL_PLAY_REQUESTS,
    coachingSessions: [],
    sharedGames: INITIAL_SHARED_GAMES,
    kudosLogs: [],
  };
}

export function useLoveCourtStore() {
  const [state, setState] = useState<PersistedState>(loadFallbackState);

  // Sync initial data from live Supabase PostgreSQL on mount
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const sb = supabase;
    let cancelled = false;

    async function hydrateFromSupabase() {
      try {
        const [
          playersRes,
          coachesRes,
          bookingsRes,
          swipesRes,
          friendsRes,
          requestsRes,
          sessionsRes,
          gamesRes,
          kudosRes,
        ] = await Promise.all([
          sb.from('lc_players').select('*').order('ranking_points', {ascending: false}),
          sb.from('lc_coaches').select('*').order('rating', {ascending: false}),
          sb
            .from('lc_bookings')
            .select('*')
            .eq('user_key', USER_KEY)
            .order('created_at', {ascending: false}),
          sb.from('lc_swipes').select('*').eq('user_key', USER_KEY),
          sb.from('lc_friendships').select('*').eq('user_key', USER_KEY),
          sb
            .from('lc_play_requests')
            .select('*')
            .eq('user_key', USER_KEY)
            .order('created_at', {ascending: false}),
          sb
            .from('lc_coaching_sessions')
            .select('*')
            .eq('user_key', USER_KEY)
            .order('created_at', {ascending: false}),
          sb.from('lc_shared_games').select('*').order('created_at', {ascending: false}),
          sb
            .from('lc_kudos_logs')
            .select('*')
            .eq('user_key', USER_KEY)
            .order('created_at', {ascending: false}),
        ]);

        if (cancelled) return;

        const players: PlayerProfile[] =
          playersRes.data && playersRes.data.length > 0
            ? playersRes.data.map((r) => ({
                id: r.id,
                name: r.name,
                age: Number(r.age),
                municipality: r.municipality,
                region: r.region as Exclude<CebuRegion, 'all'>,
                ntrp: Number(r.ntrp),
                playStyle: r.play_style,
                preferredHand: r.preferred_hand as PlayerProfile['preferredHand'],
                homeCourt: r.home_court,
                wins: Number(r.wins),
                losses: Number(r.losses),
                rankingPoints: Number(r.ranking_points),
                kudosCount: Number(r.kudos_count),
                topKudos: r.top_kudos as KudosBadge,
                bio: r.bio,
                courtDatePrompt: r.court_date_prompt,
                lookingFor: r.looking_for,
                avatarUrl: r.avatar_url ?? undefined,
                initials: r.initials,
                accentTone: r.accent_tone as 'green' | 'blue',
                likesYouBack: Boolean(r.likes_you_back),
              }))
            : INITIAL_PLAYERS;

        const coaches: CoachProfile[] =
          coachesRes.data && coachesRes.data.length > 0
            ? coachesRes.data.map((r) => ({
                id: r.id,
                name: r.name,
                municipality: r.municipality,
                region: r.region as Exclude<CebuRegion, 'all'>,
                certification: r.certification,
                yearsExperience: Number(r.years_experience),
                hourlyRatePhp: Number(r.hourly_rate_php),
                specialties: r.specialties ?? [],
                trainingCourts: r.training_courts ?? [],
                phone: r.phone,
                email: r.email,
                rating: Number(r.rating),
                studentsCoached: Number(r.students_coached),
                bio: r.bio,
                availability: r.availability,
                avatarUrl: r.avatar_url ?? undefined,
                initials: r.initials,
              }))
            : INITIAL_COACHES;

        const bookings: CourtBooking[] = (bookingsRes.data ?? []).map((r) => ({
          id: r.id,
          courtId: r.court_id,
          courtName: r.court_name,
          courtAddress: r.court_address,
          municipality: r.municipality,
          date: r.booking_date,
          timeSlot: r.time_slot,
          courtNumber: Number(r.court_number),
          format: r.format as CourtBooking['format'],
          invitedPlayerId: r.invited_player_id ?? undefined,
          invitedPlayerName: r.invited_player_name ?? undefined,
          totalPhp: Number(r.total_php),
          status: r.status as CourtBooking['status'],
          createdAt: r.created_at,
        }));

        const swipes = swipesRes.data ?? [];
        const swipedLeftIds = swipes
          .filter((s) => s.direction === 'left')
          .map((s) => String(s.player_id));
        const swipedRightIds = swipes
          .filter((s) => s.direction === 'right')
          .map((s) => String(s.player_id));
        const matchedIds = swipes
          .filter((s) => s.is_match)
          .map((s) => String(s.player_id));

        const friendIds = (friendsRes.data ?? []).map((f) => String(f.player_id));

        const playRequests: PlayRequest[] = (requestsRes.data ?? []).map((r) => ({
          id: r.id,
          playerId: r.player_id,
          playerName: r.player_name,
          playerMunicipality: r.player_municipality,
          direction: r.direction as PlayRequest['direction'],
          courtName: r.court_name,
          date: r.proposed_date,
          timeSlot: r.time_slot,
          message: r.message,
          status: r.status as PlayRequest['status'],
          createdAt: r.created_label,
        }));

        const coachingSessions: CoachingSession[] = (sessionsRes.data ?? []).map((r) => ({
          id: r.id,
          coachId: r.coach_id,
          coachName: r.coach_name,
          courtName: r.court_name,
          date: r.session_date,
          timeSlot: r.time_slot,
          focusArea: r.focus_area,
          ratePhp: Number(r.rate_php),
          status: r.status as CoachingSession['status'],
          createdAt: r.created_at,
        }));

        const sharedGames: SharedGame[] =
          gamesRes.data && gamesRes.data.length > 0
            ? gamesRes.data.map((r) => ({
                id: r.id,
                authorId: r.author_id,
                authorName: r.author_name,
                authorNtrp: Number(r.author_ntrp),
                courtName: r.court_name,
                municipality: r.municipality,
                gameType: r.game_type as SharedGame['gameType'],
                scoreOrTime: r.score_or_time,
                caption: r.caption,
                kudosCount: Number(r.kudos_count),
                joinedByMe: Boolean(r.joined_by_me),
                kudosGivenByMe: Boolean(r.kudos_given_by_me),
                createdAt: r.created_label,
              }))
            : INITIAL_SHARED_GAMES;

        const kudosLogs: KudosLog[] = (kudosRes.data ?? []).map((r) => ({
          id: r.id,
          playerId: r.player_id,
          badge: r.badge as KudosBadge,
          createdAt: r.created_at,
        }));

        setState((prev) => ({
          ...prev,
          players,
          coaches,
          bookings,
          swipedLeftIds,
          swipedRightIds,
          matchedIds,
          friendIds,
          playRequests,
          coachingSessions,
          sharedGames,
          kudosLogs,
        }));
      } catch {
        // Keep local fallback state if network fails
      }
    }

    void hydrateFromSupabase();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const createBooking = useCallback(
    (input: Omit<CourtBooking, 'id' | 'status' | 'createdAt'>): CourtBooking => {
      const newBooking: CourtBooking = {
        ...input,
        id: `bk-${Date.now()}`,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        bookings: [newBooking, ...prev.bookings],
      }));

      if (supabase) {
        void supabase.from('lc_bookings').insert({
          id: newBooking.id,
          user_key: USER_KEY,
          court_id: newBooking.courtId,
          court_name: newBooking.courtName,
          court_address: newBooking.courtAddress,
          municipality: newBooking.municipality,
          booking_date: newBooking.date,
          time_slot: newBooking.timeSlot,
          court_number: newBooking.courtNumber,
          format: newBooking.format,
          invited_player_id: newBooking.invitedPlayerId ?? null,
          invited_player_name: newBooking.invitedPlayerName ?? null,
          total_php: newBooking.totalPhp,
          status: newBooking.status,
        });
      }

      return newBooking;
    },
    []
  );

  const cancelBooking = useCallback((bookingId: string) => {
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId ? {...b, status: 'cancelled'} : b
      ),
    }));

    if (supabase) {
      void supabase
        .from('lc_bookings')
        .update({status: 'cancelled'})
        .eq('id', bookingId);
    }
  }, []);

  const swipePlayer = useCallback(
    (
      playerId: string,
      direction: 'left' | 'right'
    ): {isMatch: boolean; player?: PlayerProfile} => {
      const target = state.players.find((p) => p.id === playerId);
      const isMatch = direction === 'right' && Boolean(target?.likesYouBack);

      setState((prev) => {
        const swipedLeftIds =
          direction === 'left'
            ? Array.from(new Set([...prev.swipedLeftIds, playerId]))
            : prev.swipedLeftIds;
        const swipedRightIds =
          direction === 'right'
            ? Array.from(new Set([...prev.swipedRightIds, playerId]))
            : prev.swipedRightIds;
        const matchedIds = isMatch
          ? Array.from(new Set([...prev.matchedIds, playerId]))
          : prev.matchedIds;

        return {
          ...prev,
          swipedLeftIds,
          swipedRightIds,
          matchedIds,
        };
      });

      if (supabase) {
        void supabase.from('lc_swipes').upsert(
          {
            user_key: USER_KEY,
            player_id: playerId,
            direction,
            is_match: isMatch,
          },
          {onConflict: 'user_key,player_id'}
        );
      }

      return {isMatch, player: target};
    },
    [state.players]
  );

  const resetExploreDeck = useCallback(() => {
    setState((prev) => ({
      ...prev,
      swipedLeftIds: [],
      swipedRightIds: [],
    }));

    if (supabase) {
      void supabase
        .from('lc_swipes')
        .delete()
        .eq('user_key', USER_KEY)
        .eq('is_match', false);
    }
  }, []);

  const toggleFriend = useCallback((playerId: string) => {
    let added = false;
    setState((prev) => {
      if (prev.friendIds.includes(playerId)) {
        return prev;
      }
      added = true;
      return {
        ...prev,
        friendIds: [...prev.friendIds, playerId],
      };
    });

    if (added && supabase) {
      void supabase.from('lc_friendships').upsert(
        {user_key: USER_KEY, player_id: playerId},
        {onConflict: 'user_key,player_id'}
      );
    }
  }, []);

  const giveKudos = useCallback(
    (playerId: string, badge: KudosBadge) => {
      const target = state.players.find((p) => p.id === playerId);
      const nextKudosCount = (target?.kudosCount ?? 0) + 1;
      const nextPoints = (target?.rankingPoints ?? 1000) + 15;
      const logId = `kd-${Date.now()}`;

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
        kudosLogs: [
          {
            id: logId,
            playerId,
            badge,
            createdAt: new Date().toISOString(),
          },
          ...prev.kudosLogs,
        ],
      }));

      if (supabase) {
        void supabase
          .from('lc_players')
          .update({
            kudos_count: nextKudosCount,
            ranking_points: nextPoints,
            top_kudos: badge,
          })
          .eq('id', playerId);
        void supabase.from('lc_kudos_logs').insert({
          id: logId,
          user_key: USER_KEY,
          player_id: playerId,
          badge,
        });
      }
    },
    [state.players]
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

      if (supabase) {
        void supabase.from('lc_play_requests').insert({
          id: request.id,
          user_key: USER_KEY,
          player_id: request.playerId,
          player_name: request.playerName,
          player_municipality: request.playerMunicipality,
          direction: request.direction,
          court_name: request.courtName,
          proposed_date: request.date,
          time_slot: request.timeSlot,
          message: request.message,
          status: request.status,
          created_label: request.createdAt,
        });
      }
    },
    []
  );

  const respondToPlayRequest = useCallback(
    (requestId: string, status: 'accepted' | 'declined') => {
      setState((prev) => ({
        ...prev,
        playRequests: prev.playRequests.map((r) =>
          r.id === requestId ? {...r, status} : r
        ),
      }));

      if (supabase) {
        void supabase
          .from('lc_play_requests')
          .update({status})
          .eq('id', requestId);
      }
    },
    []
  );

  const bookCoachingSession = useCallback(
    (input: Omit<CoachingSession, 'id' | 'status' | 'createdAt'>) => {
      const session: CoachingSession = {
        ...input,
        id: `cs-${Date.now()}`,
        status: 'confirmed',
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        coachingSessions: [session, ...prev.coachingSessions],
      }));

      if (supabase) {
        void supabase.from('lc_coaching_sessions').insert({
          id: session.id,
          user_key: USER_KEY,
          coach_id: session.coachId,
          coach_name: session.coachName,
          court_name: session.courtName,
          session_date: session.date,
          time_slot: session.timeSlot,
          focus_area: session.focusArea,
          rate_php: session.ratePhp,
          status: session.status,
        });
      }

      return session;
    },
    []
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
        authorId: 'me',
        authorName: 'You (Cebu Player)',
        authorNtrp: 3.5,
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

      if (supabase) {
        void supabase.from('lc_shared_games').insert({
          id: newPost.id,
          author_id: newPost.authorId,
          author_name: newPost.authorName,
          author_ntrp: newPost.authorNtrp,
          court_name: newPost.courtName,
          municipality: newPost.municipality,
          game_type: newPost.gameType,
          score_or_time: newPost.scoreOrTime,
          caption: newPost.caption,
          kudos_count: newPost.kudosCount,
          joined_by_me: newPost.joinedByMe,
          kudos_given_by_me: newPost.kudosGivenByMe,
          created_label: newPost.createdAt,
        });
      }
    },
    []
  );

  const toggleJoinSharedGame = useCallback(
    (gameId: string) => {
      const existing = state.sharedGames.find((g) => g.id === gameId);
      const nextJoined = !existing?.joinedByMe;

      setState((prev) => ({
        ...prev,
        sharedGames: prev.sharedGames.map((g) =>
          g.id === gameId ? {...g, joinedByMe: !g.joinedByMe} : g
        ),
      }));

      if (supabase) {
        void supabase
          .from('lc_shared_games')
          .update({joined_by_me: nextJoined})
          .eq('id', gameId);
      }
    },
    [state.sharedGames]
  );

  const toggleKudosSharedGame = useCallback(
    (gameId: string) => {
      const existing = state.sharedGames.find((g) => g.id === gameId);
      const nextGiven = !existing?.kudosGivenByMe;
      const nextCount = nextGiven
        ? (existing?.kudosCount ?? 0) + 1
        : Math.max(0, (existing?.kudosCount ?? 1) - 1);

      setState((prev) => ({
        ...prev,
        sharedGames: prev.sharedGames.map((g) => {
          if (g.id !== gameId) return g;
          return {
            ...g,
            kudosGivenByMe: nextGiven,
            kudosCount: nextCount,
          };
        }),
      }));

      if (supabase) {
        void supabase
          .from('lc_shared_games')
          .update({kudos_given_by_me: nextGiven, kudos_count: nextCount})
          .eq('id', gameId);
      }
    },
    [state.sharedGames]
  );

  return {
    ...state,
    createBooking,
    cancelBooking,
    swipePlayer,
    resetExploreDeck,
    toggleFriend,
    giveKudos,
    sendPlayRequest,
    respondToPlayRequest,
    bookCoachingSession,
    shareGame,
    toggleJoinSharedGame,
    toggleKudosSharedGame,
  };
}
