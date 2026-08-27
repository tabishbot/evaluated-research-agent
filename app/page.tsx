'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function Home() {
  const [user, setUser] = useState<{ email?: string } | null | undefined>(undefined);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ? { email: data.user.email || undefined } : null);
    });
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="max-w-2xl text-center space-y-6">
        <h1 className="text-4xl font-bold tracking-tight">
          <span className="text-primary">AI Research Agent</span>
        </h1>
        <p className="text-lg text-muted-foreground">
          An intelligent research assistant for AI, machine learning, and
          technology topics. Powered by web search, a curated knowledge base,
          and tool-calling capabilities.
        </p>

        {/* Auth-aware actions */}
        <div className="pt-4 space-y-3">
          {user === undefined ? (
            // Loading state
            <div className="h-12" />
          ) : user ? (
            // Logged in
            <>
              <a
                href="/chat"
                className="inline-flex items-center px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
              >
                Continue as {user.email}
              </a>
              <div className="flex items-center justify-center gap-4 text-sm">
                <a
                  href="/chat"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Continue as guest
                </a>
              </div>
            </>
          ) : (
            // Not logged in
            <>
              <a
                href="/chat"
                className="inline-flex items-center px-6 py-3 rounded-lg bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
              >
                Start Researching
              </a>
              <div className="flex items-center justify-center gap-4 text-sm">
                <a
                  href="/login"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Sign in
                </a>
                <span className="text-border">|</span>
                <a
                  href="/signup"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Sign up
                </a>
                <span className="text-border">|</span>
                <a
                  href="/chat"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  Continue as guest
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
