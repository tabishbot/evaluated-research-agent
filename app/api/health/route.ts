import { NextResponse } from 'next/server';

export async function GET() {
  try {
    // Basic health check — will add DB check once Supabase is connected
    return NextResponse.json(
      {
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: '0.1.0',
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { status: 'error', message: 'Service unavailable' },
      { status: 503 }
    );
  }
}
