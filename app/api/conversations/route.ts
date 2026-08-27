import { NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { listConversations, createConversation, deleteConversation } from '@/lib/db/conversations';

/**
 * GET /api/conversations — List user's conversations
 */
export async function GET() {
  try {
    const authContext = await getAuthContext();

    const conversations = await listConversations({
      userId: authContext.userId,
      guestSessionId: authContext.userId ? null : authContext.guestSessionId,
      limit: 50,
    });

    return NextResponse.json({ conversations });
  } catch (error) {
    console.error('[api/conversations] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load conversations' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/conversations — Create a new conversation
 */
export async function POST(req: Request) {
  try {
    const authContext = await getAuthContext();
    const body = await req.json().catch(() => ({}));

    const conversation = await createConversation({
      userId: authContext.userId,
      guestSessionId: authContext.guestSessionId,
      title: body.title || 'New Chat',
    });

    if (!conversation) {
      return NextResponse.json(
        { error: 'Failed to create conversation' },
        { status: 500 }
      );
    }

    return NextResponse.json({ conversation }, { status: 201 });
  } catch (error) {
    console.error('[api/conversations] POST error:', error);
    return NextResponse.json(
      { error: 'Failed to create conversation' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/conversations — Delete a conversation
 * Body: { id: string }
 */
export async function DELETE(req: Request) {
  try {
    const authContext = await getAuthContext();
    const body = await req.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'Conversation ID required' },
        { status: 400 }
      );
    }

    const deleted = await deleteConversation({
      id,
      userId: authContext.userId,
      guestSessionId: authContext.userId ? null : authContext.guestSessionId,
    });

    if (!deleted) {
      return NextResponse.json(
        { error: 'Conversation not found or not authorized' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[api/conversations] DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete conversation' },
      { status: 500 }
    );
  }
}
