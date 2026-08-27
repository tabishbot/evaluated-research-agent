import { createServiceClient } from '@/lib/supabase/server';
import { generateEmbedding } from '@/lib/ai/tools/knowledge-search';
import { streamText } from 'ai';
import { getChatModel } from '@/lib/ai/model';
import { loadRecentMessages } from '@/lib/db/messages';

/**
 * Episodic Memory
 *
 * Stores conversation summaries as "episodes" that can be semantically retrieved
 * in future conversations. This gives the agent cross-session memory.
 *
 * Lifecycle:
 * 1. After a conversation gets summarized (>24 messages), store the summary as an episode
 * 2. On each new conversation, embed the first user message and search for relevant episodes
 * 3. Inject relevant episodes into the system prompt as "past conversation context"
 *
 * Episodes are stored in the memories table with type='episode' and an embedding vector.
 */

/**
 * Store a conversation summary as an episodic memory.
 * Called after summarizeIfNeeded() produces a summary.
 */
export async function storeEpisode(params: {
  userId: string;
  conversationId: string;
  summary: string;
}): Promise<boolean> {
  const { userId, conversationId, summary } = params;

  if (!summary || summary.length < 20) return false;

  try {
    // Generate embedding for the summary
    const embedding = await generateEmbedding(summary);

    const supabase = createServiceClient();

    // Check if an episode already exists for this conversation (avoid duplicates)
    const { data: existing } = await supabase
      .from('memories')
      .select('id')
      .eq('user_id', userId)
      .eq('conversation_id', conversationId)
      .eq('type', 'episode')
      .limit(1);

    if (existing && existing.length > 0) {
      // Update the existing episode
      const { error } = await supabase
        .from('memories')
        .update({ content: summary, embedding: embedding as unknown as string })
        .eq('id', existing[0].id);

      if (error) {
        console.error('[episodic] Update error:', error.message);
        return false;
      }
      return true;
    }

    // Insert new episode
    const { error } = await supabase
      .from('memories')
      .insert({
        user_id: userId,
        content: summary,
        type: 'episode',
        conversation_id: conversationId,
        embedding: embedding as unknown as string,
      });

    if (error) {
      console.error('[episodic] Store error:', error.message);
      return false;
    }

    console.log(`[episodic] Stored episode for conversation ${conversationId}`);
    return true;
  } catch (err) {
    console.error('[episodic] Store exception:', err);
    return false;
  }
}

/**
 * Retrieve relevant past episodes for a user query.
 * Returns formatted episode summaries to inject into the system prompt.
 */
export async function retrieveRelevantEpisodes(params: {
  userId: string;
  query: string;
  limit?: number;
  threshold?: number;
}): Promise<string> {
  const { userId, query, limit = 3, threshold = 0.7 } = params;

  try {
    const queryEmbedding = await generateEmbedding(query);
    const supabase = createServiceClient();

    const { data, error } = await supabase.rpc('search_memories', {
      query_embedding: queryEmbedding as unknown as string,
      match_user_id: userId,
      match_type: 'episode',
      match_limit: limit,
      match_threshold: threshold,
    });

    if (error) {
      console.error('[episodic] Search error:', error.message);
      return '';
    }

    if (!data || data.length === 0) return '';

    // Format episodes for system prompt injection
    const episodes = data.map((ep: { content: string; similarity: number; created_at: string }) => {
      const date = new Date(ep.created_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      return `- [${date}] ${ep.content}`;
    });

    return episodes.join('\n');
  } catch (err) {
    console.error('[episodic] Retrieve exception:', err);
    return '';
  }
}

/**
 * Background Memory Extraction
 *
 * After a conversation ends (or reaches summarization threshold), analyze the
 * conversation for implicit preferences, facts, and context that the user
 * didn't explicitly ask to remember.
 *
 * Examples of implicit memories:
 * - "The user seems to prefer PyTorch over TensorFlow" (from repeated questions)
 * - "The user is building a chatbot for healthcare" (mentioned in passing)
 * - "The user has experience with Kubernetes" (inferred from technical level)
 */
export async function extractImplicitMemories(params: {
  userId: string;
  conversationId: string;
}): Promise<string[]> {
  const { userId, conversationId } = params;

  try {
    // Load recent messages from the conversation
    const messages = await loadRecentMessages({
      conversationId,
      limit: 20,
    });

    if (messages.length < 4) return []; // Too few messages to extract anything meaningful

    // Only look at user messages to understand their context
    const userMessages = messages
      .filter((m) => m.role === 'user')
      .map((m) => m.content)
      .join('\n');

    if (userMessages.length < 50) return []; // Too little content

    // Use the model to extract implicit information
    const result = streamText({
      model: getChatModel(),
      system: `You extract implicit user preferences and facts from conversations. 
      
Rules:
- Only extract CLEAR, USEFUL facts — not vague observations
- Focus on: technical preferences, projects they're working on, experience level, tools they use, goals
- Do NOT extract things the user explicitly asked to remember (those are handled separately)
- Do NOT extract questions they asked (those are queries, not facts about the user)
- Return one fact per line, prefixed with "- "
- If nothing meaningful can be extracted, return "NONE"
- Maximum 3 facts per conversation
- Each fact should be a complete sentence about the user`,
      messages: [
        {
          role: 'user',
          content: `Extract implicit user preferences/facts from these messages:\n\n${userMessages.slice(0, 3000)}`,
        },
      ],
      maxOutputTokens: 256,
      temperature: 0.2,
    });

    // Collect the response
    let response = '';
    for await (const chunk of result.textStream) {
      response += chunk;
    }

    if (!response || response.trim() === 'NONE') return [];

    // Parse extracted memories
    const extracted = response
      .split('\n')
      .map((line) => line.replace(/^[-•*]\s*/, '').trim())
      .filter((line) => line.length > 10 && line.length < 200);

    if (extracted.length === 0) return [];

    // Store each extracted memory
    const supabase = createServiceClient();
    const stored: string[] = [];

    for (const content of extracted.slice(0, 3)) {
      // Check for duplicates (don't store if similar memory already exists)
      const { data: existing } = await supabase
        .from('memories')
        .select('content')
        .eq('user_id', userId)
        .eq('type', 'implicit')
        .ilike('content', `%${content.slice(0, 30)}%`);

      if (existing && existing.length > 0) continue; // Skip duplicate

      // Generate embedding for semantic search later
      let embedding: number[] | null = null;
      try {
        embedding = await generateEmbedding(content);
      } catch {
        // Continue without embedding
      }

      const { error } = await supabase.from('memories').insert({
        user_id: userId,
        content,
        type: 'implicit',
        conversation_id: conversationId,
        embedding: embedding as unknown as string,
      });

      if (!error) {
        stored.push(content);
      }
    }

    if (stored.length > 0) {
      console.log(`[episodic] Extracted ${stored.length} implicit memories from conversation ${conversationId}`);
    }

    return stored;
  } catch (err) {
    console.error('[episodic] Extract exception:', err);
    return [];
  }
}
