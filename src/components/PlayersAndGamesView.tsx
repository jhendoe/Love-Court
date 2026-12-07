import {
  Award,
  Check,
  Heart,
  Loader2,
  MapPin,
  Search,
  Send,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {FormEvent, useMemo, useState} from 'react';
import {CEBU_REGION_LABELS, TIME_SLOTS} from '../data/cebuCommunityData';
import {
  AuthAccount,
  CebuRegion,
  KudosBadge,
  PlayerProfile,
  SharedGame,
} from '../types/lovecourt';
import {AvatarMedia} from './AvatarMedia';

interface PlayersAndGamesViewProps {
  currentUser: AuthAccount | null;
  players: PlayerProfile[];
  friendIds: string[];
  sharedGames: SharedGame[];
  onToggleFriend: (playerId: string) => Promise<{ok: boolean; error?: string}>;
  onGiveKudos: (playerId: string, badge: KudosBadge) => Promise<{ok: boolean; error?: string}>;
  onSendPlayRequest: (input: {
    playerId: string;
    playerName: string;
    playerMunicipality: string;
    courtName: string;
    date: string;
    timeSlot: string;
    message: string;
  }) => Promise<{ok: boolean; error?: string}>;
  onShareGame: (input: {
    courtName: string;
    municipality: string;
    gameType: 'Completed Match' | 'Open Rally Invite';
    scoreOrTime: string;
    caption: string;
  }) => Promise<{ok: boolean; error?: string}>;
  onToggleJoinSharedGame: (gameId: string) => Promise<{ok: boolean; error?: string}>;
  onToggleKudosSharedGame: (gameId: string) => Promise<{ok: boolean; error?: string}>;
  onRequireLogin: (reason?: string) => void;
}

const KUDOS_OPTIONS: KudosBadge[] = [
  'Great Sportsmanship',
  'Killer Serve',
  'Friendly Rally',
  'Clutch Partner',
];

export function PlayersAndGamesView({
  currentUser,
  players,
  friendIds,
  sharedGames,
  onToggleFriend,
  onGiveKudos,
  onSendPlayRequest,
  onShareGame,
  onToggleJoinSharedGame,
  onToggleKudosSharedGame,
  onRequireLogin,
}: PlayersAndGamesViewProps) {
  const [activeTab, setActiveTab] = useState<'players' | 'rankings' | 'games'>('players');
  const [regionFilter, setRegionFilter] = useState<CebuRegion>('all');
  const [search, setSearch] = useState('');
  const [actionNotice, setActionNotice] = useState<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);

  const [selectedPlayer, setSelectedPlayer] = useState<PlayerProfile | null>(null);
  const [kudosFeedback, setKudosFeedback] = useState<string | null>(null);
  const [kudosError, setKudosError] = useState<string | null>(null);
  const [playCourt, setPlayCourt] = useState('');
  const [playDate, setPlayDate] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [playTime, setPlayTime] = useState(TIME_SLOTS[5]);
  const [playMessage, setPlayMessage] = useState('');
  const [playRequestSent, setPlayRequestSent] = useState(false);
  const [playRequestError, setPlayRequestError] = useState<string | null>(null);
  const [isSendingPlayRequest, setIsSendingPlayRequest] = useState(false);
  const [busyPlayerId, setBusyPlayerId] = useState<string | null>(null);

  // Share game form state
  const [gameCourt, setGameCourt] = useState('Cebu City Hardcourt');
  const [gameMunicipality, setGameMunicipality] = useState('Cebu City');
  const [gameType, setGameType] = useState<'Completed Match' | 'Open Rally Invite'>('Completed Match');
  const [gameScoreOrTime, setGameScoreOrTime] = useState('');
  const [gameCaption, setGameCaption] = useState('');
  const [gameFormError, setGameFormError] = useState<string | null>(null);
  const [isPublishingGame, setIsPublishingGame] = useState(false);
  const [busyGameId, setBusyGameId] = useState<string | null>(null);

  const rankedPlayers = useMemo(() => {
    return [...players].sort((a, b) => b.rankingPoints - a.rankingPoints);
  }, [players]);

  const filteredPlayers = useMemo(() => {
    return rankedPlayers.filter((p) => {
      if (regionFilter !== 'all' && p.region !== regionFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.municipality.toLowerCase().includes(q) ||
          p.playStyle.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rankedPlayers, regionFilter, search]);

  const liveSelectedPlayer = useMemo(() => {
    if (!selectedPlayer) return null;
    return players.find((p) => p.id === selectedPlayer.id) ?? selectedPlayer;
  }, [players, selectedPlayer]);

  const handleOpenProfile = (player: PlayerProfile) => {
    setSelectedPlayer(player);
    setPlayCourt(player.homeCourt);
    setPlayMessage(`Hey ${player.name.split(' ')[0]}, up for a rally in ${player.municipality}?`);
    setKudosFeedback(null);
    setKudosError(null);
    setPlayRequestSent(false);
    setPlayRequestError(null);
  };

  const handleFriendClick = async (player: PlayerProfile) => {
    setActionNotice(null);
    if (!currentUser) {
      onRequireLogin(`Log in to add ${player.name} as a friend on Love Court.`);
      return;
    }
    setBusyPlayerId(player.id);
    const res = await onToggleFriend(player.id);
    setBusyPlayerId(null);
    if (!res.ok) {
      setActionNotice({type: 'error', message: res.error || 'Could not add friend.'});
    } else {
      setActionNotice({type: 'success', message: `${player.name} added to your Cebu friends.`});
    }
  };

  const handleAwardKudos = async (badge: KudosBadge) => {
    if (!liveSelectedPlayer) return;
    setKudosError(null);
    setKudosFeedback(null);
    if (!currentUser) {
      onRequireLogin(`Log in to send kudos badges to ${liveSelectedPlayer.name}.`);
      return;
    }
    const res = await onGiveKudos(liveSelectedPlayer.id, badge);
    if (!res.ok) {
      setKudosError(res.error || 'Could not send kudos.');
      return;
    }
    setKudosFeedback(`Sent "${badge}" kudos to ${liveSelectedPlayer.name} (+15 pts)`);
  };

  const handleSubmitPlayRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!liveSelectedPlayer) return;
    setPlayRequestError(null);
    if (!currentUser) {
      onRequireLogin(`Log in to send a play request to ${liveSelectedPlayer.name}.`);
      return;
    }
    if (!playCourt.trim() || !playDate.trim() || !playMessage.trim()) {
      setPlayRequestError('Please fill in the court name, date, and invite message.');
      return;
    }
    setIsSendingPlayRequest(true);
    const res = await onSendPlayRequest({
      playerId: liveSelectedPlayer.id,
      playerName: liveSelectedPlayer.name,
      playerMunicipality: liveSelectedPlayer.municipality,
      courtName: playCourt.trim() || liveSelectedPlayer.homeCourt,
      date: playDate,
      timeSlot: playTime,
      message: playMessage.trim(),
    });
    setIsSendingPlayRequest(false);
    if (!res.ok) {
      setPlayRequestError(res.error || 'Could not send play request.');
      return;
    }
    setPlayRequestSent(true);
  };

  const handlePublishGame = async (e: FormEvent) => {
    e.preventDefault();
    setGameFormError(null);
    if (!currentUser) {
      onRequireLogin('Log in to post a match score or open rally invite to the Cebu feed.');
      return;
    }
    if (
      !gameCourt.trim() ||
      !gameMunicipality.trim() ||
      !gameCaption.trim() ||
      !gameScoreOrTime.trim()
    ) {
      setGameFormError('Please fill in court name, municipality, score/time, and match notes.');
      return;
    }
    setIsPublishingGame(true);
    const res = await onShareGame({
      courtName: gameCourt.trim(),
      municipality: gameMunicipality.trim(),
      gameType,
      scoreOrTime: gameScoreOrTime.trim(),
      caption: gameCaption.trim(),
    });
    setIsPublishingGame(false);
    if (!res.ok) {
      setGameFormError(res.error || 'Could not publish game update.');
      return;
    }
    setGameScoreOrTime('');
    setGameCaption('');
    setActionNotice({type: 'success', message: 'Published to the Cebu shared games feed.'});
  };

  const handleGameKudos = async (gameId: string) => {
    setActionNotice(null);
    if (!currentUser) {
      onRequireLogin('Log in to give kudos on shared Cebu rallies.');
      return;
    }
    setBusyGameId(gameId);
    const res = await onToggleKudosSharedGame(gameId);
    setBusyGameId(null);
    if (!res.ok) {
      setActionNotice({type: 'error', message: res.error || 'Could not update kudos.'});
    }
  };

  const handleGameJoin = async (gameId: string) => {
    setActionNotice(null);
    if (!currentUser) {
      onRequireLogin('Log in to join open Cebu rallies.');
      return;
    }
    setBusyGameId(gameId);
    const res = await onToggleJoinSharedGame(gameId);
    setBusyGameId(null);
    if (!res.ok) {
      setActionNotice({type: 'error', message: res.error || 'Could not update rally status.'});
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1B5E3F] mb-1">
            Cebu Community · Stats, Rankings, Kudos &amp; Shared Games
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#14261C] tracking-tight">
            Players, Rankings &amp; Shared Rallies
          </h1>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="inline-flex items-center gap-1 p-1 bg-[#F3EFE4] border border-[#E2DDD0] rounded-lg self-start">
          <button
            type="button"
            onClick={() => setActiveTab('players')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'players'
                ? 'bg-[#FFFFFF] text-[#14261C] shadow-sm'
                : 'text-[#4A5D52] hover:text-[#14261C]'
            }`}
          >
            Explore Players
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('rankings')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'rankings'
                ? 'bg-[#FFFFFF] text-[#14261C] shadow-sm'
                : 'text-[#4A5D52] hover:text-[#14261C]'
            }`}
          >
            Cebu Rankings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('games')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'games'
                ? 'bg-[#FFFFFF] text-[#14261C] shadow-sm'
                : 'text-[#4A5D52] hover:text-[#14261C]'
            }`}
          >
            Share Games ({sharedGames.length})
          </button>
        </div>
      </div>

      {actionNotice && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-semibold border ${
            actionNotice.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-[#1B5E3F]/10 border-[#1B5E3F]/30 text-[#14261C]'
          }`}
        >
          {actionNotice.message}
        </div>
      )}

      {/* Filters for Players & Rankings */}
      {activeTab !== 'games' && (
        <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-4 flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(CEBU_REGION_LABELS) as CebuRegion[]).map((region) => (
              <button
                key={region}
                type="button"
                onClick={() => setRegionFilter(region)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  regionFilter === region
                    ? 'bg-[#1D5B8C] text-[#FAF7F0]'
                    : 'bg-[#FAF7F0] text-[#4A5D52] hover:text-[#14261C] border border-[#E2DDD0]'
                }`}
              >
                {CEBU_REGION_LABELS[region]}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-[#4A5D52] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search player or municipality..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg text-[#14261C] placeholder:text-[#4A5D52]/70 focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
            />
          </div>
        </div>
      )}

      {/* TAB 1: Explore Players Grid */}
      {activeTab === 'players' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPlayers.map((player) => {
            const rank = rankedPlayers.findIndex((p) => p.id === player.id) + 1;
            const isFriend = friendIds.includes(player.id);
            const winPct = Math.round((player.wins / Math.max(1, player.wins + player.losses)) * 100);

            return (
              <article
                key={player.id}
                className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarMedia
                        src={player.avatarUrl}
                        alt={player.name}
                        initials={player.initials}
                        tone={player.accentTone}
                        className="w-14 h-14 rounded-xl shrink-0"
                      />
                      <div className="min-w-0">
                        <h2 className="font-display text-lg font-bold text-[#14261C] truncate">
                          {player.name}
                        </h2>
                        <p className="text-xs text-[#4A5D52] truncate flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#1D5B8C] shrink-0" />
                          <span>{player.municipality}</span>
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#1B5E3F] tabular-nums shrink-0">
                      #{rank} Cebu
                    </span>
                  </div>

                  <p className="text-xs text-[#4A5D52] leading-relaxed line-clamp-2">
                    {player.bio}
                  </p>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E2DDD0] text-center tabular-nums">
                    <div>
                      <p className="text-[11px] text-[#4A5D52]">NTRP</p>
                      <p className="font-mono text-sm font-semibold text-[#14261C]">
                        {player.ntrp.toFixed(1)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#4A5D52]">Record</p>
                      <p className="font-mono text-sm font-semibold text-[#14261C]">
                        {player.wins}W-{player.losses}L ({winPct}%)
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#4A5D52]">Kudos</p>
                      <p className="font-mono text-sm font-semibold text-[#1D5B8C]">
                        {player.kudosCount}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[#E2DDD0]">
                  <button
                    type="button"
                    disabled={busyPlayerId === player.id}
                    onClick={() => void handleFriendClick(player)}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                      isFriend
                        ? 'bg-[#1B5E3F]/10 text-[#1B5E3F]'
                        : 'border border-[#E2DDD0] bg-[#FAF7F0] text-[#14261C] hover:bg-[#F3EFE4]'
                    }`}
                  >
                    {busyPlayerId === player.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isFriend ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        Friends
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3.5 h-3.5" />
                        Add Friend
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenProfile(player)}
                    className="flex-1 py-2 px-3 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Stats &amp; Invite
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* TAB 2: Cebu Rankings Leaderboard */}
      {activeTab === 'rankings' && (
        <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2DDD0] bg-[#FAF7F0] text-xs font-semibold text-[#4A5D52]">
                  <th className="py-3.5 px-4">Rank</th>
                  <th className="py-3.5 px-4">Player</th>
                  <th className="py-3.5 px-4">Municipality</th>
                  <th className="py-3.5 px-4 text-right">NTRP</th>
                  <th className="py-3.5 px-4 text-right">W – L</th>
                  <th className="py-3.5 px-4 text-right">Points</th>
                  <th className="py-3.5 px-4 text-right">Kudos</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2DDD0] text-sm">
                {filteredPlayers.map((player) => {
                  const rank = rankedPlayers.findIndex((p) => p.id === player.id) + 1;
                  return (
                    <tr key={player.id} className="hover:bg-[#FAF7F0]/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#1B5E3F] tabular-nums">
                        #{rank}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <AvatarMedia
                            src={player.avatarUrl}
                            alt={player.name}
                            initials={player.initials}
                            tone={player.accentTone}
                            className="w-9 h-9 rounded-lg shrink-0"
                            textSizeClass="text-xs"
                          />
                          <div>
                            <p className="font-semibold text-[#14261C]">{player.name}</p>
                            <p className="text-xs text-[#4A5D52]">{player.playStyle}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[#4A5D52]">{player.municipality}</td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {player.ntrp.toFixed(1)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                        {player.wins}-{player.losses}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#14261C] tabular-nums">
                        {player.rankingPoints}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-[#1D5B8C] tabular-nums">
                        {player.kudosCount}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenProfile(player)}
                          className="px-3 py-1.5 rounded-lg border border-[#E2DDD0] hover:border-[#1B5E3F] text-xs font-semibold text-[#14261C] cursor-pointer whitespace-nowrap"
                        >
                          Profile &amp; Kudos
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Share Games Feed */}
      {activeTab === 'games' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handlePublishGame}
            className="lg:col-span-5 bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 space-y-4"
          >
            <div>
              <h2 className="font-display text-xl font-bold text-[#14261C]">
                Share Your Game or Rally Invite
              </h2>
              <p className="text-xs text-[#4A5D52] mt-1">
                Post a final set score or invite Cebu players to join an open court slot.
              </p>
            </div>

            {gameFormError && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                {gameFormError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setGameType('Completed Match')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                  gameType === 'Completed Match'
                    ? 'bg-[#1B5E3F] text-[#FAF7F0] border-[#1B5E3F]'
                    : 'bg-[#FAF7F0] text-[#4A5D52] border-[#E2DDD0]'
                }`}
              >
                Completed Match
              </button>
              <button
                type="button"
                onClick={() => setGameType('Open Rally Invite')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                  gameType === 'Open Rally Invite'
                    ? 'bg-[#1D5B8C] text-[#FAF7F0] border-[#1D5B8C]'
                    : 'bg-[#FAF7F0] text-[#4A5D52] border-[#E2DDD0]'
                }`}
              >
                Open Rally Invite
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#14261C]">Court Name</span>
                <input
                  type="text"
                  required
                  value={gameCourt}
                  onChange={(e) => setGameCourt(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#14261C]">Municipality</span>
                <input
                  type="text"
                  required
                  value={gameMunicipality}
                  onChange={(e) => setGameMunicipality(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#14261C]">
                {gameType === 'Completed Match' ? 'Final Score' : 'Scheduled Day & Time'}
              </span>
              <input
                type="text"
                required
                value={gameScoreOrTime}
                onChange={(e) => setGameScoreOrTime(e.target.value)}
                placeholder={
                  gameType === 'Completed Match' ? 'e.g. 6-4, 4-6, 10-8' : 'e.g. Sun · 07:00 - 09:00'
                }
                className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#14261C]">Match Notes</span>
              <textarea
                rows={3}
                required
                value={gameCaption}
                onChange={(e) => setGameCaption(e.target.value)}
                placeholder="Share highlights, surface conditions, or open spots..."
                className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
              />
            </label>

            <button
              type="submit"
              disabled={isPublishingGame}
              className="w-full py-2.5 px-4 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-sm font-semibold transition-colors cursor-pointer inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {isPublishingGame && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{isPublishingGame ? 'Publishing...' : 'Publish to Cebu Feed'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            {sharedGames.map((game) => (
              <article
                key={game.id}
                className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-[#1D5B8C]">
                      {game.gameType} · {game.municipality} · {game.createdAt}
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#14261C]">
                      {game.authorName}{' '}
                      <span className="font-mono text-xs font-medium text-[#4A5D52] tabular-nums">
                        (NTRP {game.authorNtrp.toFixed(1)})
                      </span>
                    </h3>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#1B5E3F] tabular-nums">
                    {game.scoreOrTime}
                  </span>
                </div>

                <p className="text-xs text-[#4A5D52] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#1B5E3F]" />
                  <span>{game.courtName}</span>
                </p>

                <p className="text-sm text-[#14261C] leading-relaxed">{game.caption}</p>

                <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E2DDD0]">
                  <button
                    type="button"
                    disabled={busyGameId === game.id}
                    onClick={() => void handleGameKudos(game.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer tabular-nums disabled:opacity-60 ${
                      game.kudosGivenByMe
                        ? 'bg-[#1D5B8C] text-[#FAF7F0]'
                        : 'bg-[#FAF7F0] border border-[#E2DDD0] text-[#14261C] hover:bg-[#F3EFE4]'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>Kudos ({game.kudosCount})</span>
                  </button>

                  {game.gameType === 'Open Rally Invite' && (
                    <button
                      type="button"
                      disabled={busyGameId === game.id}
                      onClick={() => void handleGameJoin(game.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                        game.joinedByMe
                          ? 'bg-[#1B5E3F]/10 text-[#1B5E3F]'
                          : 'bg-[#1B5E3F] text-[#FAF7F0] hover:bg-[#144830]'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>{game.joinedByMe ? 'Joined Rally' : 'Join Open Game'}</span>
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* Player Profile Modal (Stats, Rankings, Kudos, Friend, Play Request) */}
      {liveSelectedPlayer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="player-modal-title"
          className="fixed inset-0 z-50 bg-[#14261C]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[#FAF7F0] border border-[#E2DDD0] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 z-10 bg-[#FAF7F0] border-b border-[#E2DDD0] px-6 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <AvatarMedia
                  src={liveSelectedPlayer.avatarUrl}
                  alt={liveSelectedPlayer.name}
                  initials={liveSelectedPlayer.initials}
                  tone={liveSelectedPlayer.accentTone}
                  className="w-12 h-12 rounded-xl"
                />
                <div>
                  <h3
                    id="player-modal-title"
                    className="font-display text-xl font-bold text-[#14261C]"
                  >
                    {liveSelectedPlayer.name}
                  </h3>
                  <p className="text-xs text-[#4A5D52]">
                    {liveSelectedPlayer.municipality} · {liveSelectedPlayer.preferredHand} ·{' '}
                    {liveSelectedPlayer.playStyle}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close player profile"
                onClick={() => setSelectedPlayer(null)}
                className="w-10 h-10 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Stats Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-4 text-center tabular-nums">
                <div>
                  <p className="text-xs text-[#4A5D52]">Cebu Rank</p>
                  <p className="font-mono text-lg font-bold text-[#1B5E3F]">
                    #{rankedPlayers.findIndex((p) => p.id === liveSelectedPlayer.id) + 1}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#4A5D52]">NTRP Level</p>
                  <p className="font-mono text-lg font-bold text-[#14261C]">
                    {liveSelectedPlayer.ntrp.toFixed(1)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#4A5D52]">Win / Loss</p>
                  <p className="font-mono text-lg font-bold text-[#14261C]">
                    {liveSelectedPlayer.wins}W–{liveSelectedPlayer.losses}L
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[#4A5D52]">Total Kudos</p>
                  <p className="font-mono text-lg font-bold text-[#1D5B8C]">
                    {liveSelectedPlayer.kudosCount}
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#14261C] leading-relaxed">{liveSelectedPlayer.bio}</p>

              {/* Give Kudos */}
              <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#14261C] flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[#1D5B8C]" />
                    Give Kudos (+15 Ranking Points)
                  </h4>
                  <button
                    type="button"
                    onClick={() => void handleFriendClick(liveSelectedPlayer)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E3F] cursor-pointer"
                  >
                    {friendIds.includes(liveSelectedPlayer.id) ? (
                      <>
                        <UserCheck className="w-4 h-4" />
                        Friends on Love Court
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        Add Friend
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {KUDOS_OPTIONS.map((badge) => (
                    <button
                      key={badge}
                      type="button"
                      onClick={() => void handleAwardKudos(badge)}
                      className="py-2 px-3 rounded-lg bg-[#FAF7F0] hover:bg-[#1D5B8C] hover:text-[#FAF7F0] border border-[#E2DDD0] text-xs font-semibold text-[#14261C] transition-colors cursor-pointer text-left"
                    >
                      + {badge}
                    </button>
                  ))}
                </div>

                {kudosError && <p className="text-xs font-semibold text-red-700">{kudosError}</p>}

                {kudosFeedback && (
                  <p className="text-xs font-semibold text-[#1B5E3F] flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5" />
                    {kudosFeedback}
                  </p>
                )}
              </div>

              {/* Request to Play Form */}
              {playRequestSent ? (
                <div className="bg-[#1B5E3F]/10 border border-[#1B5E3F]/30 rounded-xl p-5 text-center space-y-2">
                  <Check className="w-8 h-8 text-[#1B5E3F] mx-auto" />
                  <p className="text-sm font-bold text-[#14261C]">
                    Play Request Sent to {liveSelectedPlayer.name}
                  </p>
                  <p className="text-xs text-[#4A5D52]">
                    Track your outgoing rally invite anytime in My Hub.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmitPlayRequest}
                  className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-4 space-y-3"
                >
                  <h4 className="text-sm font-bold text-[#14261C]">
                    Request to Play with {liveSelectedPlayer.name.split(' ')[0]}
                  </h4>
                  {playRequestError && (
                    <p className="text-xs font-semibold text-red-700">{playRequestError}</p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={playCourt}
                      onChange={(e) => setPlayCourt(e.target.value)}
                      placeholder="Cebu court name"
                      className="sm:col-span-1 px-3 py-2 text-xs bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                    />
                    <input
                      type="date"
                      required
                      value={playDate}
                      onChange={(e) => setPlayDate(e.target.value)}
                      className="px-3 py-2 text-xs bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                    />
                    <select
                      value={playTime}
                      onChange={(e) => setPlayTime(e.target.value)}
                      className="px-3 py-2 text-xs bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                    >
                      {TIME_SLOTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={playMessage}
                    onChange={(e) => setPlayMessage(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={isSendingPlayRequest}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {isSendingPlayRequest ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>{isSendingPlayRequest ? 'Sending...' : 'Send Play Request'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
