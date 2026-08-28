import { NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { listMemories, deleteMemory, createMemory } from '@/lib/db/memories';
import { requireCsrf } from '@/lib/csrf';
import { checkWriteRateLimit } from '@/lib/rate-limit';

/**
 * GET /api/memories — List user's memories
 */
export async function GET() {
  try {
    const authContext = await getAuthContext();

    if (!authContext.userId) {
      return NextResponse.json(
        { error: 'Authentication required to view memories' },
        { status: 401 }
      );
    }

    const memories = await listMemories(authContext.userId);
    return NextResponse.json({ memories });
  } catch (error) {
    console.error('[api/memories] GET error:', error);
    return NextResponse.json(
      { error: 'Failed to load memories' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/memories — Create a memory manually
 * Body: { content: string }
 */
export async function POST(req: Request) {
  const csrfError = await requireCsrf(req);
  if (csrfError) return csrfError;

  try {
    const authContext = await getAuthContext();

    if (!authContext.userId) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const rateLimit = await checkWriteRateLimit(authContext);
    if (!rateLimit.allowed) {
      return NextResponse.json({ error: rateLimit.message }, { status: 429 });
    }

    const body = await req.json();
    const { content } = body;

    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return NextResponse.json(
        { error: 'Memory content is required' },
        { status: 400 }
      );
    }

    if (content.length > 500) {
      return NextResponse.json(
        { error: 'Memory must be under 500 characters' },
        { status: 400 }
      );
    }

    const memory = await createMemory({
      userId: authContext.userId,
      content: content.trim(),
    });

    if (!memory) {
      return NextResponse.json(
        { error: 'Failed to create memory' },
        { status: 500 }
      );
    }

    return NextResponse.json({ memory }, { status: 201 });
  } catch (error) {
    console.error('[api/memories] POST error:', error);
    return NextResponse.json(
      { error: 'Failed to create memory' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/memories — Delete a specific memory
 * Body: { id: string }
 */
export async function DELETE(req: Request) {
  const csrfError = await requireCsrf(req);
  if (csrfError) return csrfError;

  try {
    const authContext = await getAuthContext();

    if (!authContext.userId) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const rateLimit = await checkWriteRateLimit(authContext);
    if (!rateLimit.allowed) {
      return NextResponse.json({ error: rateLimit.message }, { status: 429 });
    }

    const body = await req.json();
    const { id } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'Memory ID required' },
        { status: 400 }
      );
    }

    const deleted = await deleteMemory({
      id,
      userId: authContext.userId,
    });

    if (!deleted) {
      return NextResponse.json(
        { error: 'Memory not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[api/memories] DELETE error:', error);
    return NextResponse.json(
      { error: 'Failed to delete memory' },
      { status: 500 }
    );
  }
}
