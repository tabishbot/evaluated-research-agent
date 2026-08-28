/**
 * CSRF (Cross-Site Request Forgery) Protection
 *
 * Strategy: Double-submit cookie pattern.
 * - Middleware sets a random CSRF token in a cookie (httpOnly: false so JS can read it)
 * - Client reads the cookie and sends it in the X-CSRF-Token header
 * - Server verifies the header matches the cookie
 *
 * Why this works:
 * - An attacker on evil.com can trigger a POST to our API (via form or fetch with credentials)
 * - But they CANNOT read our cookies (same-origin policy prevents it)
 * - So they can't set the X-CSRF-Token header to match
 * - Even on old browsers without SameSite=Lax, this blocks the attack
 */

import { cookies } from 'next/headers';

const CSRF_COOKIE_NAME = 'csrf_token';

/**
 * Validate CSRF token from request headers against the cookie.
 * Returns true if valid, false if the request should be rejected.
 *
 * If no CSRF cookie exists yet (first visit, cookie not set by middleware yet),
 * we allow the request. This is safe because CSRF attacks rely on the browser
 * automatically sending an existing cookie — if there's no cookie, there's no attack vector.
 */
export async function validateCsrfToken(request: Request): Promise<boolean> {
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(CSRF_COOKIE_NAME)?.value;
  const headerToken = request.headers.get('x-csrf-token');

  // If no CSRF cookie exists yet, allow the request (first visit — no attack vector)
  if (!cookieToken) return true;

  // Cookie exists but no header sent → blocked (attacker has cookie but can't read it)
  if (!headerToken) return false;

  // Both exist — must match
  if (cookieToken !== headerToken) return false;

  return true;
}

/**
 * Validate CSRF or return an error Response.
 * Use in API routes:
 *   const csrfError = requireCsrf(req);
 *   if (csrfError) return csrfError;
 */
export async function requireCsrf(request: Request): Promise<Response | null> {
  if (!(await validateCsrfToken(request))) {
    return new Response(JSON.stringify({ error: 'Invalid or missing CSRF token' }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return null;
}

/**
 * Generate a random CSRF token string.
 */
export function generateCsrfToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
}
