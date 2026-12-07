import {AppSection} from '../types/lovecourt';

export interface RouteSuggestion {
  section: Exclude<AppSection, 'not-found'>;
  path: string;
  label: string;
  description: string;
  keywords: string[];
  requiresAuth?: boolean;
}

export const APP_ROUTE_DIRECTORY: RouteSuggestion[] = [
  {
    section: 'courts',
    path: '/courts',
    label: 'Cebu Tennis Courts',
    description: 'Explore Google Maps Cebu pins, court profiles, and reserve open slots.',
    keywords: ['court', 'courts', 'map', 'maps', 'book', 'booking', 'cebu', 'home'],
  },
  {
    section: 'explore',
    path: '/explore',
    label: 'Love Explore',
    description: 'Swipe right or left to match with tennis partners across Cebu.',
    keywords: ['love', 'explore', 'swipe', 'match', 'date', 'dating', 'bumble'],
    requiresAuth: true,
  },
  {
    section: 'players',
    path: '/players',
    label: 'Players, Rankings & Shared Games',
    description: 'View NTRP stats, Cebu rankings, award kudos, and join open rallies.',
    keywords: ['player', 'players', 'rank', 'ranking', 'kudos', 'friend', 'game', 'games'],
  },
  {
    section: 'coaches',
    path: '/coaches',
    label: 'Cebu Tennis Coaches',
    description: 'Browse verified local coaches and request 1-on-1 training clinics.',
    keywords: ['coach', 'coaches', 'lesson', 'clinic', 'train', 'training'],
  },
  {
    section: 'calendar',
    path: '/calendar',
    label: 'Court & Coach Calendar',
    description: 'Check open vs booked court dates and sync with Google Calendar.',
    keywords: ['calendar', 'schedule', 'date', 'dates', 'availability', 'gcal'],
  },
  {
    section: 'register-court',
    path: '/register-court',
    label: 'Register Your Court',
    description: 'Pin and verify your Cebu tennis court on Google Maps.',
    keywords: ['register', 'verify', 'owner', 'admin', 'add-court', 'pin'],
    requiresAuth: true,
  },
  {
    section: 'messages',
    path: '/messages',
    label: 'Messages',
    description: 'Chat with Love Explore matches, court admins, and coaches.',
    keywords: ['message', 'messages', 'chat', 'inbox', 'dm'],
    requiresAuth: true,
  },
  {
    section: 'hub',
    path: '/hub',
    label: 'My Hub & Admin Requests',
    description: 'Manage bookings, incoming requests, coaching sessions, and play invites.',
    keywords: ['hub', 'dashboard', 'requests', 'manage', 'bookings'],
    requiresAuth: true,
  },
  {
    section: 'profile',
    path: '/profile',
    label: 'Profile & Edit Profile',
    description: 'Update your NTRP rating, Cebu municipality, bio, and role details.',
    keywords: ['profile', 'account', 'bio', 'edit'],
    requiresAuth: true,
  },
  {
    section: 'settings',
    path: '/settings',
    label: 'Account Settings',
    description: 'Manage Love Explore visibility, notifications, and security.',
    keywords: ['setting', 'settings', 'preferences', 'privacy'],
    requiresAuth: true,
  },
  {
    section: 'auth',
    path: '/login',
    label: 'Login / Create Account',
    description: 'Sign in or sign up as a Player, Coach, or Court Owner.',
    keywords: ['login', 'signin', 'signup', 'auth', 'register', 'account'],
  },
];

const SECTION_TO_PATH: Record<Exclude<AppSection, 'not-found'>, string> = {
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

const PATH_TO_SECTION: Record<string, Exclude<AppSection, 'not-found'>> = {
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

export function isKnownAppPath(pathname: string): boolean {
  return normalizePathname(pathname) in PATH_TO_SECTION;
}

export function parseSectionFromPath(pathname: string): AppSection {
  const clean = normalizePathname(pathname);
  return PATH_TO_SECTION[clean] ?? 'not-found';
}

export function getPathForSection(section: AppSection): string {
  if (section === 'not-found') {
    return typeof window !== 'undefined' ? window.location.pathname : '/not-found';
  }
  return SECTION_TO_PATH[section] ?? '/courts';
}

export function pushSectionUrl(section: AppSection): void {
  if (typeof window === 'undefined' || section === 'not-found') return;
  const targetPath = getPathForSection(section);
  if (window.location.pathname !== targetPath) {
    window.history.pushState({section}, '', targetPath);
  }
}

export function suggestRoutesForPath(pathname: string): RouteSuggestion[] {
  const normalized = normalizePathname(pathname).replace(/[^a-z0-9]+/g, ' ').trim();
  const tokens = normalized ? normalized.split(/\s+/) : [];

  const scored = APP_ROUTE_DIRECTORY.map((route) => {
    let score = 0;
    for (const token of tokens) {
      if (route.path.includes(token)) score += 4;
      for (const kw of route.keywords) {
        if (kw === token) score += 5;
        else if (kw.includes(token) || token.includes(kw)) score += 2;
      }
    }
    return {route, score};
  });

  const matched = scored
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.route);

  if (matched.length > 0) {
    return matched.slice(0, 4);
  }

  return APP_ROUTE_DIRECTORY.filter((r) =>
    ['courts', 'explore', 'coaches', 'calendar'].includes(r.section)
  );
}
