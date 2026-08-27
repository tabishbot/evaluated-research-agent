import { Redis } from '@upstash/redis';

/**
 * Response & Knowledge Cache
 *
 * Three cache layers:
 * 1. Knowledge search cache: caches pgvector results for a query (avoids re-embedding + re-searching)
 * 2. Full response cache: caches complete AI responses for exact query matches
 * 3. Semantic cache: caches responses for semantically similar queries (embedding similarity)
 *
 * All use Upstash Redis with TTL-based expiry.
 */

const KNOWLEDGE_CACHE_TTL = 86400; // 24 hours (knowledge base rarely changes)
const RESPONSE_CACHE_TTL = 3600; // 1 hour (responses may need freshness for web search)
const SEMANTIC_CACHE_TTL = 7200; // 2 hours for semantic cache entries
const SEMANTIC_SIMILARITY_THRESHOLD = 0.92; // High threshold to avoid false positives
const SEMANTIC_MAX_ENTRIES = 50; // Max cached entries to compare against
const KNOWLEDGE_PREFIX = 'cache:kb:';
const RESPONSE_PREFIX = 'cache:resp:';
const SEMANTIC_PREFIX = 'cache:sem:';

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

// --- Semantic Cache ---

type SemanticCacheEntry = {
  query: string;
  embedding: number[];
  response: string;
  timestamp: number;
};

/**
 * Compute cosine similarity between two vectors.
 */
function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;
  return dotProduct / denominator;
}

/**
 * Check semantic cache for a similar query.
 * Returns cached response if a stored query has similarity > threshold.
 */
export async function getSemanticCachedResponse(
  queryEmbedding: number[]
): Promise<{ response: string; matchedQuery: string; similarity: number } | null> {
  if (!redis) return null;

  try {
    // Get all cached entries
    const entries = await redis.lrange<string>(`${SEMANTIC_PREFIX}entries`, 0, SEMANTIC_MAX_ENTRIES - 1);
    if (!entries || entries.length === 0) return null;

    let bestMatch: { response: string; matchedQuery: string; similarity: number } | null = null;
    let bestSimilarity = 0;

    for (const entryStr of entries) {
      try {
        const entry: SemanticCacheEntry = typeof entryStr === 'string' 
          ? JSON.parse(entryStr) 
          : entryStr as unknown as SemanticCacheEntry;
        
        // Check if entry is expired (manual TTL check)
        if (Date.now() - entry.timestamp > SEMANTIC_CACHE_TTL * 1000) continue;

        const similarity = cosineSimilarity(queryEmbedding, entry.embedding);
        if (similarity > SEMANTIC_SIMILARITY_THRESHOLD && similarity > bestSimilarity) {
          bestSimilarity = similarity;
          bestMatch = {
            response: entry.response,
            matchedQuery: entry.query,
            similarity: Math.round(similarity * 1000) / 1000,
          };
        }
      } catch {
        continue; // Skip malformed entries
      }
    }

    if (bestMatch) {
      console.log(`[cache] Semantic cache HIT (${bestMatch.similarity}): "${bestMatch.matchedQuery.slice(0, 40)}"`);
    }

    return bestMatch;
  } catch (err) {
    console.error('[cache] Semantic cache read error:', err);
    return null;
  }
}

/**
 * Store a query + response in the semantic cache.
 */
export async function setSemanticCachedResponse(
  query: string,
  embedding: number[],
  response: string
): Promise<void> {
  if (!redis) return;

  try {
    const entry: SemanticCacheEntry = {
      query: query.slice(0, 200), // Limit stored query length
      embedding,
      response,
      timestamp: Date.now(),
    };

    // Push to front of list (most recent first)
    await redis.lpush(`${SEMANTIC_PREFIX}entries`, JSON.stringify(entry));
    // Trim to max entries
    await redis.ltrim(`${SEMANTIC_PREFIX}entries`, 0, SEMANTIC_MAX_ENTRIES - 1);
    // Set TTL on the list itself (auto-cleanup)
    await redis.expire(`${SEMANTIC_PREFIX}entries`, SEMANTIC_CACHE_TTL);
  } catch (err) {
    console.error('[cache] Semantic cache write error:', err);
  }
}
