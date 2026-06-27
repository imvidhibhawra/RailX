import Razorpay from 'razorpay';
import crypto from 'crypto';

const razorpayKeyId = process.env.RAZORPAY_KEY_ID || '';
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || '';

let razorpayInstance: Razorpay | null = null;

function getInstance(): Razorpay {
  if (!razorpayInstance) {
    if (!razorpayKeyId || !razorpayKeySecret) {
      throw new Error('Razorpay credentials not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.');
    }
    razorpayInstance = new Razorpay({
      key_id: razorpayKeyId,
      key_secret: razorpayKeySecret,
    });
  }
  return razorpayInstance;
}

interface CreateOrderOptions {
  amount: number; // Amount in paise (₹1 = 100 paise)
  currency?: string;
  receipt: string;
  notes?: Record<string, string>;
}

interface RazorpayOrder {
  id: string;
  entity: string;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string;
  status: string;
  created_at: number;
}

/**
 * Create a Razorpay order.
 * @param options Order creation options. Amount must be in paise.
 */
export async function createOrder(options: CreateOrderOptions): Promise<RazorpayOrder> {
  const instance = getInstance();
  const order = (await instance.orders.create({
    amount: options.amount,
    currency: options.currency || 'INR',
    receipt: options.receipt,
    notes: options.notes || {},
  })) as unknown as RazorpayOrder;

  return order;
}

interface VerifySignatureParams {
  orderId: string;
  paymentId: string;
  signature: string;
}

/**
 * Verify Razorpay payment signature using HMAC SHA256.
 * Returns true if signature is valid.
 */
export function verifySignature(params: VerifySignatureParams): boolean {
  const { orderId, paymentId, signature } = params;
  const body = `${orderId}|${paymentId}`;
  const expectedSignature = crypto
    .createHmac('sha256', razorpayKeySecret)
    .update(body)
    .digest('hex');

  return expectedSignature === signature;
}
