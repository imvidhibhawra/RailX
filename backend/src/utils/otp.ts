import crypto from 'crypto';
import { redisSetWithTTL, redisGet, redisDel } from './redis';

const OTP_TTL_SECONDS = 300; // 5 minutes
const OTP_PREFIX = 'otp:';

/**
 * Generate a cryptographically secure 6-digit OTP.
 */
export function generateOTP(): string {
  const randomBytes = crypto.randomBytes(3);
  const num = randomBytes.readUIntBE(0, 3) % 1000000;
  return num.toString().padStart(6, '0');
}

/**
 * Store OTP in Redis with 5-minute TTL.
 * Key format: otp:<email>
 */
export async function storeOTP(email: string, otp: string): Promise<void> {
  const key = `${OTP_PREFIX}${email.toLowerCase()}`;
  await redisSetWithTTL(key, otp, OTP_TTL_SECONDS);
}

/**
 * Verify OTP from Redis.
 * Returns true if OTP matches, false otherwise.
 * Does NOT delete the OTP on success — call deleteOTP separately.
 */
export async function verifyOTP(email: string, otp: string): Promise<boolean> {
  const key = `${OTP_PREFIX}${email.toLowerCase()}`;
  const stored = await redisGet(key);
  if (!stored) {
    return false;
  }
  return stored === otp;
}

/**
 * Delete OTP from Redis after successful verification.
 */
export async function deleteOTP(email: string): Promise<void> {
  const key = `${OTP_PREFIX}${email.toLowerCase()}`;
  await redisDel(key);
}
