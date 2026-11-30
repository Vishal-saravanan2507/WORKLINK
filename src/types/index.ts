export type UserRole = 'customer' | 'worker' | 'admin';

export type ServiceCategory =
  | 'Plumber'
  | 'Carpenter'
  | 'Electrician'
  | 'House Maid'
  | 'Painter'
  | 'AC Repair'
  | 'Cook'
  | 'Other';

export type RequestStatus =
  | 'Requested'
  | 'Accepted'
  | 'On the way'
  | 'Work started'
  | 'Completed'
  | 'Cancelled';

export type BookingMode = 'direct' | 'broadcast';

export type PreferredTime = 'Now' | 'Today' | 'Schedule';

export type LanguageCode = 'en' | 'ta';

export interface User {
  id: string;
  role: UserRole;
  name: string;
  phone: string;
  passwordHash: string;
  photo: string;
  isBlocked?: boolean;
}

export interface CustomerProfile {
  userId: string;
  address: string;
  area: string;
  lat: number;
  lng: number;
}

export interface WorkerProfile {
  userId: string;
  skills: ServiceCategory[];
  experienceYears: number;
  pricePerVisit: number;
  radiusKm: number;
  bio: string;
  languages: string[];
  area: string;
  lat: number;
  lng: number;
  isOnline: boolean;
  isVerified: boolean;
  idDocumentName?: string;
  ratingAvg: number;
  ratingCount: number;
}

export interface BookingEvent {
  id: string;
  requestId: string;
  status: RequestStatus;
  note: string;
  timestamp: string;
}

export interface ServiceRequest {
  id: string;
  customerId: string;
  category: ServiceCategory;
  description: string;
  photoUrl?: string;
  lat: number;
  lng: number;
  address: string;
  area: string;
  scheduledTime: string;
  preferredTimeOption: PreferredTime;
  mode: BookingMode;
  targetWorkerId?: string;
  searchRadiusKm: number;
  status: RequestStatus;
  assignedWorkerId?: string;
  declinedByWorkerIds: string[];
  finalAmount?: number;
  priceConfirmed?: boolean;
  workerLiveLat?: number;
  workerLiveLng?: number;
  createdAt: string;
  events: BookingEvent[];
}

export interface Message {
  id: string;
  requestId: string;
  senderId: string;
  text: string;
  time: string;
}

export interface Review {
  id: string;
  requestId: string;
  workerId: string;
  customerId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface SafetyReport {
  id: string;
  reporterId: string;
  targetUserId: string;
  requestId: string;
  reason: string;
  createdAt: string;
}

export interface MatchedWorker {
  user: User;
  profile: WorkerProfile;
  distanceKm: number;
  etaMinutes: number;
  isBusy: boolean;
}

export interface AiAssistResult {
  category: ServiceCategory;
  urgency: PreferredTime;
  refinedDescription: string;
  suggestedToolsOrTip: string;
}
