export type AppSection = 'courts' | 'explore' | 'players' | 'coaches' | 'hub';

export type CebuRegion =
  | 'all'
  | 'cebu_city'
  | 'metro_north'
  | 'mactan'
  | 'south_cebu'
  | 'north_cebu';

export type KudosBadge =
  | 'Great Sportsmanship'
  | 'Killer Serve'
  | 'Friendly Rally'
  | 'Clutch Partner';

export interface CourtPlace {
  id: string;
  name: string;
  address: string;
  municipality: string;
  region: Exclude<CebuRegion, 'all'>;
  location: {
    lat: number;
    lng: number;
  };
  rating?: number;
  userRatingCount?: number;
  phone?: string;
  website?: string;
  googleMapsUri?: string;
  isOpenNow?: boolean;
  openingHours?: string[];
  photoUrl?: string;
  surfaceType: 'Hard Court' | 'Shell / Clay' | 'Indoor Hard';
  hourlyRatePhp: number;
  courtCount: number;
}

export interface CourtBooking {
  id: string;
  courtId: string;
  courtName: string;
  courtAddress: string;
  municipality: string;
  date: string;
  timeSlot: string;
  courtNumber: number;
  format: 'Singles' | 'Doubles' | 'Mixed Doubles' | 'Practice';
  invitedPlayerId?: string;
  invitedPlayerName?: string;
  totalPhp: number;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  age: number;
  municipality: string;
  region: Exclude<CebuRegion, 'all'>;
  ntrp: number;
  playStyle: string;
  preferredHand: 'Right-handed' | 'Left-handed';
  homeCourt: string;
  wins: number;
  losses: number;
  rankingPoints: number;
  kudosCount: number;
  topKudos: KudosBadge;
  bio: string;
  courtDatePrompt: string;
  lookingFor: string;
  avatarUrl?: string;
  initials: string;
  accentTone: 'green' | 'blue';
  likesYouBack: boolean;
}

export interface CoachProfile {
  id: string;
  name: string;
  municipality: string;
  region: Exclude<CebuRegion, 'all'>;
  certification: string;
  yearsExperience: number;
  hourlyRatePhp: number;
  specialties: string[];
  trainingCourts: string[];
  phone: string;
  email: string;
  rating: number;
  studentsCoached: number;
  bio: string;
  availability: string;
  avatarUrl?: string;
  initials: string;
}

export interface PlayRequest {
  id: string;
  playerId: string;
  playerName: string;
  playerMunicipality: string;
  direction: 'sent' | 'received';
  courtName: string;
  date: string;
  timeSlot: string;
  message: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

export interface CoachingSession {
  id: string;
  coachId: string;
  coachName: string;
  courtName: string;
  date: string;
  timeSlot: string;
  focusArea: string;
  ratePhp: number;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
}

export interface SharedGame {
  id: string;
  authorId: string;
  authorName: string;
  authorNtrp: number;
  courtName: string;
  municipality: string;
  gameType: 'Completed Match' | 'Open Rally Invite';
  scoreOrTime: string;
  caption: string;
  kudosCount: number;
  joinedByMe: boolean;
  kudosGivenByMe: boolean;
  createdAt: string;
}

export interface KudosLog {
  id: string;
  playerId: string;
  badge: KudosBadge;
  createdAt: string;
}
