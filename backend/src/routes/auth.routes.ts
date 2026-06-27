import { Router } from 'express';
import passport from '../utils/passport';
import { authenticate } from '../middleware/auth.middleware';
import { authLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import {
  register,
  login,
  logout,
  refreshToken,
  sendOTP,
  verifyOTP,
  googleCallback,
  githubCallback,
  enable2FA,
  verify2FA,
  registerSchema,
  loginSchema,
  sendOTPSchema,
  verifyOTPSchema,
  verify2FASchema,
} from '../controllers/auth.controller';

const router = Router();

// ── Public Routes ─────────────────────────────────

router.post('/register', validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/refresh', refreshToken);
router.post('/send-otp', authLimiter, validate(sendOTPSchema), sendOTP);
router.post('/verify-otp', validate(verifyOTPSchema), verifyOTP);

// ── Protected Routes ──────────────────────────────

router.post('/logout', authenticate, logout);
router.post('/2fa/enable', authenticate, enable2FA);
router.post('/2fa/verify', authenticate, validate(verify2FASchema), verify2FA);

// ── Google OAuth ──────────────────────────────────

router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);

router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/api/auth/google/failure' }),
  googleCallback
);

router.get('/google/failure', (_req, res) => {
  res.status(401).json({
    success: false,
    message: 'Google authentication failed.',
  });
});

// ── GitHub OAuth ──────────────────────────────────

router.get(
  '/github',
  passport.authenticate('github', { scope: ['user:email'], session: false })
);

router.get(
  '/github/callback',
  passport.authenticate('github', { session: false, failureRedirect: '/api/auth/github/failure' }),
  githubCallback
);

router.get('/github/failure', (_req, res) => {
  res.status(401).json({
    success: false,
    message: 'GitHub authentication failed.',
  });
});

export default router;
