import { createServiceClient } from '@/lib/supabase/server';
import { loadMessages } from '@/lib/db/messages';
import { listMemories } from '@/lib/db/memories';

/**
 * Full export of a user's data (GDPR Article 20 — right to data portability).
 * Gathers everything tied to the user: profile, conversations + their messages,
 * memories, and feedback. Returns a plain JSON-serializable object.
 */
export async function exportUserData(userId: string) {
  const supabase = createServiceClient();

  // Conversations — full rows (incl. `summary`) so the export is complete.
  // (listConversations() intentionally omits `summary` for the sidebar hot path,
  // so we query directly here rather than reuse it.)
  const { data: conversationRows } = await supabase
    .from('conversations')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(1000);
  const conversations = conversationRows || [];

  // Messages per conversation
  const conversationsWithMessages = await Promise.all(
    conversations.map(async (conv) => ({
      ...conv,
      messages: await loadMessages({ conversationId: conv.id, limit: 10000 }),
    }))
  );

  // Memories
  const memories = await listMemories(userId);

  // Feedback (owned by the user directly)
  const { data: feedback } = await supabase
    .from('feedback')
    .select('*')
    .eq('user_id', userId);

  // Profile (best-effort — table may or may not have a row)
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  return {
    export_metadata: {
      generated_at: new Date().toISOString(),
      user_id: userId,
      format_version: 1,
      description:
        'Complete export of your data from AI Research Agent (GDPR Article 20).',
    },
    profile: profile || null,
    conversations: conversationsWithMessages,
    memories,
    feedback: feedback || [],
    counts: {
      conversations: conversationsWithMessages.length,
      messages: conversationsWithMessages.reduce(
        (sum, c) => sum + c.messages.length,
        0
      ),
      memories: memories.length,
      feedback: (feedback || []).length,
    },
  };
}
