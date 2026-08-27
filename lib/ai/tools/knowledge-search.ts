import { tool } from 'ai';
import { z } from 'zod';
import { createServiceClient } from '@/lib/supabase/server';
import { getCachedKnowledgeResults, setCachedKnowledgeResults } from '@/lib/cache';

/**
 * Knowledge Base Search Tool — pgvector semantic search.
 *
 * Embeds the query using Gemini's embedding model, then searches
 * the knowledge_docs table using cosine similarity via the
 * match_knowledge_docs function.
 */

const EMBEDDING_MODEL = 'gemini-embedding-001';
const EMBEDDING_DIMENSIONS = 768;

/**
 * Generate embedding for a single query string using Gemini API directly.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) throw new Error('GOOGLE_GENERATIVE_AI_API_KEY not configured');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${EMBEDDING_MODEL}:embedContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: `models/${EMBEDDING_MODEL}`,
      content: { parts: [{ text: text.slice(0, 10000) }] },
      taskType: 'RETRIEVAL_QUERY',
      outputDimensionality: EMBEDDING_DIMENSIONS,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini Embedding API error ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  return data.embedding.values;
}

/**
 * Generate embeddings for multiple texts (batch).
 */
export async function generateEmbeddings(texts: string[]): Promise<number[][]> {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) throw new Error('GOOGLE_GENERATIVE_AI_API_KEY not configured');

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${EMBEDDING_MODEL}:batchEmbedContents?key=${apiKey}`;

  const requests = texts.map((text) => ({
    model: `models/${EMBEDDING_MODEL}`,
    content: { parts: [{ text: text.slice(0, 10000) }] },
    taskType: 'RETRIEVAL_DOCUMENT',
    outputDimensionality: EMBEDDING_DIMENSIONS,
  }));

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requests }),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini Embedding API error ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  return data.embeddings.map((e: { values: number[] }) => e.values);
}

// --- Exported Tool Definition ---

export const knowledgeSearchTool = tool({
  description:
    'Search the curated AI/ML knowledge base for established concepts, algorithms, architectures, and technical explanations. Use this for questions about well-known AI topics like transformers, RAG, embeddings, fine-tuning, neural networks, etc. Prefer this over web search for foundational knowledge.',
  inputSchema: z.object({
    query: z
      .string()
      .min(2)
      .max(200)
      .describe('The search query about an AI/ML/tech concept.'),
  }),
  execute: async ({ query }) => {
    try {
      // 0. Check cache first (avoids embedding + pgvector call)
      const cached = await getCachedKnowledgeResults(query);
      if (cached) {
        return cached;
      }

      // 1. Generate embedding for the query
      const queryEmbedding = await generateEmbedding(query);

      // 2. Call the Supabase RPC function for vector similarity search
      const supabase = createServiceClient();
      const { data, error } = await supabase.rpc('match_knowledge_docs', {
        query_embedding: JSON.stringify(queryEmbedding),
        match_threshold: 0.4,
        match_count: 3,
      });

      if (error) {
        console.error('[knowledge-search] Supabase RPC error:', error);
        return {
          success: false,
          results: [],
          query,
          error: 'Knowledge base search failed.',
        };
      }

      if (!data || data.length === 0) {
        return {
          success: true,
          results: [],
          query,
          note: 'No relevant knowledge base documents found for this query.',
        };
      }

      // 3. Return matched documents
      const results = data.map((doc: { id: string; title: string; content: string; category: string; similarity: number }) => ({
        title: doc.title,
        content: doc.content.slice(0, 1500), // Limit content length for context window
        category: doc.category,
        similarity: Math.round(doc.similarity * 100) / 100,
      }));

      const result = {
        success: true,
        results,
        query,
      };

      // Cache the results for future identical queries
      setCachedKnowledgeResults(query, result);

      return result;
    } catch (error) {
      console.error('[knowledge-search] Error:', error);
      return {
        success: false,
        results: [],
        query,
        error: 'Knowledge base search encountered an error.',
      };
    }
  },
});
