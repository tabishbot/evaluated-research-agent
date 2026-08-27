import { NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { getConversation } from '@/lib/db/conversations';
import { loadMessages } from '@/lib/db/messages';

/**
 * GET /api/conversations/[id]/messages — Load messages for a conversation
 */
export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const authContext = await getAuthContext();
    const conversationId = params.id;

    // Verify ownership
    const conversation = await getConversation({
      id: conversationId,
      userId: authContext.userId,
      guestSessionId: authContext.guestSessionId,
    });

    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    const messages = await loadMessages({
      conversationId,
      limit: 200,
    });

    return NextResponse.json({ messages });
  } catch (error) {
    console.error('[api/conversations/messages] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load messages' },
      { status: 500 }
    );
  }
}
