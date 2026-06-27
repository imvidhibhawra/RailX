import Redis from 'ioredis';

const REDIS_URL = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

const redis = new Redis(REDIS_URL, {
  maxRetriesPerRequest: 3,
  retryStrategy(times: number): number | null {
    if (times > 10) {
      console.error('[Redis] Max retries reached. Giving up.');
      return null;
    }
    const delay = Math.min(times * 200, 5000);
    console.warn(`[Redis] Retrying connection in ${delay}ms (attempt ${times})`);
    return delay;
  },
  lazyConnect: true,
});

redis.on('connect', () => {
  console.log('[Redis] Connected successfully');
});

redis.on('error', (err: Error) => {
  console.error('[Redis] Connection error:', err.message);
});

redis.on('close', () => {
  console.warn('[Redis] Connection closed');
});

// ── Typed Helpers ─────────────────────────────────

export async function redisGet(key: string): Promise<string | null> {
  return redis.get(key);
}

export async function redisSet(key: string, value: string): Promise<void> {
  await redis.set(key, value);
}

export async function redisDel(key: string): Promise<void> {
  await redis.del(key);
}

export async function redisSetWithTTL(key: string, value: string, ttlSeconds: number): Promise<void> {
  await redis.set(key, value, 'EX', ttlSeconds);
}

/**
 * Attempt to acquire a distributed lock on a seat.
 * Returns true if lock was acquired, false if seat is already locked.
 * Lock expires after `ttlSeconds` (default 10 minutes).
 */
export async function lockSeat(seatId: string, userId: string, ttlSeconds = 600): Promise<boolean> {
  const key = `seat_lock:${seatId}`;
  const result = await redis.set(key, userId, 'EX', ttlSeconds, 'NX');
  return result === 'OK';
}

/**
 * Release a seat lock. Only the user who locked it can unlock it.
 */
export async function unlockSeat(seatId: string, userId: string): Promise<boolean> {
  const key = `seat_lock:${seatId}`;
  const currentHolder = await redis.get(key);
  if (currentHolder === userId) {
    await redis.del(key);
    return true;
  }
  return false;
}

/**
 * Check who currently holds the seat lock.
 */
export async function getSeatLockHolder(seatId: string): Promise<string | null> {
  const key = `seat_lock:${seatId}`;
  return redis.get(key);
}

/**
 * Store a refresh token in Redis for session management.
 */
export async function storeRefreshToken(userId: string, token: string, ttlSeconds = 604800): Promise<void> {
  const key = `refresh_token:${userId}`;
  await redis.set(key, token, 'EX', ttlSeconds);
}

/**
 * Get stored refresh token for a user.
 */
export async function getRefreshToken(userId: string): Promise<string | null> {
  const key = `refresh_token:${userId}`;
  return redis.get(key);
}

/**
 * Delete refresh token (on logout).
 */
export async function deleteRefreshToken(userId: string): Promise<void> {
  const key = `refresh_token:${userId}`;
  await redis.del(key);
}

export async function connectRedis(): Promise<void> {
  await redis.connect();
}

export async function disconnectRedis(): Promise<void> {
  await redis.quit();
}

export default redis;
