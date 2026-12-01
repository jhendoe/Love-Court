import {Building2, CheckCircle2, LogOut, MapPin, Settings, UserPen} from 'lucide-react';
import {FormEvent, useState} from 'react';
import {CEBU_REGION_LABELS} from '../data/cebuCommunityData';
import {connectGoogleCalendar, disconnectGoogleCalendar, getGoogleCalendarToken} from '../lib/googleCalendar';
import {AuthAccount, CebuRegion} from '../types/lovecourt';

interface ProfileSettingsViewProps {
  mode: 'profile' | 'settings';
  currentUser: AuthAccount | null;
  onUpdateProfile: (updates: Partial<AuthAccount>) => Promise<{ok: boolean; error?: string}>;
  onNavigateRegisterCourt: () => void;
  onLogout: () => void;
  onRequireLogin: () => void;
}

export function ProfileSettingsView({
  mode,
  currentUser,
  onUpdateProfile,
  onNavigateRegisterCourt,
  onLogout,
  onRequireLogin,
}: ProfileSettingsViewProps) {
  const [editing, setEditing] = useState(mode === 'profile');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [gcalConnected, setGcalConnected] = useState(Boolean(getGoogleCalendarToken()));

  const [fullName, setFullName] = useState(currentUser?.fullName ?? '');
  const [age, setAge] = useState(currentUser?.age ?? 25);
  const [municipality, setMunicipality] = useState(currentUser?.municipality ?? 'Cebu City');
  const [region, setRegion] = useState<Exclude<CebuRegion, 'all'>>(
    currentUser?.region ?? 'cebu_city'
  );
  const [ntrp, setNtrp] = useState(currentUser?.ntrp ?? 3.5);
  const [playStyle, setPlayStyle] = useState(currentUser?.playStyle ?? 'All-Court');
  const [preferredHand, setPreferredHand] = useState<'Right-handed' | 'Left-handed'>(
    currentUser?.preferredHand ?? 'Right-handed'
  );
  const [homeCourt, setHomeCourt] = useState(currentUser?.homeCourt ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [bio, setBio] = useState(currentUser?.bio ?? '');
  const [courtDatePrompt, setCourtDatePrompt] = useState(currentUser?.courtDatePrompt ?? '');
  const [certification, setCertification] = useState(currentUser?.certification ?? '');
  const [hourlyRatePhp, setHourlyRatePhp] = useState(currentUser?.hourlyRatePhp ?? 750);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    currentUser?.notificationsEnabled ?? true
  );
  const [showInLoveExplore, setShowInLoveExplore] = useState(
    currentUser?.showInLoveExplore ?? true
  );

  if (!currentUser) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-14">
        <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#14261C]">
            Sign in to Manage Your Profile &amp; Settings
          </h1>
          <button
            type="button"
            onClick={onRequireLogin}
            className="px-6 py-2.5 rounded-lg bg-[#1B5E3F] text-[#FAF7F0] text-sm font-semibold cursor-pointer"
          >
            Log In or Create Account
          </button>
        </div>
      </section>
    );
  }

  const roleLabel =
    currentUser.role === 'court_owner'
      ? 'Court Owner / Admin'
      : currentUser.role === 'coach'
        ? 'Certified Tennis Coach'
        : 'Tennis Player';

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    const res = await onUpdateProfile({
      fullName,
      age,
      municipality,
      region,
      ntrp,
      playStyle,
      preferredHand,
      homeCourt,
      phone,
      bio,
      courtDatePrompt,
      certification,
      hourlyRatePhp,
    });
    setSaving(false);
    setFeedback(res.ok ? 'Profile saved to Love Court database.' : res.error || 'Update failed.');
  };

  const handleSaveSettings = async (nextNotify: boolean, nextExplore: boolean) => {
    setNotificationsEnabled(nextNotify);
    setShowInLoveExplore(nextExplore);
    const res = await onUpdateProfile({
      notificationsEnabled: nextNotify,
      showInLoveExplore: nextExplore,
    });
    setFeedback(res.ok ? 'Preferences updated.' : res.error || 'Could not update settings.');
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-[#1B5E3F] text-[#FAF7F0] font-display text-2xl font-bold flex items-center justify-center shrink-0">
            {currentUser.initials}
          </div>
          <div>
            <p className="text-xs font-semibold text-[#1D5B8C]">
              {roleLabel} · {currentUser.municipality}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14261C]">
              {currentUser.fullName}
            </h1>
            <p className="text-xs text-[#4A5D52]">{currentUser.email}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onNavigateRegisterCourt}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D5B8C] hover:bg-[#16466D] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
          >
            <Building2 className="w-4 h-4" />
            Register Your Court
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E2DDD0] bg-[#FAF7F0] hover:bg-[#F3EFE4] text-xs font-semibold text-[#14261C] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {feedback && (
        <div className="bg-[#1B5E3F]/10 border border-[#1B5E3F]/30 rounded-xl px-4 py-3 text-xs font-medium text-[#14261C] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#1B5E3F]" />
          <span>{feedback}</span>
        </div>
      )}

      {mode === 'profile' ? (
        <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-[#E2DDD0] pb-4">
            <h2 className="font-display text-xl font-bold text-[#14261C] flex items-center gap-2">
              <UserPen className="w-5 h-5 text-[#1B5E3F]" />
              Profile &amp; Edit Profile
            </h2>
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="text-xs font-semibold text-[#1D5B8C] hover:underline cursor-pointer"
            >
              {editing ? 'Preview Summary' : 'Edit Fields'}
            </button>
          </div>

          {!editing ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-xs text-[#4A5D52]">Location</p>
                <p className="font-semibold text-[#14261C] flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 text-[#1B5E3F]" />
                  {currentUser.municipality} · {CEBU_REGION_LABELS[currentUser.region]}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#4A5D52]">Tennis Specs</p>
                <p className="font-semibold text-[#14261C] mt-0.5 tabular-nums">
                  NTRP {currentUser.ntrp.toFixed(1)} · {currentUser.playStyle} ·{' '}
                  {currentUser.preferredHand}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-[#4A5D52]">Bio</p>
                <p className="text-[#14261C] mt-0.5 leading-relaxed">{currentUser.bio}</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#14261C]">Full Name</span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#14261C]">Phone</span>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#14261C]">Municipality</span>
                  <input
                    type="text"
                    required
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#14261C]">Cebu Region</span>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value as Exclude<CebuRegion, 'all'>)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                  >
                    {(['cebu_city', 'metro_north', 'mactan', 'south_cebu', 'north_cebu'] as const).map(
                      (r) => (
                        <option key={r} value={r}>
                          {CEBU_REGION_LABELS[r]}
                        </option>
                      )
                    )}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#14261C]">Age</span>
                  <input
                    type="number"
                    min={18}
                    max={99}
                    value={age}
                    onChange={(e) => setAge(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#14261C]">NTRP</span>
                  <input
                    type="number"
                    step="0.5"
                    min="1.5"
                    max="7.0"
                    value={ntrp}
                    onChange={(e) => setNtrp(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#14261C]">Play Style</span>
                  <input
                    type="text"
                    value={playStyle}
                    onChange={(e) => setPlayStyle(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#14261C]">Home Court</span>
                  <input
                    type="text"
                    value={homeCourt}
                    onChange={(e) => setHomeCourt(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                  />
                </label>
              </div>

              {currentUser.role === 'coach' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E2DDD0]">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#14261C]">Certification</span>
                    <input
                      type="text"
                      value={certification}
                      onChange={(e) => setCertification(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#14261C]">Hourly Rate (PHP)</span>
                    <input
                      type="number"
                      min={200}
                      step={50}
                      value={hourlyRatePhp}
                      onChange={(e) => setHourlyRatePhp(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                    />
                  </label>
                </div>
              )}

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#14261C]">Love Explore Prompt</span>
                <input
                  type="text"
                  value={courtDatePrompt}
                  onChange={(e) => setCourtDatePrompt(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#14261C]">Bio</span>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                />
              </label>

              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] disabled:opacity-60 text-[#FAF7F0] text-sm font-semibold cursor-pointer"
              >
                {saving ? 'Saving Changes...' : 'Save Profile Changes'}
              </button>
            </form>
          )}
        </div>
      ) : (
        <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 space-y-6">
          <h2 className="font-display text-xl font-bold text-[#14261C] border-b border-[#E2DDD0] pb-3 flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#1B5E3F]" />
            Account &amp; Integration Settings
          </h2>

          <div className="space-y-4">
            <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] cursor-pointer">
              <div>
                <p className="text-sm font-bold text-[#14261C]">
                  Booking &amp; Match Message Notifications
                </p>
                <p className="text-xs text-[#4A5D52]">
                  Receive automated confirmation or rejection updates when court owners or coaches
                  review your requests.
                </p>
              </div>
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => void handleSaveSettings(e.target.checked, showInLoveExplore)}
                className="w-5 h-5 accent-[#1B5E3F]"
              />
            </label>

            <label className="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] cursor-pointer">
              <div>
                <p className="text-sm font-bold text-[#14261C]">
                  Visible in Love Explore Deck
                </p>
                <p className="text-xs text-[#4A5D52]">
                  Allow nearby Cebu players and coaches to swipe and match with your profile.
                </p>
              </div>
              <input
                type="checkbox"
                checked={showInLoveExplore}
                onChange={(e) => void handleSaveSettings(notificationsEnabled, e.target.checked)}
                className="w-5 h-5 accent-[#1B5E3F]"
              />
            </label>

            <div className="p-4 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-[#14261C]">Google Calendar Connection</p>
                <p className="text-xs text-[#4A5D52]">
                  Sync court availability or coaching sessions directly with your Google Calendar.
                </p>
              </div>
              {gcalConnected ? (
                <button
                  type="button"
                  onClick={() => {
                    void disconnectGoogleCalendar();
                    setGcalConnected(false);
                    setFeedback('Google Calendar disconnected.');
                  }}
                  className="px-4 py-2 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] text-xs font-semibold text-[#14261C] cursor-pointer"
                >
                  Disconnect Google Calendar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await connectGoogleCalendar();
                      setGcalConnected(true);
                      setFeedback('Google Calendar connected.');
                    } catch (err) {
                      setFeedback(err instanceof Error ? err.message : 'Connection failed.');
                    }
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FFFFFF] border border-[#DADCE0] text-xs font-semibold text-[#3C4043] cursor-pointer"
                >
                  Sign in with Google
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
