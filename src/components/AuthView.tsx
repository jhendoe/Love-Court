import {Building2, CheckCircle2, Lock, Mail, MapPin, ShieldCheck, User, Users} from 'lucide-react';
import {FormEvent, useState} from 'react';
import {CEBU_REGION_LABELS} from '../data/cebuCommunityData';
import {AuthAccount, CebuRegion, UserRole} from '../types/lovecourt';

interface AuthViewProps {
  initialTab?: 'login' | 'register';
  bannerMessage?: string | null;
  onLogin: (email: string, password: string) => Promise<{ok: boolean; error?: string; account?: AuthAccount}>;
  onRegister: (input: {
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
  }) => Promise<{ok: boolean; error?: string; account?: AuthAccount}>;
  onSuccess: (account: AuthAccount) => void;
}

const ROLE_OPTIONS: {
  id: UserRole;
  title: string;
  subtitle: string;
  icon: typeof User;
}[] = [
  {
    id: 'player',
    title: 'Tennis Player',
    subtitle: 'Book Cebu courts, join Love Explore matchmaking, track stats & kudos.',
    icon: Users,
  },
  {
    id: 'coach',
    title: 'Tennis Coach',
    subtitle: 'Accept coaching bookings, sync Google Calendar, and use Love Explore.',
    icon: ShieldCheck,
  },
  {
    id: 'court_owner',
    title: 'Register My Court',
    subtitle: 'Pin & verify your Cebu court on Google Maps, manage requests & calendar.',
    icon: Building2,
  },
];

export function AuthView({
  initialTab = 'login',
  bannerMessage,
  onLogin,
  onRegister,
  onSuccess,
}: AuthViewProps) {
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register fields
  const [role, setRole] = useState<UserRole>('player');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [age, setAge] = useState(25);
  const [municipality, setMunicipality] = useState('Cebu City');
  const [region, setRegion] = useState<Exclude<CebuRegion, 'all'>>('cebu_city');
  const [phone, setPhone] = useState('');
  const [ntrp, setNtrp] = useState(3.5);
  const [playStyle, setPlayStyle] = useState('All-Court');
  const [preferredHand, setPreferredHand] = useState<'Right-handed' | 'Left-handed'>('Right-handed');
  const [bio, setBio] = useState('');
  const [courtDatePrompt, setCourtDatePrompt] = useState('');
  const [certification, setCertification] = useState('PHILTA / PTR Certified Instructor');
  const [hourlyRatePhp, setHourlyRatePhp] = useState(800);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await onLogin(loginEmail, loginPassword);
    setSubmitting(false);
    if (!res.ok || !res.account) {
      setError(res.error || 'Could not log in.');
      return;
    }
    onSuccess(res.account);
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setSubmitting(true);
    const res = await onRegister({
      email,
      password,
      role,
      fullName,
      age,
      municipality,
      region,
      ntrp,
      playStyle,
      preferredHand,
      bio,
      courtDatePrompt,
      phone,
      certification,
      hourlyRatePhp,
    });
    setSubmitting(false);
    if (!res.ok || !res.account) {
      setError(res.error || 'Registration failed.');
      return;
    }
    onSuccess(res.account);
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      {bannerMessage && (
        <div className="mb-6 bg-[#1D5B8C]/10 border border-[#1D5B8C]/30 rounded-xl px-5 py-3.5 text-sm text-[#14261C] flex items-center gap-3">
          <Lock className="w-4 h-4 text-[#1D5B8C] shrink-0" />
          <span>{bannerMessage}</span>
        </div>
      )}

      <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl overflow-hidden shadow-sm">
        <div className="border-b border-[#E2DDD0] bg-[#FAF7F0] px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#1B5E3F]">Love Court · Cebu Tennis Network</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14261C]">
              {tab === 'login' ? 'Sign in to Love Court' : 'Create your Love Court Account'}
            </h1>
          </div>

          <div className="inline-flex p-1 bg-[#F3EFE4] border border-[#E2DDD0] rounded-lg self-start">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                tab === 'login'
                  ? 'bg-[#FFFFFF] text-[#14261C] shadow-sm'
                  : 'text-[#4A5D52] hover:text-[#14261C]'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError(null);
              }}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                tab === 'register'
                  ? 'bg-[#FFFFFF] text-[#14261C] shadow-sm'
                  : 'text-[#4A5D52] hover:text-[#14261C]'
              }`}
            >
              Create Account
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {error && (
            <div className="mb-5 bg-red-50 border border-red-200 text-red-900 rounded-xl px-4 py-3 text-xs font-medium">
              {error}
            </div>
          )}

          {tab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="max-w-md space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#14261C] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#1B5E3F]" />
                  Email Address
                </span>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="player@cebutennis.ph"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-[#14261C] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#1B5E3F]" />
                  Password
                </span>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-5 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] disabled:opacity-60 text-[#FAF7F0] text-sm font-semibold transition-colors cursor-pointer"
              >
                {submitting ? 'Signing in...' : 'Log In to Love Court'}
              </button>

              <p className="text-xs text-[#4A5D52] pt-2">
                New to Love Court Cebu?{' '}
                <button
                  type="button"
                  onClick={() => setTab('register')}
                  className="text-[#1D5B8C] font-semibold hover:underline cursor-pointer"
                >
                  Create an account as Player, Coach, or Court Owner
                </button>
              </p>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-6">
              {/* Role Selection Prompt */}
              <div className="space-y-2.5">
                <p className="text-sm font-bold text-[#14261C]">
                  How will you use Love Court?
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {ROLE_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = role === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRole(opt.id)}
                        className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1B5E3F]/8 border-[#1B5E3F] ring-1 ring-[#1B5E3F]'
                            : 'bg-[#FAF7F0] border-[#E2DDD0] hover:border-[#1B5E3F]/50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <Icon
                            className={`w-5 h-5 ${active ? 'text-[#1B5E3F]' : 'text-[#1D5B8C]'}`}
                          />
                          {active && <CheckCircle2 className="w-4 h-4 text-[#1B5E3F]" />}
                        </div>
                        <p className="font-display text-base font-bold text-[#14261C]">
                          {opt.title}
                        </p>
                        <p className="text-xs text-[#4A5D52] mt-1 leading-relaxed">
                          {opt.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#14261C]">Full Name</span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Bianca Villanueva"
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#14261C]">Email Address</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="bianca@cebu.ph"
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#14261C]">
                    Password (6+ characters)
                  </span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#14261C]">
                    Phone / Viber Number
                  </span>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+63 917 555 0100"
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#14261C] flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#1D5B8C]" />
                    Cebu City / Municipality
                  </span>
                  <input
                    type="text"
                    required
                    value={municipality}
                    onChange={(e) => setMunicipality(e.target.value)}
                    placeholder="Cebu City, Mactan, Danao, Moalboal..."
                    className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-[#14261C]">Cebu Area</span>
                  <select
                    value={region}
                    onChange={(e) =>
                      setRegion(e.target.value as Exclude<CebuRegion, 'all'>)
                    }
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
              </div>

              {(role === 'player' || role === 'coach') && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#E2DDD0]">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#14261C]">Age (18+)</span>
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
                    <span className="text-xs font-semibold text-[#14261C]">NTRP Rating</span>
                    <select
                      value={ntrp}
                      onChange={(e) => setNtrp(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                    >
                      {[2.5, 3.0, 3.5, 4.0, 4.5, 5.0, 5.5].map((n) => (
                        <option key={n} value={n}>
                          {n.toFixed(1)}
                        </option>
                      ))}
                    </select>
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
                  <label className="block space-y-1 sm:col-span-1">
                    <span className="text-xs font-semibold text-[#14261C]">Preferred Hand</span>
                    <select
                      value={preferredHand}
                      onChange={(e) =>
                        setPreferredHand(e.target.value as 'Right-handed' | 'Left-handed')
                      }
                      className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                    >
                      <option value="Right-handed">Right-handed</option>
                      <option value="Left-handed">Left-handed</option>
                    </select>
                  </label>
                  <label className="block space-y-1 sm:col-span-2">
                    <span className="text-xs font-semibold text-[#14261C]">
                      Love Explore Prompt (Ideal Court Date)
                    </span>
                    <input
                      type="text"
                      value={courtDatePrompt}
                      onChange={(e) => setCourtDatePrompt(e.target.value)}
                      placeholder="Sunset singles rally followed by cold buko juice..."
                      className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                    />
                  </label>
                </div>
              )}

              {role === 'coach' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E2DDD0]">
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#14261C]">
                      Coaching Certification
                    </span>
                    <input
                      type="text"
                      required
                      value={certification}
                      onChange={(e) => setCertification(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-[#14261C]">
                      Hourly Coaching Rate (PHP)
                    </span>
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
                <span className="text-xs font-semibold text-[#14261C]">Bio</span>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell Cebu players or students about your tennis background..."
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                />
              </label>

              {role === 'court_owner' && (
                <p className="text-xs text-[#1D5B8C] bg-[#1D5B8C]/8 border border-[#1D5B8C]/20 rounded-lg px-4 py-2.5">
                  Next step after account creation: pin and verify your tennis court directly on
                  the Cebu Google Map so players can view its schedule and send booking requests.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-7 py-2.5 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] disabled:opacity-60 text-[#FAF7F0] text-sm font-semibold transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Creating Account...'
                  : role === 'court_owner'
                    ? 'Create Account & Verify Court on Map'
                    : 'Create Account'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
