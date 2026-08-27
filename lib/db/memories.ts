import { createServiceClient } from '@/lib/supabase/server';

export type Memory = {
  id: string;
  user_id: string;
  content: string;
  source_message_id: string | null;
  created_at: string;
};

/**
 * Create a new memory for a user.
 */
export async function createMemory(params: {
  userId: string;
  content: string;
  sourceMessageId?: string | null;
}): Promise<Memory | null> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('memories')
    .insert({
      user_id: params.userId,
      content: params.content,
      source_message_id: params.sourceMessageId || null,
    })
    .select()
    .single();

  if (error) {
    console.error('[db/memories] Create error:', error.message);
    return null;
  }
  return data;
}

/**
 * List all memories for a user.
 * Returns most recent first.
 */
export async function listMemories(userId: string): Promise<Memory[]> {
  const supabase = createServiceClient();

  const { data, error } = await supabase
    .from('memories')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[db/memories] List error:', error.message);
    return [];
  }
  return data || [];
}

/**
 * Delete a specific memory (by ID, owned by user).
 */
export async function deleteMemory(params: {
  id: string;
  userId: string;
}): Promise<boolean> {
  const supabase = createServiceClient();

  const { error } = await supabase
    .from('memories')
    .delete()
    .eq('id', params.id)
    .eq('user_id', params.userId);

  if (error) {
    console.error('[db/memories] Delete error:', error.message);
    return false;
  }
  return true;
}

/**
 * Delete a memory by content match (for "forget X" commands).
 * Uses case-insensitive partial match.
 */
export async function deleteMemoryByContent(params: {
  userId: string;
  contentFragment: string;
}): Promise<boolean> {
  const supabase = createServiceClient();

  // Escape LIKE wildcards to prevent unintended matching
  const escapedFragment = params.contentFragment
    .replace(/%/g, '\\%')
    .replace(/_/g, '\\_');

  // Find matching memories
  const { data: matches, error: findError } = await supabase
    .from('memories')
    .select('id, content')
    .eq('user_id', params.userId)
    .ilike('content', `%${escapedFragment}%`);

  if (findError || !matches || matches.length === 0) {
    console.error('[db/memories] Find for delete error:', findError?.message || 'No matches');
    return false;
  }

  // Delete the first match
  const { error } = await supabase
    .from('memories')
    .delete()
    .eq('id', matches[0].id);

  if (error) {
    console.error('[db/memories] Delete by content error:', error.message);
    return false;
  }
  return true;
}

/**
 * Get formatted memories for system prompt injection.
 * Returns a string like:
 * - User prefers Python over JavaScript
 * - User is working on a RAG project
 */
export async function getFormattedMemories(userId: string): Promise<string> {
  const memories = await listMemories(userId);
  if (memories.length === 0) return '';

  return memories
    .map((m) => `- ${m.content}`)
    .join('\n');
}

/**
 * Count memories for a user.
 */
export async function countMemories(userId: string): Promise<number> {
  const supabase = createServiceClient();

  const { count, error } = await supabase
    .from('memories')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId);

  if (error) {
    console.error('[db/memories] Count error:', error.message);
    return 0;
  }
  return count || 0;
}
