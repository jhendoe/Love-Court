import {AppSection} from '../types/lovecourt';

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

export function parseSectionFromPath(pathname: string): AppSection {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return PATH_TO_SECTION[clean] ?? 'courts';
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
