import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

// All booking routes require authentication
router.use(authenticate);

// ── Booking Routes ──────────────────────────────

/**
 * POST /api/bookings/initiate
 * Initiate a new booking
 */
router.post('/initiate', bookingController.initiateBooking);

/**
 * POST /api/bookings/confirm
 * Confirm a booking after payment
 */
router.post('/confirm', bookingController.confirmBooking);

/**
 * GET /api/bookings/user
 * Get all bookings for the authenticated user
 * Query params: status?, page?, limit?
 * Note: This must be defined BEFORE /:id to avoid conflicts
 */
router.get('/user', bookingController.getUserBookings);

/**
 * GET /api/bookings/pnr/:pnr
 * Look up booking by PNR number
 */
router.get('/pnr/:pnr', bookingController.getByPNR);

/**
 * GET /api/bookings/:id
 * Get a specific booking by ID
 */
router.get('/:id', bookingController.getBooking);

/**
 * DELETE /api/bookings/:id/cancel
 * Cancel a booking
 */
router.delete('/:id/cancel', bookingController.cancelBooking);

export default router;
