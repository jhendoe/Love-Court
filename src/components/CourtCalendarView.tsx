import {Calendar as CalendarIcon, Check, ChevronLeft, ChevronRight, Clock, Lock, RefreshCw, Unlock} from 'lucide-react';
import {useMemo, useState} from 'react';
import {TIME_SLOTS} from '../data/cebuCommunityData';
import {OccupiedSlotInfo} from '../hooks/useLoveCourtStore';
import {
  connectGoogleCalendar,
  createGoogleCalendarEvent,
  disconnectGoogleCalendar,
  fetchGoogleCalendarEvents,
  getGoogleCalendarToken,
  GoogleCalendarEventItem,
} from '../lib/googleCalendar';
import {
  AuthAccount,
  BlockedCalendarSlot,
  CoachProfile,
  RegisteredCourt,
} from '../types/lovecourt';

interface CourtCalendarViewProps {
  currentUser: AuthAccount | null;
  registeredCourts: RegisteredCourt[];
  coaches: CoachProfile[];
  blockedSlots: BlockedCalendarSlot[];
  occupiedBookings: OccupiedSlotInfo[];
  initialCourtId?: string | null;
  onBlockSlot: (input: {
    targetType: 'court' | 'coach';
    targetId: string;
    blockedDate: string;
    timeSlot: string;
    reason?: string;
  }) => Promise<{ok: boolean; error?: string}>;
  onUnblockSlot: (blockId: string) => Promise<{ok: boolean; error?: string}>;
  onBookOpenSlot?: (courtId: string, date: string, timeSlot: string) => void;
}

function formatYmd(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function CourtCalendarView({
  currentUser,
  registeredCourts,
  coaches,
  blockedSlots,
  occupiedBookings,
  initialCourtId,
  onBlockSlot,
  onUnblockSlot,
  onBookOpenSlot,
}: CourtCalendarViewProps) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );

  // Target selector: registered courts or coaches
  const targetOptions = useMemo(() => {
    const items: {type: 'court' | 'coach'; id: string; label: string; ownerAccountId?: string}[] = [];
    for (const rc of registeredCourts) {
      items.push({
        type: 'court',
        id: rc.id,
        label: `${rc.name} (${rc.municipality})`,
        ownerAccountId: rc.ownerAccountId,
      });
    }
    // Also include booked external courts seen in occupiedBookings if not registered
    const seenIds = new Set(items.map((i) => i.id));
    for (const ob of occupiedBookings) {
      if (!seenIds.has(ob.courtId)) {
        seenIds.add(ob.courtId);
        items.push({
          type: 'court',
          id: ob.courtId,
          label: `${ob.courtName}`,
        });
      }
    }
    for (const co of coaches) {
      items.push({
        type: 'coach',
        id: co.id,
        label: `${co.name} · Coaching Schedule`,
        ownerAccountId: co.accountId,
      });
    }
    if (items.length === 0) {
      items.push({
        type: 'court',
        id: 'cebu-demo-court',
        label: 'Cebu City Community Hardcourts',
      });
    }
    return items;
  }, [registeredCourts, occupiedBookings, coaches]);

  const [selectedTargetKey, setSelectedTargetKey] = useState<string>(() => {
    if (initialCourtId) {
      return `court:${initialCourtId}`;
    }
    const first = targetOptions[0];
    return `${first.type}:${first.id}`;
  });

  const activeTarget = useMemo(() => {
    const [type, ...rest] = selectedTargetKey.split(':');
    const id = rest.join(':');
    return (
      targetOptions.find((t) => t.type === type && t.id === id) ?? targetOptions[0]
    );
  }, [selectedTargetKey, targetOptions]);

  const canManageSchedule = Boolean(
    currentUser &&
      (currentUser.role === 'court_owner' || currentUser.role === 'coach') &&
      (!activeTarget.ownerAccountId || activeTarget.ownerAccountId === currentUser.id)
  );

  const [blockReason, setBlockReason] = useState('Reserved / Maintenance');
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Google Calendar integration state
  const [gcalConnected, setGcalConnected] = useState<boolean>(Boolean(getGoogleCalendarToken()));
  const [gcalEmail, setGcalEmail] = useState<string | null>(null);
  const [gcalEvents, setGcalEvents] = useState<GoogleCalendarEventItem[]>([]);
  const [gcalLoading, setGcalLoading] = useState(false);
  const [pendingSyncEvent, setPendingSyncEvent] = useState<{
    summary: string;
    description: string;
    location: string;
    date: string;
    timeSlot: string;
  } | null>(null);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOffset = new Date(viewYear, viewMonth, 1).getDay();
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-PH', {
    month: 'long',
    year: 'numeric',
  });

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const getDateStatus = (ymd: string) => {
    const bookedCount = occupiedBookings.filter(
      (b) =>
        activeTarget.type === 'court' &&
        b.courtId === activeTarget.id &&
        b.date === ymd &&
        b.status === 'confirmed'
    ).length;
    const blockedCount = blockedSlots.filter(
      (b) =>
        b.targetType === activeTarget.type &&
        b.targetId === activeTarget.id &&
        b.blockedDate === ymd
    ).length;
    const gcalCount = gcalEvents.filter((ev) => ev.date === ymd).length;
    return {bookedCount, blockedCount, gcalCount, totalBusy: bookedCount + blockedCount + gcalCount};
  };

  const handleConnectGoogleCalendar = async () => {
    setGcalLoading(true);
    setActionMessage(null);
    try {
      const {user} = await connectGoogleCalendar();
      setGcalConnected(true);
      setGcalEmail(user.email || user.displayName || 'Connected Google Account');
      const start = new Date(viewYear, viewMonth, 1).toISOString();
      const end = new Date(viewYear, viewMonth + 2, 0).toISOString();
      const events = await fetchGoogleCalendarEvents(start, end);
      setGcalEvents(events);
      setActionMessage(`Google Calendar connected. Loaded ${events.length} upcoming calendar events.`);
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Google Calendar sign-in cancelled.');
    } finally {
      setGcalLoading(false);
    }
  };

  const handleRefreshGoogleCalendar = async () => {
    setGcalLoading(true);
    try {
      const start = new Date(viewYear, viewMonth, 1).toISOString();
      const end = new Date(viewYear, viewMonth + 2, 0).toISOString();
      const events = await fetchGoogleCalendarEvents(start, end);
      setGcalEvents(events);
      setActionMessage(`Synced ${events.length} Google Calendar events.`);
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Could not refresh Google Calendar.');
    } finally {
      setGcalLoading(false);
    }
  };

  const handleConfirmSyncToGoogleCalendar = async () => {
    if (!pendingSyncEvent) return;
    setGcalLoading(true);
    try {
      await createGoogleCalendarEvent(pendingSyncEvent);
      setActionMessage(
        `Added "${pendingSyncEvent.summary}" on ${pendingSyncEvent.date} (${pendingSyncEvent.timeSlot}) to your Google Calendar.`
      );
      setPendingSyncEvent(null);
      await handleRefreshGoogleCalendar();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Failed to create Google Calendar event.');
    } finally {
      setGcalLoading(false);
    }
  };

  const handleToggleBlockSlot = async (timeSlot: string, existingBlock?: BlockedCalendarSlot) => {
    if (!canManageSchedule) return;
    setActionMessage(null);
    if (existingBlock) {
      const res = await onUnblockSlot(existingBlock.id);
      setActionMessage(
        res.ok
          ? `Unblocked ${selectedDate} (${timeSlot}).`
          : res.error || 'Could not unblock slot.'
      );
    } else {
      const res = await onBlockSlot({
        targetType: activeTarget.type,
        targetId: activeTarget.id,
        blockedDate: selectedDate,
        timeSlot,
        reason: blockReason,
      });
      setActionMessage(
        res.ok
          ? `Blocked ${selectedDate} (${timeSlot}) on schedule.`
          : res.error || 'Could not block slot.'
      );
    }
  };

  const gcalEventsForSelectedDate = gcalEvents.filter((ev) => ev.date === selectedDate);

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1D5B8C] mb-1">
            Court &amp; Coach Availability Calendar · Google Calendar Integration
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#14261C] tracking-tight">
            Cebu Booking Calendar
          </h1>
          <p className="text-sm text-[#4A5D52] mt-1">
            {canManageSchedule
              ? 'Manage blocked dates and sync confirmed sessions with your Google Calendar.'
              : 'View-only schedule: booked and blocked dates are grayed out and unavailable for booking.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select court or coach calendar"
            value={`${activeTarget.type}:${activeTarget.id}`}
            onChange={(e) => setSelectedTargetKey(e.target.value)}
            className="px-3.5 py-2 text-xs font-semibold bg-[#FFFFFF] border border-[#E2DDD0] rounded-lg text-[#14261C]"
          >
            {targetOptions.map((opt) => (
              <option key={`${opt.type}:${opt.id}`} value={`${opt.type}:${opt.id}`}>
                {opt.label}
              </option>
            ))}
          </select>

          {canManageSchedule && !gcalConnected && (
            <button
              type="button"
              disabled={gcalLoading}
              onClick={() => void handleConnectGoogleCalendar()}
              className="inline-flex items-center gap-2.5 px-4 py-2 rounded-lg bg-[#FFFFFF] hover:bg-[#F3EFE4] border border-[#DADCE0] text-[#3C4043] text-xs font-semibold shadow-xs cursor-pointer"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Sign in with Google</span>
            </button>
          )}

          {canManageSchedule && gcalConnected && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={gcalLoading}
                onClick={() => void handleRefreshGoogleCalendar()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D5B8C] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${gcalLoading ? 'animate-spin' : ''}`} />
                Sync Google Calendar
              </button>
              <button
                type="button"
                onClick={() => {
                  void disconnectGoogleCalendar();
                  setGcalConnected(false);
                  setGcalEvents([]);
                }}
                className="px-3 py-2 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] text-xs font-medium text-[#4A5D52] cursor-pointer"
              >
                Disconnect {gcalEmail ? `(${gcalEmail})` : ''}
              </button>
            </div>
          )}
        </div>
      </div>

      {actionMessage && (
        <div className="bg-[#1B5E3F]/10 border border-[#1B5E3F]/30 rounded-xl px-4 py-3 text-xs font-medium text-[#14261C]">
          {actionMessage}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Monthly Calendar Grid */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#14261C] flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-[#1B5E3F]" />
              {monthLabel}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={handlePrevMonth}
                className="w-9 h-9 rounded-lg border border-[#E2DDD0] bg-[#FAF7F0] flex items-center justify-center hover:bg-[#F3EFE4] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={handleNextMonth}
                className="w-9 h-9 rounded-lg border border-[#E2DDD0] bg-[#FAF7F0] flex items-center justify-center hover:bg-[#F3EFE4] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-[#4A5D52]">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {Array.from({length: firstDayOffset}).map((_, idx) => (
              <div key={`empty-${idx}`} className="h-16 rounded-xl bg-transparent" />
            ))}
            {Array.from({length: daysInMonth}, (_, idx) => {
              const day = idx + 1;
              const ymd = formatYmd(viewYear, viewMonth, day);
              const isSelected = ymd === selectedDate;
              const status = getDateStatus(ymd);
              const fullyBlocked = status.bookedCount + status.blockedCount >= TIME_SLOTS.length;

              return (
                <button
                  key={ymd}
                  type="button"
                  onClick={() => setSelectedDate(ymd)}
                  className={`h-16 rounded-xl border p-2 text-left flex flex-col justify-between transition-colors cursor-pointer ${
                    fullyBlocked
                      ? 'bg-[#E6E4DD] border-[#CFCBC0] text-[#7A847E]'
                      : isSelected
                        ? 'bg-[#1B5E3F] border-[#1B5E3F] text-[#FAF7F0]'
                        : status.totalBusy > 0
                          ? 'bg-[#F3EFE4] border-[#D8D2C5] text-[#14261C]'
                          : 'bg-[#FAF7F0] border-[#E2DDD0] hover:border-[#1B5E3F] text-[#14261C]'
                  }`}
                >
                  <span className="font-mono text-xs font-bold tabular-nums">{day}</span>
                  <span className="text-[10px] leading-tight truncate">
                    {fullyBlocked
                      ? 'Full / Grayed'
                      : status.totalBusy > 0
                        ? `${status.totalBusy} booked`
                        : 'Open'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-[#E2DDD0] text-xs text-[#4A5D52]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#FAF7F0] border border-[#E2DDD0]" /> Open Date
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#F3EFE4] border border-[#D8D2C5]" /> Partially Booked
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#E6E4DD] border border-[#CFCBC0]" /> Booked / Grayed Out
            </span>
          </div>
        </div>

        {/* Daily Time Slots & Google Calendar Panel */}
        <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 space-y-5">
          <div className="border-b border-[#E2DDD0] pb-3">
            <p className="text-xs font-medium text-[#1D5B8C]">{activeTarget.label}</p>
            <h2 className="font-display text-xl font-bold text-[#14261C] flex items-center gap-2 mt-0.5">
              <Clock className="w-4 h-4 text-[#1B5E3F]" />
              Slots on <span className="font-mono">{selectedDate}</span>
            </h2>
          </div>

          {canManageSchedule && (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#14261C]">
                Admin Block Note (used when blocking a time slot)
              </span>
              <input
                type="text"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
              />
            </label>
          )}

          <div className="space-y-2.5">
            {TIME_SLOTS.map((slot) => {
              const confirmedBooking = occupiedBookings.find(
                (b) =>
                  activeTarget.type === 'court' &&
                  b.courtId === activeTarget.id &&
                  b.date === selectedDate &&
                  b.timeSlot === slot &&
                  b.status === 'confirmed'
              );
              const blocked = blockedSlots.find(
                (b) =>
                  b.targetType === activeTarget.type &&
                  b.targetId === activeTarget.id &&
                  b.blockedDate === selectedDate &&
                  b.timeSlot === slot
              );
              const isGrayed = Boolean(confirmedBooking || blocked);

              return (
                <div
                  key={slot}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
                    isGrayed
                      ? 'bg-[#E6E4DD] border-[#CFCBC0] text-[#5B655F]'
                      : 'bg-[#FAF7F0] border-[#E2DDD0] text-[#14261C]'
                  }`}
                >
                  <div>
                    <p className="font-mono text-xs font-bold tabular-nums">{slot}</p>
                    <p className="text-[11px] mt-0.5">
                      {confirmedBooking
                        ? `Booked · Court #${confirmedBooking.courtNumber} (Unavailable)`
                        : blocked
                          ? `Blocked · ${blocked.reason}`
                          : 'Available for booking'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {canManageSchedule ? (
                      <>
                        {!confirmedBooking && (
                          <button
                            type="button"
                            onClick={() => void handleToggleBlockSlot(slot, blocked)}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                              blocked
                                ? 'bg-[#FFFFFF] border border-[#E2DDD0] text-[#14261C]'
                                : 'bg-[#14261C] text-[#FAF7F0]'
                            }`}
                          >
                            {blocked ? (
                              <>
                                <Unlock className="w-3 h-3" /> Unblock
                              </>
                            ) : (
                              <>
                                <Lock className="w-3 h-3" /> Block
                              </>
                            )}
                          </button>
                        )}
                        {gcalConnected && (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingSyncEvent({
                                summary: `${activeTarget.label} — ${
                                  confirmedBooking ? 'Confirmed Booking' : 'Blocked Slot'
                                }`,
                                description: 'Synced from Love Court Cebu Schedule',
                                location: activeTarget.label,
                                date: selectedDate,
                                timeSlot: slot,
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-[#1D5B8C] text-[#FAF7F0] text-[11px] font-semibold cursor-pointer"
                          >
                            Add to GCal
                          </button>
                        )}
                      </>
                    ) : isGrayed ? (
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#5B655F]">
                        Unavailable
                      </span>
                    ) : (
                      activeTarget.type === 'court' &&
                      onBookOpenSlot && (
                        <button
                          type="button"
                          onClick={() => onBookOpenSlot(activeTarget.id, selectedDate, slot)}
                          className="px-3 py-1.5 rounded-lg bg-[#1B5E3F] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
                        >
                          Request Slot
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {gcalConnected && gcalEventsForSelectedDate.length > 0 && (
            <div className="pt-4 border-t border-[#E2DDD0] space-y-2">
              <p className="text-xs font-bold text-[#1D5B8C]">
                Google Calendar Events on {selectedDate}
              </p>
              {gcalEventsForSelectedDate.map((ev) => (
                <div
                  key={ev.id}
                  className="px-3 py-2 rounded-lg bg-[#1D5B8C]/10 border border-[#1D5B8C]/20 text-xs text-[#14261C]"
                >
                  <p className="font-semibold">{ev.summary}</p>
                  <p className="text-[11px] text-[#4A5D52] font-mono">
                    {ev.start.slice(11, 16) || 'All day'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Explicit Confirmation Modal before creating a Google Calendar Event */}
      {pendingSyncEvent && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#14261C]/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-[#FAF7F0] border border-[#E2DDD0] rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-xl font-bold text-[#14261C]">
              Confirm Google Calendar Sync
            </h3>
            <p className="text-sm text-[#4A5D52]">
              Create the following event on your primary Google Calendar?
            </p>
            <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-4 text-xs space-y-1">
              <p className="font-bold text-[#14261C]">{pendingSyncEvent.summary}</p>
              <p className="text-[#4A5D52] font-mono">
                {pendingSyncEvent.date} · {pendingSyncEvent.timeSlot} PHT
              </p>
              <p className="text-[#4A5D52]">{pendingSyncEvent.location}</p>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingSyncEvent(null)}
                className="px-4 py-2 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] text-xs font-semibold text-[#14261C] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={gcalLoading}
                onClick={() => void handleConfirmSyncToGoogleCalendar()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B5E3F] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                {gcalLoading ? 'Adding...' : 'Confirm & Add Event'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
