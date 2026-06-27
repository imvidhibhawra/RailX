import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import passport from './utils/passport';
import { connectRedis, disconnectRedis } from './utils/redis';
import { generalLimiter } from './middleware/rateLimiter';
import { globalErrorHandler, NotFoundError } from './middleware/errorHandler';
import authRoutes from './routes/auth.routes';

// Import types augmentation
import './types';

// ── App Setup ─────────────────────────────────────

const app = express();
const PORT = parseInt(process.env.PORT || '5000', 10);
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

// ── Global Middleware ─────────────────────────────

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
  crossOriginEmbedderPolicy: false,
}));

app.use(cors({
  origin: FRONTEND_URL,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
}));

app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());
app.use(generalLimiter);

// Passport initialization (no sessions — we use JWTs)
app.use(passport.initialize());

// ── Health Check ──────────────────────────────────

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'RailX API is running',
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    },
  });
});

// ── API Routes ────────────────────────────────────

app.use('/api/auth', authRoutes);

// ── 404 Handler ───────────────────────────────────

app.use((_req, _res, next) => {
  next(new NotFoundError('The requested endpoint does not exist.'));
});

// ── Global Error Handler ──────────────────────────

app.use(globalErrorHandler);

// ── Server Startup ────────────────────────────────

async function startServer(): Promise<void> {
  try {
    // Connect to Redis
    await connectRedis();
    console.log('[Server] Redis connected');

    const server = app.listen(PORT, () => {
      console.log(`[Server] 🚆 RailX API running on http://localhost:${PORT}`);
      console.log(`[Server] Environment: ${process.env.NODE_ENV || 'development'}`);
    });

    // ── Graceful Shutdown ─────────────────────────
    const gracefulShutdown = async (signal: string): Promise<void> => {
      console.log(`\n[Server] ${signal} received. Starting graceful shutdown...`);

      server.close(async () => {
        console.log('[Server] HTTP server closed');

        try {
          await disconnectRedis();
          console.log('[Server] Redis disconnected');
        } catch (err) {
          console.error('[Server] Error disconnecting Redis:', err);
        }

        try {
          const { PrismaClient } = await import('@prisma/client');
          const prisma = new PrismaClient();
          await prisma.$disconnect();
          console.log('[Server] Prisma disconnected');
        } catch (err) {
          console.error('[Server] Error disconnecting Prisma:', err);
        }

        console.log('[Server] Graceful shutdown complete');
        process.exit(0);
      });

      // Force exit after 10 seconds
      setTimeout(() => {
        console.error('[Server] Forced shutdown after timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => { void gracefulShutdown('SIGTERM'); });
    process.on('SIGINT', () => { void gracefulShutdown('SIGINT'); });

    // Handle unhandled rejections
    process.on('unhandledRejection', (reason: unknown) => {
      console.error('[Server] Unhandled Rejection:', reason);
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (error: Error) => {
      console.error('[Server] Uncaught Exception:', error);
      void gracefulShutdown('UNCAUGHT_EXCEPTION');
    });

  } catch (error) {
    console.error('[Server] Failed to start:', error);
    process.exit(1);
  }
}

void startServer();

export default app;
