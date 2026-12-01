import {
  Award,
  Calendar,
  Clock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Star,
  X,
} from 'lucide-react';
import {FormEvent, useMemo, useState} from 'react';
import {CEBU_REGION_LABELS, TIME_SLOTS} from '../data/cebuCommunityData';
import {AuthAccount, CebuRegion, CoachingSession, CoachProfile} from '../types/lovecourt';
import {AvatarMedia} from './AvatarMedia';

interface CoachesViewProps {
  currentUser: AuthAccount | null;
  coaches: CoachProfile[];
  isCoachSlotUnavailable: (
    coachId: string,
    date: string,
    timeSlot: string
  ) => {unavailable: boolean; reason: string};
  onBookCoaching: (input: {
    coachId: string;
    coachAccountId?: string;
    coachName: string;
    courtName: string;
    date: string;
    timeSlot: string;
    focusArea: string;
    ratePhp: number;
  }) => Promise<{ok: boolean; session?: CoachingSession; error?: string}>;
  onMessageCoach: (coach: CoachProfile) => void;
  onRequireLogin: () => void;
}

export function CoachesView({
  currentUser,
  coaches,
  isCoachSlotUnavailable,
  onBookCoaching,
  onMessageCoach,
  onRequireLogin,
}: CoachesViewProps) {
  const [regionFilter, setRegionFilter] = useState<CebuRegion>('all');
  const [selectedCoach, setSelectedCoach] = useState<CoachProfile | null>(null);
  const [courtName, setCourtName] = useState('');
  const [date, setDate] = useState(() =>
    new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0]
  );
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[1]);
  const [focusArea, setFocusArea] = useState('');
  const [bookedSession, setBookedSession] = useState<CoachingSession | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filteredCoaches = useMemo(() => {
    if (regionFilter === 'all') return coaches;
    return coaches.filter((c) => c.region === regionFilter);
  }, [coaches, regionFilter]);

  const handleOpenCoach = (coach: CoachProfile) => {
    setSelectedCoach(coach);
    setCourtName(coach.trainingCourts[0] ?? coach.municipality);
    setFocusArea(coach.specialties[0] ?? 'Stroke Mechanics');
    setBookedSession(null);
    setSubmitError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCoach) return;
    if (!currentUser) {
      onRequireLogin();
      return;
    }
    setSubmitError(null);
    setSubmitting(true);
    const res = await onBookCoaching({
      coachId: selectedCoach.id,
      coachAccountId: selectedCoach.accountId,
      coachName: selectedCoach.name,
      courtName,
      date,
      timeSlot,
      focusArea,
      ratePhp: selectedCoach.hourlyRatePhp,
    });
    setSubmitting(false);
    if (!res.ok || !res.session) {
      setSubmitError(res.error || 'Could not submit coaching request.');
      return;
    }
    setBookedSession(res.session);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1D5B8C] mb-1">
            Registered Cebu Instructors · Private &amp; Group Clinics
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#14261C] tracking-tight">
            Certified Tennis Coaches in Cebu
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

      {filteredCoaches.length === 0 ? (
        <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-10 text-center space-y-3">
          <p className="font-display text-xl font-bold text-[#14261C]">
            No registered coaches in this region filter yet
          </p>
          <button
            type="button"
            onClick={() => setRegionFilter('all')}
            className="px-4 py-2 rounded-lg bg-[#1B5E3F] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
          >
            View All Cebu Coaches
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredCoaches.map((coach) => (
            <article
              key={coach.id}
              className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <AvatarMedia
                      src={coach.avatarUrl}
                      alt={coach.name}
                      initials={coach.initials}
                      tone="green"
                      className="w-16 h-16 rounded-xl shrink-0"
                    />
                    <div>
                      <p className="text-xs font-medium text-[#1D5B8C] mb-0.5">
                        {coach.municipality}
                      </p>
                      <h2 className="font-display text-xl font-bold text-[#14261C]">
                        {coach.name}
                      </h2>
                      <p className="text-xs text-[#4A5D52]">{coach.certification}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-lg font-bold text-[#1B5E3F] tabular-nums">
                      ₱{coach.hourlyRatePhp}/hr
                    </p>
                    <p className="text-xs text-[#14261C] inline-flex items-center gap-1 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#1B5E3F] text-[#1B5E3F]" />
                      {coach.rating.toFixed(1)}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-[#4A5D52] leading-relaxed">{coach.bio}</p>

                <div className="text-xs text-[#14261C] space-y-1.5 pt-3 border-t border-[#E2DDD0]">
                  <p>
                    <span className="text-[#4A5D52]">Specialties:</span>{' '}
                    {coach.specialties.join(' · ')}
                  </p>
                  <p>
                    <span className="text-[#4A5D52]">Home Courts:</span>{' '}
                    {coach.trainingCourts.join(' · ')}
                  </p>
                  <p className="tabular-nums">
                    <span className="text-[#4A5D52]">Experience:</span> {coach.yearsExperience}{' '}
                    years · {coach.studentsCoached} Cebu students coached
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-[#E2DDD0]">
                <span className="text-xs text-[#4A5D52] truncate">{coach.availability}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onMessageCoach(coach)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#E2DDD0] bg-[#FAF7F0] hover:bg-[#F3EFE4] text-[#14261C] text-xs font-semibold cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-[#1D5B8C]" />
                    Message
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenCoach(coach)}
                    className="px-4 py-2 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Profile &amp; Request
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Coach Profile & Session Request Modal */}
      {selectedCoach && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="coach-modal-title"
          className="fixed inset-0 z-50 bg-[#14261C]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[#FAF7F0] border border-[#E2DDD0] rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 z-10 bg-[#FAF7F0] border-b border-[#E2DDD0] px-6 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <AvatarMedia
                  src={selectedCoach.avatarUrl}
                  alt={selectedCoach.name}
                  initials={selectedCoach.initials}
                  className="w-12 h-12 rounded-xl"
                />
                <div>
                  <h3
                    id="coach-modal-title"
                    className="font-display text-xl font-bold text-[#14261C]"
                  >
                    {selectedCoach.name}
                  </h3>
                  <p className="text-xs text-[#1D5B8C]">{selectedCoach.certification}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close coach profile"
                onClick={() => setSelectedCoach(null)}
                className="w-10 h-10 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-4 text-xs">
                <div className="space-y-2">
                  <p className="font-bold text-[#14261C] text-sm">Contact Details</p>
                  <p className="flex items-center gap-2 text-[#14261C]">
                    <Phone className="w-3.5 h-3.5 text-[#1B5E3F]" />
                    <span>{selectedCoach.phone}</span>
                  </p>
                  <p className="flex items-center gap-2 text-[#14261C]">
                    <Mail className="w-3.5 h-3.5 text-[#1B5E3F]" />
                    <span>{selectedCoach.email}</span>
                  </p>
                  <p className="flex items-center gap-2 text-[#4A5D52]">
                    <MapPin className="w-3.5 h-3.5 text-[#1D5B8C]" />
                    <span>{selectedCoach.municipality}</span>
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="font-bold text-[#14261C] text-sm">Coaching Credentials</p>
                  <p className="flex items-center gap-2 text-[#4A5D52] tabular-nums">
                    <Award className="w-3.5 h-3.5 text-[#1B5E3F]" />
                    <span>
                      {selectedCoach.yearsExperience} yrs · {selectedCoach.studentsCoached} players
                    </span>
                  </p>
                  <p className="text-[#4A5D52]">{selectedCoach.availability}</p>
                  <p className="font-mono text-base font-bold text-[#1B5E3F] tabular-nums">
                    ₱{selectedCoach.hourlyRatePhp}.00 / hour
                  </p>
                </div>
              </div>

              {bookedSession ? (
                <div className="bg-[#1D5B8C]/10 border border-[#1D5B8C]/30 rounded-xl p-6 text-center space-y-2">
                  <Clock className="w-9 h-9 text-[#1D5B8C] mx-auto" />
                  <h4 className="font-display text-lg font-bold text-[#14261C]">
                    Pending Request Sent to Coach
                  </h4>
                  <p className="text-xs text-[#4A5D52]">
                    Your request for {bookedSession.focusArea} with {bookedSession.coachName} at{' '}
                    {bookedSession.courtName} on {bookedSession.date} ({bookedSession.timeSlot}) is
                    pending coach confirmation.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-5 space-y-4"
                >
                  <h4 className="font-display text-lg font-bold text-[#14261C]">
                    Request a Training Session
                  </h4>

                  {submitError && (
                    <div className="bg-red-50 border border-red-200 text-red-900 rounded-lg px-3 py-2 text-xs">
                      {submitError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[#14261C]">Training Court</span>
                      <select
                        value={courtName}
                        onChange={(e) => setCourtName(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                      >
                        {selectedCoach.trainingCourts.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[#14261C]">Focus Area</span>
                      <select
                        value={focusArea}
                        onChange={(e) => setFocusArea(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                      >
                        {selectedCoach.specialties.map((sp) => (
                          <option key={sp} value={sp}>
                            {sp}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[#14261C] flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#1B5E3F]" />
                        Date
                      </span>
                      <input
                        type="date"
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-[#14261C]">Time Slot</span>
                      <select
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                      >
                        {TIME_SLOTS.map((slot) => {
                          const status = isCoachSlotUnavailable(selectedCoach.id, date, slot);
                          return (
                            <option key={slot} value={slot} disabled={status.unavailable}>
                              {slot} {status.unavailable ? `(${status.reason})` : ''}
                            </option>
                          );
                        })}
                      </select>
                    </label>
                  </div>

                  {!currentUser ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCoach(null);
                        onRequireLogin();
                      }}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#1D5B8C] hover:bg-[#16466D] text-[#FAF7F0] text-sm font-semibold cursor-pointer"
                    >
                      Log In to Request Coaching Session
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-2.5 px-4 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] disabled:opacity-60 text-[#FAF7F0] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      {submitting
                        ? 'Sending Pending Request...'
                        : `Send Coaching Request (₱${selectedCoach.hourlyRatePhp})`}
                    </button>
                  )}
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
