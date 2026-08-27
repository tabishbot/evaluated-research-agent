import { NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { createFeedback } from '@/lib/db/feedback';
import { createServiceClient } from '@/lib/supabase/server';
import { requireCsrf } from '@/lib/csrf';

export async function POST(req: Request) {
  const csrfError = requireCsrf(req);
  if (csrfError) return csrfError;

  try {
    const authContext = await getAuthContext();
    if (!authContext.isAuthenticated || !authContext.userId) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const { messageId, rating } = body;

    if (!messageId || typeof messageId !== 'string') {
      return NextResponse.json({ error: 'messageId is required' }, { status: 400 });
    }

    if (rating !== 1 && rating !== 5) {
      return NextResponse.json({ error: 'rating must be 1 (down) or 5 (up)' }, { status: 400 });
    }

    // Verify the message belongs to a conversation owned by this user
    const supabase = createServiceClient();
    const { data: msg } = await supabase
      .from('messages')
      .select('conversation_id')
      .eq('id', messageId)
      .single();

    if (!msg) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 });
    }

    const { data: conv } = await supabase
      .from('conversations')
      .select('id')
      .eq('id', msg.conversation_id)
      .eq('user_id', authContext.userId)
      .single();

    if (!conv) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 });
    }

    const result = await createFeedback({
      messageId,
      userId: authContext.userId,
      rating,
    });

    if (!result) {
      return NextResponse.json({ error: 'Failed to save feedback' }, { status: 500 });
    }

    return NextResponse.json({ success: true, rating: result.rating });
  } catch (error) {
    console.error('Feedback error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
