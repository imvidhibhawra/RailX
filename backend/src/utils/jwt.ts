import jwt from 'jsonwebtoken';
import { AuthPayload, JwtTokens } from '../types';

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || 'railx-access-secret-change-in-production';
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || 'railx-refresh-secret-change-in-production';

const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';

export function generateAccessToken(payload: AuthPayload): string {
  return jwt.sign(
    { userId: payload.userId, role: payload.role, email: payload.email },
    ACCESS_TOKEN_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY, issuer: 'railx', audience: 'railx-client' }
  );
}

export function generateRefreshToken(payload: AuthPayload): string {
  return jwt.sign(
    { userId: payload.userId, role: payload.role, email: payload.email },
    REFRESH_TOKEN_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRY, issuer: 'railx', audience: 'railx-client' }
  );
}

export function verifyAccessToken(token: string): AuthPayload {
  const decoded = jwt.verify(token, ACCESS_TOKEN_SECRET, {
    issuer: 'railx',
    audience: 'railx-client',
  }) as jwt.JwtPayload & AuthPayload;

  return {
    userId: decoded.userId,
    role: decoded.role,
    email: decoded.email,
  };
}

export function verifyRefreshToken(token: string): AuthPayload {
  const decoded = jwt.verify(token, REFRESH_TOKEN_SECRET, {
    issuer: 'railx',
    audience: 'railx-client',
  }) as jwt.JwtPayload & AuthPayload;

  return {
    userId: decoded.userId,
    role: decoded.role,
    email: decoded.email,
  };
}

export function generateTokens(payload: AuthPayload): JwtTokens {
  return {
    accessToken: generateAccessToken(payload),
    refreshToken: generateRefreshToken(payload),
  };
}
