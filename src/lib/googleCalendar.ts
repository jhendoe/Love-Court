import {initializeApp} from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const SCOPES = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/calendar.readonly',
];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}

// Keep OAuth access token strictly in memory (never in localStorage or sessionStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

export interface GoogleCalendarEventItem {
  id: string;
  summary: string;
  start: string;
  end: string;
  date: string;
  status?: string;
}

export function initGoogleCalendarAuth(
  onConnected?: (user: User, token: string) => void,
  onDisconnected?: () => void
) {
  return onAuthStateChanged(auth, (user) => {
    if (user && cachedAccessToken) {
      onConnected?.(user, cachedAccessToken);
    } else if (!isSigningIn) {
      cachedAccessToken = null;
      onDisconnected?.();
    }
  });
}

export async function connectGoogleCalendar(): Promise<{
  user: User;
  accessToken: string;
}> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Google Calendar access token.');
    }
    cachedAccessToken = credential.accessToken;
    return {user: result.user, accessToken: cachedAccessToken};
  } finally {
    isSigningIn = false;
  }
}

export async function disconnectGoogleCalendar(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}

export function getGoogleCalendarToken(): string | null {
  return cachedAccessToken;
}

export async function fetchGoogleCalendarEvents(
  timeMinIso: string,
  timeMaxIso: string
): Promise<GoogleCalendarEventItem[]> {
  if (!cachedAccessToken) {
    throw new Error('Connect Google Calendar first to sync events.');
  }

  const params = new URLSearchParams({
    timeMin: timeMinIso,
    timeMax: timeMaxIso,
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '100',
  });

  const res = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${cachedAccessToken}`,
      },
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google Calendar API error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as {
    items?: Array<{
      id: string;
      summary?: string;
      status?: string;
      start?: {dateTime?: string; date?: string};
      end?: {dateTime?: string; date?: string};
    }>;
  };

  return (data.items ?? []).map((item) => {
    const startRaw = item.start?.dateTime || item.start?.date || '';
    const endRaw = item.end?.dateTime || item.end?.date || '';
    return {
      id: item.id,
      summary: item.summary || 'Busy / Court Reserved',
      start: startRaw,
      end: endRaw,
      date: startRaw.slice(0, 10),
      status: item.status,
    };
  });
}

export async function createGoogleCalendarEvent(input: {
  summary: string;
  description: string;
  location: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g. '16:00 - 17:00'
}): Promise<void> {
  if (!cachedAccessToken) {
    throw new Error('Connect Google Calendar first to add events.');
  }

  const [startPart, endPart] = input.timeSlot.split('-').map((s) => s.trim());
  const startIso = `${input.date}T${startPart || '09:00'}:00+08:00`;
  const endIso = `${input.date}T${endPart || '10:00'}:00+08:00`;

  const res = await fetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cachedAccessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        summary: input.summary,
        description: input.description,
        location: input.location,
        start: {dateTime: startIso, timeZone: 'Asia/Manila'},
        end: {dateTime: endIso, timeZone: 'Asia/Manila'},
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to create Google Calendar event (${res.status}): ${errText}`);
  }
}
