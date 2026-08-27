'use client';

/**
 * Client-side utilities for secure API calls.
 */

/**
 * Read the CSRF token from the cookie.
 */
export function getCsrfToken(): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(/(?:^|; )csrf_token=([^;]*)/);
  return match ? decodeURIComponent(match[1]) : '';
}

/**
 * Fetch wrapper that automatically includes the CSRF token header.
 * Use this for all POST/PUT/PATCH/DELETE calls.
 */
export async function secureFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  headers.set('x-csrf-token', getCsrfToken());

  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  return fetch(url, { ...options, headers });
}
