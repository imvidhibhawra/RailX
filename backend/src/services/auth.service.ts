import bcrypt from 'bcrypt';
import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import { User } from '@prisma/client';
import * as userRepo from '../repositories/user.repository';
import { generateTokens, verifyRefreshToken } from '../utils/jwt';
import { generateOTP, storeOTP, verifyOTP as verifyOTPUtil, deleteOTP } from '../utils/otp';
import { sendOTPEmail } from '../utils/email';
import { createAuditLog } from '../utils/auditLog';
import { storeRefreshToken, getRefreshToken, deleteRefreshToken } from '../utils/redis';
import {
  AppError,
  UnauthorizedError,
  ConflictError,
  NotFoundError,
} from '../middleware/errorHandler';
import { AuthPayload, JwtTokens, GoogleProfile, GithubProfile } from '../types';

const SALT_ROUNDS = 12;

interface AuthResult {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    twoFactorEnabled: boolean;
  };
  tokens: JwtTokens;
}

interface TwoFASetupResult {
  secret: string;
  qrCodeUrl: string;
  otpAuthUrl: string;
}

// ── Register ──────────────────────────────────────

export async function register(
  name: string,
  email: string,
  password: string,
  phone: string | undefined,
  ip: string,
  userAgent: string
): Promise<AuthResult> {
  const existingUser = await userRepo.findByEmail(email);
  if (existingUser) {
    throw new ConflictError('An account with this email already exists.');
  }

  if (phone) {
    const existingPhone = await userRepo.findByPhone(phone);
    if (existingPhone) {
      throw new ConflictError('An account with this phone number already exists.');
    }
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  const user = await userRepo.createUser({
    name,
    email: email.toLowerCase(),
    password: hashedPassword,
    phone,
  });

  const payload: AuthPayload = { userId: user.id, role: user.role, email: user.email };
  const tokens = generateTokens(payload);
  await storeRefreshToken(user.id, tokens.refreshToken);

  await createAuditLog({
    userId: user.id,
    action: 'AUTH_REGISTER',
    metadata: { email: user.email, phone },
    ip,
    userAgent,
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      twoFactorEnabled: user.twoFactorEnabled,
    },
    tokens,
  };
}

// ── Login ─────────────────────────────────────────

export async function login(
  email: string,
  password: string,
  ip: string,
  userAgent: string
): Promise<AuthResult> {
  const user = await userRepo.findByEmail(email.toLowerCase());
  if (!user) {
    throw new UnauthorizedError('Invalid email or password.');
  }

  if (!user.isActive) {
    throw new UnauthorizedError('Your account has been deactivated. Contact support.');
  }

  if (!user.password) {
    throw new UnauthorizedError(
      'This account uses social login. Please sign in with Google or GitHub.'
    );
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    await createAuditLog({
      userId: user.id,
      action: 'AUTH_LOGIN_FAILED',
      metadata: { reason: 'invalid_password' },
      ip,
      userAgent,
    });
    throw new UnauthorizedError('Invalid email or password.');
  }

  // Update last login
  await userRepo.updateUser(user.id, { lastLoginAt: new Date() });

  const payload: AuthPayload = { userId: user.id, role: user.role, email: user.email };
  const tokens = generateTokens(payload);
  await storeRefreshToken(user.id, tokens.refreshToken);

  await createAuditLog({
    userId: user.id,
    action: 'AUTH_LOGIN',
    metadata: { email: user.email },
    ip,
    userAgent,
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      twoFactorEnabled: user.twoFactorEnabled,
    },
    tokens,
  };
}

// ── Logout ────────────────────────────────────────

export async function logout(
  userId: string,
  ip: string,
  userAgent: string
): Promise<void> {
  await deleteRefreshToken(userId);

  await createAuditLog({
    userId,
    action: 'AUTH_LOGOUT',
    metadata: {},
    ip,
    userAgent,
  });
}

// ── Refresh Tokens ────────────────────────────────

export async function refreshTokens(
  refreshToken: string,
  ip: string,
  userAgent: string
): Promise<JwtTokens> {
  let payload: AuthPayload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token.');
  }

  // Check if refresh token is still valid in Redis
  const storedToken = await getRefreshToken(payload.userId);
  if (!storedToken || storedToken !== refreshToken) {
    throw new UnauthorizedError('Refresh token has been revoked.');
  }

  // Verify user still exists and is active
  const user = await userRepo.findById(payload.userId);
  if (!user || !user.isActive) {
    await deleteRefreshToken(payload.userId);
    throw new UnauthorizedError('User not found or deactivated.');
  }

  const newPayload: AuthPayload = { userId: user.id, role: user.role, email: user.email };
  const tokens = generateTokens(newPayload);
  await storeRefreshToken(user.id, tokens.refreshToken);

  await createAuditLog({
    userId: user.id,
    action: 'AUTH_TOKEN_REFRESH',
    metadata: {},
    ip,
    userAgent,
  });

  return tokens;
}

// ── Send OTP ──────────────────────────────────────

export async function sendOTP(
  email: string,
  ip: string,
  userAgent: string
): Promise<void> {
  const otp = generateOTP();
  await storeOTP(email.toLowerCase(), otp);

  try {
    await sendOTPEmail(email, otp);
  } catch (err) {
    console.error('[AuthService] Failed to send OTP email:', err);
    throw new AppError('Failed to send OTP email. Please try again.', 500);
  }

  await createAuditLog({
    userId: null,
    action: 'AUTH_OTP_SENT',
    metadata: { email },
    ip,
    userAgent,
  });
}

// ── Verify OTP ────────────────────────────────────

export async function verifyEmailOTP(
  email: string,
  otp: string,
  ip: string,
  userAgent: string
): Promise<{ verified: boolean }> {
  const isValid = await verifyOTPUtil(email.toLowerCase(), otp);

  if (!isValid) {
    await createAuditLog({
      userId: null,
      action: 'AUTH_OTP_VERIFY_FAILED',
      metadata: { email },
      ip,
      userAgent,
    });
    throw new UnauthorizedError('Invalid or expired OTP.');
  }

  await deleteOTP(email.toLowerCase());

  await createAuditLog({
    userId: null,
    action: 'AUTH_OTP_VERIFIED',
    metadata: { email },
    ip,
    userAgent,
  });

  return { verified: true };
}

// ── Google Auth ───────────────────────────────────

export async function googleAuth(
  profile: GoogleProfile,
  ip: string,
  userAgent: string
): Promise<AuthResult> {
  let user: User | null = await userRepo.findByGoogleId(profile.googleId);

  if (!user) {
    // Check if email already exists
    const existingByEmail = await userRepo.findByEmail(profile.email.toLowerCase());
    if (existingByEmail) {
      // Link Google account to existing user
      const updated = await userRepo.updateUser(existingByEmail.id, {
        avatarUrl: profile.avatarUrl,
      });
      // We need full user data - refetch
      user = await userRepo.findByEmail(profile.email.toLowerCase());
      if (!user) throw new AppError('Failed to link Google account.', 500);

      // Update googleId directly since updateUser doesn't expose it
      const { PrismaClient } = await import('@prisma/client');
      const prisma = new PrismaClient();
      await prisma.user.update({
        where: { id: existingByEmail.id },
        data: { googleId: profile.googleId },
      });
      await prisma.$disconnect();

      user = await userRepo.findByEmail(profile.email.toLowerCase());
      if (!user) throw new AppError('Failed to link Google account.', 500);
    } else {
      // Create new user
      const created = await userRepo.createUser({
        name: profile.name,
        email: profile.email.toLowerCase(),
        googleId: profile.googleId,
        avatarUrl: profile.avatarUrl,
      });
      user = await userRepo.findByEmail(profile.email.toLowerCase());
      if (!user) throw new AppError('Failed to create account.', 500);
    }
  }

  if (!user.isActive) {
    throw new UnauthorizedError('Your account has been deactivated.');
  }

  await userRepo.updateUser(user.id, { lastLoginAt: new Date() });

  const payload: AuthPayload = { userId: user.id, role: user.role, email: user.email };
  const tokens = generateTokens(payload);
  await storeRefreshToken(user.id, tokens.refreshToken);

  await createAuditLog({
    userId: user.id,
    action: 'AUTH_GOOGLE_LOGIN',
    metadata: { email: user.email },
    ip,
    userAgent,
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      twoFactorEnabled: user.twoFactorEnabled,
    },
    tokens,
  };
}

// ── GitHub Auth ───────────────────────────────────

export async function githubAuth(
  profile: GithubProfile,
  ip: string,
  userAgent: string
): Promise<AuthResult> {
  let user: User | null = await userRepo.findByGithubId(profile.githubId);

  if (!user) {
    const existingByEmail = await userRepo.findByEmail(profile.email.toLowerCase());
    if (existingByEmail) {
      const { PrismaClient } = await import('@prisma/client');
      const prisma = new PrismaClient();
      await prisma.user.update({
        where: { id: existingByEmail.id },
        data: { githubId: profile.githubId, avatarUrl: profile.avatarUrl },
      });
      await prisma.$disconnect();

      user = await userRepo.findByEmail(profile.email.toLowerCase());
      if (!user) throw new AppError('Failed to link GitHub account.', 500);
    } else {
      await userRepo.createUser({
        name: profile.name,
        email: profile.email.toLowerCase(),
        githubId: profile.githubId,
        avatarUrl: profile.avatarUrl,
      });
      user = await userRepo.findByEmail(profile.email.toLowerCase());
      if (!user) throw new AppError('Failed to create account.', 500);
    }
  }

  if (!user.isActive) {
    throw new UnauthorizedError('Your account has been deactivated.');
  }

  await userRepo.updateUser(user.id, { lastLoginAt: new Date() });

  const payload: AuthPayload = { userId: user.id, role: user.role, email: user.email };
  const tokens = generateTokens(payload);
  await storeRefreshToken(user.id, tokens.refreshToken);

  await createAuditLog({
    userId: user.id,
    action: 'AUTH_GITHUB_LOGIN',
    metadata: { email: user.email },
    ip,
    userAgent,
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      twoFactorEnabled: user.twoFactorEnabled,
    },
    tokens,
  };
}

// ── 2FA ───────────────────────────────────────────

export async function enable2FA(
  userId: string,
  ip: string,
  userAgent: string
): Promise<TwoFASetupResult> {
  const user = await userRepo.findById(userId);
  if (!user) {
    throw new NotFoundError('User not found.');
  }

  if (user.twoFactorEnabled) {
    throw new AppError('Two-factor authentication is already enabled.', 400);
  }

  const secret = speakeasy.generateSecret({
    name: `RailX (${user.email})`,
    issuer: 'RailX',
    length: 20,
  });

  if (!secret.otpauth_url) {
    throw new AppError('Failed to generate 2FA secret.', 500);
  }

  // Store the secret temporarily (not enabled yet until verified)
  await userRepo.updateUser(userId, {
    twoFactorSecret: secret.base32,
  });

  const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

  await createAuditLog({
    userId,
    action: 'AUTH_2FA_SETUP_INITIATED',
    metadata: {},
    ip,
    userAgent,
  });

  return {
    secret: secret.base32,
    qrCodeUrl,
    otpAuthUrl: secret.otpauth_url,
  };
}

export async function verify2FA(
  userId: string,
  token: string,
  ip: string,
  userAgent: string
): Promise<{ verified: boolean }> {
  const user = await userRepo.findByIdWithSecret(userId);
  if (!user) {
    throw new NotFoundError('User not found.');
  }

  if (!user.twoFactorSecret) {
    throw new AppError('Two-factor authentication has not been set up.', 400);
  }

  const isValid = speakeasy.totp.verify({
    secret: user.twoFactorSecret,
    encoding: 'base32',
    token,
    window: 1, // Allow 1 step tolerance (30 seconds each side)
  });

  if (!isValid) {
    await createAuditLog({
      userId,
      action: 'AUTH_2FA_VERIFY_FAILED',
      metadata: {},
      ip,
      userAgent,
    });
    throw new UnauthorizedError('Invalid 2FA token.');
  }

  // If not already enabled, enable it now
  if (!user.twoFactorEnabled) {
    await userRepo.updateUser(userId, { twoFactorEnabled: true });
  }

  await createAuditLog({
    userId,
    action: 'AUTH_2FA_VERIFIED',
    metadata: {},
    ip,
    userAgent,
  });

  return { verified: true };
}
