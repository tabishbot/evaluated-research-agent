import { NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { checkWriteRateLimit } from '@/lib/rate-limit';
import { exportUserData } from '@/lib/db/export';

/**
 * GET /api/account/export — Download all of the authenticated user's data as JSON.
 * GDPR Article 20 (right to data portability). Guests have no persisted data.
 */
export async function GET() {
  try {
    const authContext = await getAuthContext();

    if (!authContext.isAuthenticated || !authContext.userId) {
      return NextResponse.json(
        { error: 'Sign in to export your data.' },
        { status: 401 }
      );
    }

    // Reuse the write limiter to prevent export spamming (admin bypasses).
    const rateLimit = await checkWriteRateLimit(authContext);
    if (!rateLimit.allowed) {
      return NextResponse.json({ error: rateLimit.message }, { status: 429 });
    }

    const data = await exportUserData(authContext.userId);

    const filename = `research-agent-data-${new Date().toISOString().slice(0, 10)}.json`;

    return new NextResponse(JSON.stringify(data, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('[api/account/export] error:', error);
    return NextResponse.json(
      { error: 'Failed to export data. Please try again.' },
      { status: 500 }
    );
  }
}
