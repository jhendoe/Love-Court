import {
  AdvancedMarker,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMapView,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Building2,
  Calendar,
  Clock,
  ExternalLink,
  Globe,
  List,
  Lock,
  Mail,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  Phone,
  Search,
  ShieldCheck,
  SplitSquareHorizontal,
  Star,
  X,
} from 'lucide-react';
import {FormEvent, useCallback, useEffect, useMemo, useState} from 'react';
import {
  CEBU_REGION_LABELS,
  HERO_TENNIS_IMAGE,
  TIME_SLOTS,
} from '../data/cebuCommunityData';
import {
  AuthAccount,
  CebuRegion,
  CourtBooking,
  CourtPlace,
  PlayerProfile,
  RegisteredCourt,
} from '../types/lovecourt';

interface CebuCourtsExplorerProps {
  hasMapsKey: boolean;
  currentUser: AuthAccount | null;
  bookings: CourtBooking[];
  registeredCourts: RegisteredCourt[];
  players: PlayerProfile[];
  friendIds: string[];
  matchedIds: string[];
  isCourtSlotUnavailable: (
    courtId: string,
    date: string,
    timeSlot: string,
    courtNumber?: number
  ) => {unavailable: boolean; reason: string};
  onCreateBooking: (input: {
    courtId: string;
    courtName: string;
    courtAddress: string;
    municipality: string;
    courtOwnerId?: string;
    date: string;
    timeSlot: string;
    courtNumber: number;
    format: CourtBooking['format'];
    invitedPlayerId?: string;
    invitedPlayerName?: string;
    totalPhp: number;
  }) => Promise<{ok: boolean; booking?: CourtBooking; error?: string}>;
  onNavigateToExplore: () => void;
  onNavigateToRegisterCourt: () => void;
  onViewCourtCalendar: (courtId: string) => void;
  onMessageCourt: (court: CourtPlace) => void;
  onRequireLoginForBooking: () => void;
}

const CEBU_CENTER = {lat: 10.3157, lng: 123.8854};

const CEBU_BOUNDS = {
  south: 9.4,
  west: 123.3,
  north: 11.3,
  east: 124.1,
};

const REGION_CAMERA: Record<CebuRegion, {center: {lat: number; lng: number}; zoom: number}> = {
  all: {center: {lat: 10.34, lng: 123.88}, zoom: 10},
  cebu_city: {center: {lat: 10.3157, lng: 123.8854}, zoom: 13},
  metro_north: {center: {lat: 10.355, lng: 123.945}, zoom: 12},
  mactan: {center: {lat: 10.305, lng: 123.98}, zoom: 13},
  south_cebu: {center: {lat: 10.12, lng: 123.68}, zoom: 10},
  north_cebu: {center: {lat: 10.72, lng: 123.98}, zoom: 10},
};

const CEBU_MUNICIPALITIES = [
  'cebu',
  'mandaue',
  'lapu-lapu',
  'lapulapu',
  'mactan',
  'talisay',
  'consolacion',
  'liloan',
  'compostela',
  'danao',
  'carmen',
  'catmon',
  'sogod',
  'bogo',
  'san remigio',
  'medellin',
  'daanbantayan',
  'minglanilla',
  'naga',
  'san fernando',
  'carcar',
  'sibonga',
  'argao',
  'dalaguete',
  'alcoy',
  'boljoon',
  'oslob',
  'santander',
  'moalboal',
  'bantayan',
  'toledo',
  'balamban',
  'asturias',
  'tuburan',
  'barili',
  'dumanjug',
  'cordova',
];

function classifyCebuLocation(
  address: string,
  lat: number,
  lng: number
): {municipality: string; region: Exclude<CebuRegion, 'all'>} {
  const lower = address.toLowerCase();

  if (lower.includes('lapu-lapu') || lower.includes('lapulapu') || lower.includes('mactan') || lower.includes('cordova')) {
    return {
      municipality: lower.includes('cordova') ? 'Cordova, Cebu' : 'Lapu-Lapu / Mactan',
      region: 'mactan',
    };
  }
  if (lower.includes('mandaue')) {
    return {municipality: 'Mandaue City', region: 'metro_north'};
  }
  if (lower.includes('consolacion') || lower.includes('liloan') || lower.includes('compostela')) {
    const mun = lower.includes('consolacion')
      ? 'Consolacion, Cebu'
      : lower.includes('liloan')
        ? 'Liloan, Cebu'
        : 'Compostela, Cebu';
    return {municipality: mun, region: 'metro_north'};
  }
  if (
    lower.includes('danao') ||
    lower.includes('bogo') ||
    lower.includes('sogod') ||
    lower.includes('bantayan') ||
    lower.includes('daanbantayan') ||
    lower.includes('medellin') ||
    lower.includes('san remigio') ||
    lower.includes('carmen') ||
    lat >= 10.48
  ) {
    const mun = lower.includes('bogo')
      ? 'Bogo City, Cebu'
      : lower.includes('danao')
        ? 'Danao City, Cebu'
        : lower.includes('bantayan')
          ? 'Bantayan, Cebu'
          : 'North Cebu Province';
    return {municipality: mun, region: 'north_cebu'};
  }
  if (
    lower.includes('talisay') ||
    lower.includes('minglanilla') ||
    lower.includes('naga') ||
    lower.includes('carcar') ||
    lower.includes('argao') ||
    lower.includes('moalboal') ||
    lower.includes('barili') ||
    lower.includes('oslob') ||
    lower.includes('toledo') ||
    lat <= 10.27
  ) {
    const mun = lower.includes('talisay')
      ? 'Talisay City, Cebu'
      : lower.includes('carcar')
        ? 'Carcar City, Cebu'
        : lower.includes('moalboal')
          ? 'Moalboal, Cebu'
          : lower.includes('argao')
            ? 'Argao, Cebu'
            : lower.includes('naga')
              ? 'City of Naga, Cebu'
              : 'South Cebu Province';
    return {municipality: mun, region: 'south_cebu'};
  }

  return {
    municipality: lng > 123.95 ? 'Lapu-Lapu / Mactan' : 'Cebu City',
    region: lng > 123.95 ? 'mactan' : 'cebu_city',
  };
}

function isInsideCebu(lat: number, lng: number, address: string): boolean {
  const withinBox =
    lat >= CEBU_BOUNDS.south &&
    lat <= CEBU_BOUNDS.north &&
    lng >= CEBU_BOUNDS.west &&
    lng <= CEBU_BOUNDS.east;
  if (!withinBox) return false;
  const lower = address.toLowerCase();
  if (lower.includes('bohol') || lower.includes('negros') || lower.includes('leyte')) {
    return false;
  }
  return CEBU_MUNICIPALITIES.some((token) => lower.includes(token));
}

function deriveCourtSpecs(name: string, index: number): {
  surfaceType: CourtPlace['surfaceType'];
  hourlyRatePhp: number;
  courtCount: number;
} {
  const lower = name.toLowerCase();
  const isIndoor = lower.includes('indoor') || lower.includes('covered');
  const isShell = lower.includes('clay') || lower.includes('shell');
  const surfaceType: CourtPlace['surfaceType'] = isIndoor
    ? 'Indoor Hard'
    : isShell
      ? 'Shell / Clay'
      : 'Hard Court';
  const rates = [350, 450, 500, 400, 550];
  const counts = [2, 4, 3, 2, 6];
  return {
    surfaceType,
    hourlyRatePhp: rates[index % rates.length],
    courtCount: counts[index % counts.length],
  };
}

interface CourtMarkerItemProps {
  court: CourtPlace;
  isSelected: boolean;
  onSelect: (court: CourtPlace) => void;
  onOpenProfile: (court: CourtPlace) => void;
}

function CourtMarkerItem({
  court,
  isSelected,
  onSelect,
  onOpenProfile,
}: CourtMarkerItemProps) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={court.location}
        title={court.name}
        onClick={() => onSelect(court)}
        zIndex={isSelected ? 50 : court.isRegisteredPartner ? 20 : 1}
      >
        <Pin
          background={
            isSelected
              ? '#1D5B8C'
              : court.isRegisteredPartner
                ? '#0E3824'
                : '#1B5E3F'
          }
          borderColor={isSelected ? '#0F3654' : '#0E3824'}
          glyphColor="#FAF7F0"
          scale={isSelected ? 1.2 : court.isRegisteredPartner ? 1.1 : 1.0}
        />
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow
          anchor={marker}
          maxWidth={300}
          onCloseClick={() => onSelect(court)}
        >
          <div className="p-1 font-sans text-[#14261C]">
            <p className="text-xs font-medium text-[#1D5B8C] mb-0.5">
              {court.municipality}
              {court.isRegisteredPartner ? ' · Verified Partner' : ''}
            </p>
            <h4 className="font-display text-base font-bold leading-snug mb-1">
              {court.name}
            </h4>
            <p className="text-xs text-[#4A5D52] mb-2 leading-relaxed">{court.address}</p>
            <div className="flex items-center gap-2 text-xs text-[#4A5D52] mb-2.5 tabular-nums">
              {court.rating !== undefined && (
                <span className="font-semibold text-[#14261C]">★ {court.rating.toFixed(1)}</span>
              )}
              {court.rating !== undefined && <span aria-hidden="true">·</span>}
              <span>{court.surfaceType}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-semibold text-[#1B5E3F]">
                ₱{court.hourlyRatePhp}/hr
              </span>
            </div>
            {court.phone && (
              <p className="text-xs text-[#14261C] mb-2.5 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#1B5E3F]" />
                <span>{court.phone}</span>
              </p>
            )}
            <button
              type="button"
              onClick={() => onOpenProfile(court)}
              className="w-full py-1.5 px-3 rounded-md bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-xs font-semibold transition-colors cursor-pointer"
            >
              View Court Profile &amp; Book
            </button>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function CebuCourtsExplorer({
  hasMapsKey,
  currentUser,
  bookings,
  registeredCourts,
  players,
  friendIds,
  matchedIds,
  isCourtSlotUnavailable,
  onCreateBooking,
  onNavigateToExplore,
  onNavigateToRegisterCourt,
  onViewCourtCalendar,
  onMessageCourt,
  onRequireLoginForBooking,
}: CebuCourtsExplorerProps) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const apiStatus = useApiLoadingStatus();

  const [viewMode, setViewMode] = useState<'split' | 'map' | 'list'>('split');
  const [regionFilter, setRegionFilter] = useState<CebuRegion>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [placesCourts, setPlacesCourts] = useState<CourtPlace[]>([]);
  const [isLoadingCourts, setIsLoadingCourts] = useState(false);
  const [courtsError, setCourtsError] = useState<string | null>(null);

  const [selectedCourt, setSelectedCourt] = useState<CourtPlace | null>(null);
  const [profileModalCourt, setProfileModalCourt] = useState<CourtPlace | null>(null);

  // Booking form states
  const [bookingDate, setBookingDate] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [bookingSlot, setBookingSlot] = useState(TIME_SLOTS[4]);
  const [bookingCourtNum, setBookingCourtNum] = useState(1);
  const [bookingFormat, setBookingFormat] = useState<CourtBooking['format']>('Singles');
  const [invitedPlayerId, setInvitedPlayerId] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState<CourtBooking | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  const invitablePlayers = useMemo(() => {
    const priorityIds = new Set([...matchedIds, ...friendIds]);
    return players.filter((p) => priorityIds.has(p.id) || p.id === 'pl-1' || p.id === 'pl-2');
  }, [players, matchedIds, friendIds]);

  const fetchCebuCourts = useCallback(async () => {
    if (!placesLib) return;

    setIsLoadingCourts(true);
    setCourtsError(null);

    const queries = [
      'tennis court Cebu City',
      'tennis club Mandaue Lapu-Lapu Talisay Cebu',
      'tennis court Danao Carcar Moalboal Toledo Bogo Cebu',
    ];

    try {
      const resultsById: Record<string, CourtPlace> = {};
      let counter = 0;

      for (const textQuery of queries) {
        try {
          const {places} = await placesLib.Place.searchByText({
            textQuery,
            fields: [
              'id',
              'displayName',
              'formattedAddress',
              'location',
              'rating',
              'userRatingCount',
              'nationalPhoneNumber',
              'internationalPhoneNumber',
              'websiteURI',
              'regularOpeningHours',
              'photos',
              'googleMapsURI',
            ],
            locationRestriction: CEBU_BOUNDS,
            region: 'ph',
            language: 'en',
            maxResultCount: 12,
          });

          for (const place of places) {
            if (!place.id || !place.location || !place.displayName) continue;
            const lat =
              typeof place.location.lat === 'function'
                ? place.location.lat()
                : Number(place.location.lat);
            const lng =
              typeof place.location.lng === 'function'
                ? place.location.lng()
                : Number(place.location.lng);
            const address = place.formattedAddress ?? 'Cebu, Philippines';

            if (!isInsideCebu(lat, lng, address)) continue;
            if (resultsById[place.id]) continue;

            const {municipality, region} = classifyCebuLocation(address, lat, lng);
            const specs = deriveCourtSpecs(place.displayName, counter++);
            const photoUrl = place.photos?.[0]?.getURI({maxWidth: 800, maxHeight: 500});

            resultsById[place.id] = {
              id: place.id,
              name: place.displayName,
              address,
              municipality,
              region,
              location: {lat, lng},
              rating: place.rating ?? undefined,
              userRatingCount: place.userRatingCount ?? undefined,
              phone:
                place.nationalPhoneNumber ||
                place.internationalPhoneNumber ||
                undefined,
              website: place.websiteURI ?? undefined,
              googleMapsUri: place.googleMapsURI ?? undefined,
              openingHours: place.regularOpeningHours?.weekdayDescriptions ?? undefined,
              photoUrl,
              ...specs,
            };
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT')) {
            window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
            throw err;
          }
        }
      }

      const list = Object.values(resultsById);
      setPlacesCourts(list);
      if (list.length > 0 && !selectedCourt) {
        setSelectedCourt(list[0]);
      }
    } catch (err) {
      setCourtsError(
        err instanceof Error
          ? err.message
          : 'Unable to load Cebu tennis courts from Google Maps Places right now.'
      );
    } finally {
      setIsLoadingCourts(false);
    }
  }, [placesLib, selectedCourt]);

  useEffect(() => {
    if (hasMapsKey && placesLib && placesCourts.length === 0 && !isLoadingCourts) {
      void fetchCebuCourts();
    }
  }, [hasMapsKey, placesLib, placesCourts.length, isLoadingCourts, fetchCebuCourts]);

  // Merge Verified Love Court Partner courts + Google Places courts
  const courts = useMemo(() => {
    const partnerPlaces: CourtPlace[] = registeredCourts.map((rc) => ({
      id: rc.id,
      name: rc.name,
      address: rc.address,
      municipality: rc.municipality,
      region: rc.region,
      location: {lat: rc.lat, lng: rc.lng},
      phone: rc.phone,
      email: rc.email,
      website: rc.website,
      openingHours: [rc.openingHours],
      surfaceType: rc.surfaceType,
      hourlyRatePhp: rc.hourlyRatePhp,
      courtCount: rc.courtCount,
      isRegisteredPartner: true,
      ownerAccountId: rc.ownerAccountId,
      ownerName: rc.ownerName,
      isVerified: rc.isVerified,
    }));
    return [...partnerPlaces, ...placesCourts];
  }, [registeredCourts, placesCourts]);

  const handleRegionChange = (region: CebuRegion) => {
    setRegionFilter(region);
    if (map) {
      const target = REGION_CAMERA[region];
      map.panTo(target.center);
      map.setZoom(target.zoom);
    }
  };

  const filteredCourts = useMemo(() => {
    return courts.filter((court) => {
      if (regionFilter !== 'all' && court.region !== regionFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          court.name.toLowerCase().includes(q) ||
          court.municipality.toLowerCase().includes(q) ||
          court.address.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [courts, regionFilter, searchQuery]);

  const handleSelectCourtPin = (court: CourtPlace) => {
    setSelectedCourt((prev) => (prev?.id === court.id ? null : court));
    if (map) {
      map.panTo(court.location);
      if ((map.getZoom() ?? 10) < 13) {
        map.setZoom(13);
      }
    }
  };

  const handleOpenCourtProfile = (court: CourtPlace) => {
    setSelectedCourt(court);
    setProfileModalCourt(court);
    setBookingSuccess(null);
    setBookingError(null);
    if (map) {
      map.panTo(court.location);
    }
  };

  const handleConfirmBooking = async (e: FormEvent) => {
    e.preventDefault();
    if (!profileModalCourt) return;
    if (!currentUser) {
      setProfileModalCourt(null);
      onRequireLoginForBooking();
      return;
    }

    const slotCheck = isCourtSlotUnavailable(
      profileModalCourt.id,
      bookingDate,
      bookingSlot,
      bookingCourtNum
    );
    if (slotCheck.unavailable) {
      setBookingError(`${slotCheck.reason}: please choose an open date or time slot.`);
      return;
    }

    setBookingError(null);
    setSubmittingBooking(true);
    const invited = players.find((p) => p.id === invitedPlayerId);
    const res = await onCreateBooking({
      courtId: profileModalCourt.id,
      courtName: profileModalCourt.name,
      courtAddress: profileModalCourt.address,
      municipality: profileModalCourt.municipality,
      courtOwnerId: profileModalCourt.ownerAccountId,
      date: bookingDate,
      timeSlot: bookingSlot,
      courtNumber: bookingCourtNum,
      format: bookingFormat,
      invitedPlayerId: invited?.id,
      invitedPlayerName: invited?.name,
      totalPhp: profileModalCourt.hourlyRatePhp,
    });
    setSubmittingBooking(false);
    if (!res.ok || !res.booking) {
      setBookingError(res.error || 'Could not submit booking request.');
      return;
    }
    setBookingSuccess(res.booking);
  };

  const scrollToFinder = () => {
    document.getElementById('court-finder')?.scrollIntoView({behavior: 'smooth'});
  };

  return (
    <div className="space-y-12 pb-16">
      {/* Editorial Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 sm:p-10">
            <div>
              <p className="text-xs sm:text-sm font-medium text-[#1D5B8C] mb-3">
                Cebu City &amp; Cebu Province · Tennis Booking &amp; Matchmaking
              </p>
              <h1
                className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#14261C] leading-[1.08] mb-5"
                style={{textWrap: 'balance'}}
              >
                Find your court in Cebu. Meet your next rally partner.
              </h1>
              <p className="text-base text-[#4A5D52] leading-relaxed max-w-xl mb-8">
                Reserve hardcourts and shell courts from Lahug and Mactan to Danao and Moalboal,
                swipe through local tennis profiles in Love Explore, share match scores, and train
                with verified Cebu coaches.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={scrollToFinder}
                className="px-6 py-3 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Explore Cebu Courts
              </button>
              <button
                type="button"
                onClick={onNavigateToExplore}
                className="px-6 py-3 rounded-lg border border-[#1D5B8C]/30 text-[#1D5B8C] hover:bg-[#1D5B8C]/5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Love Explore
              </button>
              <button
                type="button"
                onClick={onNavigateToRegisterCourt}
                className="inline-flex items-center gap-1.5 px-5 py-3 rounded-lg border border-[#E2DDD0] bg-[#FAF7F0] hover:bg-[#F3EFE4] text-[#14261C] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Building2 className="w-4 h-4 text-[#1B5E3F]" />
                Register Your Court
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-[#E2DDD0] min-h-[280px]">
            <img
              src={HERO_TENNIS_IMAGE}
              alt="Sunlit emerald green and blue outdoor tennis court in Cebu, Philippines"
              referrerPolicy="no-referrer"
              className="w-full h-full lg:h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#14261C]/75 via-[#14261C]/15 to-transparent flex items-end p-6 sm:p-8">
              <div className="text-[#FAF7F0]">
                <p className="text-xs font-medium text-[#FAF7F0]/80 mb-1">
                  Province-Wide Court Network
                </p>
                <p className="font-display text-lg sm:text-xl font-semibold">
                  Metro Cebu · Mactan Island · North &amp; South Cebu Courts
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column Strip */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-4">
            <p className="text-xs text-[#4A5D52] mb-1">Discovered Cebu Courts</p>
            <p className="font-mono text-2xl font-semibold text-[#14261C] tabular-nums">
              {courts.length > 0 ? courts.length : 'Live'}
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-4">
            <p className="text-xs text-[#4A5D52] mb-1">Active Cebu Players</p>
            <p className="font-mono text-2xl font-semibold text-[#1D5B8C] tabular-nums">
              {players.length}
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-4">
            <p className="text-xs text-[#4A5D52] mb-1">My Active / Pending Requests</p>
            <p className="font-mono text-2xl font-semibold text-[#1B5E3F] tabular-nums">
              {bookings.filter((b) => b.status === 'confirmed' || b.status === 'pending').length}
            </p>
          </div>
          <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-4">
            <p className="text-xs text-[#4A5D52] mb-1">Verified Partner Courts</p>
            <p className="font-mono text-2xl font-semibold text-[#14261C] tabular-nums">
              {registeredCourts.length}
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Cebu Court Finder & Google Maps Section */}
      <section id="court-finder" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-[#1B5E3F] mb-1">
              Interactive Google Maps · Bounded Strictly to Cebu, Philippines
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14261C] tracking-tight">
              Cebu Courts &amp; Availability
            </h2>
          </div>

          {/* Map / Split / List Toggle */}
          <div
            role="group"
            aria-label="Court explorer layout mode"
            className="inline-flex items-center gap-1 p-1 bg-[#F3EFE4] border border-[#E2DDD0] rounded-lg self-start lg:self-auto"
          >
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'split'
                  ? 'bg-[#FFFFFF] text-[#14261C] shadow-sm'
                  : 'text-[#4A5D52] hover:text-[#14261C]'
              }`}
            >
              <SplitSquareHorizontal className="w-3.5 h-3.5" />
              Split View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'map'
                  ? 'bg-[#FFFFFF] text-[#14261C] shadow-sm'
                  : 'text-[#4A5D52] hover:text-[#14261C]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              Map Only
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#FFFFFF] text-[#14261C] shadow-sm'
                  : 'text-[#4A5D52] hover:text-[#14261C]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List Only
            </button>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-4 mb-6 flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(CEBU_REGION_LABELS) as CebuRegion[]).map((region) => (
              <button
                key={region}
                type="button"
                onClick={() => handleRegionChange(region)}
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
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Cebu court or town..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg text-[#14261C] placeholder:text-[#4A5D52]/70 focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
            />
          </div>
        </div>

        {/* Map + List Viewport */}
        <div
          className={`grid gap-6 ${
            viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-12' : 'grid-cols-1'
          }`}
        >
          {/* Google Map Panel */}
          {viewMode !== 'list' && (
            <div
              className={`${
                viewMode === 'split' ? 'lg:col-span-7' : 'w-full'
              } bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl overflow-hidden relative`}
            >
              {!hasMapsKey || apiStatus === APILoadingStatus.AUTH_FAILURE || apiStatus === APILoadingStatus.FAILED ? (
                <div className="h-[460px] lg:h-[580px] flex flex-col items-center justify-center p-8 text-center bg-[#F3EFE4]">
                  <MapPin className="w-10 h-10 text-[#1D5B8C] mb-3" />
                  <h3 className="font-display text-xl font-bold text-[#14261C] mb-2">
                    Google Maps Unavailable
                  </h3>
                  <p className="text-sm text-[#4A5D52] max-w-md mb-4">
                    Ensure your Google Maps Platform API key is active with Maps JavaScript API and
                    Places API (New) enabled to view interactive pins across Cebu.
                  </p>
                  <button
                    type="button"
                    onClick={() => void fetchCebuCourts()}
                    className="px-4 py-2 rounded-lg bg-[#1B5E3F] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
                  >
                    Retry Map Connection
                  </button>
                </div>
              ) : (
                <div className="h-[460px] lg:h-[580px] w-full relative">
                  <GoogleMapView
                    mapId="DEMO_MAP_ID"
                    defaultCenter={CEBU_CENTER}
                    defaultZoom={11}
                    gestureHandling="greedy"
                    restriction={{
                      latLngBounds: CEBU_BOUNDS,
                      strictBounds: false,
                    }}
                    internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                    style={{width: '100%', height: '100%'}}
                  >
                    {filteredCourts.map((court) => (
                      <CourtMarkerItem
                        key={court.id}
                        court={court}
                        isSelected={selectedCourt?.id === court.id}
                        onSelect={handleSelectCourtPin}
                        onOpenProfile={handleOpenCourtProfile}
                      />
                    ))}
                  </GoogleMapView>

                  <div className="absolute bottom-3 left-3 bg-[#FAF7F0]/95 backdrop-blur-sm border border-[#E2DDD0] rounded-lg px-3 py-1.5 text-xs text-[#14261C] shadow-sm pointer-events-none">
                    Showing <span className="font-mono font-semibold tabular-nums">{filteredCourts.length}</span>{' '}
                    courts pinned in Cebu
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Court Directory List */}
          {viewMode !== 'map' && (
            <div
              className={`${
                viewMode === 'split'
                  ? 'lg:col-span-5 max-h-[580px] overflow-y-auto pr-1'
                  : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
              } space-y-3`}
            >
              {isLoadingCourts && (
                <div className="space-y-3 col-span-full">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-32 rounded-xl bg-[#F3EFE4] border border-[#E2DDD0] animate-pulse"
                    />
                  ))}
                </div>
              )}

              {!isLoadingCourts && courtsError && filteredCourts.length === 0 && (
                <div className="col-span-full bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-6 text-center">
                  <p className="text-sm text-[#14261C] font-medium mb-2">
                    Could not load Cebu courts
                  </p>
                  <p className="text-xs text-[#4A5D52] mb-4">{courtsError}</p>
                  <button
                    type="button"
                    onClick={() => void fetchCebuCourts()}
                    className="px-4 py-2 rounded-lg bg-[#1B5E3F] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
                  >
                    Retry Places Search
                  </button>
                </div>
              )}

              {!isLoadingCourts && filteredCourts.length === 0 && !courtsError && (
                <div className="col-span-full bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-8 text-center">
                  <p className="text-sm font-semibold text-[#14261C] mb-1">
                    No courts match that filter in Cebu
                  </p>
                  <p className="text-xs text-[#4A5D52] mb-4">
                    Try selecting All Cebu or clearing your search query.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      handleRegionChange('all');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#1D5B8C] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
                  >
                    Show All Cebu Courts
                  </button>
                </div>
              )}

              {filteredCourts.map((court) => {
                const active = selectedCourt?.id === court.id;
                return (
                  <article
                    key={court.id}
                    className={`bg-[#FFFFFF] border rounded-xl p-4 transition-colors ${
                      active
                        ? 'border-[#1D5B8C] ring-1 ring-[#1D5B8C]'
                        : 'border-[#E2DDD0] hover:border-[#1B5E3F]/50'
                    } ${viewMode === 'list' ? 'h-full flex flex-col justify-between' : ''}`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3 mb-1.5">
                        <button
                          type="button"
                          onClick={() => handleSelectCourtPin(court)}
                          className="text-left font-display text-lg font-bold text-[#14261C] hover:text-[#1B5E3F] transition-colors cursor-pointer"
                        >
                          {court.name}
                        </button>
                        <span className="font-mono text-sm font-semibold text-[#1B5E3F] whitespace-nowrap shrink-0 tabular-nums">
                          ₱{court.hourlyRatePhp}/hr
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A5D52] mb-2">
                        {court.isVerified && (
                          <>
                            <span className="inline-flex items-center gap-1 font-semibold text-[#1B5E3F]">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              Verified Partner
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span className="font-medium text-[#1D5B8C]">{court.municipality}</span>
                        <span aria-hidden="true">·</span>
                        <span>{court.surfaceType}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{court.courtCount} courts</span>
                        {court.rating !== undefined && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#14261C] font-medium tabular-nums">
                              <Star className="w-3 h-3 fill-[#1B5E3F] text-[#1B5E3F]" />
                              {court.rating.toFixed(1)}
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-xs text-[#4A5D52] leading-relaxed mb-3">
                        {court.address}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E2DDD0]/70">
                      <span className="text-xs text-[#4A5D52] truncate">
                        {court.phone ?? 'Contact via court profile'}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onViewCourtCalendar(court.id)}
                          className="px-2.5 py-1.5 rounded-lg border border-[#E2DDD0] bg-[#FAF7F0] hover:bg-[#F3EFE4] text-[#14261C] text-xs font-semibold cursor-pointer"
                        >
                          Calendar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenCourtProfile(court)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Profile &amp; Book
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Court Profile & Booking Modal */}
      {profileModalCourt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="court-profile-title"
          className="fixed inset-0 z-50 bg-[#14261C]/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-[#FAF7F0] border border-[#E2DDD0] rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 z-10 bg-[#FAF7F0] border-b border-[#E2DDD0] px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#1D5B8C]">
                  {profileModalCourt.municipality} · Court Profile
                  {profileModalCourt.isVerified ? ' · Verified on Love Court' : ''}
                </p>
                <h3
                  id="court-profile-title"
                  className="font-display text-xl sm:text-2xl font-bold text-[#14261C]"
                >
                  {profileModalCourt.name}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close court profile"
                onClick={() => setProfileModalCourt(null)}
                className="w-10 h-10 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] flex items-center justify-center text-[#14261C] hover:bg-[#F3EFE4] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {profileModalCourt.photoUrl && (
                <div className="h-52 rounded-xl overflow-hidden border border-[#E2DDD0]">
                  <img
                    src={profileModalCourt.photoUrl}
                    alt={profileModalCourt.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Google Maps Place Details & Contact Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-5">
                <div className="space-y-2.5">
                  <h4 className="text-sm font-bold text-[#14261C]">Location &amp; Contact</h4>
                  <p className="text-xs text-[#4A5D52] flex items-start gap-2 leading-relaxed">
                    <MapPin className="w-4 h-4 text-[#1B5E3F] shrink-0 mt-0.5" />
                    <span>{profileModalCourt.address}</span>
                  </p>
                  <p className="text-xs text-[#14261C] flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#1B5E3F] shrink-0" />
                    <span>{profileModalCourt.phone ?? 'Phone not listed on Google Maps'}</span>
                  </p>
                  {profileModalCourt.email && (
                    <p className="text-xs text-[#14261C] flex items-center gap-2">
                      <Mail className="w-4 h-4 text-[#1B5E3F] shrink-0" />
                      <span>{profileModalCourt.email}</span>
                    </p>
                  )}
                  {profileModalCourt.website && (
                    <a
                      href={profileModalCourt.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#1D5B8C] hover:underline flex items-center gap-2"
                    >
                      <Globe className="w-4 h-4 shrink-0" />
                      <span className="truncate">{profileModalCourt.website}</span>
                    </a>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {profileModalCourt.googleMapsUri && (
                      <a
                        href={profileModalCourt.googleMapsUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E3F] hover:underline"
                      >
                        Open in Google Maps
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const target = profileModalCourt;
                        setProfileModalCourt(null);
                        onMessageCourt(target);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D5B8C] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Message Court
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const id = profileModalCourt.id;
                        setProfileModalCourt(null);
                        onViewCourtCalendar(id);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DDD0] bg-[#FAF7F0] text-[#14261C] text-xs font-semibold cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5 text-[#1B5E3F]" />
                      View Calendar
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-sm font-bold text-[#14261C]">Court Specifications &amp; Hours</h4>
                  <div className="text-xs text-[#4A5D52] flex flex-wrap items-center gap-2 tabular-nums">
                    <span>{profileModalCourt.surfaceType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{profileModalCourt.courtCount} playable courts</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-[#1B5E3F]">
                      ₱{profileModalCourt.hourlyRatePhp}/hr
                    </span>
                  </div>
                  {profileModalCourt.openingHours && profileModalCourt.openingHours.length > 0 ? (
                    <ul className="text-xs text-[#4A5D52] space-y-1 pt-1">
                      {profileModalCourt.openingHours.slice(0, 4).map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#4A5D52] pt-1">
                      Daily booking slots available 06:00 – 21:00 PHT
                    </p>
                  )}
                </div>
              </div>

              {/* Book a Court Form */}
              {!currentUser ? (
                <div className="bg-[#FFFFFF] border border-[#1D5B8C]/40 rounded-xl p-6 text-center space-y-3">
                  <Lock className="w-8 h-8 text-[#1D5B8C] mx-auto" />
                  <h4 className="font-display text-xl font-bold text-[#14261C]">
                    Log in to Book This Cebu Court
                  </h4>
                  <p className="text-sm text-[#4A5D52] max-w-md mx-auto">
                    Create an account or log in so your booking request appears as Pending Request
                    and court admins can send your confirmation message.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileModalCourt(null);
                      onRequireLoginForBooking();
                    }}
                    className="px-6 py-2.5 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-sm font-semibold cursor-pointer"
                  >
                    Log In or Create Account to Book
                  </button>
                </div>
              ) : bookingSuccess ? (
                <div className="bg-[#1D5B8C]/10 border border-[#1D5B8C]/30 rounded-xl p-6 text-center space-y-3">
                  <Clock className="w-10 h-10 text-[#1D5B8C] mx-auto" />
                  <h4 className="font-display text-xl font-bold text-[#14261C]">
                    Pending Request Submitted
                  </h4>
                  <p className="text-sm text-[#4A5D52]">
                    Your request for{' '}
                    <strong className="text-[#14261C]">{bookingSuccess.courtName}</strong> (Court #
                    {bookingSuccess.courtNumber}) on{' '}
                    <span className="font-mono">{bookingSuccess.date}</span> at{' '}
                    <span className="font-mono">{bookingSuccess.timeSlot}</span> is now{' '}
                    <strong className="text-[#1D5B8C]">Pending Request</strong> and queued for
                    court admin review. You will receive a message once approved or declined.
                  </p>
                  <div className="pt-2 flex justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setBookingSuccess(null)}
                      className="px-4 py-2 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] text-xs font-semibold text-[#14261C] cursor-pointer"
                    >
                      Request Another Slot
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileModalCourt(null)}
                      className="px-4 py-2 rounded-lg bg-[#1B5E3F] text-xs font-semibold text-[#FAF7F0] cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={handleConfirmBooking}
                  className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-xl p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-lg font-bold text-[#14261C]">
                      Request Court Booking
                    </h4>
                    <span className="text-xs text-[#4A5D52]">
                      Grayed slots are already booked or blocked
                    </span>
                  </div>

                  {bookingError && (
                    <div className="bg-red-50 border border-red-200 text-red-900 rounded-lg px-3 py-2 text-xs font-medium">
                      {bookingError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-[#14261C] flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#1B5E3F]" />
                        Date
                      </span>
                      <input
                        type="date"
                        required
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg text-[#14261C]"
                      />
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-[#14261C] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#1B5E3F]" />
                        Time Slot (PHT)
                      </span>
                      <select
                        value={bookingSlot}
                        onChange={(e) => setBookingSlot(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg text-[#14261C]"
                      >
                        {TIME_SLOTS.map((slot) => {
                          const status = isCourtSlotUnavailable(
                            profileModalCourt.id,
                            bookingDate,
                            slot,
                            bookingCourtNum
                          );
                          return (
                            <option key={slot} value={slot} disabled={status.unavailable}>
                              {slot} {status.unavailable ? `— ${status.reason}` : ''}
                            </option>
                          );
                        })}
                      </select>
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-[#14261C]">Court Number</span>
                      <select
                        value={bookingCourtNum}
                        onChange={(e) => setBookingCourtNum(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg text-[#14261C]"
                      >
                        {Array.from({length: profileModalCourt.courtCount}, (_, i) => i + 1).map(
                          (num) => (
                            <option key={num} value={num}>
                              Court {num} ({profileModalCourt.surfaceType})
                            </option>
                          )
                        )}
                      </select>
                    </label>

                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold text-[#14261C]">Match Format</span>
                      <select
                        value={bookingFormat}
                        onChange={(e) =>
                          setBookingFormat(e.target.value as CourtBooking['format'])
                        }
                        className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg text-[#14261C]"
                      >
                        <option value="Singles">Singles</option>
                        <option value="Doubles">Doubles</option>
                        <option value="Mixed Doubles">Mixed Doubles</option>
                        <option value="Practice">Solo / Practice</option>
                      </select>
                    </label>
                  </div>

                  {/* Quick Slot Status Grid */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {TIME_SLOTS.map((slot) => {
                      const status = isCourtSlotUnavailable(
                        profileModalCourt.id,
                        bookingDate,
                        slot,
                        bookingCourtNum
                      );
                      const isPicked = bookingSlot === slot && !status.unavailable;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={status.unavailable}
                          onClick={() => setBookingSlot(slot)}
                          className={`px-2 py-1.5 rounded-lg border font-mono text-[11px] tabular-nums transition-colors ${
                            status.unavailable
                              ? 'bg-[#E6E4DD] border-[#CFCBC0] text-[#7A847E] cursor-not-allowed line-through'
                              : isPicked
                                ? 'bg-[#1B5E3F] border-[#1B5E3F] text-[#FAF7F0] font-semibold cursor-pointer'
                                : 'bg-[#FAF7F0] border-[#E2DDD0] text-[#14261C] hover:border-[#1B5E3F] cursor-pointer'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>

                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-[#14261C]">
                      Invite a Match or Friend (Optional)
                    </span>
                    <select
                      value={invitedPlayerId}
                      onChange={(e) => setInvitedPlayerId(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg text-[#14261C]"
                    >
                      <option value="">No partner invite — solo / bring own group</option>
                      {invitablePlayers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.municipality} · NTRP {p.ntrp.toFixed(1)})
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-[#E2DDD0]">
                    <div>
                      <p className="text-xs text-[#4A5D52]">Total Court Fee</p>
                      <p className="font-mono text-xl font-bold text-[#14261C] tabular-nums">
                        ₱{profileModalCourt.hourlyRatePhp}.00
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={submittingBooking}
                      className="px-6 py-2.5 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] disabled:opacity-60 text-[#FAF7F0] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      {submittingBooking ? 'Submitting Request...' : 'Send Booking Request'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
