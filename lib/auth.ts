import { createServerSupabaseClient } from '@/lib/supabase/server';
import { cookies, headers } from 'next/headers';

export type AuthContext = {
  userId: string | null;
  guestSessionId: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  identifier: string; // Used for rate limiting (userId or IP for guests)
};

/**
 * Get the current auth context from a request.
 * Works in API routes and server components.
 */
export async function getAuthContext(request?: Request): Promise<AuthContext> {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();

  const cookieStore = await cookies();
  const guestSessionId = cookieStore.get('guest_session_id')?.value || null;

  let isAdmin = false;
  if (user) {
    // Check admin status from profiles table
    const { data: profile } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single();
    isAdmin = profile?.is_admin || false;
  }

  // Also check env-based admin (fallback before DB is set up)
  if (user && process.env.ADMIN_USER_ID && user.id === process.env.ADMIN_USER_ID) {
    isAdmin = true;
  }

  const isAuthenticated = !!user;

  // Identifier for rate limiting
  // Use userId for authenticated users, IP address for guests
  // (guest_session_id regenerates every request, so it can't be used for rate limiting)
  let identifier: string;
  if (user) {
    identifier = `user:${user.id}`;
  } else {
    const headersList = await headers();
    const ip = headersList.get('x-forwarded-for')?.split(',')[0]?.trim()
      || headersList.get('x-real-ip')
      || 'unknown';
    identifier = `guest:${ip}`;
  }

  return {
    userId: user?.id || null,
    guestSessionId,
    isAuthenticated,
    isAdmin,
    identifier,
  };
}

/**
 * Require authentication — returns error response if not authenticated.
 */
export async function requireAuth(): Promise<
  | { authenticated: true; userId: string; isAdmin: boolean }
  | { authenticated: false; error: string }
> {
  const ctx = await getAuthContext();
  if (!ctx.isAuthenticated || !ctx.userId) {
    return { authenticated: false, error: 'Authentication required' };
  }
  return { authenticated: true, userId: ctx.userId, isAdmin: ctx.isAdmin };
}

/**
 * Require admin access — returns error response if not admin.
 */
export async function requireAdmin(): Promise<
  | { authorized: true; userId: string }
  | { authorized: false; error: string }
> {
  const ctx = await getAuthContext();
  if (!ctx.isAuthenticated || !ctx.userId) {
    return { authorized: false, error: 'Authentication required' };
  }
  if (!ctx.isAdmin) {
    return { authorized: false, error: 'Admin access required' };
  }
  return { authorized: true, userId: ctx.userId };
}
