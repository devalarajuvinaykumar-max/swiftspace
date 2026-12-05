export type UserRole = 'customer' | 'designer' | 'admin';

export type VerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export interface User {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  isActive?: boolean;
}

export interface AuthResponseData {
  accessToken: string;
  user: User;
}

export interface DesignerUserSummary {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  role?: UserRole;
  isActive?: boolean;
}

export interface DesignerProfile {
  _id: string;
  userId: DesignerUserSummary | string;
  verificationStatus: VerificationStatus;
  kycDocumentUrl: string;
  portfolioUrls: string[];
  experienceYears: number;
  specialties: string[];
  city: string;
  isAvailable: boolean;
  serviceRadiusKm: number;
  currentLocation: {
    type: 'Point';
    coordinates: [number, number];
  };
  ratingAvg: number;
  totalReviews: number;
  createdAt: string;
  updatedAt: string;
}

export interface RateCard {
  _id: string;
  city: string;
  category: string;
  description: string;
  unit: string;
  essentialRateInr: number;
  premiumRateInr: number;
  luxuryRateInr: number;
  estimatedDaysPer100Units: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  count?: number;
  message?: string;
}

export type BookingStatus =
  | 'REQUESTED'
  | 'DISPATCHING'
  | 'ASSIGNED'
  | 'EN_ROUTE'
  | 'ARRIVED'
  | 'IN_CONSULTATION'
  | 'QUOTED'
  | 'APPROVED_FOR_EXECUTION'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'NO_DESIGNER_AVAILABLE';

export interface SlaMetrics {
  requestedAt: string;
  assignedAt?: string | null;
  arrivedAt?: string | null;
  completedAt?: string | null;
  dispatchAttempts: number;
  etaMinutes?: number | null;
  slaBreached: boolean;
}

export interface BookingPartySummary {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
}

export interface Booking {
  _id: string;
  bookingCode: string;
  customerId: BookingPartySummary | string;
  designerId?: BookingPartySummary | string | null;
  city: string;
  siteAddress: string;
  siteLocation: {
    type: 'Point';
    coordinates: [number, number];
  };
  roomsSelected: string[];
  stylePreference: string;
  indicativeBudget?: number;
  status: BookingStatus;
  checkinOtp: string;
  consultationFeeInr: number;
  slaMetrics: SlaMetrics;
  createdAt: string;
  updatedAt: string;
}

export interface BookingSummary {
  total: number;
  active: number;
  completed: number;
  slaBreached: number;
}

