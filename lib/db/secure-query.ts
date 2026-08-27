/**
 * Secure Query Helpers
 *
 * These wrappers enforce ownership checks on every database query.
 * Use these instead of calling createServiceClient() directly in new code.
 *
 * The pattern: every query MUST include a user_id filter.
 * This file makes it impossible to forget — you can't call the function
 * without providing the userId.
 */

import { createServiceClient } from '@/lib/supabase/server';

type SupabaseClient = ReturnType<typeof createServiceClient>;

/**
 * Create a scoped query builder that automatically filters by user_id.
 * Every select/update/delete through this client is restricted to the given user.
 *
 * Usage:
 *   const db = scopedClient(userId);
 *   const { data } = await db.from('conversations').select('*');
 *   // Automatically adds .eq('user_id', userId)
 */
export function scopedClient(userId: string) {
  if (!userId) {
    throw new Error('[secure-query] userId is required — cannot create scoped client without it');
  }

  const supabase = createServiceClient();

  return {
    /**
     * Query a table with automatic user_id scoping.
     */
    from(table: string) {
      return {
        select(columns = '*') {
          return supabase.from(table).select(columns).eq('user_id', userId);
        },
        insert(data: Record<string, unknown> | Record<string, unknown>[]) {
          const rows = Array.isArray(data) ? data : [data];
          // Inject user_id into every row
          const withUserId = rows.map((row) => ({ ...row, user_id: userId }));
          return supabase.from(table).insert(withUserId.length === 1 ? withUserId[0] : withUserId);
        },
        update(data: Record<string, unknown>) {
          return supabase.from(table).update(data).eq('user_id', userId);
        },
        delete() {
          return supabase.from(table).delete().eq('user_id', userId);
        },
      };
    },

    /**
     * Raw client access — use only when you need RPC calls or complex queries.
     * The user_id is still available for manual filtering.
     */
    raw: supabase,
    userId,
  };
}

/**
 * Verify that a resource belongs to a user before operating on it.
 * Returns true if the resource exists and is owned by the user.
 *
 * Usage:
 *   const owns = await verifyOwnership('conversations', conversationId, userId);
 *   if (!owns) return 404;
 */
export async function verifyOwnership(
  table: string,
  resourceId: string,
  userId: string,
  idColumn = 'id'
): Promise<boolean> {
  if (!userId || !resourceId) return false;

  const supabase = createServiceClient();
  const { data } = await supabase
    .from(table)
    .select('id')
    .eq(idColumn, resourceId)
    .eq('user_id', userId)
    .single();

  return !!data;
}
