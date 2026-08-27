import { Redis } from '@upstash/redis';

/**
 * Response & Knowledge Cache
 *
 * Two cache layers:
 * 1. Knowledge search cache: caches pgvector results for a query (avoids re-embedding + re-searching)
 * 2. Full response cache: caches complete AI responses for exact query matches
 *
 * Both use Upstash Redis with TTL-based expiry.
 */

const KNOWLEDGE_CACHE_TTL = 86400; // 24 hours (knowledge base rarely changes)
const RESPONSE_CACHE_TTL = 3600; // 1 hour (responses may need freshness for web search)
const KNOWLEDGE_PREFIX = 'cache:kb:';
const RESPONSE_PREFIX = 'cache:resp:';

const redis =
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
    ? new Redis({
        url: process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.UPSTASH_REDIS_REST_TOKEN,
      })
    : null;

/**
 * Simple hash function for cache keys.
 */
function hashQuery(query: string): string {
  const normalized = query.toLowerCase().trim();
  // Simple djb2 hash
  let hash = 5381;
  for (let i = 0; i < normalized.length; i++) {
    hash = ((hash << 5) + hash) + normalized.charCodeAt(i);
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}

// --- Knowledge Search Cache ---

/**
 * Get cached knowledge search results for a query.
 */
export async function getCachedKnowledgeResults(query: string): Promise<unknown | null> {
  if (!redis) return null;
  try {
    const key = `${KNOWLEDGE_PREFIX}${hashQuery(query)}`;
    const cached = await redis.get(key);
    if (cached) {
      console.log(`[cache] Knowledge cache HIT for: "${query.slice(0, 40)}"`);
      return cached;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Cache knowledge search results.
 */
export async function setCachedKnowledgeResults(query: string, results: unknown): Promise<void> {
  if (!redis) return;
  try {
    const key = `${KNOWLEDGE_PREFIX}${hashQuery(query)}`;
    await redis.set(key, JSON.stringify(results), { ex: KNOWLEDGE_CACHE_TTL });
  } catch {
    // Silent fail — cache miss is not critical
  }
}

// --- Full Response Cache ---

/**
 * Get a cached full response for an exact query.
 * Only caches single-turn queries (first message in conversation).
 */
export async function getCachedResponse(query: string): Promise<string | null> {
  if (!redis) return null;
  try {
    const key = `${RESPONSE_PREFIX}${hashQuery(query)}`;
    const cached = await redis.get<string>(key);
    if (cached) {
      console.log(`[cache] Response cache HIT for: "${query.slice(0, 40)}"`);
      return cached;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Cache a full response for an exact query.
 */
export async function setCachedResponse(query: string, response: string): Promise<void> {
  if (!redis) return;
  try {
    const key = `${RESPONSE_PREFIX}${hashQuery(query)}`;
    await redis.set(key, response, { ex: RESPONSE_CACHE_TTL });
  } catch {
    // Silent fail
  }
}
