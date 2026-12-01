import {
  Award,
  Check,
  Heart,
  MapPin,
  MessageSquare,
  RotateCcw,
  Send,
  Trophy,
  X,
} from 'lucide-react';
import {motion, PanInfo, useMotionValue, useTransform} from 'motion/react';
import {useMemo, useState} from 'react';
import {CEBU_REGION_LABELS} from '../data/cebuCommunityData';
import {AuthAccount, CebuRegion, PlayerProfile} from '../types/lovecourt';
import {AvatarMedia} from './AvatarMedia';

interface LoveExploreViewProps {
  currentUser: AuthAccount | null;
  players: PlayerProfile[];
  swipedLeftIds: string[];
  swipedRightIds: string[];
  matchedIds: string[];
  onSwipe: (
    playerId: string,
    direction: 'left' | 'right'
  ) => {isMatch: boolean; player?: PlayerProfile};
  onResetDeck: () => void;
  onSendPlayRequest: (input: {
    playerId: string;
    playerName: string;
    playerMunicipality: string;
    courtName: string;
    date: string;
    timeSlot: string;
    message: string;
  }) => void;
  onMessageMatch: (player: PlayerProfile) => void;
  onBookCourtWithMatch: () => void;
}

interface SwipeCardProps {
  player: PlayerProfile;
  onDecision: (direction: 'left' | 'right') => void;
}

function SwipeDeckCard({player, onDecision}: SwipeCardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 220], [-10, 10]);
  const likeOpacity = useTransform(x, [40, 140], [0, 1]);
  const passOpacity = useTransform(x, [-140, -40], [1, 0]);

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x > 110) {
      onDecision('right');
    } else if (info.offset.x < -110) {
      onDecision('left');
    }
  };

  const winRate =
    player.wins + player.losses > 0
      ? Math.round((player.wins / (player.wins + player.losses)) * 100)
      : 0;

  return (
    <motion.div
      style={{x, rotate}}
      drag="x"
      dragConstraints={{left: 0, right: 0}}
      dragElastic={0.85}
      onDragEnd={handleDragEnd}
      whileDrag={{cursor: 'grabbing'}}
      className="relative bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl overflow-hidden shadow-sm cursor-grab select-none"
    >
      {/* Swipe Direction Stamps */}
      <motion.div
        style={{opacity: likeOpacity}}
        className="pointer-events-none absolute top-5 left-5 z-20 px-3 py-1 rounded-lg border-2 border-[#1B5E3F] bg-[#FAF7F0]/95 text-[#1B5E3F] font-display font-bold text-lg tracking-tight"
      >
        MATCH &amp; RALLY
      </motion.div>
      <motion.div
        style={{opacity: passOpacity}}
        className="pointer-events-none absolute top-5 right-5 z-20 px-3 py-1 rounded-lg border-2 border-[#4A5D52] bg-[#FAF7F0]/95 text-[#4A5D52] font-display font-bold text-lg tracking-tight"
      >
        PASS
      </motion.div>

      {/* Portrait */}
      <div className="relative h-80 sm:h-96 w-full bg-[#F3EFE4]">
        <AvatarMedia
          src={player.avatarUrl}
          alt={`${player.name} tennis portrait`}
          initials={player.initials}
          tone={player.accentTone}
          className="w-full h-full rounded-none"
          textSizeClass="text-5xl"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#14261C]/90 via-[#14261C]/45 to-transparent p-6 text-[#FAF7F0]">
          <p className="text-xs font-medium text-[#FAF7F0]/85 flex items-center gap-1.5 mb-1">
            <MapPin className="w-3.5 h-3.5" />
            <span>{player.municipality}</span>
            <span aria-hidden="true">·</span>
            <span>{player.homeCourt}</span>
          </p>
          <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {player.name}, <span className="font-mono font-semibold tabular-nums">{player.age}</span>
          </h3>
          <p className="text-xs sm:text-sm text-[#FAF7F0]/90 mt-1 tabular-nums">
            NTRP {player.ntrp.toFixed(1)} · {player.playStyle} · {player.wins}W–{player.losses}L ({winRate}%)
          </p>
        </div>
      </div>

      {/* Bio & Court Date Prompt */}
      <div className="p-6 space-y-4">
        <p className="text-sm text-[#14261C] leading-relaxed">{player.bio}</p>

        <div className="bg-[#FAF7F0] border border-[#E2DDD0] rounded-xl p-4 space-y-1">
          <p className="text-xs font-semibold text-[#1D5B8C]">Ideal first court date</p>
          <p className="text-sm text-[#14261C] leading-relaxed">{player.courtDatePrompt}</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2DDD0] text-xs text-[#4A5D52] tabular-nums">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#14261C]">
            <Trophy className="w-3.5 h-3.5 text-[#1B5E3F]" />
            {player.rankingPoints} pts
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-[#1D5B8C]">
            <Award className="w-3.5 h-3.5" />
            {player.kudosCount} kudos · {player.topKudos}
          </span>
          <span>{player.lookingFor}</span>
        </div>
      </div>
    </motion.div>
  );
}

export function LoveExploreView({
  currentUser,
  players,
  swipedLeftIds,
  swipedRightIds,
  matchedIds,
  onSwipe,
  onResetDeck,
  onSendPlayRequest,
  onMessageMatch,
  onBookCourtWithMatch,
}: LoveExploreViewProps) {
  const [regionFilter, setRegionFilter] = useState<CebuRegion>('all');
  const [recentMatch, setRecentMatch] = useState<PlayerProfile | null>(null);
  const [inviteSentForMatch, setInviteSentForMatch] = useState(false);

  const deckPlayers = useMemo(() => {
    const seen = new Set([...swipedLeftIds, ...swipedRightIds]);
    return players.filter((p) => {
      if (currentUser && p.accountId === currentUser.id) return false;
      if (seen.has(p.id)) return false;
      if (regionFilter !== 'all' && p.region !== regionFilter) return false;
      return true;
    });
  }, [players, swipedLeftIds, swipedRightIds, regionFilter, currentUser]);

  const matchedPlayers = useMemo(
    () => players.filter((p) => matchedIds.includes(p.id)),
    [players, matchedIds]
  );

  const currentCard = deckPlayers[0];

  const handleDecision = (direction: 'left' | 'right') => {
    if (!currentCard) return;
    const result = onSwipe(currentCard.id, direction);
    if (result.isMatch && result.player) {
      setInviteSentForMatch(false);
      setRecentMatch(result.player);
    }
  };

  const handleQuickInviteMatch = (player: PlayerProfile) => {
    onSendPlayRequest({
      playerId: player.id,
      playerName: player.name,
      playerMunicipality: player.municipality,
      courtName: player.homeCourt,
      date: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
      timeSlot: '17:00 - 18:00',
      message: `Hey ${player.name.split(' ')[0]}! We matched on Love Explore—want to rally at ${player.homeCourt}?`,
    });
    setInviteSentForMatch(true);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-[#1D5B8C] mb-1">
            Love Explore · {currentUser?.role === 'coach' ? 'Coach & Player Matchmaking' : 'Swipe Right to Rally & Connect'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#14261C] tracking-tight">
            Meet Cebu tennis players near your court
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(CEBU_REGION_LABELS) as CebuRegion[]).map((region) => (
            <button
              key={region}
              type="button"
              onClick={() => setRegionFilter(region)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                regionFilter === region
                  ? 'bg-[#1B5E3F] text-[#FAF7F0]'
                  : 'bg-[#FFFFFF] text-[#4A5D52] hover:text-[#14261C] border border-[#E2DDD0]'
              }`}
            >
              {CEBU_REGION_LABELS[region]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Swipe Deck Column */}
        <div className="lg:col-span-7 max-w-xl w-full mx-auto lg:mx-0">
          {currentCard ? (
            <div className="space-y-5">
              <SwipeDeckCard
                key={currentCard.id}
                player={currentCard}
                onDecision={handleDecision}
              />

              {/* Bumble-style Left/Right Controls */}
              <div className="flex items-center justify-center gap-5 pt-1">
                <button
                  type="button"
                  aria-label="Swipe left to pass"
                  onClick={() => handleDecision('left')}
                  className="w-16 h-16 rounded-full bg-[#FFFFFF] border border-[#E2DDD0] hover:border-[#4A5D52] text-[#4A5D52] hover:text-[#14261C] flex items-center justify-center shadow-sm transition-transform active:scale-95 cursor-pointer"
                >
                  <X className="w-7 h-7" />
                </button>

                <button
                  type="button"
                  onClick={() => handleDecision('right')}
                  className="px-6 h-14 rounded-full bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] font-semibold text-sm inline-flex items-center gap-2 shadow-sm transition-transform active:scale-95 cursor-pointer"
                >
                  <Heart className="w-5 h-5 fill-current" />
                  <span>Like &amp; Rally</span>
                </button>
              </div>

              <p className="text-center text-xs text-[#4A5D52] tabular-nums">
                Drag card left or right, or use the buttons · {deckPlayers.length} players remaining
              </p>
            </div>
          ) : (
            <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-10 text-center space-y-4">
              <Heart className="w-10 h-10 text-[#1D5B8C] mx-auto" />
              <h2 className="font-display text-2xl font-bold text-[#14261C]">
                You have explored all profiles in this filter
              </h2>
              <p className="text-sm text-[#4A5D52] max-w-md mx-auto">
                Switch Cebu regions above or reset the Love Explore deck to review players again.
              </p>
              <button
                type="button"
                onClick={onResetDeck}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-sm font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset Love Explore Deck
              </button>
            </div>
          )}
        </div>

        {/* Matches & Messaging Sidebar */}
        <aside className="lg:col-span-5 bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#E2DDD0] pb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#14261C]">
                Your Love Court Matches
              </h2>
              <p className="text-xs text-[#4A5D52] mt-0.5">
                Message mutual matches directly or invite them to play
              </p>
            </div>
            <span className="font-mono text-sm font-semibold text-[#1D5B8C] tabular-nums">
              {matchedPlayers.length}
            </span>
          </div>

          {matchedPlayers.length === 0 ? (
            <p className="text-sm text-[#4A5D52] py-6 text-center">
              Swipe right on players in Cebu to spark your first match and unlock messaging.
            </p>
          ) : (
            <div className="space-y-3">
              {matchedPlayers.map((match) => (
                <div
                  key={match.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarMedia
                      src={match.avatarUrl}
                      alt={match.name}
                      initials={match.initials}
                      tone={match.accentTone}
                      className="w-12 h-12 rounded-xl shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#14261C] truncate">
                        {match.name}
                      </p>
                      <p className="text-xs text-[#4A5D52] truncate tabular-nums">
                        {match.municipality} · NTRP {match.ntrp.toFixed(1)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onMessageMatch(match)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Message
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickInviteMatch(match)}
                      className="px-3 py-1.5 rounded-lg bg-[#1D5B8C] hover:bg-[#16466D] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
                    >
                      Invite
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 border-t border-[#E2DDD0] flex items-center justify-between gap-3">
            <p className="text-xs text-[#4A5D52]">
              Ready to reserve a hardcourt for a matched rally?
            </p>
            <button
              type="button"
              onClick={onBookCourtWithMatch}
              className="px-3.5 py-2 rounded-lg border border-[#1B5E3F] text-[#1B5E3F] hover:bg-[#1B5E3F]/5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Find a Court
            </button>
          </div>
        </aside>
      </div>

      {/* Mutual Match Celebration Modal */}
      {recentMatch && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="match-modal-title"
          className="fixed inset-0 z-50 bg-[#14261C]/65 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-[#FAF7F0] border border-[#E2DDD0] rounded-2xl max-w-md w-full p-6 text-center space-y-5 shadow-xl">
            <p className="text-xs font-semibold text-[#1B5E3F]">Mutual Right Swipe</p>
            <h3
              id="match-modal-title"
              className="font-display text-3xl font-bold text-[#14261C]"
            >
              It&apos;s a Court Match
            </h3>
            <div className="flex justify-center">
              <AvatarMedia
                src={recentMatch.avatarUrl}
                alt={recentMatch.name}
                initials={recentMatch.initials}
                tone={recentMatch.accentTone}
                className="w-24 h-24 rounded-2xl border-2 border-[#1B5E3F]"
                textSizeClass="text-2xl"
              />
            </div>
            <p className="text-sm text-[#4A5D52] leading-relaxed">
              You and <strong className="text-[#14261C]">{recentMatch.name}</strong> (
              {recentMatch.municipality}) both liked each other. Message them directly or send a
              rally invite at <strong className="text-[#1D5B8C]">{recentMatch.homeCourt}</strong>!
            </p>

            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  const target = recentMatch;
                  setRecentMatch(null);
                  onMessageMatch(target);
                }}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#1D5B8C] hover:bg-[#16466D] text-[#FAF7F0] text-sm font-semibold cursor-pointer"
              >
                <MessageSquare className="w-4 h-4" />
                Message {recentMatch.name.split(' ')[0]}
              </button>

              {inviteSentForMatch ? (
                <div className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#1B5E3F]/10 text-[#1B5E3F] text-sm font-semibold">
                  <Check className="w-4 h-4" />
                  Play Request Sent to {recentMatch.name}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleQuickInviteMatch(recentMatch)}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-sm font-semibold cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Send Play Request
                </button>
              )}

              <button
                type="button"
                onClick={() => setRecentMatch(null)}
                className="py-2.5 px-4 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] text-[#14261C] text-sm font-semibold hover:bg-[#F3EFE4] cursor-pointer"
              >
                Keep Exploring
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
