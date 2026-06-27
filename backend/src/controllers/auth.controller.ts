import { Request, Response } from 'express';
import { z } from 'zod';
import * as authService from '../services/auth.service';
import { catchAsync } from '../middleware/errorHandler';
import { ApiResponse } from '../types';

// ── Cookie Config ─────────────────────────────────

const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const ACCESS_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: IS_PRODUCTION,
  sameSite: 'strict' as const,
  maxAge: 15 * 60 * 1000, // 15 minutes
  path: '/',
};

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: IS_PRODUCTION,
  sameSite: 'strict' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: '/api/auth/refresh',
};

// ── Helpers ───────────────────────────────────────

function getClientIP(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function getUserAgent(req: Request): string {
  return req.headers['user-agent'] || 'unknown';
}

// ── Zod Schemas ───────────────────────────────────

export const registerSchema = z.object({
  name: z
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters')
    .trim(),
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters')
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])/,
      'Password must contain uppercase, lowercase, number, and special character'
    ),
  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, 'Invalid Indian phone number')
    .optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
});

export const sendOTPSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
});

export const verifyOTPSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  otp: z
    .string()
    .length(6, 'OTP must be 6 digits')
    .regex(/^\d{6}$/, 'OTP must contain only digits'),
});

export const verify2FASchema = z.object({
  token: z
    .string()
    .length(6, 'Token must be 6 digits')
    .regex(/^\d{6}$/, 'Token must contain only digits'),
});

// ── Controllers ───────────────────────────────────

export const register = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { name, email, password, phone } = req.body as z.infer<typeof registerSchema>;
  const ip = getClientIP(req);
  const userAgent = getUserAgent(req);

  const result = await authService.register(name, email, password, phone, ip, userAgent);

  res.cookie('accessToken', result.tokens.accessToken, ACCESS_COOKIE_OPTIONS);
  res.cookie('refreshToken', result.tokens.refreshToken, REFRESH_COOKIE_OPTIONS);

  const response: ApiResponse<typeof result.user> = {
    success: true,
    message: 'Registration successful',
    data: result.user,
  };

  res.status(201).json(response);
});

export const login = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body as z.infer<typeof loginSchema>;
  const ip = getClientIP(req);
  const userAgent = getUserAgent(req);

  const result = await authService.login(email, password, ip, userAgent);

  res.cookie('accessToken', result.tokens.accessToken, ACCESS_COOKIE_OPTIONS);
  res.cookie('refreshToken', result.tokens.refreshToken, REFRESH_COOKIE_OPTIONS);

  const response: ApiResponse<typeof result.user> = {
    success: true,
    message: 'Login successful',
    data: result.user,
  };

  res.status(200).json(response);
});

export const logout = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const ip = getClientIP(req);
  const userAgent = getUserAgent(req);

  await authService.logout(userId, ip, userAgent);

  res.clearCookie('accessToken', { path: '/' });
  res.clearCookie('refreshToken', { path: '/api/auth/refresh' });

  const response: ApiResponse<null> = {
    success: true,
    message: 'Logged out successfully',
  };

  res.status(200).json(response);
});

export const refreshToken = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const token = (req.cookies?.refreshToken as string | undefined) ||
    (req.body as { refreshToken?: string }).refreshToken;

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Refresh token not found.',
    });
    return;
  }

  const ip = getClientIP(req);
  const userAgent = getUserAgent(req);

  const tokens = await authService.refreshTokens(token, ip, userAgent);

  res.cookie('accessToken', tokens.accessToken, ACCESS_COOKIE_OPTIONS);
  res.cookie('refreshToken', tokens.refreshToken, REFRESH_COOKIE_OPTIONS);

  const response: ApiResponse<{ accessToken: string }> = {
    success: true,
    message: 'Tokens refreshed successfully',
    data: { accessToken: tokens.accessToken },
  };

  res.status(200).json(response);
});

export const sendOTP = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { email } = req.body as z.infer<typeof sendOTPSchema>;
  const ip = getClientIP(req);
  const userAgent = getUserAgent(req);

  await authService.sendOTP(email, ip, userAgent);

  const response: ApiResponse<null> = {
    success: true,
    message: 'OTP sent successfully to your email.',
  };

  res.status(200).json(response);
});

export const verifyOTP = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const { email, otp } = req.body as z.infer<typeof verifyOTPSchema>;
  const ip = getClientIP(req);
  const userAgent = getUserAgent(req);

  const result = await authService.verifyEmailOTP(email, otp, ip, userAgent);

  const response: ApiResponse<typeof result> = {
    success: true,
    message: 'OTP verified successfully.',
    data: result,
  };

  res.status(200).json(response);
});

export const googleCallback = catchAsync(async (req: Request, res: Response): Promise<void> => {
  // Passport attaches the user to req.user after OAuth callback
  const user = req.user as {
    id: string;
    name: string;
    email: string;
    role: string;
    twoFactorEnabled: boolean;
    tokens: { accessToken: string; refreshToken: string };
  } | undefined;

  if (!user) {
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/error`);
    return;
  }

  res.cookie('accessToken', user.tokens.accessToken, ACCESS_COOKIE_OPTIONS);
  res.cookie('refreshToken', user.tokens.refreshToken, REFRESH_COOKIE_OPTIONS);

  res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/success`);
});

export const githubCallback = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const user = req.user as {
    id: string;
    name: string;
    email: string;
    role: string;
    twoFactorEnabled: boolean;
    tokens: { accessToken: string; refreshToken: string };
  } | undefined;

  if (!user) {
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/error`);
    return;
  }

  res.cookie('accessToken', user.tokens.accessToken, ACCESS_COOKIE_OPTIONS);
  res.cookie('refreshToken', user.tokens.refreshToken, REFRESH_COOKIE_OPTIONS);

  res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/success`);
});

export const enable2FA = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const ip = getClientIP(req);
  const userAgent = getUserAgent(req);

  const result = await authService.enable2FA(userId, ip, userAgent);

  const response: ApiResponse<typeof result> = {
    success: true,
    message: 'Scan the QR code with your authenticator app and verify.',
    data: result,
  };

  res.status(200).json(response);
});

export const verify2FA = catchAsync(async (req: Request, res: Response): Promise<void> => {
  const userId = req.user!.userId;
  const { token } = req.body as z.infer<typeof verify2FASchema>;
  const ip = getClientIP(req);
  const userAgent = getUserAgent(req);

  const result = await authService.verify2FA(userId, token, ip, userAgent);

  const response: ApiResponse<typeof result> = {
    success: true,
    message: 'Two-factor authentication verified successfully.',
    data: result,
  };

  res.status(200).json(response);
});
