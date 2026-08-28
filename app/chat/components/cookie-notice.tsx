'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

/**
 * Non-intrusive cookie notice banner.
 * Shows once, remembers dismissal in localStorage.
 * Not a consent gate — just transparency about essential cookies.
 */
export default function CookieNotice() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem('cookie_notice_dismissed');
    if (!dismissed) {
      setVisible(true);
    }
  }, []);

  function handleDismiss() {
    localStorage.setItem('cookie_notice_dismissed', '1');
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border px-4 py-3 sm:px-6">
      <div className="mx-auto max-w-4xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground leading-relaxed">
          This site uses essential cookies for authentication and security. No tracking or advertising cookies are used.{' '}
          <Link href="/privacy#cookies" className="text-primary underline">Learn more</Link>
        </p>
        <button
          onClick={handleDismiss}
          className="shrink-0 rounded-lg bg-primary px-4 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90 transition-opacity"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
