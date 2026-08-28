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

export const isRateLimitConfigured = redis !== null;

// Warn loudly, once, at module load if rate limiting is disabled. In production
// this should never happen — missing Redis config means we are silently
// unprotected, which is worth surfacing as an error.
if (!isRateLimitConfigured) {
  const msg =
    '[rate-limit] Upstash Redis not configured — rate limiting is DISABLED (failing open).';
  if (process.env.NODE_ENV === 'production') {
    console.error(`${msg} This is unexpected in production; requests are unprotected.`);
  } else {
    console.warn(`${msg} (expected in local development)`);
  }
}

/**
 * Fail-open behavior: when the limiter cannot run (Redis unconfigured, or a
 * transient error talking to Upstash), we allow the request rather than block
 * legitimate users. We log every fail-open so it is never silent.
 */
function failOpen(reason: string, error?: unknown): RateLimitResult {
  if (error) {
    console.error(`[rate-limit] failing open (${reason}):`, error);
  } else if (process.env.NODE_ENV === 'production') {
    console.error(`[rate-limit] failing open (${reason}) — unprotected request in production.`);
  }
  return { allowed: true };
}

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

// Write-operation limiter for non-chat mutations (feedback, conversations, memories).
// Generous limit — this is defense-in-depth against abuse of already auth-gated routes,
// not a product constraint. 120 writes per minute per identifier.
export const writeLimiter = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(120, '1 m'),
      prefix: 'ratelimit:write',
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
 * - Authenticated user: 60 messages/hour
 * - Guest: 10 messages/day
 */
export async function checkRateLimit(authContext: AuthContext): Promise<RateLimitResult> {
  // Admin bypasses rate limiting
  if (authContext.isAdmin) {
    return { allowed: true };
  }

  const limiter = authContext.isAuthenticated ? userLimiter : guestLimiter;

  if (!limiter) {
    return failOpen('redis not configured');
  }

  let result;
  try {
    result = await limiter.limit(authContext.identifier);
  } catch (error) {
    // Transient Upstash error — fail open (log it) instead of 500-ing the user.
    return failOpen('upstash error', error);
  }

  if (!result.success) {
    const message = authContext.isAuthenticated
      ? "You've reached the hourly message limit. Please wait a few minutes."
      : "You've reached the daily guest limit. Sign up for more.";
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

/**
 * Defense-in-depth rate limit for write endpoints (feedback, conversations, memories).
 * - Admin: never rate limited
 * - Everyone else: 120 writes/minute per identifier
 * Fails open (loudly logged) if Redis is unconfigured or unreachable.
 */
export async function checkWriteRateLimit(authContext: AuthContext): Promise<RateLimitResult> {
  if (authContext.isAdmin) {
    return { allowed: true };
  }

  if (!writeLimiter) {
    return failOpen('redis not configured');
  }

  let result;
  try {
    result = await writeLimiter.limit(authContext.identifier);
  } catch (error) {
    return failOpen('upstash error', error);
  }

  if (!result.success) {
    return {
      allowed: false,
      remaining: result.remaining,
      resetAt: new Date(result.reset),
      message: 'Too many requests. Please slow down and try again shortly.',
    };
  }

  return {
    allowed: true,
    remaining: result.remaining,
    resetAt: new Date(result.reset),
  };
}
