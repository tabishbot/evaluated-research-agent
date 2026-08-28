import { NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { createServiceClient } from '@/lib/supabase/server';

/**
 * GET /api/conversations/[id]/messages — Load messages for a conversation
 *
 * Optimized: single query with ownership check embedded in the WHERE clause.
 * Avoids 3 sequential Supabase calls.
 */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const conversationId = (await params).id;

    // Get auth context and load messages in parallel
    const [authContext, supabase] = await Promise.all([
      getAuthContext(),
      Promise.resolve(createServiceClient()),
    ]);

    // Single query: load messages only if the conversation belongs to this user/guest
    // First verify ownership with a lightweight check
    const { data: conv } = await supabase
      .from('conversations')
      .select('id')
      .eq('id', conversationId)
      .or(
        authContext.userId
          ? `user_id.eq.${authContext.userId}`
          : `guest_session_id.eq.${authContext.guestSessionId}`
      )
      .single();

    if (!conv) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    // Load messages (single query)
    const { data: messages, error } = await supabase
      .from('messages')
      .select('id, role, content, created_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .limit(200);

    if (error) {
      console.error('[api/conversations/messages] Query error:', error.message);
      return NextResponse.json(
        { error: 'Failed to load messages' },
        { status: 500 }
      );
    }

    return NextResponse.json({ messages: messages || [] });
  } catch (error) {
    console.error('[api/conversations/messages] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load messages' },
      { status: 500 }
    );
  }
}
