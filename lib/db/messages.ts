import { createServiceClient } from '@/lib/supabase/server';

export type Message = {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  tool_calls: unknown | null;
  tool_results: unknown | null;
  created_at: string;
};

/**
 * Save a message to the database.
 */
export async function saveMessage(params: {
  conversationId: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  toolCalls?: unknown;
  toolResults?: unknown;
}): Promise<Message | null> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: params.conversationId,
      role: params.role,
      content: params.content,
      tool_calls: params.toolCalls || null,
      tool_results: params.toolResults || null,
    })
    .select()
    .single();

  if (error) {
    console.error('[db/messages] Save error:', error.message);
    return null;
  }
  return data;
}

/**
 * Save multiple messages at once (batch insert).
 */
export async function saveMessages(
  messages: Array<{
    conversationId: string;
    role: 'user' | 'assistant' | 'system' | 'tool';
    content: string;
    toolCalls?: unknown;
    toolResults?: unknown;
  }>
): Promise<boolean> {
  if (messages.length === 0) return true;
  const supabase = createServiceClient();

  const rows = messages.map((m) => ({
    conversation_id: m.conversationId,
    role: m.role,
    content: m.content,
    tool_calls: m.toolCalls || null,
    tool_results: m.toolResults || null,
  }));

  const { error } = await supabase
    .from('messages')
    .insert(rows);

  if (error) {
    console.error('[db/messages] Batch save error:', error.message);
    return false;
  }
  return true;
}

/**
 * Load messages for a conversation.
 * Returns in chronological order.
 */
export async function loadMessages(params: {
  conversationId: string;
  limit?: number;
  offset?: number;
}): Promise<Message[]> {
  const supabase = createServiceClient();

  let query = supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', params.conversationId)
    .order('created_at', { ascending: true });

  if (params.offset) {
    query = query.range(params.offset, params.offset + (params.limit || 100) - 1);
  } else if (params.limit) {
    query = query.limit(params.limit);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[db/messages] Load error:', error.message);
    return [];
  }
  return data || [];
}

/**
 * Load the most recent N messages for a conversation.
 * Used for context window management.
 */
export async function loadRecentMessages(params: {
  conversationId: string;
  limit: number;
}): Promise<Message[]> {
  const supabase = createServiceClient();

  // Get the most recent messages (desc), then reverse for chronological order
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', params.conversationId)
    .order('created_at', { ascending: false })
    .limit(params.limit);

  if (error) {
    console.error('[db/messages] Load recent error:', error.message);
    return [];
  }
  return (data || []).reverse();
}

/**
 * Count messages in a conversation.
 */
export async function countMessages(conversationId: string): Promise<number> {
  const supabase = createServiceClient();

  const { count, error } = await supabase
    .from('messages')
    .select('*', { count: 'exact', head: true })
    .eq('conversation_id', conversationId);

  if (error) {
    console.error('[db/messages] Count error:', error.message);
    return 0;
  }
  return count || 0;
}

/**
 * Load older messages (for summarization).
 * Returns messages BEFORE the most recent `excludeRecent` messages.
 */
export async function loadOlderMessages(params: {
  conversationId: string;
  excludeRecent: number;
}): Promise<Message[]> {
  const supabase = createServiceClient();

  // First get total count
  const total = await countMessages(params.conversationId);
  if (total <= params.excludeRecent) return [];

  const olderCount = total - params.excludeRecent;

  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('conversation_id', params.conversationId)
    .order('created_at', { ascending: true })
    .limit(olderCount);

  if (error) {
    console.error('[db/messages] Load older error:', error.message);
    return [];
  }
  return data || [];
}
