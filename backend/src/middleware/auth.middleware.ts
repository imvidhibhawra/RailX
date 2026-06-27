import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt';
import { UnauthorizedError, ForbiddenError } from './errorHandler';
import { AuthPayload } from '../types';
import { Role } from '@prisma/client';

/**
 * Authenticate middleware: verify JWT from httpOnly cookie and attach user to request.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.accessToken as string | undefined;

  if (!token) {
    throw new UnauthorizedError('Access token not found. Please login.');
  }

  let payload: AuthPayload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw new UnauthorizedError('Invalid or expired access token. Please login again.');
  }

  req.user = payload;
  next();
}

/**
 * Role-based authorization middleware.
 * Must be used AFTER `authenticate`.
 */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required.');
    }

    if (!roles.includes(req.user.role)) {
      throw new ForbiddenError('You do not have permission to access this resource.');
    }

    next();
  };
}

/**
 * Optional auth middleware: attach user if valid token present, continue regardless.
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction): void {
  const token = req.cookies?.accessToken as string | undefined;

  if (token) {
    try {
      req.user = verifyAccessToken(token);
    } catch {
      // Token is invalid/expired — just continue without user
      req.user = undefined;
    }
  }

  next();
}
