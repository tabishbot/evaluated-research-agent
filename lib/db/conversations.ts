import { createServiceClient } from '@/lib/supabase/server';

export type Conversation = {
  id: string;
  user_id: string | null;
  guest_session_id: string | null;
  title: string | null;
  summary: string | null;
  created_at: string;
  updated_at: string;
};

/**
 * Create a new conversation.
 */
export async function createConversation(params: {
  userId?: string | null;
  guestSessionId?: string | null;
  title?: string;
}): Promise<Conversation | null> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('conversations')
    .insert({
      user_id: params.userId || null,
      guest_session_id: params.guestSessionId || null,
      title: params.title || 'New Chat',
    })
    .select()
    .single();

  if (error) {
    console.error('[db/conversations] Create error:', error.message);
    return null;
  }
  return data;
}

/**
 * List conversations for a user or guest session.
 * Returns most recent first.
 */
export async function listConversations(params: {
  userId?: string | null;
  guestSessionId?: string | null;
  limit?: number;
}): Promise<Conversation[]> {
  const supabase = createServiceClient();

  let query = supabase
    .from('conversations')
    // Only the columns the sidebar needs — avoid pulling the large `summary`
    // TEXT blob on every list load.
    .select('id, user_id, guest_session_id, title, created_at, updated_at')
    .order('updated_at', { ascending: false })
    .limit(params.limit || 50);

  if (params.userId) {
    query = query.eq('user_id', params.userId);
  } else if (params.guestSessionId) {
    query = query.eq('guest_session_id', params.guestSessionId);
  } else {
    return [];
  }

  const { data, error } = await query;

  if (error) {
    console.error('[db/conversations] List error:', error.message);
    return [];
  }
  // `summary` is intentionally not selected here; callers that need it use getConversation().
  return (data || []) as Conversation[];
}

/**
 * Get a single conversation by ID.
 * Verifies ownership via userId or guestSessionId.
 */
export async function getConversation(params: {
  id: string;
  userId?: string | null;
  guestSessionId?: string | null;
}): Promise<Conversation | null> {
  const supabase = createServiceClient();

  let query = supabase
    .from('conversations')
    .select('*')
    .eq('id', params.id);

  if (params.userId) {
    query = query.eq('user_id', params.userId);
  } else if (params.guestSessionId) {
    query = query.eq('guest_session_id', params.guestSessionId);
  } else {
    return null;
  }

  const { data, error } = await query.single();

  if (error) {
    console.error('[db/conversations] Get error:', error.message);
    return null;
  }
  return data;
}

/**
 * Update conversation fields (title, summary, updated_at).
 * Requires userId or guestSessionId for ownership verification.
 */
export async function updateConversation(
  id: string,
  updates: {
    title?: string;
    summary?: string;
  },
  owner?: { userId?: string | null; guestSessionId?: string | null }
): Promise<boolean> {
  const supabase = createServiceClient();

  let query = supabase
    .from('conversations')
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  // Apply ownership filter if provided (for user-facing routes)
  if (owner?.userId) {
    query = query.eq('user_id', owner.userId);
  } else if (owner?.guestSessionId) {
    query = query.eq('guest_session_id', owner.guestSessionId);
  }

  const { error } = await query;

  if (error) {
    console.error('[db/conversations] Update error:', error.message);
    return false;
  }
  return true;
}

/**
 * Delete a conversation (cascades to messages).
 */
export async function deleteConversation(params: {
  id: string;
  userId?: string | null;
  guestSessionId?: string | null;
}): Promise<boolean> {
  const supabase = createServiceClient();

  let query = supabase
    .from('conversations')
    .delete()
    .eq('id', params.id);

  if (params.userId) {
    query = query.eq('user_id', params.userId);
  } else if (params.guestSessionId) {
    query = query.eq('guest_session_id', params.guestSessionId);
  } else {
    return false;
  }

  const { error } = await query;

  if (error) {
    console.error('[db/conversations] Delete error:', error.message);
    return false;
  }
  return true;
}

/**
 * Generate a title from the first user message.
 * Truncates to 60 chars.
 */
export function generateTitle(firstMessage: string): string {
  const cleaned = firstMessage.trim().replace(/\n/g, ' ');
  if (cleaned.length <= 60) return cleaned;
  return cleaned.slice(0, 57) + '...';
}
