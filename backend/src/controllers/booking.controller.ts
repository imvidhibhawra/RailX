import { Request, Response } from 'express';
import { z } from 'zod';
import { CoachType, Quota, BookingStatus } from '@prisma/client';
import { bookingService } from '../services/booking.service';
import { catchAsync, AppError } from '../middleware/errorHandler';

// ── Request type with authenticated user ────────

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: string;
  };
}

// ── Zod Schemas ─────────────────────────────────

const initiateBookingSchema = z.object({
  trainId: z.string().uuid('Invalid train ID'),
  fromStationId: z.string().uuid('Invalid from station ID'),
  toStationId: z.string().uuid('Invalid to station ID'),
  journeyDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  classType: z.nativeEnum(CoachType),
  quota: z.nativeEnum(Quota).default('GENERAL'),
  passengers: z.array(
    z.object({
      passengerId: z.string().uuid('Invalid passenger ID'),
      seatPreference: z.string().optional(),
    })
  ).min(1, 'At least one passenger is required').max(6, 'Maximum 6 passengers per booking'),
  travelInsurance: z.boolean().default(false),
  mealPreference: z.string().max(100).optional(),
  promoCode: z.string().max(20).optional(),
});

const confirmBookingSchema = z.object({
  bookingId: z.string().uuid('Invalid booking ID'),
  paymentId: z.string().uuid('Invalid payment ID'),
});

const getBookingParamsSchema = z.object({
  id: z.string().uuid('Invalid booking ID'),
});

const getUserBookingsQuerySchema = z.object({
  status: z.nativeEnum(BookingStatus).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(50).default(10),
});

const cancelBookingParamsSchema = z.object({
  id: z.string().uuid('Invalid booking ID'),
});

const pnrLookupSchema = z.object({
  pnr: z.string().length(10, 'PNR must be exactly 10 characters').regex(/^[A-Z0-9]+$/, 'Invalid PNR format'),
});

// ── Controller ──────────────────────────────────

export class BookingController {
  /**
   * POST /api/bookings/initiate
   * Initiate a new booking
   */
  initiateBooking = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const body = initiateBookingSchema.parse(req.body);

    const booking = await bookingService.initiateBooking({
      userId: req.user.id,
      trainId: body.trainId,
      fromStationId: body.fromStationId,
      toStationId: body.toStationId,
      journeyDate: body.journeyDate,
      classType: body.classType,
      quota: body.quota,
      passengers: body.passengers,
      travelInsurance: body.travelInsurance,
      mealPreference: body.mealPreference,
      promoCode: body.promoCode,
    });

    res.status(201).json({
      success: true,
      message: 'Booking initiated successfully. Complete payment within 10 minutes.',
      data: booking,
    });
  });

  /**
   * POST /api/bookings/confirm
   * Confirm a booking after payment
   */
  confirmBooking = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const body = confirmBookingSchema.parse(req.body);

    const booking = await bookingService.confirmBooking(body.bookingId, body.paymentId);

    res.status(200).json({
      success: true,
      message: `Booking ${booking.status === 'CONFIRMED' ? 'confirmed' : 'waitlisted'} successfully`,
      data: booking,
    });
  });

  /**
   * GET /api/bookings/:id
   * Get a specific booking
   */
  getBooking = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const params = getBookingParamsSchema.parse(req.params);

    const booking = await bookingService.getBooking(params.id, req.user.id);

    res.status(200).json({
      success: true,
      data: booking,
    });
  });

  /**
   * GET /api/bookings/user
   * Get all bookings for the authenticated user
   */
  getUserBookings = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const query = getUserBookingsQuerySchema.parse(req.query);

    const result = await bookingService.getUserBookings({
      userId: req.user.id,
      status: query.status,
      page: query.page,
      limit: query.limit,
    });

    res.status(200).json({
      success: true,
      data: {
        bookings: result.bookings,
        pagination: {
          total: result.total,
          page: result.page,
          limit: result.limit,
          totalPages: result.totalPages,
        },
      },
    });
  });

  /**
   * DELETE /api/bookings/:id/cancel
   * Cancel a booking with refund calculation
   */
  cancelBooking = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const params = cancelBookingParamsSchema.parse(req.params);

    const result = await bookingService.cancelBooking(params.id, req.user.id);

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: {
        booking: result.booking,
        refund: {
          refundAmount: result.refundAmount,
          cancellationCharge: result.cancellationCharge,
          refundPercentage: result.refundPercentage,
        },
      },
    });
  });

  /**
   * GET /api/bookings/pnr/:pnr
   * Look up booking by PNR
   */
  getByPNR = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const params = pnrLookupSchema.parse(req.params);

    const booking = await bookingService.getBookingByPNR(params.pnr);

    res.status(200).json({
      success: true,
      data: booking,
    });
  });
}

export const bookingController = new BookingController();
