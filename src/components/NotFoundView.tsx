import {ArrowLeft, Compass, Heart, MapPin, Search, Users} from 'lucide-react';
import {FormEvent, useMemo, useState} from 'react';
import {
  APP_ROUTE_DIRECTORY,
  RouteSuggestion,
  suggestRoutesForPath,
} from '../lib/router';
import {AppSection, AuthAccount} from '../types/lovecourt';

interface NotFoundViewProps {
  requestedPath: string;
  currentUser: AuthAccount | null;
  courtsCount: number;
  playersCount: number;
  coachesCount: number;
  onNavigate: (section: Exclude<AppSection, 'not-found'>) => void;
  onRequireLogin: (reason?: string) => void;
}

export function NotFoundView({
  requestedPath,
  currentUser,
  courtsCount,
  playersCount,
  coachesCount,
  onNavigate,
  onRequireLogin,
}: NotFoundViewProps) {
  const [query, setQuery] = useState('');

  const pathSuggestions = useMemo(
    () => suggestRoutesForPath(requestedPath),
    [requestedPath]
  );

  const filteredDirectory = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return pathSuggestions;
    return APP_ROUTE_DIRECTORY.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.keywords.some((kw) => kw.includes(q))
    );
  }, [query, pathSuggestions]);

  const handleOpenRoute = (route: RouteSuggestion) => {
    if (route.requiresAuth && !currentUser) {
      onRequireLogin(`Sign in or create an account to open ${route.label}.`);
      return;
    }
    onNavigate(route.section);
  };

  const handleSearchJump = (e: FormEvent) => {
    e.preventDefault();
    if (filteredDirectory.length > 0) {
      handleOpenRoute(filteredDirectory[0]);
    } else {
      onNavigate('courts');
    }
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      <div className="bg-[#FFFFFF] border border-[#E2DDD0] rounded-2xl p-6 sm:p-10 shadow-sm space-y-6">
        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#1D5B8C]">
            404 · Out of Bounds on Love Court
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#14261C] tracking-tight">
            We couldn&apos;t find{' '}
            <span className="font-mono text-[#1B5E3F] break-all">{requestedPath}</span>
          </h1>
          <p className="text-sm text-[#4A5D52] max-w-2xl leading-relaxed">
            That rally landed outside Cebu court lines. Jump straight to one of the live Love
            Court sections below, or search where you meant to go.
          </p>
        </div>

        {/* Live Cebu Directory Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('courts')}
            className="p-4 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] hover:border-[#1B5E3F] text-left transition-colors cursor-pointer"
          >
            <p className="text-xs text-[#4A5D52] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#1B5E3F]" />
              <span>Partner Courts in Cebu</span>
            </p>
            <p className="font-mono text-xl font-bold text-[#14261C] mt-1 tabular-nums">
              {courtsCount} + Google Maps
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('players')}
            className="p-4 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] hover:border-[#1B5E3F] text-left transition-colors cursor-pointer"
          >
            <p className="text-xs text-[#4A5D52] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#1D5B8C]" />
              <span>Ranked Cebu Players</span>
            </p>
            <p className="font-mono text-xl font-bold text-[#14261C] mt-1 tabular-nums">
              {playersCount} Active
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('coaches')}
            className="p-4 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] hover:border-[#1B5E3F] text-left transition-colors cursor-pointer"
          >
            <p className="text-xs text-[#4A5D52] flex items-center gap-1.5">
              <Heart className="w-3.5 h-3.5 text-[#1B5E3F]" />
              <span>Cebu Tennis Coaches</span>
            </p>
            <p className="font-mono text-xl font-bold text-[#14261C] mt-1 tabular-nums">
              {coachesCount} Verified
            </p>
          </button>
        </div>

        {/* Dynamic Route Finder */}
        <form onSubmit={handleSearchJump} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#4A5D52] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search pages (e.g. explore, calendar, coaches, register court)..."
              className="w-full pl-9 pr-3 py-2.5 text-sm bg-[#FAF7F0] border border-[#E2DDD0] rounded-lg text-[#14261C] focus:outline-none focus:ring-2 focus:ring-[#1B5E3F]"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-lg bg-[#1B5E3F] hover:bg-[#144830] text-[#FAF7F0] text-sm font-semibold cursor-pointer shrink-0"
          >
            Go to Best Match
          </button>
        </form>

        {/* Suggested Routes */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-[#4A5D52] flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#1D5B8C]" />
            <span>
              {query.trim() ? 'Matching Love Court destinations' : 'Suggested destinations'}
            </span>
          </p>

          {filteredDirectory.length === 0 ? (
            <p className="text-xs text-[#4A5D52] py-2">
              No matching pages found for &ldquo;{query}&rdquo;. Try searching &ldquo;courts&rdquo;,
              &ldquo;explore&rdquo;, or &ldquo;coaches&rdquo;.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredDirectory.map((route) => (
                <button
                  key={route.section}
                  type="button"
                  onClick={() => handleOpenRoute(route)}
                  className="p-4 rounded-xl bg-[#FAF7F0] border border-[#E2DDD0] hover:border-[#1B5E3F] hover:bg-[#F3EFE4]/60 text-left transition-colors cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-base text-[#14261C]">
                      {route.label}
                    </span>
                    <span className="font-mono text-[11px] text-[#1D5B8C]">{route.path}</span>
                  </div>
                  <p className="text-xs text-[#4A5D52] leading-relaxed">{route.description}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E2DDD0]">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && window.history.length > 1) {
                window.history.back();
              } else {
                onNavigate('courts');
              }
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#E2DDD0] bg-[#FFFFFF] hover:bg-[#F3EFE4] text-xs font-semibold text-[#14261C] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Go Back
          </button>
          <button
            type="button"
            onClick={() => onNavigate('courts')}
            className="px-4 py-2 rounded-lg bg-[#1D5B8C] hover:bg-[#16466D] text-[#FAF7F0] text-xs font-semibold cursor-pointer"
          >
            Back to Cebu Courts Home
          </button>
        </div>
      </div>
    </section>
  );
}
