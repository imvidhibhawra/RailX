import { Request, Response } from 'express';
import { z } from 'zod';
import { paymentService } from '../services/payment.service';
import { catchAsync, AppError } from '../middleware/errorHandler';

// ── Request type with authenticated user ────────

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    role: string;
  };
}

// ── Zod Schemas ─────────────────────────────────

const createOrderSchema = z.object({
  bookingId: z.string().uuid('Invalid booking ID'),
  amount: z.number().positive('Amount must be positive').max(1000000, 'Amount exceeds maximum limit'),
});

const verifyPaymentSchema = z.object({
  razorpayOrderId: z.string().min(1, 'Razorpay order ID is required'),
  razorpayPaymentId: z.string().min(1, 'Razorpay payment ID is required'),
  razorpaySignature: z.string().min(1, 'Razorpay signature is required'),
});

const processRefundSchema = z.object({
  paymentId: z.string().uuid('Invalid payment ID'),
  amount: z.number().positive('Refund amount must be positive'),
});

const webhookPayloadSchema = z.object({
  event: z.string(),
  payload: z.object({
    payment: z.object({
      entity: z.object({
        id: z.string(),
        order_id: z.string(),
        amount: z.number(),
        status: z.string(),
        method: z.string(),
      }),
    }).optional(),
    refund: z.object({
      entity: z.object({
        id: z.string(),
        payment_id: z.string(),
        amount: z.number(),
        status: z.string(),
      }),
    }).optional(),
  }),
});

// ── Controller ──────────────────────────────────

export class PaymentController {
  /**
   * POST /api/payments/create-order
   * Create a Razorpay order for a booking
   */
  createOrder = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const body = createOrderSchema.parse(req.body);

    const order = await paymentService.createOrder({
      bookingId: body.bookingId,
      amount: body.amount,
      userId: req.user.id,
    });

    res.status(201).json({
      success: true,
      message: 'Payment order created successfully',
      data: order,
    });
  });

  /**
   * POST /api/payments/verify
   * Verify Razorpay payment signature
   */
  verifyPayment = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const body = verifyPaymentSchema.parse(req.body);

    const result = await paymentService.verifyPayment({
      razorpayOrderId: body.razorpayOrderId,
      razorpayPaymentId: body.razorpayPaymentId,
      razorpaySignature: body.razorpaySignature,
      userId: req.user.id,
    });

    res.status(200).json({
      success: true,
      message: 'Payment verified successfully',
      data: result,
    });
  });

  /**
   * POST /api/payments/refund
   * Process a refund (admin only)
   */
  processRefund = catchAsync(async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    if (!req.user) {
      throw new AppError(401, 'Authentication required');
    }

    const body = processRefundSchema.parse(req.body);

    const result = await paymentService.processRefund(
      body.paymentId,
      body.amount,
      req.user.id
    );

    res.status(200).json({
      success: true,
      message: 'Refund processed successfully',
      data: result,
    });
  });

  /**
   * POST /api/webhooks/razorpay
   * Handle Razorpay webhook (no auth, signature verified internally)
   */
  webhook = catchAsync(async (req: Request, res: Response): Promise<void> => {
    const signature = req.headers['x-razorpay-signature'] as string | undefined;

    if (!signature) {
      throw new AppError(400, 'Missing Razorpay signature header');
    }

    const payload = webhookPayloadSchema.parse(req.body);

    await paymentService.handleWebhook(payload, signature);

    // Always respond with 200 to Razorpay webhooks
    res.status(200).json({
      success: true,
      message: 'Webhook processed',
    });
  });
}

export const paymentController = new PaymentController();
