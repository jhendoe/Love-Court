import {
  AdvancedMarker,
  Map as GoogleMapView,
  MapMouseEvent,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {CheckCircle2, MapPin, Search, ShieldCheck} from 'lucide-react';
import {FormEvent, useState} from 'react';
import {CEBU_REGION_LABELS} from '../data/cebuCommunityData';
import {AuthAccount, CebuRegion, RegisteredCourt} from '../types/lovecourt';

interface RegisterCourtViewProps {
  hasMapsKey: boolean;
  currentUser: AuthAccount | null;
  onRequireLogin: () => void;
  onRegisterCourt: (input: {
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
  }) => Promise<{ok: boolean; error?: string; court?: RegisteredCourt}>;
  onDoneNavigate: () => void;
}

const CEBU_BOUNDS = {
  south: 9.4,
  west: 123.3,
  north: 11.3,
  east: 124.1,
};

function isInsideCebuBox(lat: number, lng: number) {
  return (
    lat >= CEBU_BOUNDS.south &&
    lat <= CEBU_BOUNDS.north &&
    lng >= CEBU_BOUNDS.west &&
    lng <= CEBU_BOUNDS.east
  );
}

export function RegisterCourtView({
  hasMapsKey,
  currentUser,
  onRequireLogin,
  onRegisterCourt,
  onDoneNavigate,
}: RegisterCourtViewProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const [pinPos, setPinPos] = useState<{lat: number; lng: number}>({
    lat: 10.3157,
    lng: 123.8854,
  });
  const [placeQuery, setPlaceQuery] = useState('');
  const [searchingPlace, setSearchingPlace] = useState(false);
  const [googlePlaceId, setGooglePlaceId] = useState<string | undefined>(undefined);
  const [mapNotice, setMapNotice] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [municipality, setMunicipality] = useState(currentUser?.municipality || 'Cebu City');
  const [region, setRegion] = useState<Exclude<CebuRegion, 'all'>>(
    currentUser?.region || 'cebu_city'
  );
  const [verificationRef, setVerificationRef] = useState('');
  const [surfaceType, setSurfaceType] = useState<'Hard Court' | 'Shell / Clay' | 'Indoor Hard'>(
    'Hard Court'
  );
  const [courtCount, setCourtCount] = useState(2);
  const [hourlyRatePhp, setHourlyRatePhp] = useState(450);
  const [phone, setPhone] = useState(currentUser?.phone || '+63 32 555 0100');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [website, setWebsite] = useState('');
  const [openingHours, setOpeningHours] = useState('06:00 - 21:00 Daily');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifiedCourt, setVerifiedCourt] = useState<RegisteredCourt | null>(null);

  const handleMapClick = (e: MapMouseEvent) => {
    const latLng = e.detail.latLng;
    if (!latLng) return;
    if (!isInsideCebuBox(latLng.lat, latLng.lng)) {
      setMapNotice('Pin must remain strictly inside Cebu City or Cebu Province.');
      return;
    }
    setMapNotice(null);
    setPinPos({lat: Number(latLng.lat.toFixed(6)), lng: Number(latLng.lng.toFixed(6))});
  };

  const handleSearchGooglePlaces = async () => {
    if (!placesLib || !placeQuery.trim()) return;
    setSearchingPlace(true);
    setMapNotice(null);
    try {
      const {places} = await placesLib.Place.searchByText({
        textQuery: `${placeQuery} Cebu`,
        fields: [
          'id',
          'displayName',
          'formattedAddress',
          'location',
          'nationalPhoneNumber',
          'websiteURI',
        ],
        locationRestriction: CEBU_BOUNDS,
        region: 'ph',
        language: 'en',
        maxResultCount: 3,
      });
      const match = places[0];
      if (!match || !match.location) {
        setMapNotice('No matching venue found inside Cebu. Click the map directly to place your pin.');
        return;
      }
      const lat =
        typeof match.location.lat === 'function' ? match.location.lat() : Number(match.location.lat);
      const lng =
        typeof match.location.lng === 'function' ? match.location.lng() : Number(match.location.lng);
      if (!isInsideCebuBox(lat, lng)) {
        setMapNotice('Matched venue falls outside Cebu bounds. Please pin inside Cebu.');
        return;
      }
      setPinPos({lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6))});
      setGooglePlaceId(match.id ?? undefined);
      if (match.displayName && !name) setName(match.displayName);
      if (match.formattedAddress) setAddress(match.formattedAddress);
      if (match.nationalPhoneNumber) setPhone(match.nationalPhoneNumber);
      if (match.websiteURI) setWebsite(match.websiteURI);
      if (map) {
        map.panTo({lat, lng});
        map.setZoom(15);
      }
      setMapNotice('Google Maps venue matched and pinned. Review details and submit verification.');
    } catch (err) {
      setMapNotice(err instanceof Error ? err.message : 'Places lookup failed.');
    } finally {
      setSearchingPlace(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!currentUser) {
      onRequireLogin();
      return;
    }
    if (!isInsideCebuBox(pinPos.lat, pinPos.lng)) {
      setError('Court coordinates must be inside Cebu Province bounds.');
      return;
    }
    setSubmitting(true);
    const res = await onRegisterCourt({
      name,
      address,
      municipality,
      region,
      lat: pinPos.lat,
      lng: pinPos.lng,
      googlePlaceId,
      verificationRef,
      surfaceType,
      courtCount,
      hourlyRatePhp,
      phone,
      email,
      website: website || undefined,
      openingHours,
    });
    setSubmitting(false);
    if (!res.ok || !res.court) {
      setError(res.error || 'Could not register court.');
      return;
    }
    setVerifiedCourt(res.court);
  };

  if (!currentUser) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-14">
        <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-8 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-[#1B5E3F] mx-auto" />
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#14261C]">
            Sign in to Register Your Cebu Tennis Court
          </h1>
          <p className="text-sm text-[#4A5D52] max-w-lg mx-auto">
            Create an account or log in first so your court admin dashboard can receive booking
            requests, confirm or reject slots, and sync with Google Calendar.
          </p>
          <button
            type="button"
            onClick={onRequireLogin}
            className="px-6 py-2.5 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-sm font-semibold cursor-pointer"
          >
            Log In or Create Account
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div>
        <p className="text-xs font-medium text-[#1D5B8C] mb-1">
          Google Maps Verification · Cebu Court Partner Onboarding
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#14261C] tracking-tight">
          Register &amp; Verify Your Cebu Court
        </h1>
        <p className="text-sm text-[#4A5D52] mt-2 max-w-2xl">
          Search for your venue or click anywhere inside Cebu on the map to drop your verified pin,
          then submit your court details and permit/club reference.
        </p>
      </div>

      {verifiedCourt ? (
        <div className="bg-[#FFFFFF] border border-[#1B5E3F]/40 rounded-2xl p-8 text-center max-w-2xl mx-auto space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#1B5E3F] mx-auto" />
          <h2 className="font-display text-2xl font-bold text-[#14261C]">
            {verifiedCourt.name} is Verified &amp; Live on Love Court
          </h2>
          <p className="text-sm text-[#4A5D52]">
            Pinned at{' '}
            <span className="font-mono text-[#14261C]">
              {verifiedCourt.lat.toFixed(4)}, {verifiedCourt.lng.toFixed(4)}
            </span>{' '}
            in {verifiedCourt.municipality}. Players can now view your court profile, check your
            live calendar, and send booking requests for your approval.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onDoneNavigate}
              className="px-5 py-2.5 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-sm font-semibold cursor-pointer"
            >
              Open Court Admin &amp; Requests
            </button>
            <button
              type="button"
              onClick={() => setVerifiedCourt(null)}
              className="px-5 py-2.5 rounded-lg border border-[#E2DDD0] bg-[#FAF7F0] text-sm font-semibold text-[#14261C] cursor-pointer"
            >
              Register Another Court
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Map Verification Panel */}
          <div className="lg:col-span-6 bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-[#14261C] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#1B5E3F]" />
                1. Pin Location on Cebu Google Map
              </h2>
              <span className="font-mono text-xs text-[#1D5B8C] tabular-nums">
                {pinPos.lat.toFixed(4)}, {pinPos.lng.toFixed(4)}
              </span>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#4A5D52] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={placeQuery}
                  onChange={(e) => setPlaceQuery(e.target.value)}
                  placeholder="Lookup venue in Cebu via Google Places..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                />
              </div>
              <button
                type="button"
                disabled={searchingPlace || !hasMapsKey}
                onClick={() => void handleSearchGooglePlaces()}
                className="px-4 py-2 rounded-lg bg-[#1D5B8C] hover:bg-[#16466D] disabled:opacity-50 text-[#FAF7F0] text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                {searchingPlace ? 'Searching...' : 'Verify Venue'}
              </button>
            </div>

            {mapNotice && (
              <p className="text-xs text-[#1D5B8C] bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg px-3 py-2">
                {mapNotice}
              </p>
            )}

            {hasMapsKey ? (
              <div className="h-[380px] w-full rounded-xl overflow-hidden border border-[#E2DDD0]">
                <GoogleMapView
                  mapId="DEMO_MAP_ID"
                  defaultCenter={pinPos}
                  defaultZoom={12}
                  gestureHandling="greedy"
                  restriction={{latLngBounds: CEBU_BOUNDS, strictBounds: false}}
                  onClick={handleMapClick}
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  style={{width: '100%', height: '100%'}}
                >
                  <AdvancedMarker position={pinPos} title="Your Cebu Tennis Court Pin">
                    <Pin background="#1B5E3F" borderColor="#0E3824" glyphColor="#FAF7F0" scale={1.15} />
                  </AdvancedMarker>
                </GoogleMapView>
              </div>
            ) : (
              <div className="h-[300px] rounded-xl bg-[#F3EFE4] border border-[#E2DDD0] flex flex-col items-center justify-center p-6 text-center text-xs text-[#4A5D52]">
                Google Maps API key required for live interactive pin placement.
              </div>
            )}

            <p className="text-xs text-[#4A5D52]">
              Click anywhere on the Cebu map to move the green pin to your exact court entrance.
            </p>
          </div>

          {/* Court Verification Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-6 bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#14261C] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#1B5E3F]" />
              2. Court Profile &amp; Verification Details
            </h2>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-900 rounded-lg px-4 py-2.5 text-xs">
                {error}
              </div>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#14261C]">Court / Club Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Lahug Sunset Tennis Club"
                className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#14261C]">Full Cebu Address</span>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Barangay, Street, City/Municipality, Cebu"
                className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#14261C]">Municipality / City</span>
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
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[#14261C]">
                Verification Reference (DTI / Barangay / Mayor&apos;s Permit or PHILTA Club ID)
              </span>
              <input
                type="text"
                required
                value={verificationRef}
                onChange={(e) => setVerificationRef(e.target.value)}
                placeholder="e.g. CEBU-BP-2026-4412 or PHILTA-CEBU-089"
                className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#14261C]">Surface</span>
                <select
                  value={surfaceType}
                  onChange={(e) =>
                    setSurfaceType(
                      e.target.value as 'Hard Court' | 'Shell / Clay' | 'Indoor Hard'
                    )
                  }
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                >
                  <option value="Hard Court">Hard Court</option>
                  <option value="Shell / Clay">Shell / Clay</option>
                  <option value="Indoor Hard">Indoor Hard</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#14261C]">Court Count</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={courtCount}
                  onChange={(e) => setCourtCount(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#14261C]">Rate (PHP/hr)</span>
                <input
                  type="number"
                  min={100}
                  step={50}
                  value={hourlyRatePhp}
                  onChange={(e) => setHourlyRatePhp(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#14261C]">Contact Phone</span>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#14261C]">Contact Email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#14261C]">Opening Hours</span>
                <input
                  type="text"
                  value={openingHours}
                  onChange={(e) => setOpeningHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#14261C]">Website (Optional)</span>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-5 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] disabled:opacity-60 text-[#FAF7F0] text-sm font-semibold transition-colors cursor-pointer"
            >
              {submitting ? 'Verifying Court on Love Court...' : 'Verify & Publish Court'}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
