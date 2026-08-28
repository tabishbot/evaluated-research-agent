import { NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { listConversations, createConversation, deleteConversation, updateConversation } from '@/lib/db/conversations';
import { requireCsrf } from '@/lib/csrf';
import { checkWriteRateLimit } from '@/lib/rate-limit';

/**
 * GET /api/conversations — List user's conversations
 * Returns empty for guests (guests don't have persistent conversations)
 */
export async function GET() {
  try {
    const authContext = await getAuthContext();

    // Guests don't get persistent conversations
    if (!authContext.isAuthenticated) {
      return NextResponse.json({ conversations: [] });
    }

    const conversations = await listConversations({
      userId: authContext.userId,
      guestSessionId: null,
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
 * Only for authenticated users.
 */
export async function POST(req: Request) {
  const csrfError = await requireCsrf(req);
  if (csrfError) return csrfError;

  try {
    const authContext = await getAuthContext();

    if (!authContext.isAuthenticated) {
      return NextResponse.json({ error: 'Sign in to save conversations' }, { status: 401 });
    }

    const rateLimit = await checkWriteRateLimit(authContext);
    if (!rateLimit.allowed) {
      return NextResponse.json({ error: rateLimit.message }, { status: 429 });
    }

    const body = await req.json().catch(() => ({}));

    const conversation = await createConversation({
      userId: authContext.userId,
      guestSessionId: null,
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
  const csrfError = await requireCsrf(req);
  if (csrfError) return csrfError;

  try {
    const authContext = await getAuthContext();

    if (!authContext.isAuthenticated) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const rateLimit = await checkWriteRateLimit(authContext);
    if (!rateLimit.allowed) {
      return NextResponse.json({ error: rateLimit.message }, { status: 429 });
    }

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
      guestSessionId: null,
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

/**
 * PATCH /api/conversations — Rename a conversation
 * Body: { id: string, title: string }
 */
export async function PATCH(req: Request) {
  const csrfError = await requireCsrf(req);
  if (csrfError) return csrfError;

  try {
    const authContext = await getAuthContext();

    if (!authContext.isAuthenticated) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const rateLimit = await checkWriteRateLimit(authContext);
    if (!rateLimit.allowed) {
      return NextResponse.json({ error: rateLimit.message }, { status: 429 });
    }

    const body = await req.json();
    const { id, title } = body;

    if (!id || !title) {
      return NextResponse.json(
        { error: 'Conversation ID and title required' },
        { status: 400 }
      );
    }

    // Verify ownership by checking the conversation exists for this user
    const conversations = await listConversations({
      userId: authContext.userId,
      guestSessionId: null,
      limit: 100,
    });

    const owns = conversations.some((c) => c.id === id);
    if (!owns) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    const updated = await updateConversation(id, { title: title.trim().slice(0, 100) });
    if (!updated) {
      return NextResponse.json(
        { error: 'Failed to rename conversation' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[api/conversations] PATCH error:', error);
    return NextResponse.json(
      { error: 'Failed to rename conversation' },
      { status: 500 }
    );
  }
}
