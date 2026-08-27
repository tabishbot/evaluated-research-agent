import { NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { createConversation, generateTitle } from '@/lib/db/conversations';
import { saveMessage } from '@/lib/db/messages';
import { listConversations } from '@/lib/db/conversations';

/**
 * POST /api/auth/migrate-guest
 *
 * Migrates guest in-memory messages to the newly signed-in user's account.
 * Only works for first-time sign-in (user has 0 existing conversations).
 *
 * Body: { messages: { role: string; content: string }[] }
 */
export async function POST(req: Request) {
  try {
    const authContext = await getAuthContext();

    if (!authContext.isAuthenticated || !authContext.userId) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const { messages } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ migrated: false, reason: 'no_messages' });
    }

    // Check if this is a first-time user (0 existing conversations)
    const existing = await listConversations({ userId: authContext.userId, limit: 1 });
    if (existing.length > 0) {
      // Returning user — don't migrate, they have their own history
      return NextResponse.json({ migrated: false, reason: 'existing_user' });
    }

    // First-time user — migrate guest messages to a new conversation
    const firstUserMsg = messages.find((m: { role: string }) => m.role === 'user');
    const title = firstUserMsg ? generateTitle(firstUserMsg.content) : 'Migrated Chat';

    const conversation = await createConversation({
      userId: authContext.userId,
      guestSessionId: null,
      title,
    });

    if (!conversation) {
      return NextResponse.json({ migrated: false, reason: 'create_failed' });
    }

    // Save all messages in order
    for (const msg of messages) {
      if (msg.role === 'user' || msg.role === 'assistant') {
        await saveMessage({
          conversationId: conversation.id,
          role: msg.role,
          content: msg.content,
        });
      }
    }

    return NextResponse.json({
      migrated: true,
      conversationId: conversation.id,
      messageCount: messages.length,
    });
  } catch (error) {
    console.error('[api/auth/migrate-guest] Error:', error);
    return NextResponse.json(
      { error: 'Migration failed' },
      { status: 500 }
    );
  }
}
