'use client';

import { useChat } from 'ai/react';
import { useRef, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function ChatPage() {
  const { messages, input, handleInputChange, handleSubmit, isLoading, error } =
    useChat({
      api: '/api/chat',
    });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [showError, setShowError] = useState<string | null>(null);
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [showMenu, setShowMenu] = useState(false);

  // Check auth state
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ? { email: data.user.email || undefined } : null);
    });
  }, []);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    setShowMenu(false);
    window.location.href = '/';
  }

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Show error toast
  useEffect(() => {
    if (error) {
      setShowError(error.message || 'Something went wrong. Please try again.');
      const timer = setTimeout(() => setShowError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  // Auto-resize textarea
  function handleTextareaChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    handleInputChange(e);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px';
  }

  // Submit on Enter (Shift+Enter for newline)
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (input.trim() && !isLoading) {
        handleSubmit(e as unknown as React.FormEvent<HTMLFormElement>);
        if (inputRef.current) {
          inputRef.current.style.height = 'auto';
        }
      }
    }
  }

  return (
    <div className="flex h-screen flex-col">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold text-primary">AI Research Agent</h1>
        </div>
        {user ? (
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              {user.email}
            </button>
            {showMenu && (
              <div className="absolute right-0 top-full mt-1 w-40 rounded-lg border border-border bg-card shadow-lg z-50">
                <button
                  onClick={handleSignOut}
                  className="w-full px-4 py-2 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground rounded-lg transition-colors"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        ) : (
          <a
            href="/login"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Sign in
          </a>
        )}
      </header>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto max-w-3xl space-y-6">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <h2 className="text-2xl font-semibold mb-2">AI Research Agent</h2>
              <p className="text-muted-foreground max-w-md">
                Ask me anything about AI, machine learning, programming, or
                technology. I can search the web, query my knowledge base, and
                calculate for you.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
                {[
                  'What is RAG and how does it work?',
                  'Explain transformers in simple terms',
                  'What are the latest trends in AI?',
                  'How does fine-tuning differ from prompt engineering?',
                ].map((suggestion) => (
                  <button
                    key={suggestion}
                    onClick={() => {
                      const fakeEvent = {
                        target: { value: suggestion },
                      } as React.ChangeEvent<HTMLTextAreaElement>;
                      handleInputChange(fakeEvent);
                    }}
                    className="rounded-lg border border-border bg-card p-3 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`relative group max-w-[85%] rounded-2xl px-4 py-3 ${
                  message.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-card border border-border'
                }`}
              >
                {message.role === 'assistant' ? (
                  <>
                    <div className="prose prose-invert prose-sm max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                      <MessageContent content={message.content} />
                    </div>
                    <CopyButton text={message.content} />
                  </>
                ) : (
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                )}
              </div>
            </div>
          ))}

          {isLoading && messages[messages.length - 1]?.role === 'user' && (
            <div className="flex justify-start">
              <div className="bg-card border border-border rounded-2xl px-4 py-3">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Error Toast */}
      {showError && (
        <div className="fixed top-4 right-4 z-50 max-w-sm rounded-lg bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-400">
          {showError}
        </div>
      )}

      {/* Input */}
      <div className="border-t border-border px-4 py-4">
        <form
          onSubmit={handleSubmit}
          className="mx-auto flex max-w-3xl items-end gap-2"
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            placeholder="Ask about AI, ML, programming..."
            rows={1}
            maxLength={4000}
            className="flex-1 resize-none rounded-xl border border-border bg-card px-4 py-3 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="rounded-xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? '...' : 'Send'}
          </button>
        </form>
        <p className="mx-auto max-w-3xl mt-2 text-xs text-muted-foreground text-center">
          AI can make mistakes. Verify important information.
        </p>
      </div>
    </div>
  );
}

/**
 * Copy button that appears on hover for assistant messages.
 */
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button
      onClick={handleCopy}
      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity rounded-md bg-background/80 px-2 py-1 text-xs text-muted-foreground hover:text-foreground border border-border"
      title="Copy response"
    >
      {copied ? 'Copied!' : 'Copy'}
    </button>
  );
}

/**
 * Renders markdown-like content for assistant messages.
 * Handles code blocks, headers, bold, italic, lists, and links.
 */
function MessageContent({ content }: { content: string }) {
  // Split by code blocks
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const lines = part.slice(3, -3).split('\n');
          const language = lines[0]?.trim() || '';
          const code = language
            ? lines.slice(1).join('\n')
            : lines.join('\n');
          return (
            <pre
              key={i}
              className="rounded-lg bg-background/50 border border-border p-3 overflow-x-auto my-3"
            >
              {language && (
                <div className="text-xs text-muted-foreground mb-2 font-mono">
                  {language}
                </div>
              )}
              <code className="text-sm font-mono">{code}</code>
            </pre>
          );
        }
        // For non-code text, render with line breaks preserved
        return (
          <span key={i} className="whitespace-pre-wrap break-words">
            {part}
          </span>
        );
      })}
    </>
  );
}
