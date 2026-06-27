// ============================================
// RailX Type System - Complete TypeScript Types
// ============================================

// ---- Enums ----

export enum Role {
  USER = "USER",
  ADMIN = "ADMIN",
  OPERATOR = "OPERATOR",
}

export enum BookingStatus {
  INITIATED = "INITIATED",
  CONFIRMED = "CONFIRMED",
  WAITLISTED = "WAITLISTED",
  RAC = "RAC",
  CANCELLED = "CANCELLED",
  COMPLETED = "COMPLETED",
  FAILED = "FAILED",
}

export enum CoachType {
  SLEEPER = "SL",
  AC_FIRST = "1A",
  AC_SECOND = "2A",
  AC_THIRD = "3A",
  AC_CHAIR = "CC",
  SECOND_SITTING = "2S",
  GENERAL = "GN",
  EXECUTIVE_CHAIR = "EC",
  FIRST_CLASS = "FC",
}

export enum SeatStatus {
  AVAILABLE = "AVAILABLE",
  BOOKED = "BOOKED",
  RAC = "RAC",
  WAITLISTED = "WAITLISTED",
  BLOCKED = "BLOCKED",
}

export enum PaymentStatus {
  PENDING = "PENDING",
  SUCCESS = "SUCCESS",
  FAILED = "FAILED",
  REFUNDED = "REFUNDED",
  PARTIAL_REFUND = "PARTIAL_REFUND",
}

export enum PaymentMethod {
  UPI = "UPI",
  CARD = "CARD",
  NET_BANKING = "NET_BANKING",
  WALLET = "WALLET",
}

export enum Quota {
  GENERAL = "GN",
  LADIES = "LD",
  TATKAL = "TQ",
  PREMIUM_TATKAL = "PT",
  SENIOR_CITIZEN = "SS",
  PHYSICALLY_HANDICAPPED = "HP",
  DEFENCE = "DF",
  FOREIGN_TOURIST = "FT",
}

export enum LoyaltyTier {
  BRONZE = "BRONZE",
  SILVER = "SILVER",
  GOLD = "GOLD",
  PLATINUM = "PLATINUM",
}

export enum NotificationType {
  BOOKING_CONFIRMED = "BOOKING_CONFIRMED",
  BOOKING_CANCELLED = "BOOKING_CANCELLED",
  PAYMENT_SUCCESS = "PAYMENT_SUCCESS",
  PAYMENT_FAILED = "PAYMENT_FAILED",
  TRAIN_DELAYED = "TRAIN_DELAYED",
  PLATFORM_CHANGE = "PLATFORM_CHANGE",
  WAITLIST_UPDATE = "WAITLIST_UPDATE",
  PROMOTIONAL = "PROMOTIONAL",
  SYSTEM = "SYSTEM",
}

export enum Gender {
  MALE = "MALE",
  FEMALE = "FEMALE",
  OTHER = "OTHER",
}

export enum BerthPreference {
  LOWER = "LOWER",
  MIDDLE = "MIDDLE",
  UPPER = "UPPER",
  SIDE_LOWER = "SIDE_LOWER",
  SIDE_UPPER = "SIDE_UPPER",
  NO_PREFERENCE = "NO_PREFERENCE",
}

// ---- Core Models ----

export interface User {
  id: string;
  email: string;
  name: string;
  phone: string;
  role: Role;
  avatar?: string;
  isVerified: boolean;
  loyaltyTier: LoyaltyTier;
  loyaltyPoints: number;
  createdAt: string;
  updatedAt: string;
}

export interface PassengerProfile {
  id: string;
  userId: string;
  name: string;
  age: number;
  gender: Gender;
  berthPreference: BerthPreference;
  idType?: string;
  idNumber?: string;
  nationality: string;
  isDefault: boolean;
}

export interface Station {
  id: string;
  code: string;
  name: string;
  city: string;
  state: string;
  zone: string;
  latitude?: number;
  longitude?: number;
  platforms: number;
  isJunction: boolean;
}

export interface Train {
  id: string;
  trainNumber: string;
  name: string;
  type: string;
  source: Station;
  destination: Station;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  distance: number;
  runningDays: boolean[];
  coaches: Coach[];
  isActive: boolean;
  pantryAvailable: boolean;
}

export interface TrainSchedule {
  id: string;
  trainId: string;
  station: Station;
  sequenceNumber: number;
  arrivalTime: string;
  departureTime: string;
  haltDuration: number;
  distanceFromSource: number;
  platform?: number;
  day: number;
}

export interface Coach {
  id: string;
  trainId: string;
  coachNumber: string;
  coachType: CoachType;
  totalSeats: number;
  availableSeats: number;
  fare: number;
}

export interface Seat {
  id: string;
  coachId: string;
  seatNumber: string;
  berthType: BerthPreference;
  status: SeatStatus;
  passengerName?: string;
}

export interface Booking {
  id: string;
  pnr: string;
  userId: string;
  train: Train;
  boardingStation: Station;
  destinationStation: Station;
  journeyDate: string;
  coachType: CoachType;
  quota: Quota;
  status: BookingStatus;
  passengers: BookingPassenger[];
  payment?: Payment;
  totalFare: number;
  bookingDate: string;
  cancellationDeadline?: string;
  refundAmount?: number;
}

export interface BookingPassenger {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  berthPreference: BerthPreference;
  seatNumber?: string;
  coachNumber?: string;
  status: BookingStatus;
  fare: number;
}

export interface Ticket {
  id: string;
  bookingId: string;
  pnr: string;
  train: Train;
  boardingStation: Station;
  destinationStation: Station;
  journeyDate: string;
  passengers: BookingPassenger[];
  coachType: CoachType;
  status: BookingStatus;
  totalFare: number;
  qrCode: string;
  chartPrepared: boolean;
}

export interface Payment {
  id: string;
  bookingId: string;
  orderId: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionId?: string;
  gatewayResponse?: string;
  createdAt: string;
  completedAt?: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  metadata?: Record<string, string>;
  createdAt: string;
}

export interface LoyaltyTransaction {
  id: string;
  userId: string;
  points: number;
  type: "EARNED" | "REDEEMED" | "EXPIRED" | "BONUS";
  description: string;
  bookingId?: string;
  createdAt: string;
}

// ---- Search & Availability ----

export interface SearchParams {
  fromStation: string;
  toStation: string;
  date: string;
  travelClass?: CoachType;
  quota?: Quota;
  passengerCount?: number;
}

export interface SearchResult {
  trains: TrainAvailability[];
  totalResults: number;
  searchDate: string;
  fromStation: Station;
  toStation: Station;
}

export interface TrainAvailability {
  train: Train;
  availability: ClassAvailability[];
  departureTime: string;
  arrivalTime: string;
  duration: string;
  source: Station;
  destination: Station;
  fareBreakdown: FareBreakdown;
}

export interface ClassAvailability {
  coachType: CoachType;
  totalSeats: number;
  availableSeats: number;
  fare: number;
  status: "AVAILABLE" | "RAC" | "WAITLIST" | "REGRET";
  waitlistCount?: number;
  lastUpdated: string;
}

export interface FareBreakdown {
  baseFare: number;
  reservationCharge: number;
  superfastCharge: number;
  gst: number;
  cateringCharge: number;
  dynamicPricing: number;
  totalFare: number;
  loyaltyDiscount: number;
  promoDiscount: number;
  finalFare: number;
}

// ---- Form Data ----

export interface BookingFormData {
  trainId: string;
  boardingStationId: string;
  destinationStationId: string;
  journeyDate: string;
  coachType: CoachType;
  quota: Quota;
  passengers: PassengerFormData[];
  promoCode?: string;
  useLoyaltyPoints: boolean;
}

export interface PassengerFormData {
  name: string;
  age: number;
  gender: Gender;
  berthPreference: BerthPreference;
  idType?: string;
  idNumber?: string;
  nationality: string;
  foodPreference?: "VEG" | "NON_VEG" | "NO_FOOD";
}

// ---- API Response Types ----

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  timestamp: string;
}

export interface ApiError {
  success: false;
  message: string;
  errors?: Record<string, string[]>;
  statusCode: number;
  timestamp: string;
}

// ---- Auth Types ----

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface OtpRequest {
  phone: string;
  purpose: "LOGIN" | "VERIFY" | "RESET_PASSWORD";
}

export interface OtpVerification {
  phone: string;
  otp: string;
  purpose: "LOGIN" | "VERIFY" | "RESET_PASSWORD";
}

// ---- Dashboard ----

export interface DashboardData {
  upcomingBookings: Booking[];
  recentBookings: Booking[];
  loyaltyInfo: {
    tier: LoyaltyTier;
    points: number;
    nextTier: LoyaltyTier | null;
    pointsToNextTier: number;
  };
  stats: {
    totalBookings: number;
    totalTrips: number;
    totalSpent: number;
    savedByLoyalty: number;
  };
  notifications: Notification[];
}

// ---- Live Status ----

export interface LiveTrainStatus {
  trainNumber: string;
  trainName: string;
  currentStation: Station;
  nextStation: Station;
  delay: number;
  lastUpdated: string;
  expectedArrival: string;
  currentSpeed: number;
  route: RouteStation[];
}

export interface RouteStation {
  station: Station;
  scheduledArrival: string;
  actualArrival?: string;
  scheduledDeparture: string;
  actualDeparture?: string;
  delay: number;
  platform?: number;
  status: "ARRIVED" | "DEPARTED" | "UPCOMING" | "CURRENT";
  distanceFromSource: number;
}

// ---- Recent Search ----

export interface RecentSearch {
  id: string;
  fromStation: Station;
  toStation: Station;
  date: string;
  travelClass?: CoachType;
  searchedAt: string;
}

// ---- Promo ----

export interface PromoCode {
  code: string;
  discount: number;
  discountType: "PERCENTAGE" | "FLAT";
  maxDiscount: number;
  minBookingAmount: number;
  validUntil: string;
  isValid: boolean;
}
