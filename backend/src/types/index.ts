import { Role, CoachType, Quota, Gender, BerthPreference, BookingStatus } from '@prisma/client';

// ── Auth Payload ──────────────────────────────────
export interface AuthPayload {
  userId: string;
  role: Role;
  email: string;
}

export interface JwtTokens {
  accessToken: string;
  refreshToken: string;
}

// ── API Response ──────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  errors?: ValidationErrorDetail[];
}

export interface ValidationErrorDetail {
  field: string;
  message: string;
}

// ── Pagination ────────────────────────────────────
export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

// ── Train Search ──────────────────────────────────
export interface TrainSearchParams {
  from: string;
  to: string;
  date: string;
  class?: CoachType;
  quota?: Quota;
}

// ── Auth Request Bodies ───────────────────────────
export interface RegisterBody {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

export interface LoginBody {
  email: string;
  password: string;
}

export interface SendOTPBody {
  email: string;
}

export interface VerifyOTPBody {
  email: string;
  otp: string;
}

export interface Verify2FABody {
  token: string;
}

export interface RefreshTokenBody {
  refreshToken?: string;
}

// ── OAuth Profiles ────────────────────────────────
export interface GoogleProfile {
  googleId: string;
  email: string;
  name: string;
  avatarUrl?: string;
}

export interface GithubProfile {
  githubId: string;
  email: string;
  name: string;
  avatarUrl?: string;
}

// ── Passenger ─────────────────────────────────────
export interface PassengerBody {
  name: string;
  age: number;
  gender: Gender;
  berthPreference?: BerthPreference;
  aadhaarNumber?: string;
  isDefault?: boolean;
}

// ── Booking ───────────────────────────────────────
export interface BookingPassenger {
  passengerId: string;
  berthPreference?: BerthPreference;
}

export interface BookingInitiateRequest {
  trainId: string;
  fromStation: string;
  toStation: string;
  journeyDate: string;
  class: CoachType;
  quota?: Quota;
  passengers: BookingPassenger[];
  travelInsurance?: boolean;
  mealPreference?: string;
  promoCode?: string;
}

export interface BookingConfirmRequest {
  bookingId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export interface CancelBookingBody {
  bookingId: string;
  reason?: string;
}

// ── Payment ───────────────────────────────────────
export interface CreatePaymentOrderBody {
  bookingId: string;
}

// ── Admin ─────────────────────────────────────────
export interface UpdateBookingStatusBody {
  status: BookingStatus;
  remarks?: string;
}

export interface UpdateTrainBody {
  name?: string;
  isActive?: boolean;
  runsOnDays?: string;
}

// ── Notification ──────────────────────────────────
export interface MarkNotificationReadBody {
  notificationIds: string[];
}

// ── Audit Log Filter ──────────────────────────────
export interface AuditLogFilter {
  userId?: string;
  action?: string;
  startDate?: string;
  endDate?: string;
}

// ── Email Details ─────────────────────────────────
export interface BookingEmailDetails {
  pnr: string;
  trainName: string;
  trainNumber: string;
  fromStation: string;
  toStation: string;
  journeyDate: string;
  passengers: { name: string; seatNumber?: string; coachNumber?: string; status: string }[];
  totalAmount: number;
  class: string;
}

export interface RefundEmailDetails {
  pnr: string;
  trainName: string;
  refundAmount: number;
  originalAmount: number;
  refundId: string;
}

// ── SMS Details ───────────────────────────────────
export interface BookingSMSDetails {
  pnr: string;
  trainName: string;
  fromStation: string;
  toStation: string;
  journeyDate: string;
  status: string;
}

export interface PNRAlertDetails {
  pnr: string;
  status: string;
  trainName: string;
}

// ── Express Extension ─────────────────────────────
declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}
