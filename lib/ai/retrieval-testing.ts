/**
 * Interleaved Retrieval Testing
 *
 * A/B testing framework for knowledge search strategies.
 * Randomly assigns each search request to a variant and logs results
 * for comparison. Quality signal comes from user feedback (thumbs up/down)
 * on messages that used knowledge_search.
 *
 * Strategies being compared:
 * - A (control): threshold 0.4, top 3 results, raw cosine similarity
 * - B (variant): threshold 0.3, top 5 results, re-ranked by keyword overlap
 *
 * The framework is transparent to the user — both strategies return the same
 * result format. The only difference is which docs get surfaced.
 */

import { createServiceClient } from '@/lib/supabase/server';

export type RetrievalVariant = 'A' | 'B';

export interface RetrievalConfig {
  variant: RetrievalVariant;
  matchThreshold: number;
  matchCount: number;
  rerank: boolean;
}

const VARIANT_A: RetrievalConfig = {
  variant: 'A',
  matchThreshold: 0.4,
  matchCount: 3,
  rerank: false,
};

const VARIANT_B: RetrievalConfig = {
  variant: 'B',
  matchThreshold: 0.3,
  matchCount: 5,
  rerank: true,
};

/**
 * Randomly assign a variant for this request.
 * 50/50 split between A and B.
 */
export function assignVariant(): RetrievalConfig {
  return Math.random() < 0.5 ? VARIANT_A : VARIANT_B;
}

/**
 * Re-rank results by keyword overlap between query and content.
 * Used in Variant B to improve precision after broader recall.
 */
export function rerankByKeywordOverlap(
  query: string,
  results: Array<{ title: string; content: string; category: string; similarity: number }>
): Array<{ title: string; content: string; category: string; similarity: number }> {
  const queryTokens = new Set(
    query.toLowerCase().split(/\W+/).filter((t) => t.length > 2)
  );

  const scored = results.map((result) => {
    const contentTokens = new Set(
      (result.title + ' ' + result.content)
        .toLowerCase()
        .split(/\W+/)
        .filter((t) => t.length > 2)
    );

    // Calculate keyword overlap score
    let overlap = 0;
    for (const token of Array.from(queryTokens)) {
      if (contentTokens.has(token)) overlap++;
    }
    const overlapScore = queryTokens.size > 0 ? overlap / queryTokens.size : 0;

    // Combined score: 70% cosine similarity + 30% keyword overlap
    const combinedScore = 0.7 * result.similarity + 0.3 * overlapScore;

    return { ...result, combinedScore };
  });

  // Sort by combined score, take top 3
  return scored
    .sort((a, b) => b.combinedScore - a.combinedScore)
    .slice(0, 3)
    .map(({ combinedScore: _, ...rest }) => rest);
}

/**
 * Log a retrieval test result for later analysis.
 * Stores: variant, query, result count, top similarity, timestamp.
 */
export async function logRetrievalTest(params: {
  variant: RetrievalVariant;
  query: string;
  resultCount: number;
  topSimilarity: number;
  conversationId?: string | null;
  messageId?: string | null;
}): Promise<void> {
  try {
    const supabase = createServiceClient();
    await supabase.from('retrieval_tests').insert({
      variant: params.variant,
      query: params.query,
      result_count: params.resultCount,
      top_similarity: params.topSimilarity,
      conversation_id: params.conversationId || null,
      message_id: params.messageId || null,
    });
  } catch (err) {
    // Non-critical — don't fail the request
    console.error('[retrieval-testing] Log error:', err);
  }
}

/**
 * Get retrieval test comparison stats.
 * Returns performance metrics grouped by variant.
 */
export async function getRetrievalComparison(): Promise<{
  variantA: VariantStats;
  variantB: VariantStats;
} | null> {
  try {
    const supabase = createServiceClient();

    const { data, error } = await supabase
      .from('retrieval_tests')
      .select('variant, result_count, top_similarity, feedback_rating')
      .order('created_at', { ascending: false })
      .limit(500);

    if (error || !data) return null;

    const statsA = computeStats(data.filter((r) => r.variant === 'A'));
    const statsB = computeStats(data.filter((r) => r.variant === 'B'));

    return { variantA: statsA, variantB: statsB };
  } catch {
    return null;
  }
}

interface VariantStats {
  totalQueries: number;
  avgResultCount: number;
  avgTopSimilarity: number;
  avgFeedbackRating: number | null;
  emptyResultRate: number;
}

function computeStats(
  data: Array<{ result_count: number; top_similarity: number; feedback_rating: number | null }>
): VariantStats {
  if (data.length === 0) {
    return {
      totalQueries: 0,
      avgResultCount: 0,
      avgTopSimilarity: 0,
      avgFeedbackRating: null,
      emptyResultRate: 0,
    };
  }

  const totalQueries = data.length;
  const avgResultCount = data.reduce((sum, r) => sum + r.result_count, 0) / totalQueries;
  const avgTopSimilarity = data.reduce((sum, r) => sum + r.top_similarity, 0) / totalQueries;

  const withFeedback = data.filter((r) => r.feedback_rating !== null);
  const avgFeedbackRating = withFeedback.length > 0
    ? withFeedback.reduce((sum, r) => sum + (r.feedback_rating || 0), 0) / withFeedback.length
    : null;

  const emptyResults = data.filter((r) => r.result_count === 0).length;
  const emptyResultRate = emptyResults / totalQueries;

  return {
    totalQueries,
    avgResultCount: Math.round(avgResultCount * 100) / 100,
    avgTopSimilarity: Math.round(avgTopSimilarity * 1000) / 1000,
    avgFeedbackRating: avgFeedbackRating ? Math.round(avgFeedbackRating * 100) / 100 : null,
    emptyResultRate: Math.round(emptyResultRate * 1000) / 1000,
  };
}
