import {AppSection} from '../types/lovecourt';

interface RouteKeywordEntry {
  section: AppSection;
  keywords: string[];
}

const ROUTE_KEYWORDS: RouteKeywordEntry[] = [
  {section: 'courts', keywords: ['court', 'courts', 'map', 'maps', 'book', 'booking', 'cebu']},
  {section: 'explore', keywords: ['love', 'explore', 'swipe', 'match', 'date', 'dating']},
  {section: 'players', keywords: ['player', 'players', 'rank', 'ranking', 'kudos', 'friend', 'game']},
  {section: 'coaches', keywords: ['coach', 'coaches', 'lesson', 'clinic', 'train', 'training']},
  {section: 'calendar', keywords: ['calendar', 'schedule', 'date', 'dates', 'availability']},
  {section: 'register-court', keywords: ['register', 'verify', 'owner', 'admin', 'pin']},
  {section: 'messages', keywords: ['message', 'messages', 'chat', 'inbox', 'dm']},
  {section: 'hub', keywords: ['hub', 'dashboard', 'requests', 'manage', 'bookings']},
  {section: 'profile', keywords: ['profile', 'account', 'bio', 'edit']},
  {section: 'settings', keywords: ['setting', 'settings', 'preferences', 'privacy']},
  {section: 'auth', keywords: ['login', 'signin', 'signup', 'auth']},
];

const SECTION_TO_PATH: Record<AppSection, string> = {
  courts: '/courts',
  explore: '/explore',
  players: '/players',
  coaches: '/coaches',
  calendar: '/calendar',
  messages: '/messages',
  hub: '/hub',
  profile: '/profile',
  settings: '/settings',
  'register-court': '/register-court',
  auth: '/login',
};

const PATH_TO_SECTION: Record<string, AppSection> = {
  '/': 'courts',
  '/courts': 'courts',
  '/explore': 'explore',
  '/players': 'players',
  '/coaches': 'coaches',
  '/calendar': 'calendar',
  '/messages': 'messages',
  '/hub': 'hub',
  '/profile': 'profile',
  '/settings': 'settings',
  '/register-court': 'register-court',
  '/login': 'auth',
  '/register': 'auth',
  '/auth': 'auth',
};

export function normalizePathname(pathname: string): string {
  const trimmed = pathname.trim().toLowerCase().replace(/\/+$/, '');
  return trimmed || '/';
}

export function parseSectionFromPath(pathname: string): AppSection {
  const clean = normalizePathname(pathname);
  if (clean in PATH_TO_SECTION) {
    return PATH_TO_SECTION[clean];
  }

  const tokens = clean.replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean);
  for (const entry of ROUTE_KEYWORDS) {
    if (tokens.some((token) => entry.keywords.some((kw) => kw === token || kw.includes(token)))) {
      return entry.section;
    }
  }

  return 'courts';
}

export function getPathForSection(section: AppSection): string {
  return SECTION_TO_PATH[section] ?? '/courts';
}

export function pushSectionUrl(section: AppSection): void {
  if (typeof window === 'undefined') return;
  const targetPath = getPathForSection(section);
  if (window.location.pathname !== targetPath) {
    window.history.pushState({section}, '', targetPath);
  }
}
