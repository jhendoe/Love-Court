import {
  Building2,
  Calendar,
  Check,
  Clock,
  Loader2,
  MapPin,
  MessageSquare,
  Pencil,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {FormEvent, useState} from 'react';
import {
  AuthAccount,
  CoachingSession,
  CourtBooking,
  PlayRequest,
  PlayerProfile,
  RegisteredCourt,
} from '../types/lovecourt';
import {AvatarMedia} from './AvatarMedia';

interface MyHubViewProps {
  currentUser: AuthAccount | null;
  bookings: CourtBooking[];
  registeredCourts: RegisteredCourt[];
  playRequests: PlayRequest[];
  coachingSessions: CoachingSession[];
  players: PlayerProfile[];
  friendIds: string[];
  matchedIds: string[];
  onDecideBooking: (
    bookingId: string,
    decision: 'confirmed' | 'rejected' | 'cancelled',
    note?: string
  ) => Promise<{ok: boolean; error?: string}>;
  onDecideCoachingSession: (
    sessionId: string,
    decision: 'confirmed' | 'rejected' | 'cancelled',
    note?: string
  ) => Promise<{ok: boolean; error?: string}>;
  onRespondPlayRequest: (
    requestId: string,
    status: 'accepted' | 'declined'
  ) => Promise<{ok: boolean; error?: string}> | void;
  onUpdateCourt?: (
    courtId: string,
    updates: {
      hourlyRatePhp?: number;
      courtCount?: number;
      phone?: string;
      openingHours?: string;
      surfaceType?: RegisteredCourt['surfaceType'];
    }
  ) => Promise<{ok: boolean; error?: string}>;
  onDeleteCourt?: (courtId: string) => Promise<{ok: boolean; error?: string}>;
  onGoToCourts: () => void;
  onGoToCalendar: () => void;
  onGoToMessages: () => void;
  onGoToRegisterCourt: () => void;
}

export function MyHubView({
  currentUser,
  bookings,
  registeredCourts,
  playRequests,
  coachingSessions,
  players,
  friendIds,
  matchedIds,
  onDecideBooking,
  onDecideCoachingSession,
  onRespondPlayRequest,
  onUpdateCourt,
  onDeleteCourt,
  onGoToCourts,
  onGoToCalendar,
  onGoToMessages,
  onGoToRegisterCourt,
}: MyHubViewProps) {
  const [adminNotes, setAdminNotes] = useState<Record<string, string>>({});
  const [decisionFeedback, setDecisionFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [busyDecisionId, setBusyDecisionId] = useState<string | null>(null);

  // Inline court edit / delete state
  const [editingCourtId, setEditingCourtId] = useState<string | null>(null);
  const [confirmDeleteCourtId, setConfirmDeleteCourtId] = useState<string | null>(null);
  const [editRate, setEditRate] = useState('450');
  const [editCourtCount, setEditCourtCount] = useState('2');
  const [editPhone, setEditPhone] = useState('');
  const [editOpeningHours, setEditOpeningHours] = useState('');
  const [editSurfaceType, setEditSurfaceType] =
    useState<RegisteredCourt['surfaceType']>('Hard Court');
  const [isSavingCourt, setIsSavingCourt] = useState(false);

  const connectedPlayers = players.filter(
    (p) => friendIds.includes(p.id) || matchedIds.includes(p.id)
  );

  const myOwnedCourts = currentUser
    ? registeredCourts.filter((c) => c.ownerAccountId === currentUser.id)
    : [];

  // Incoming court requests for court owners
  const incomingCourtRequests = currentUser
    ? bookings.filter(
        (b) =>
          b.courtOwnerId === currentUser.id ||
          myOwnedCourts.some((c) => c.id === b.courtId)
      )
    : [];

  // Personal bookings made by the user
  const myBookings = currentUser
    ? bookings.filter(
        (b) =>
          b.userAccountId === currentUser.id ||
          !b.courtOwnerId ||
          b.courtOwnerId !== currentUser.id
      )
    : bookings;

  // Incoming coaching requests for coaches
  const incomingCoachingRequests = currentUser
    ? coachingSessions.filter(
        (cs) =>
          cs.coachAccountId === currentUser.id ||
          (currentUser.role === 'coach' && cs.coachName === currentUser.fullName)
      )
    : [];

  const handleBookingDecision = async (
    bookingId: string,
    decision: 'confirmed' | 'rejected' | 'cancelled'
  ) => {
    setDecisionFeedback(null);
    setBusyDecisionId(bookingId);
    const res = await onDecideBooking(bookingId, decision, adminNotes[bookingId]);
    setBusyDecisionId(null);
    if (!res.ok) {
      setDecisionFeedback({
        type: 'error',
        message: res.error || 'Could not update booking request.',
      });
      return;
    }
    setDecisionFeedback({
      type: 'success',
      message:
        decision === 'confirmed'
          ? 'Booking confirmed and confirmation message sent to player.'
          : decision === 'rejected'
            ? 'Booking rejected and notification message sent to player.'
            : 'Booking cancelled.',
    });
  };

  const handleCoachingDecision = async (
    sessionId: string,
    decision: 'confirmed' | 'rejected' | 'cancelled'
  ) => {
    setDecisionFeedback(null);
    setBusyDecisionId(sessionId);
    const res = await onDecideCoachingSession(sessionId, decision, adminNotes[sessionId]);
    setBusyDecisionId(null);
    if (!res.ok) {
      setDecisionFeedback({
        type: 'error',
        message: res.error || 'Could not update coaching request.',
      });
      return;
    }
    setDecisionFeedback({
      type: 'success',
      message:
        decision === 'confirmed'
          ? 'Coaching session confirmed and student messaged.'
          : 'Coaching request updated.',
    });
  };

  const startEditCourt = (court: RegisteredCourt) => {
    setConfirmDeleteCourtId(null);
    setEditingCourtId(court.id);
    setEditRate(String(court.hourlyRatePhp));
    setEditCourtCount(String(court.courtCount));
    setEditPhone(court.phone);
    setEditOpeningHours(court.openingHours);
    setEditSurfaceType(court.surfaceType);
    setDecisionFeedback(null);
  };

  const handleSaveCourtEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingCourtId || !onUpdateCourt) return;
    const rateNum = Number(editRate);
    const countNum = Number(editCourtCount);
    if (!Number.isFinite(rateNum) || rateNum < 100) {
      setDecisionFeedback({type: 'error', message: 'Hourly rate must be at least ₱100.'});
      return;
    }
    if (!Number.isFinite(countNum) || countNum < 1 || countNum > 20) {
      setDecisionFeedback({type: 'error', message: 'Court count must be between 1 and 20.'});
      return;
    }
    setIsSavingCourt(true);
    const res = await onUpdateCourt(editingCourtId, {
      hourlyRatePhp: rateNum,
      courtCount: countNum,
      phone: editPhone.trim(),
      openingHours: editOpeningHours.trim(),
      surfaceType: editSurfaceType,
    });
    setIsSavingCourt(false);
    if (!res.ok) {
      setDecisionFeedback({type: 'error', message: res.error || 'Could not update court.'});
      return;
    }
    setEditingCourtId(null);
    setDecisionFeedback({type: 'success', message: 'Court listing updated.'});
  };

  const handleConfirmDeleteCourt = async (courtId: string) => {
    if (!onDeleteCourt) return;
    setIsSavingCourt(true);
    const res = await onDeleteCourt(courtId);
    setIsSavingCourt(false);
    setConfirmDeleteCourtId(null);
    if (!res.ok) {
      setDecisionFeedback({type: 'error', message: res.error || 'Could not remove court.'});
      return;
    }
    setDecisionFeedback({type: 'success', message: 'Court listing removed.'});
  };

  const statusBadgeText = (status: CourtBooking['status']) => {
    if (status === 'pending') return 'Pending Request';
    if (status === 'confirmed') return 'Confirmed';
    if (status === 'rejected') return 'Rejected';
    return 'Cancelled';
  };

  const statusTextColor = (status: CourtBooking['status']) => {
    if (status === 'confirmed') return 'text-[#1B5E3F] font-semibold';
    if (status === 'pending') return 'text-[#1D5B8C] font-semibold';
    if (status === 'rejected') return 'text-red-700 font-semibold';
    return 'text-[#4A5D52]';
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1B5E3F] mb-1">
            {currentUser?.role === 'court_owner'
              ? 'Court Owner Admin · Schedule & Booking Requests'
              : currentUser?.role === 'coach'
                ? 'Coach Admin & Personal Schedule'
                : 'Personal Schedule · Cebu Tennis Activity'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#14261C] tracking-tight">
            {currentUser?.role === 'court_owner'
              ? 'Court Admin Hub'
              : currentUser?.role === 'coach'
                ? 'Coach & Player Hub'
                : 'My Love Court Hub'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onGoToCalendar}
            className="px-4 py-2 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] hover:bg-[#F3EFE4] text-[#14261C] text-xs font-semibold cursor-pointer"
          >
            Calendar &amp; GCal Sync
          </button>
          <button
            type="button"
            onClick={onGoToMessages}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] hover:bg-[#F3EFE4] text-[#14261C] text-xs font-semibold cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5 text-[#1D5B8C]" />
            Messages
          </button>
          <button
            type="button"
            onClick={onGoToCourts}
            className="px-4 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
          >
            Browse Cebu Courts
          </button>
        </div>
      </div>

      {decisionFeedback && (
        <div
          className={`rounded-xl px-4 py-3 text-xs font-semibold border ${
            decisionFeedback.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-700'
              : 'bg-[#1B5E3F]/10 border-[#1B5E3F]/30 text-[#14261C]'
          }`}
        >
          {decisionFeedback.message}
        </div>
      )}

      {/* COURT OWNER ADMIN PANEL */}
      {currentUser?.role === 'court_owner' && (
        <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2DDD0] pb-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#14261C] flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[#1B5E3F]" />
                Court Admin · Incoming Booking Requests ({incomingCourtRequests.length})
              </h2>
              <p className="text-xs text-[#4A5D52] mt-0.5">
                Accepting or rejecting sends an automatic confirmation or rejection message to the
                player.
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToRegisterCourt}
              className="px-4 py-2 rounded-lg bg-[#1D5B8C] text-[#FAF7F0] text-xs font-semibold cursor-pointer self-start sm:self-auto"
            >
              + Verify Another Court
            </button>
          </div>

          {myOwnedCourts.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] text-center space-y-3">
              <p className="text-sm font-semibold text-[#14261C]">
                You haven&apos;t pinned your Cebu tennis court on Google Maps yet.
              </p>
              <button
                type="button"
                onClick={onGoToRegisterCourt}
                className="px-5 py-2 rounded-lg bg-[#1B5E3F] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
              >
                Pin &amp; Verify Court on Google Maps
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {myOwnedCourts.map((rc) => (
                <div
                  key={rc.id}
                  className="p-4 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-sm text-[#14261C]">{rc.name}</p>
                      <p className="text-[#4A5D52]">
                        {rc.municipality} · {rc.surfaceType} · {rc.courtCount} courts · ₱
                        {rc.hourlyRatePhp}/hr
                      </p>
                      <p className="text-[11px] text-[#4A5D52] font-mono mt-0.5">
                        {rc.openingHours} · {rc.phone} · Ref: {rc.verificationRef}
                      </p>
                    </div>

                    {(onUpdateCourt || onDeleteCourt) && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {onUpdateCourt && (
                          <button
                            type="button"
                            onClick={() => startEditCourt(rc)}
                            aria-label={`Edit ${rc.name}`}
                            className="p-1.5 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] hover:bg-[#F3EFE4] text-[#14261C] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {onDeleteCourt && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCourtId(null);
                              setConfirmDeleteCourtId(
                                confirmDeleteCourtId === rc.id ? null : rc.id
                              );
                            }}
                            aria-label={`Remove ${rc.name}`}
                            className="p-1.5 rounded-lg border border-red-200 bg-[#FFFFFF] hover:bg-red-50 text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {confirmDeleteCourtId === rc.id && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-center justify-between gap-2">
                      <span className="text-red-800 font-medium">
                        Remove {rc.name} from directory?
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={isSavingCourt}
                          onClick={() => void handleConfirmDeleteCourt(rc.id)}
                          className="px-2.5 py-1 rounded bg-red-700 text-white font-semibold cursor-pointer disabled:opacity-60"
                        >
                          {isSavingCourt ? 'Removing...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteCourtId(null)}
                          className="px-2.5 py-1 rounded border border-[#E2DDD0] bg-[#FFFFFF] text-[#14261C] font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {editingCourtId === rc.id && (
                    <form
                      onSubmit={handleSaveCourtEdit}
                      className="p-3 rounded-lg bg-[#FFFFFF] border border-[#E2DDD0] space-y-2.5"
                    >
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block space-y-1">
                          <span className="text-[11px] font-semibold text-[#4A5D52]">
                            Rate (₱/hr)
                          </span>
                          <input
                            type="number"
                            min={100}
                            required
                            value={editRate}
                            onChange={(e) => setEditRate(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] font-semibold text-[#4A5D52]">
                            Courts
                          </span>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            required
                            value={editCourtCount}
                            onChange={(e) => setEditCourtCount(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                          />
                        </label>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <label className="block space-y-1">
                          <span className="text-[11px] font-semibold text-[#4A5D52]">
                            Surface
                          </span>
                          <select
                            value={editSurfaceType}
                            onChange={(e) =>
                              setEditSurfaceType(e.target.value as RegisteredCourt['surfaceType'])
                            }
                            className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                          >
                            <option value="Hard Court">Hard Court</option>
                            <option value="Shell / Clay">Shell / Clay</option>
                            <option value="Indoor Hard">Indoor Hard</option>
                          </select>
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] font-semibold text-[#4A5D52]">
                            Contact Phone
                          </span>
                          <input
                            type="text"
                            required
                            value={editPhone}
                            onChange={(e) => setEditPhone(e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                          />
                        </label>
                      </div>
                      <label className="block space-y-1">
                        <span className="text-[11px] font-semibold text-[#4A5D52]">
                          Opening Hours
                        </span>
                        <input
                          type="text"
                          required
                          value={editOpeningHours}
                          onChange={(e) => setEditOpeningHours(e.target.value)}
                          className="w-full px-2.5 py-1.5 bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                        />
                      </label>
                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingCourtId(null)}
                          className="px-3 py-1.5 rounded-lg border border-[#E2DDD0] bg-[#FAF7F0] text-[#4A5D52] font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSavingCourt}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B5E3F] text-[#FAF7F0] font-semibold cursor-pointer disabled:opacity-60"
                        >
                          {isSavingCourt && <Loader2 className="w-3 h-3 animate-spin" />}
                          Save Changes
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ))}
            </div>
          )}

          {incomingCourtRequests.length === 0 ? (
            <p className="text-sm text-[#4A5D52] py-4">
              No incoming court booking requests yet.
            </p>
          ) : (
            <div className="space-y-3">
              {incomingCourtRequests.map((bk) => (
                <div
                  key={bk.id}
                  className="p-4 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-[#1D5B8C]">
                        Player: <strong className="text-[#14261C]">{bk.userName}</strong> ·{' '}
                        {bk.format} · Court #{bk.courtNumber} ·{' '}
                        <span className={statusTextColor(bk.status)}>
                          {statusBadgeText(bk.status)}
                        </span>
                      </p>
                      <h3 className="font-display text-base font-bold text-[#14261C]">
                        {bk.courtName}
                      </h3>
                      <p className="text-xs text-[#4A5D52] font-mono tabular-nums">
                        {bk.date} · {bk.timeSlot} · ₱{bk.totalPhp}
                      </p>
                    </div>

                    {bk.status === 'pending' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={adminNotes[bk.id] ?? ''}
                          onChange={(e) =>
                            setAdminNotes((prev) => ({...prev, [bk.id]: e.target.value}))
                          }
                          placeholder="Optional message note..."
                          className="px-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#E2DDD0] rounded-lg"
                        />
                        <button
                          type="button"
                          disabled={busyDecisionId === bk.id}
                          onClick={() => void handleBookingDecision(bk.id, 'confirmed')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B5E3F] text-[#FAF7F0] text-xs font-semibold cursor-pointer disabled:opacity-60"
                        >
                          {busyDecisionId === bk.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )}
                          Accept
                        </button>
                        <button
                          type="button"
                          disabled={busyDecisionId === bk.id}
                          onClick={() => void handleBookingDecision(bk.id, 'rejected')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-[#FFFFFF] text-red-700 text-xs font-semibold cursor-pointer disabled:opacity-60"
                        >
                          <X className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* COACH ADMIN PANEL */}
      {currentUser?.role === 'coach' && (
        <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 space-y-4">
          <div className="border-b border-[#E2DDD0] pb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-bold text-[#14261C] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#1B5E3F]" />
                Coach Admin · Student Session Requests ({incomingCoachingRequests.length})
              </h2>
              <p className="text-xs text-[#4A5D52]">
                Manage incoming coaching requests and sync confirmed lessons on your Calendar.
              </p>
            </div>
          </div>

          {incomingCoachingRequests.length === 0 ? (
            <p className="text-sm text-[#4A5D52] py-2">
              No incoming coaching session requests yet.
            </p>
          ) : (
            <div className="space-y-3">
              {incomingCoachingRequests.map((cs) => (
                <div
                  key={cs.id}
                  className="p-4 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-medium text-[#1D5B8C]">
                      Student: <strong className="text-[#14261C]">{cs.studentName}</strong> ·{' '}
                      {cs.focusArea} ·{' '}
                      <span className={statusTextColor(cs.status)}>
                        {statusBadgeText(cs.status)}
                      </span>
                    </p>
                    <p className="font-display text-base font-bold text-[#14261C]">
                      {cs.courtName}
                    </p>
                    <p className="text-xs text-[#4A5D52] font-mono tabular-nums">
                      {cs.date} · {cs.timeSlot} · ₱{cs.ratePhp}
                    </p>
                  </div>

                  {cs.status === 'pending' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={adminNotes[cs.id] ?? ''}
                        onChange={(e) =>
                          setAdminNotes((prev) => ({...prev, [cs.id]: e.target.value}))
                        }
                        placeholder="Optional reply note..."
                        className="px-3 py-1.5 text-xs bg-[#FFFFFF] border border-[#E2DDD0] rounded-lg"
                      />
                      <button
                        type="button"
                        disabled={busyDecisionId === cs.id}
                        onClick={() => void handleCoachingDecision(cs.id, 'confirmed')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B5E3F] text-[#FAF7F0] text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {busyDecisionId === cs.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Check className="w-3.5 h-3.5" />
                        )}
                        Accept
                      </button>
                      <button
                        type="button"
                        disabled={busyDecisionId === cs.id}
                        onClick={() => void handleCoachingDecision(cs.id, 'rejected')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-200 bg-[#FFFFFF] text-red-700 text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        <X className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left 7 cols: My Bookings & Coaching Requests */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2DDD0] pb-3">
              <h2 className="font-display text-xl font-bold text-[#14261C]">
                My Court Booking Requests
              </h2>
              <span className="font-mono text-xs font-semibold text-[#1B5E3F] tabular-nums">
                {myBookings.filter((b) => b.status === 'pending').length} pending ·{' '}
                {myBookings.filter((b) => b.status === 'confirmed').length} confirmed
              </span>
            </div>

            {myBookings.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-[#4A5D52]">
                  You have not requested a Cebu court booking yet.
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
                {myBookings.map((b) => (
                  <div
                    key={b.id}
                    className="p-4 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-[#1D5B8C]">
                        {b.municipality} · {b.format} · Court #{b.courtNumber} ·{' '}
                        <span className={statusTextColor(b.status)}>
                          {statusBadgeText(b.status)}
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
                        {b.invitedPlayerName && <span>Partner: {b.invitedPlayerName}</span>}
                      </p>
                      {b.adminNote && (
                        <p className="text-xs text-[#14261C] pt-1">
                          Court note: {b.adminNote}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-sm font-bold text-[#14261C] tabular-nums">
                        ₱{b.totalPhp}
                      </span>
                      {(b.status === 'pending' || b.status === 'confirmed') && (
                        <button
                          type="button"
                          onClick={() => void handleBookingDecision(b.id, 'cancelled')}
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
                No coaching sessions requested yet. Explore the Coaches tab to schedule a clinic.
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
                        {cs.focusArea} · {cs.date} · {cs.timeSlot} ·{' '}
                        <span className={statusTextColor(cs.status)}>
                          {statusBadgeText(cs.status)}
                        </span>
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
            {connectedPlayers.length === 0 ? (
              <p className="text-xs text-[#4A5D52]">
                Swipe right on Love Explore or add friends in Players to connect.
              </p>
            ) : (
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
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
