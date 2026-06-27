import { PrismaClient, CoachType, Quota, BookingStatus, TicketStatus } from '@prisma/client';
import { bookingRepository, BookingWithRelations, CreateBookingData, CreateTicketData } from '../repositories/booking.repository';
import { trainRepository } from '../repositories/train.repository';
import { trainService } from './train.service';
import { redisGet, redisSet, redisDel } from '../utils/redis';
import { createAuditLog } from '../utils/auditLog';
import { AppError } from '../middleware/errorHandler';

const prisma = new PrismaClient();

// ── Types ───────────────────────────────────────

export interface InitiateBookingParams {
  userId: string;
  trainId: string;
  fromStationId: string;
  toStationId: string;
  journeyDate: string;
  classType: CoachType;
  quota: Quota;
  passengers: PassengerInput[];
  travelInsurance: boolean;
  mealPreference?: string;
  promoCode?: string;
}

export interface PassengerInput {
  passengerId: string;
  seatPreference?: string;
}

export interface FareCalculationResult {
  baseFare: number;
  reservationCharge: number;
  superFastCharge: number;
  gst: number;
  convenienceFee: number;
  insuranceAmount: number;
  totalPerPassenger: number;
  passengerCount: number;
  subtotal: number;
  discount: number;
  totalAmount: number;
}

export interface CancellationResult {
  booking: BookingWithRelations;
  refundAmount: number;
  cancellationCharge: number;
  refundPercentage: number;
}

export interface BookingListParams {
  userId: string;
  status?: BookingStatus;
  page: number;
  limit: number;
}

// ── Fare constants (₹) ─────────────────────────

const BASE_FARE_PER_KM: Record<CoachType, number> = {
  SL: 0.60,
  THIRD_AC: 1.40,
  SECOND_AC: 2.10,
  FIRST_AC: 3.50,
  CC: 1.60,
  EC: 3.20,
  SECOND_SITTING: 0.30,
};

const RESERVATION_CHARGE: Record<CoachType, number> = {
  SL: 40,
  THIRD_AC: 50,
  SECOND_AC: 50,
  FIRST_AC: 60,
  CC: 50,
  EC: 60,
  SECOND_SITTING: 15,
};

const SUPERFAST_CHARGE: Record<CoachType, number> = {
  SL: 30,
  THIRD_AC: 45,
  SECOND_AC: 45,
  FIRST_AC: 75,
  CC: 45,
  EC: 75,
  SECOND_SITTING: 15,
};

const CONVENIENCE_FEE: Record<CoachType, number> = {
  SL: 15,
  THIRD_AC: 25,
  SECOND_AC: 25,
  FIRST_AC: 35,
  CC: 25,
  EC: 35,
  SECOND_SITTING: 10,
};

const INSURANCE_PER_PASSENGER = 35;
const GST_RATE = 0.05;

// ── Promo codes ─────────────────────────────────

interface PromoCodeConfig {
  code: string;
  discountPercent: number;
  maxDiscount: number;
  minAmount: number;
  validUntil: Date;
  usageLimit: number;
}

const PROMO_CODES: PromoCodeConfig[] = [
  { code: 'RAILX100', discountPercent: 10, maxDiscount: 100, minAmount: 500, validUntil: new Date('2027-12-31'), usageLimit: 1000 },
  { code: 'FIRST50', discountPercent: 50, maxDiscount: 500, minAmount: 200, validUntil: new Date('2027-06-30'), usageLimit: 500 },
  { code: 'SUMMER25', discountPercent: 25, maxDiscount: 250, minAmount: 300, validUntil: new Date('2027-08-31'), usageLimit: 2000 },
  { code: 'LOYALTY15', discountPercent: 15, maxDiscount: 200, minAmount: 400, validUntil: new Date('2027-12-31'), usageLimit: 5000 },
];

// ── Service ─────────────────────────────────────

export class BookingService {
  /**
   * Generate a unique 10-character alphanumeric PNR
   */
  generatePNR(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let pnr = '';
    for (let i = 0; i < 10; i++) {
      pnr += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return pnr;
  }

  /**
   * Initiate a booking: validate inputs, lock seats in Redis, create INITIATED booking
   */
  async initiateBooking(params: InitiateBookingParams): Promise<BookingWithRelations> {
    const {
      userId,
      trainId,
      fromStationId,
      toStationId,
      journeyDate,
      classType,
      quota,
      passengers,
      travelInsurance,
      mealPreference,
      promoCode,
    } = params;

    // Validate journey date is in the future
    const journeyDateObj = new Date(journeyDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (journeyDateObj < today) {
      throw new AppError(400, 'Journey date must be in the future');
    }

    // Validate passenger count
    if (passengers.length === 0 || passengers.length > 6) {
      throw new AppError(400, 'You can book for 1 to 6 passengers');
    }

    // Validate passengers exist and belong to user
    for (const p of passengers) {
      const profile = await prisma.passengerProfile.findUnique({
        where: { id: p.passengerId },
      });
      if (!profile) {
        throw new AppError(404, `Passenger profile ${p.passengerId} not found`);
      }
      if (profile.userId !== userId) {
        throw new AppError(403, `Passenger profile ${p.passengerId} does not belong to this user`);
      }
    }

    // Get train and validate
    const train = await prisma.train.findUnique({
      where: { id: trainId },
      include: {
        schedules: {
          where: {
            stationId: { in: [fromStationId, toStationId] },
          },
          include: { station: true },
        },
      },
    });

    if (!train || !train.isActive) {
      throw new AppError(404, 'Train not found or inactive');
    }

    const fromSch = train.schedules.find((s) => s.stationId === fromStationId);
    const toSch = train.schedules.find((s) => s.stationId === toStationId);

    if (!fromSch || !toSch) {
      throw new AppError(400, 'Train does not serve the selected stations');
    }

    if (fromSch.stopNumber >= toSch.stopNumber) {
      throw new AppError(400, 'Invalid station order for this train');
    }

    // Calculate fare
    const distanceKm = toSch.distance - fromSch.distance;
    const isSuperfast = ['SUPERFAST', 'SHATABDI', 'RAJDHANI', 'VANDE_BHARAT', 'TEJAS'].includes(train.type);
    const fareResult = this.calculateFare(distanceKm, classType, passengers.length, isSuperfast, travelInsurance);

    // Apply promo code discount
    let discount = 0;
    if (promoCode) {
      discount = this.applyPromoCode(promoCode, fareResult.subtotal);
    }
    const totalAmount = fareResult.totalAmount - discount;

    // Lock seats in Redis for 10 minutes
    const lockKey = `booking:lock:${trainId}:${journeyDate}:${classType}:${userId}`;
    const existingLock = await redisGet(lockKey);
    if (existingLock) {
      throw new AppError(409, 'You already have a pending booking for this train and date');
    }

    // Find available seats
    const availableSeats = await prisma.seat.findMany({
      where: {
        coach: {
          trainId,
          type: classType,
        },
        isAvailable: true,
      },
      include: {
        coach: { select: { coachNumber: true, type: true } },
      },
      take: passengers.length,
    });

    const hasSeats = availableSeats.length >= passengers.length;

    // Generate PNR
    let pnr: string;
    let pnrExists = true;
    do {
      pnr = this.generatePNR();
      const existing = await bookingRepository.findByPNR(pnr);
      pnrExists = existing !== null;
    } while (pnrExists);

    // Build ticket data
    const farePerPassenger = Math.round(totalAmount / passengers.length);
    const tickets: CreateTicketData[] = passengers.map((p, index) => {
      const seat = hasSeats ? availableSeats[index] : undefined;
      return {
        passengerId: p.passengerId,
        seatId: seat?.id,
        coachNumber: seat?.coach.coachNumber,
        seatNumber: seat?.seatNumber,
        fare: farePerPassenger,
      };
    });

    // Create booking
    const bookingStatus: BookingStatus = 'INITIATED';
    const bookingData: CreateBookingData = {
      pnr,
      userId,
      trainId,
      fromStation: fromStationId,
      toStation: toStationId,
      journeyDate: journeyDateObj,
      status: bookingStatus,
      totalAmount,
      class: classType,
      quota,
      travelInsurance,
      mealPreference,
      promoCode: promoCode ?? undefined,
      discountAmount: discount,
      tickets,
    };

    const booking = await bookingRepository.create(bookingData);

    // Lock seats in Redis for 10 minutes (600 seconds)
    await redisSet(lockKey, JSON.stringify({ bookingId: booking.id, pnr }), 600);

    // Lock individual seats
    if (hasSeats) {
      for (const seat of availableSeats) {
        const seatLockKey = `seat:lock:${seat.id}:${journeyDate}`;
        await redisSet(seatLockKey, booking.id, 600);
      }
    }

    // Audit log
    await createAuditLog({
      userId,
      action: 'BOOKING_INITIATED',
      metadata: { bookingId: booking.id, pnr, trainId, totalAmount },
    });

    return booking;
  }

  /**
   * Confirm a booking after successful payment
   */
  async confirmBooking(bookingId: string, paymentId: string): Promise<BookingWithRelations> {
    const booking = await bookingRepository.findById(bookingId);

    if (!booking) {
      throw new AppError(404, 'Booking not found');
    }

    if (booking.status !== 'INITIATED' && booking.status !== 'PAYMENT_PENDING') {
      throw new AppError(400, `Cannot confirm booking with status: ${booking.status}`);
    }

    // Verify payment exists and is successful
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment || payment.bookingId !== bookingId) {
      throw new AppError(400, 'Invalid payment for this booking');
    }

    if (payment.status !== 'SUCCESS') {
      throw new AppError(400, 'Payment has not been completed successfully');
    }

    // Determine final status based on seat availability
    const hasAllSeats = booking.tickets.every((t) => t.seatId !== null);
    const newStatus: BookingStatus = hasAllSeats ? 'CONFIRMED' : 'WAITLISTED';

    // Update booking status
    await bookingRepository.updateStatus(bookingId, newStatus);

    // Update ticket statuses
    const ticketStatus: TicketStatus = hasAllSeats ? 'CONFIRMED' : 'WAITLISTED';
    await prisma.ticket.updateMany({
      where: { bookingId },
      data: { status: ticketStatus },
    });

    // Mark seats as unavailable if confirmed
    if (hasAllSeats) {
      const seatIds = booking.tickets
        .map((t) => t.seatId)
        .filter((id): id is string => id !== null);

      if (seatIds.length > 0) {
        await prisma.seat.updateMany({
          where: { id: { in: seatIds } },
          data: { isAvailable: false },
        });
      }
    }

    // Award loyalty points (1 point per ₹10 spent)
    const pointsEarned = Math.floor(booking.totalAmount / 10);
    if (pointsEarned > 0) {
      await this.awardLoyaltyPoints(booking.userId, pointsEarned, bookingId);
    }

    // Clear seat locks
    const lockKey = `booking:lock:${booking.trainId}:${booking.journeyDate.toISOString().split('T')[0]}:${booking.class}:${booking.userId}`;
    await redisDel(lockKey);

    for (const ticket of booking.tickets) {
      if (ticket.seatId) {
        const seatLockKey = `seat:lock:${ticket.seatId}:${booking.journeyDate.toISOString().split('T')[0]}`;
        await redisDel(seatLockKey);
      }
    }

    // Invalidate availability cache
    await redisDel(`trains:avail:${booking.trainId}:*`);

    // Audit log
    await createAuditLog({
      userId: booking.userId,
      action: 'BOOKING_CONFIRMED',
      metadata: { bookingId, pnr: booking.pnr, status: newStatus, pointsEarned },
    });

    // Refresh and return
    const confirmed = await bookingRepository.findById(bookingId);
    if (!confirmed) {
      throw new AppError(500, 'Failed to retrieve confirmed booking');
    }

    return confirmed;
  }

  /**
   * Cancel a booking with refund calculation
   */
  async cancelBooking(bookingId: string, userId: string): Promise<CancellationResult> {
    const booking = await bookingRepository.findById(bookingId);

    if (!booking) {
      throw new AppError(404, 'Booking not found');
    }

    if (booking.userId !== userId) {
      throw new AppError(403, 'You are not authorized to cancel this booking');
    }

    if (booking.status === 'CANCELLED') {
      throw new AppError(400, 'Booking is already cancelled');
    }

    if (booking.status === 'COMPLETED') {
      throw new AppError(400, 'Cannot cancel a completed booking');
    }

    // Calculate refund based on time before journey
    const now = new Date();
    const journeyDate = new Date(booking.journeyDate);
    const hoursBeforeJourney = (journeyDate.getTime() - now.getTime()) / (1000 * 60 * 60);

    let refundPercentage: number;
    let cancellationCharge: number;

    if (hoursBeforeJourney > 48) {
      // More than 48 hours: flat ₹240 for AC, ₹120 for SL
      const isAC = ['FIRST_AC', 'SECOND_AC', 'THIRD_AC', 'CC', 'EC'].includes(booking.class);
      cancellationCharge = isAC ? 240 : 120;
      refundPercentage = Math.round(((booking.totalAmount - cancellationCharge) / booking.totalAmount) * 100);
    } else if (hoursBeforeJourney > 12) {
      // 12-48 hours: 25% cancellation charge
      refundPercentage = 75;
      cancellationCharge = Math.round(booking.totalAmount * 0.25);
    } else if (hoursBeforeJourney > 4) {
      // 4-12 hours: 50% cancellation charge
      refundPercentage = 50;
      cancellationCharge = Math.round(booking.totalAmount * 0.50);
    } else {
      // Less than 4 hours: no refund
      refundPercentage = 0;
      cancellationCharge = booking.totalAmount;
    }

    const refundAmount = Math.max(0, booking.totalAmount - cancellationCharge);

    // Update booking status
    await bookingRepository.updateStatus(bookingId, 'CANCELLED');

    // Update all tickets to cancelled
    await prisma.ticket.updateMany({
      where: { bookingId },
      data: { status: 'CANCELLED' },
    });

    // Release seats
    const seatIds = booking.tickets
      .map((t) => t.seatId)
      .filter((id): id is string => id !== null);

    if (seatIds.length > 0) {
      await prisma.seat.updateMany({
        where: { id: { in: seatIds } },
        data: { isAvailable: true },
      });
    }

    // Deduct loyalty points if booking was confirmed
    if (booking.status === 'CONFIRMED') {
      const pointsToDeduct = Math.floor(booking.totalAmount / 10);
      if (pointsToDeduct > 0) {
        await prisma.user.update({
          where: { id: userId },
          data: { loyaltyPoints: { decrement: pointsToDeduct } },
        });
        await prisma.loyaltyTransaction.create({
          data: {
            userId,
            points: -pointsToDeduct,
            type: 'REDEEMED',
            description: `Points deducted for booking cancellation (PNR: ${booking.pnr})`,
            bookingId,
          },
        });
      }
    }

    // Audit log
    await createAuditLog({
      userId,
      action: 'BOOKING_CANCELLED',
      metadata: { bookingId, pnr: booking.pnr, refundAmount, cancellationCharge },
    });

    // Refresh booking
    const cancelled = await bookingRepository.findById(bookingId);
    if (!cancelled) {
      throw new AppError(500, 'Failed to retrieve cancelled booking');
    }

    return {
      booking: cancelled,
      refundAmount,
      cancellationCharge,
      refundPercentage,
    };
  }

  /**
   * Get a single booking by ID
   */
  async getBooking(bookingId: string, userId: string): Promise<BookingWithRelations> {
    const booking = await bookingRepository.findById(bookingId);

    if (!booking) {
      throw new AppError(404, 'Booking not found');
    }

    if (booking.userId !== userId) {
      throw new AppError(403, 'You are not authorized to view this booking');
    }

    return booking;
  }

  /**
   * Get booking by PNR
   */
  async getBookingByPNR(pnr: string): Promise<BookingWithRelations> {
    const booking = await bookingRepository.findByPNR(pnr);
    if (!booking) {
      throw new AppError(404, `No booking found with PNR: ${pnr}`);
    }
    return booking;
  }

  /**
   * Get all bookings for a user with pagination
   */
  async getUserBookings(params: BookingListParams) {
    return bookingRepository.findByUserId(
      params.userId,
      params.page,
      params.limit,
      params.status
    );
  }

  /**
   * Calculate total fare for passengers on a given class and distance
   */
  calculateFare(
    distanceKm: number,
    classType: CoachType,
    passengerCount: number,
    isSuperfast: boolean = false,
    includeTravelInsurance: boolean = false
  ): FareCalculationResult {
    const baseFare = Math.round(distanceKm * BASE_FARE_PER_KM[classType]);
    const reservationCharge = RESERVATION_CHARGE[classType];
    const superFastCharge = isSuperfast ? SUPERFAST_CHARGE[classType] : 0;
    const convenienceFee = CONVENIENCE_FEE[classType];

    const fareBeforeGST = baseFare + reservationCharge + superFastCharge + convenienceFee;
    const gst = Math.round(fareBeforeGST * GST_RATE);
    const insuranceAmount = includeTravelInsurance ? INSURANCE_PER_PASSENGER : 0;
    const totalPerPassenger = fareBeforeGST + gst + insuranceAmount;

    const subtotal = totalPerPassenger * passengerCount;

    return {
      baseFare,
      reservationCharge,
      superFastCharge,
      gst,
      convenienceFee,
      insuranceAmount,
      totalPerPassenger,
      passengerCount,
      subtotal,
      discount: 0,
      totalAmount: subtotal,
    };
  }

  /**
   * Validate and apply a promo code discount
   */
  applyPromoCode(code: string, amount: number): number {
    const promo = PROMO_CODES.find((p) => p.code === code.toUpperCase());

    if (!promo) {
      throw new AppError(400, 'Invalid promo code');
    }

    if (new Date() > promo.validUntil) {
      throw new AppError(400, 'Promo code has expired');
    }

    if (amount < promo.minAmount) {
      throw new AppError(400, `Minimum order amount for this promo is ₹${promo.minAmount}`);
    }

    const discountAmount = Math.round(amount * (promo.discountPercent / 100));
    return Math.min(discountAmount, promo.maxDiscount);
  }

  /**
   * Award loyalty points to a user
   */
  private async awardLoyaltyPoints(userId: string, points: number, bookingId: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { loyaltyPoints: { increment: points } },
    });

    await prisma.loyaltyTransaction.create({
      data: {
        userId,
        points,
        type: 'EARNED',
        description: `Points earned for booking confirmation`,
        bookingId,
      },
    });

    // Update tier based on total points
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { loyaltyPoints: true },
    });

    if (user) {
      let newTier: 'SILVER' | 'GOLD' | 'PLATINUM' = 'SILVER';
      if (user.loyaltyPoints >= 5000) {
        newTier = 'PLATINUM';
      } else if (user.loyaltyPoints >= 2000) {
        newTier = 'GOLD';
      }

      await prisma.user.update({
        where: { id: userId },
        data: { tier: newTier },
      });
    }
  }
}

export const bookingService = new BookingService();
