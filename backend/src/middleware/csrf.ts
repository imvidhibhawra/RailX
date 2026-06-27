import { doubleCsrf } from 'csrf-csrf';
import { Request } from 'express';

const CSRF_SECRET = process.env.CSRF_SECRET || 'railx-csrf-secret-change-in-production';

const {
  generateToken,
  doubleCsrfProtection,
} = doubleCsrf({
  getSecret: () => CSRF_SECRET,
  cookieName: '__Host-railx.x-csrf-token',
  cookieOptions: {
    httpOnly: true,
    sameSite: 'strict',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
  },
  getTokenFromRequest: (req: Request) => {
    return (req.headers['x-csrf-token'] as string) || '';
  },
});

export { generateToken as generateCsrfToken, doubleCsrfProtection };
