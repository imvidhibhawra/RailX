import { Router } from 'express';
import { paymentController } from '../controllers/payment.controller';
import { authenticate, requireRole } from '../middleware/auth.middleware';

const router = Router();

// ── Payment Routes ──────────────────────────────

/**
 * POST /api/payments/create-order
 * Create a Razorpay order for a booking
 * Requires: authenticated user
 */
router.post('/create-order', authenticate, paymentController.createOrder);

/**
 * POST /api/payments/verify
 * Verify Razorpay payment signature
 * Requires: authenticated user
 */
router.post('/verify', authenticate, paymentController.verifyPayment);

/**
 * POST /api/payments/refund
 * Process a refund
 * Requires: authenticated admin
 */
router.post('/refund', authenticate, requireRole('ADMIN', 'SUPER_ADMIN'), paymentController.processRefund);

// ── Webhook Routes (mounted separately) ─────────

const webhookRouter = Router();

/**
 * POST /api/webhooks/razorpay
 * Handle Razorpay webhook callbacks
 * No authentication — signature verified internally
 */
webhookRouter.post('/razorpay', paymentController.webhook);

export { webhookRouter };
export default router;
