import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import type { AuthContext } from '@/lib/auth';

// Only initialize if env vars are present (avoids errors during build)
const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

// Guest rate limiter: 10 messages per day
export const guestLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(10, '1 d'),
      prefix: 'ratelimit:guest',
    })
  : null;

// Authenticated user rate limiter: 60 messages per hour
export const userLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(60, '1 h'),
      prefix: 'ratelimit:user',
    })
  : null;

export type RateLimitResult = {
  allowed: boolean;
  remaining?: number;
  resetAt?: Date;
  message?: string;
};

/**
 * Check rate limit based on auth context.
 * - Admin: never rate limited
 * - Authenticated user: 30 messages/hour
 * - Guest: 10 messages/day
 */
export async function checkRateLimit(authContext: AuthContext): Promise<RateLimitResult> {
  // Admin bypasses rate limiting
  if (authContext.isAdmin) {
    return { allowed: true };
  }

  const limiter = authContext.isAuthenticated ? userLimiter : guestLimiter;

  if (!limiter) {
    // If Redis not configured, allow all (development mode)
    return { allowed: true };
  }

  const result = await limiter.limit(authContext.identifier);

  if (!result.success) {
    const message = authContext.isAuthenticated
      ? "You've reached the hourly limit (60 messages). Please wait a few minutes."
      : "You've reached the daily guest limit (10 messages). Sign up for more.";
    return {
      allowed: false,
      remaining: result.remaining,
      resetAt: new Date(result.reset),
      message,
    };
  }

  return {
    allowed: true,
    remaining: result.remaining,
    resetAt: new Date(result.reset),
  };
}
