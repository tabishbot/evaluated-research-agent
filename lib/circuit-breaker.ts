import { Redis } from '@upstash/redis';

/**
 * Circuit Breaker for Groq API Keys
 *
 * Tracks which keys are exhausted (hitting 429) and skips them for a cooldown period.
 * State stored in Upstash Redis so it persists across serverless invocations.
 *
 * States:
 * - CLOSED: Key is healthy, try it normally
 * - OPEN: Key is exhausted, skip it for the cooldown period
 *
 * When a key fails with 429, we "open" the circuit for that key for COOLDOWN_SECONDS.
 * On the next request, keys with open circuits are skipped entirely — no wasted time.
 */

const COOLDOWN_SECONDS = 60; // 60 seconds — matches Groq TPM reset window
const KEY_PREFIX = 'cb:groq:';

const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

/**
 * Mark a key as failed (open the circuit).
 * The key will be skipped for COOLDOWN_SECONDS.
 */
export async function markKeyFailed(keyIndex: number): Promise<void> {
  if (!redis) return;
  try {
    await redis.set(`${KEY_PREFIX}${keyIndex}`, 'open', { ex: COOLDOWN_SECONDS });
  } catch (err) {
    console.error('[circuit-breaker] Failed to mark key:', err);
  }
}

/**
 * Check if a key's circuit is open (should be skipped).
 */
export async function isKeyOpen(keyIndex: number): Promise<boolean> {
  if (!redis) return false;
  try {
    const state = await redis.get(`${KEY_PREFIX}${keyIndex}`);
    return state === 'open';
  } catch {
    return false; // On error, assume key is healthy
  }
}

/**
 * Get indices of all healthy (closed circuit) keys from a list.
 * Returns indices that should be tried.
 */
export async function getHealthyKeyIndices(totalKeys: number): Promise<number[]> {
  if (!redis || totalKeys === 0) {
    // No Redis = try all keys (dev mode)
    return Array.from({ length: totalKeys }, (_, i) => i);
  }

  try {
    // Batch check all keys at once
    const pipeline = redis.pipeline();
    for (let i = 0; i < totalKeys; i++) {
      pipeline.get(`${KEY_PREFIX}${i}`);
    }
    const results = await pipeline.exec();

    const healthy: number[] = [];
    for (let i = 0; i < totalKeys; i++) {
      if (results[i] !== 'open') {
        healthy.push(i);
      }
    }

    // If ALL keys are open, return all anyway (better to try than fail immediately)
    if (healthy.length === 0) {
      return Array.from({ length: totalKeys }, (_, i) => i);
    }

    return healthy;
  } catch {
    // On error, try all keys
    return Array.from({ length: totalKeys }, (_, i) => i);
  }
}

/**
 * Reset a key's circuit (mark it healthy again).
 * Called when a key succeeds after being in half-open state.
 */
export async function markKeyHealthy(keyIndex: number): Promise<void> {
  if (!redis) return;
  try {
    await redis.del(`${KEY_PREFIX}${keyIndex}`);
  } catch {
    // Silent fail
  }
}
