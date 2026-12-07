export type AppSection =
  | 'courts'
  | 'explore'
  | 'players'
  | 'coaches'
  | 'calendar'
  | 'messages'
  | 'hub'
  | 'profile'
  | 'settings'
  | 'register-court'
  | 'auth'
  | 'not-found';

export type UserRole = 'player' | 'coach' | 'court_owner';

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

export interface AuthAccount {
  id: string;
  email: string;
  role: UserRole;
  fullName: string;
  age: number;
  municipality: string;
  region: Exclude<CebuRegion, 'all'>;
  ntrp: number;
  playStyle: string;
  preferredHand: 'Right-handed' | 'Left-handed';
  homeCourt: string;
  bio: string;
  courtDatePrompt: string;
  phone: string;
  certification: string;
  hourlyRatePhp: number;
  specialties: string[];
  availability: string;
  notificationsEnabled: boolean;
  showInLoveExplore: boolean;
  avatarUrl?: string;
  initials: string;
}

export interface RegisteredCourt {
  id: string;
  ownerAccountId: string;
  ownerName: string;
  name: string;
  address: string;
  municipality: string;
  region: Exclude<CebuRegion, 'all'>;
  lat: number;
  lng: number;
  googlePlaceId?: string;
  verificationRef: string;
  isVerified: boolean;
  surfaceType: 'Hard Court' | 'Shell / Clay' | 'Indoor Hard';
  courtCount: number;
  hourlyRatePhp: number;
  phone: string;
  email: string;
  website?: string;
  openingHours: string;
}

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
  email?: string;
  website?: string;
  googleMapsUri?: string;
  isOpenNow?: boolean;
  openingHours?: string[];
  photoUrl?: string;
  surfaceType: 'Hard Court' | 'Shell / Clay' | 'Indoor Hard';
  hourlyRatePhp: number;
  courtCount: number;
  isRegisteredPartner?: boolean;
  ownerAccountId?: string;
  ownerName?: string;
  isVerified?: boolean;
}

export interface CourtBooking {
  id: string;
  userAccountId?: string;
  userName: string;
  courtId: string;
  courtName: string;
  courtAddress: string;
  municipality: string;
  courtOwnerId?: string;
  date: string;
  timeSlot: string;
  courtNumber: number;
  format: 'Singles' | 'Doubles' | 'Mixed Doubles' | 'Practice';
  invitedPlayerId?: string;
  invitedPlayerName?: string;
  totalPhp: number;
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled';
  adminNote?: string;
  createdAt: string;
}

export interface BlockedCalendarSlot {
  id: string;
  targetType: 'court' | 'coach';
  targetId: string;
  blockedDate: string;
  timeSlot: string;
  reason: string;
  createdBy: string;
}

export interface PlayerProfile {
  id: string;
  accountId?: string;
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
  accountId?: string;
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
  homeLat?: number;
  homeLng?: number;
  googlePlaceId?: string;
  isVerified?: boolean;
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
  studentAccountId?: string;
  studentName: string;
  coachId: string;
  coachAccountId?: string;
  coachName: string;
  courtName: string;
  date: string;
  timeSlot: string;
  focusArea: string;
  ratePhp: number;
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled';
  adminNote?: string;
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

export interface DirectMessage {
  id: string;
  threadKey: string;
  threadType: 'match' | 'court' | 'coach' | 'system';
  threadTitle: string;
  senderId: string;
  senderName: string;
  recipientId: string;
  recipientName: string;
  body: string;
  createdAt: string;
}
