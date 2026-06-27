import { PrismaClient, PaymentStatus, PaymentMethod } from '@prisma/client';
import { bookingRepository } from '../repositories/booking.repository';
import { createAuditLog } from '../utils/auditLog';
import { AppError } from '../middleware/errorHandler';
import crypto from 'crypto';

const prisma = new PrismaClient();

// ── Types ───────────────────────────────────────

export interface CreateOrderParams {
  bookingId: string;
  amount: number;
  userId: string;
}

export interface CreateOrderResult {
  orderId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  bookingId: string;
  pnr: string;
}

export interface VerifyPaymentParams {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  userId: string;
}

export interface VerifyPaymentResult {
  paymentId: string;
  bookingId: string;
  status: PaymentStatus;
  amount: number;
  pnr: string;
}

export interface RefundResult {
  paymentId: string;
  refundId: string;
  amount: number;
  status: PaymentStatus;
}

export interface WebhookPayload {
  event: string;
  payload: {
    payment?: {
      entity: {
        id: string;
        order_id: string;
        amount: number;
        status: string;
        method: string;
      };
    };
    refund?: {
      entity: {
        id: string;
        payment_id: string;
        amount: number;
        status: string;
      };
    };
  };
}

// ── Service ─────────────────────────────────────

export class PaymentService {
  private razorpayKeySecret: string;

  constructor() {
    this.razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET ?? '';
  }

  /**
   * Create a Razorpay order for a booking
   */
  async createOrder(params: CreateOrderParams): Promise<CreateOrderResult> {
    const { bookingId, amount, userId } = params;

    // Validate booking exists and belongs to user
    const booking = await bookingRepository.findById(bookingId);
    if (!booking) {
      throw new AppError(404, 'Booking not found');
    }
    if (booking.userId !== userId) {
      throw new AppError(403, 'You are not authorized to pay for this booking');
    }
    if (booking.status !== 'INITIATED') {
      throw new AppError(400, `Cannot create payment for booking with status: ${booking.status}`);
    }

    // Check for existing pending payment
    const existingPayment = await prisma.payment.findFirst({
      where: {
        bookingId,
        status: 'PENDING',
      },
    });

    if (existingPayment) {
      // Return existing pending order
      return {
        orderId: existingPayment.id,
        razorpayOrderId: existingPayment.razorpayOrderId ?? '',
        amount: existingPayment.amount,
        currency: 'INR',
        bookingId,
        pnr: booking.pnr,
      };
    }

    // Generate a Razorpay-like order ID for development
    const razorpayOrderId = `order_${generateId(14)}`;

    // Create payment record
    const payment = await prisma.payment.create({
      data: {
        bookingId,
        amount,
        status: 'PENDING',
        razorpayOrderId,
        attemptCount: 1,
      },
    });

    // Update booking status
    await bookingRepository.updateStatus(bookingId, 'PAYMENT_PENDING');

    // Audit log
    await createAuditLog({
      userId,
      action: 'PAYMENT_ORDER_CREATED',
      metadata: { paymentId: payment.id, bookingId, amount, razorpayOrderId },
    });

    return {
      orderId: payment.id,
      razorpayOrderId,
      amount,
      currency: 'INR',
      bookingId,
      pnr: booking.pnr,
    };
  }

  /**
   * Verify Razorpay payment signature and mark payment as successful
   */
  async verifyPayment(params: VerifyPaymentParams): Promise<VerifyPaymentResult> {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, userId } = params;

    // Find payment by Razorpay order ID
    const payment = await prisma.payment.findUnique({
      where: { razorpayOrderId },
      include: { booking: true },
    });

    if (!payment) {
      throw new AppError(404, 'Payment order not found');
    }

    if (payment.booking.userId !== userId) {
      throw new AppError(403, 'You are not authorized to verify this payment');
    }

    if (payment.status === 'SUCCESS') {
      return {
        paymentId: payment.id,
        bookingId: payment.bookingId,
        status: payment.status,
        amount: payment.amount,
        pnr: payment.booking.pnr,
      };
    }

    // Verify signature: HMAC SHA256 of (orderId + "|" + paymentId)
    const expectedSignature = this.generateSignature(razorpayOrderId, razorpayPaymentId);

    const isValid = this.razorpayKeySecret
      ? crypto.timingSafeEqual(
          Buffer.from(expectedSignature),
          Buffer.from(razorpaySignature)
        )
      : true; // Skip verification in dev if no secret set

    if (!isValid) {
      // Mark payment as failed
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'FAILED',
          failureReason: 'Signature verification failed',
          razorpayPaymentId,
          razorpaySignature,
        },
      });

      await bookingRepository.updateStatus(payment.bookingId, 'PAYMENT_FAILED');

      throw new AppError(400, 'Payment verification failed: invalid signature');
    }

    // Mark payment as successful
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'SUCCESS',
        razorpayPaymentId,
        razorpaySignature,
      },
    });

    // Audit log
    await createAuditLog({
      userId,
      action: 'PAYMENT_VERIFIED',
      metadata: { paymentId: payment.id, bookingId: payment.bookingId, amount: payment.amount },
    });

    return {
      paymentId: payment.id,
      bookingId: payment.bookingId,
      status: 'SUCCESS',
      amount: payment.amount,
      pnr: payment.booking.pnr,
    };
  }

  /**
   * Process a refund for a payment
   */
  async processRefund(paymentId: string, amount: number, adminUserId: string): Promise<RefundResult> {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { booking: true },
    });

    if (!payment) {
      throw new AppError(404, 'Payment not found');
    }

    if (payment.status !== 'SUCCESS') {
      throw new AppError(400, 'Can only refund successful payments');
    }

    if (amount > payment.amount) {
      throw new AppError(400, `Refund amount (₹${amount}) exceeds payment amount (₹${payment.amount})`);
    }

    const existingRefund = payment.refundAmount ?? 0;
    if (existingRefund + amount > payment.amount) {
      throw new AppError(400, `Total refund amount would exceed payment amount`);
    }

    // Generate refund ID
    const refundId = `rfnd_${generateId(14)}`;

    const isFullRefund = existingRefund + amount >= payment.amount;
    const newStatus: PaymentStatus = isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED';

    // Update payment
    await prisma.payment.update({
      where: { id: paymentId },
      data: {
        status: newStatus,
        refundId,
        refundAmount: existingRefund + amount,
      },
    });

    // Audit log
    await createAuditLog({
      userId: adminUserId,
      action: 'REFUND_PROCESSED',
      metadata: {
        paymentId,
        refundId,
        refundAmount: amount,
        bookingId: payment.bookingId,
        pnr: payment.booking.pnr,
      },
    });

    return {
      paymentId,
      refundId,
      amount,
      status: newStatus,
    };
  }

  /**
   * Handle Razorpay webhook events
   */
  async handleWebhook(payload: WebhookPayload, signature: string): Promise<void> {
    // Verify webhook signature
    if (this.razorpayKeySecret) {
      const expectedSignature = crypto
        .createHmac('sha256', this.razorpayKeySecret)
        .update(JSON.stringify(payload))
        .digest('hex');

      const isValid = crypto.timingSafeEqual(
        Buffer.from(expectedSignature),
        Buffer.from(signature)
      );

      if (!isValid) {
        throw new AppError(400, 'Invalid webhook signature');
      }
    }

    switch (payload.event) {
      case 'payment.captured': {
        const paymentEntity = payload.payload.payment?.entity;
        if (!paymentEntity) break;

        const payment = await prisma.payment.findUnique({
          where: { razorpayOrderId: paymentEntity.order_id },
        });

        if (payment && payment.status === 'PENDING') {
          // Map Razorpay method to our PaymentMethod
          const method = mapPaymentMethod(paymentEntity.method);

          await prisma.payment.update({
            where: { id: payment.id },
            data: {
              status: 'SUCCESS',
              razorpayPaymentId: paymentEntity.id,
              method,
            },
          });
        }
        break;
      }

      case 'payment.failed': {
        const paymentEntity = payload.payload.payment?.entity;
        if (!paymentEntity) break;

        const payment = await prisma.payment.findUnique({
          where: { razorpayOrderId: paymentEntity.order_id },
        });

        if (payment) {
          await prisma.payment.update({
            where: { id: payment.id },
            data: {
              status: 'FAILED',
              razorpayPaymentId: paymentEntity.id,
              failureReason: 'Payment failed at gateway',
            },
          });

          await bookingRepository.updateStatus(payment.bookingId, 'PAYMENT_FAILED');
        }
        break;
      }

      case 'refund.processed': {
        const refundEntity = payload.payload.refund?.entity;
        if (!refundEntity) break;

        const payment = await prisma.payment.findUnique({
          where: { razorpayPaymentId: refundEntity.payment_id },
        });

        if (payment) {
          const refundAmount = refundEntity.amount / 100; // Razorpay amount is in paise
          const totalRefunded = (payment.refundAmount ?? 0) + refundAmount;
          const isFullRefund = totalRefunded >= payment.amount;

          await prisma.payment.update({
            where: { id: payment.id },
            data: {
              status: isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
              refundId: refundEntity.id,
              refundAmount: totalRefunded,
            },
          });
        }
        break;
      }
    }

    // Log webhook event
    await createAuditLog({
      userId: null,
      action: 'WEBHOOK_RECEIVED',
      metadata: { event: payload.event },
    });
  }

  // ── Private helpers ─────────────────────────────

  private generateSignature(orderId: string, paymentId: string): string {
    const data = `${orderId}|${paymentId}`;
    return crypto
      .createHmac('sha256', this.razorpayKeySecret)
      .update(data)
      .digest('hex');
  }
}

// ── Utility functions ───────────────────────────

function generateId(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

function mapPaymentMethod(method: string): PaymentMethod {
  const methodMap: Record<string, PaymentMethod> = {
    upi: 'UPI',
    card: 'CREDIT_CARD',
    credit_card: 'CREDIT_CARD',
    debit_card: 'DEBIT_CARD',
    netbanking: 'NET_BANKING',
    wallet: 'WALLET',
  };
  return methodMap[method] ?? 'UPI';
}

export const paymentService = new PaymentService();
