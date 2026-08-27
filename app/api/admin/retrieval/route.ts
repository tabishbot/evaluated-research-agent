import { NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth';
import { getRetrievalComparison } from '@/lib/ai/retrieval-testing';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const authContext = await getAuthContext();
    if (!authContext.isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const comparison = await getRetrievalComparison();
    if (!comparison) {
      return NextResponse.json({ error: 'No data available' }, { status: 404 });
    }

    return NextResponse.json(comparison);
  } catch (error) {
    console.error('Retrieval comparison error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
