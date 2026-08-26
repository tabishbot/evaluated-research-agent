import { tool } from 'ai';
import { z } from 'zod';
import { createServiceClient } from '@/lib/supabase/server';

/**
 * Web Search Tool — Tavily primary, Google CSE fallback.
 *
 * Tavily: 1,000 searches/month (tracked in profiles table)
 * Google CSE: 100/day (no tracking, just fallback)
 */

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  source: 'tavily' | 'google_cse';
}

// --- Tavily API ---

async function searchTavily(query: string): Promise<SearchResult[]> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) throw new Error('TAVILY_API_KEY not configured');

  const response = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      max_results: 5,
      include_answer: false,
      include_raw_content: false,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(`Tavily API error ${response.status}: ${errorText}`);
  }

  const data = await response.json();

  return (data.results || []).map((r: { title: string; url: string; content: string }) => ({
    title: r.title,
    url: r.url,
    snippet: r.content?.slice(0, 300) || '',
    source: 'tavily' as const,
  }));
}

// --- Google Custom Search API ---

async function searchGoogleCSE(query: string): Promise<SearchResult[]> {
  const apiKey = process.env.GOOGLE_CSE_API_KEY;
  const cx = process.env.GOOGLE_CSE_CX;

  if (!apiKey || !cx) throw new Error('Google CSE not configured');

  const params = new URLSearchParams({
    key: apiKey,
    cx,
    q: query,
    num: '5',
  });

  const response = await fetch(
    `https://www.googleapis.com/customsearch/v1?${params}`,
    { signal: AbortSignal.timeout(10000) }
  );

  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(`Google CSE error ${response.status}: ${errorText}`);
  }

  const data = await response.json();

  return (data.items || []).map((item: { title: string; link: string; snippet: string }) => ({
    title: item.title,
    url: item.link,
    snippet: item.snippet || '',
    source: 'google_cse' as const,
  }));
}

// --- Quota check + increment ---

async function checkAndIncrementTavilyQuota(userId: string | null): Promise<boolean> {
  if (!userId) return true; // Guest users don't track quota (just use it)

  const supabase = createServiceClient();

  // Get current usage
  const { data: profile } = await supabase
    .from('profiles')
    .select('tavily_searches_used, tavily_quota_reset_at')
    .eq('id', userId)
    .single();

  if (!profile) return true; // No profile = guest, allow

  // Reset quota if it's a new month
  const resetAt = new Date(profile.tavily_quota_reset_at);
  const now = new Date();
  if (now.getMonth() !== resetAt.getMonth() || now.getFullYear() !== resetAt.getFullYear()) {
    await supabase
      .from('profiles')
      .update({ tavily_searches_used: 1, tavily_quota_reset_at: now.toISOString() })
      .eq('id', userId);
    return true;
  }

  // Check if under 1000/month limit
  if (profile.tavily_searches_used >= 1000) {
    return false; // Quota exhausted
  }

  // Increment
  await supabase
    .from('profiles')
    .update({ tavily_searches_used: profile.tavily_searches_used + 1 })
    .eq('id', userId);

  return true;
}

// --- Exported Tool Definition ---

export const webSearchTool = tool({
  description:
    'Search the web for current information about AI, technology, programming, research papers, or recent events. Use this when the user asks about recent developments, news, or information you might not have.',
  parameters: z.object({
    query: z
      .string()
      .min(2)
      .max(200)
      .describe('The search query. Be specific and concise.'),
  }),
  execute: async ({ query }, { abortSignal: _signal }) => {
    // We don't have userId in the tool execution context directly,
    // so quota check happens at the route level before tool execution.
    // Here we just do the search with fallback logic.

    try {
      // Try Tavily first
      const results = await searchTavily(query);
      if (results.length > 0) {
        return {
          success: true,
          source: 'tavily',
          results,
          query,
        };
      }
    } catch (error) {
      console.warn('[web-search] Tavily failed, trying Google CSE:', error);
    }

    // Fallback to Google CSE
    try {
      const results = await searchGoogleCSE(query);
      return {
        success: true,
        source: 'google_cse',
        results,
        query,
        note: 'Using backup search provider',
      };
    } catch (error) {
      console.error('[web-search] Both search providers failed:', error);
      return {
        success: false,
        source: 'none',
        results: [],
        query,
        error: 'Search is temporarily unavailable. Please try again later.',
      };
    }
  },
});

// Export the quota helper for use in the route
export { checkAndIncrementTavilyQuota };
