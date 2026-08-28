import { streamText } from 'ai';
import { getChatModel } from '@/lib/ai/model';
import { updateConversation } from '@/lib/db/conversations';
import { loadOlderMessages, countMessages } from '@/lib/db/messages';
import type { Message } from '@/lib/db/messages';

// Keep the last 12 messages in full context. Lowered from 20 to reduce the
// input-token footprint per request (helps stay under Groq's 8K TPM cap);
// older context is preserved via the rolling summary below.
const CONTEXT_WINDOW = 12;
const SUMMARIZE_THRESHOLD = 16; // Trigger summarization when >16 messages exist

/**
 * Summarize older messages in a conversation.
 * Called after message persistence when message count exceeds threshold.
 *
 * Strategy:
 * - Keep the last 20 messages as full context
 * - Summarize everything before that into a single paragraph
 * - Store summary in conversations.summary column
 * - Summary gets prepended to the system prompt on next request
 */
export async function summarizeIfNeeded(conversationId: string): Promise<string | null> {
  const totalMessages = await countMessages(conversationId);

  if (totalMessages <= SUMMARIZE_THRESHOLD) {
    return null; // Not enough messages to summarize
  }

  // Load the older messages (everything except the most recent CONTEXT_WINDOW)
  const olderMessages = await loadOlderMessages({
    conversationId,
    excludeRecent: CONTEXT_WINDOW,
  });

  if (olderMessages.length === 0) return null;

  // Generate summary
  const summary = await generateSummary(olderMessages);

  if (summary) {
    // Store in the conversation record
    await updateConversation(conversationId, { summary });
  }

  return summary;
}

/**
 * Generate a concise summary of a set of messages.
 * Uses the primary chat model to produce a factual summary.
 */
async function generateSummary(messages: Message[]): Promise<string | null> {
  const formatted = messages
    .filter((m) => m.role === 'user' || m.role === 'assistant')
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.slice(0, 500)}`)
    .join('\n');

  // Cap input to avoid exceeding model limits
  const input = formatted.slice(0, 6000);

  try {
    const result = streamText({
      model: getChatModel(),
      system: `You are a conversation summarizer. Produce a concise factual summary of the conversation below. Focus on:
- Key topics discussed
- Important facts mentioned by the user (preferences, projects, goals)
- Any decisions or conclusions reached
- Technical topics covered

Keep the summary under 300 words. Write in third person ("The user asked about...", "They discussed..."). Do not include greetings or filler.`,
      messages: [
        { role: 'user', content: `Summarize this conversation:\n\n${input}` },
      ],
      maxOutputTokens: 512,
      temperature: 0.3,
    });

    // Collect the full text from the stream
    let summary = '';
    for await (const chunk of result.textStream) {
      summary += chunk;
    }

    return summary.trim() || null;
  } catch (error) {
    console.error('[summarize] Error generating summary:', error);
    return null;
  }
}

export { CONTEXT_WINDOW, SUMMARIZE_THRESHOLD };
