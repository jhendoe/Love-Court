import {Calendar, Check, Clock, MapPin, Users, X} from 'lucide-react';
import {
  CoachingSession,
  CourtBooking,
  PlayRequest,
  PlayerProfile,
} from '../types/lovecourt';
import {AvatarMedia} from './AvatarMedia';

interface MyHubViewProps {
  bookings: CourtBooking[];
  playRequests: PlayRequest[];
  coachingSessions: CoachingSession[];
  players: PlayerProfile[];
  friendIds: string[];
  matchedIds: string[];
  onCancelBooking: (bookingId: string) => void;
  onRespondPlayRequest: (requestId: string, status: 'accepted' | 'declined') => void;
  onGoToCourts: () => void;
}

export function MyHubView({
  bookings,
  playRequests,
  coachingSessions,
  players,
  friendIds,
  matchedIds,
  onCancelBooking,
  onRespondPlayRequest,
  onGoToCourts,
}: MyHubViewProps) {
  const connectedPlayers = players.filter(
    (p) => friendIds.includes(p.id) || matchedIds.includes(p.id)
  );

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1B5E3F] mb-1">
            Personal Schedule · Cebu Tennis Activity
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#14261C] tracking-tight">
            My Love Court Hub
          </h1>
        </div>
        <button
          type="button"
          onClick={onGoToCourts}
          className="px-4 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          Book Another Court
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left 7 cols: Bookings & Coaching */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2DDD0] pb-3">
              <h2 className="font-display text-xl font-bold text-[#14261C]">
                Court Reservations
              </h2>
              <span className="font-mono text-xs font-semibold text-[#1B5E3F] tabular-nums">
                {bookings.filter((b) => b.status === 'confirmed').length} active
              </span>
            </div>

            {bookings.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-[#4A5D52]">
                  You have not reserved a Cebu court yet.
                </p>
                <button
                  type="button"
                  onClick={onGoToCourts}
                  className="px-4 py-2 rounded-lg bg-[#1D5B8C] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
                >
                  Browse Cebu Courts Map
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-[#1D5B8C]">
                        {b.municipality} · {b.format} · Court #{b.courtNumber} ·{' '}
                        <span
                          className={
                            b.status === 'confirmed' ? 'text-[#1B5E3F] font-semibold' : 'text-[#4A5D52]'
                          }
                        >
                          {b.status === 'confirmed' ? 'Confirmed' : 'Cancelled'}
                        </span>
                      </p>
                      <h3 className="font-display text-base font-bold text-[#14261C]">
                        {b.courtName}
                      </h3>
                      <p className="text-xs text-[#4A5D52] flex flex-wrap items-center gap-3 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[#1B5E3F]" />
                          {b.date}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#1B5E3F]" />
                          {b.timeSlot}
                        </span>
                        {b.invitedPlayerName && (
                          <span>Partner: {b.invitedPlayerName}</span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-sm font-bold text-[#14261C] tabular-nums">
                        ₱{b.totalPhp}
                      </span>
                      {b.status === 'confirmed' && (
                        <button
                          type="button"
                          onClick={() => onCancelBooking(b.id)}
                          className="px-3 py-1.5 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] hover:bg-[#F3EFE4] text-xs font-semibold text-[#4A5D52] cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#14261C] border-b border-[#E2DDD0] pb-3">
              Coaching Sessions
            </h2>
            {coachingSessions.length === 0 ? (
              <p className="text-sm text-[#4A5D52] py-4">
                No coaching sessions booked yet. Explore the Coaches tab to schedule a 1-on-1 clinic.
              </p>
            ) : (
              <div className="space-y-3">
                {coachingSessions.map((cs) => (
                  <div
                    key={cs.id}
                    className="p-4 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-xs text-[#1D5B8C] font-medium">
                        {cs.focusArea} · {cs.date} · {cs.timeSlot}
                      </p>
                      <p className="font-display text-base font-bold text-[#14261C]">
                        {cs.coachName}
                      </p>
                      <p className="text-xs text-[#4A5D52] flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#1B5E3F]" />
                        {cs.courtName}
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#1B5E3F] tabular-nums">
                      ₱{cs.ratePhp}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right 5 cols: Play Requests & Friends/Matches */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#14261C] border-b border-[#E2DDD0] pb-3">
              Play Requests ({playRequests.length})
            </h2>
            {playRequests.length === 0 ? (
              <p className="text-sm text-[#4A5D52]">No play requests yet.</p>
            ) : (
              <div className="space-y-3">
                {playRequests.map((req) => (
                  <div
                    key={req.id}
                    className="p-4 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#1D5B8C]">
                        {req.direction === 'received' ? 'Incoming Invite' : 'Sent Invite'} ·{' '}
                        {req.status.toUpperCase()}
                      </p>
                      <span className="text-xs text-[#4A5D52]">{req.createdAt}</span>
                    </div>
                    <p className="font-display text-base font-bold text-[#14261C]">
                      {req.playerName}
                    </p>
                    <p className="text-xs text-[#4A5D52] tabular-nums">
                      {req.courtName} · {req.date} · {req.timeSlot}
                    </p>
                    <p className="text-xs text-[#14261C] leading-relaxed">{req.message}</p>

                    {req.direction === 'received' && req.status === 'pending' && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => onRespondPlayRequest(req.id, 'accepted')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B5E3F] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Accept Rally
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespondPlayRequest(req.id, 'declined')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] text-[#4A5D52] text-xs font-semibold cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          Decline
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[#14261C] border-b border-[#E2DDD0] pb-3 flex items-center gap-2">
              <Users className="w-5 h-5 text-[#1B5E3F]" />
              <span>Friends &amp; Matches ({connectedPlayers.length})</span>
            </h2>
            <div className="space-y-3">
              {connectedPlayers.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarMedia
                      src={p.avatarUrl}
                      alt={p.name}
                      initials={p.initials}
                      tone={p.accentTone}
                      className="w-10 h-10 rounded-lg shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#14261C] truncate">{p.name}</p>
                      <p className="text-xs text-[#4A5D52] truncate tabular-nums">
                        {p.municipality} · NTRP {p.ntrp.toFixed(1)}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-[#1B5E3F] shrink-0">
                    {matchedIds.includes(p.id) ? 'Match' : 'Friend'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
