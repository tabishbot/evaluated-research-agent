'use client';

import { useChat } from '@ai-sdk/react';
import { DefaultChatTransport } from 'ai';
import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Sidebar from './components/sidebar';
import { secureFetch, getCsrfToken } from '@/lib/client-utils';

export default function ChatPage() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [sidebarRefresh, setSidebarRefresh] = useState(0);

  // Use a ref for conversationId so the transport always reads the latest value
  const conversationIdRef = useRef<string | null>(null);
  conversationIdRef.current = conversationId;

  // Custom transport that sends conversationId and captures it from response headers
  // Custom transport that sends conversationId and CSRF token, captures response headers
  const transport = useMemo(() => new DefaultChatTransport({
    api: '/api/chat',
    body: () => ({ conversationId: conversationIdRef.current }),
    headers: () => ({ 'x-csrf-token': getCsrfToken() }),
    fetch: async (url, options) => {
      const response = await fetch(url, options);
      // Capture conversation ID from response header
      const newConvId = response.headers.get('X-Conversation-Id');
      if (newConvId && newConvId !== conversationIdRef.current) {
        setConversationId(newConvId);
        // Trigger sidebar refresh when a new conversation is created
        setSidebarRefresh((n) => n + 1);
      }
      return response;
    },
  }), []);

  const { messages, sendMessage, status, error, setMessages, clearError } = useChat({
    transport,
    onFinish: () => {
      // Refresh sidebar after each response completes (updates order + shows new conversations)
      setSidebarRefresh((n) => n + 1);
    },
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);
  const [input, setInput] = useState('');
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isScrolling, setIsScrolling] = useState(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const isLoading = status === 'submitted' || status === 'streaming';

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
    setShowMenu(false);
    // Clear all chat state so messages don't persist across accounts
    setMessages([]);
    setConversationId(null);
    setSidebarRefresh((n) => n + 1);
    window.location.href = '/';
  }

  // Close profile dropdown when clicking outside or pressing Escape.
  useEffect(() => {
    if (!showMenu) return;
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as HTMLElement;
      // If the click is inside the dropdown or the profile button, do nothing
      if (target.closest('[data-profile-menu]')) return;
      setShowMenu(false);
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setShowMenu(false);
        // Return focus to the trigger so keyboard users aren't stranded.
        profileButtonRef.current?.focus();
      }
    }
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showMenu]);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Track scroll position for progress indicator and "scroll to bottom" button
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    function handleScroll() {
      if (!container) return;
      const { scrollTop, scrollHeight, clientHeight } = container;
      const maxScroll = scrollHeight - clientHeight;

      // Show "scroll to bottom" when not near the bottom (>100px away)
      setShowScrollBottom(maxScroll > 100 && scrollTop < maxScroll - 100);

      // Calculate scroll progress (0 to 1)
      setScrollProgress(maxScroll > 0 ? scrollTop / maxScroll : 0);

      // Show scrollbar indicator while scrolling
      setIsScrolling(true);
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = setTimeout(() => setIsScrolling(false), 1500);
    }

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  function scrollToBottom() {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  // Screen-reader announcement for the assistant's reply. Once a reply finishes
  // streaming we announce the full text via a live region so it is read aloud.
  // (Announcing every streamed token would be far too noisy, so we wait for the
  // completed message.) The region below renders this value unconditionally; the
  // effect controls WHEN it changes, which is what triggers the live-region read.
  const [srAnnouncement, setSrAnnouncement] = useState('');
  const announcedMessageIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (status !== 'ready') return;
    const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
    if (!lastAssistant) return;
    if (announcedMessageIdRef.current === lastAssistant.id) return;
    const text = getMessageText(lastAssistant).trim();
    if (!text) return;
    announcedMessageIdRef.current = lastAssistant.id;
    // Clear first, then set on the next tick, so an identical/again response
    // still registers as a content change the screen reader will announce.
    setSrAnnouncement('');
    const t = setTimeout(() => setSrAnnouncement(`Assistant response: ${text}`), 100);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, messages]);

  // Load conversation history when switching conversations
  const loadConversation = useCallback(async (convId: string) => {
    // Immediately clear current messages and show loading
    setMessages([]);
    setConversationId(convId);
    setLoadingConversation(true);

    try {
      const res = await fetch(`/api/conversations/${convId}/messages`);
      if (!res.ok) {
        setLoadingConversation(false);
        return;
      }

      const data = await res.json();
      const msgs = data.messages || [];

      // Convert DB messages to the format useChat expects
      const chatMessages = msgs
        .filter((m: { role: string }) => m.role === 'user' || m.role === 'assistant')
        .map((m: { id: string; role: string; content: string; created_at: string }) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          parts: [{ type: 'text', text: m.content }],
          createdAt: new Date(m.created_at),
        }));

      setMessages(chatMessages);
    } catch (err) {
      console.error('Failed to load conversation:', err);
    } finally {
      setLoadingConversation(false);
    }
  }, [setMessages]);

  // Check auth state + attempt guest message migration on first sign-in
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ? { email: data.user.email || undefined } : null);

      // If user just signed in, try to migrate guest messages from sessionStorage
      if (data.user) {
        const savedMessages = sessionStorage.getItem('guest_messages');
        if (savedMessages) {
          sessionStorage.removeItem('guest_messages');
          try {
            const msgs = JSON.parse(savedMessages);
            if (msgs.length > 0) {
              secureFetch('/api/auth/migrate-guest', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ messages: msgs }),
              })
                .then((res) => res.json())
                .then((result) => {
                  if (result.migrated && result.conversationId) {
                    loadConversation(result.conversationId);
                    setSidebarRefresh((n) => n + 1);
                  }
                })
                .catch(() => {});
            }
          } catch {
            // Invalid JSON — ignore
          }
        }
      }
    });
  }, [loadConversation]);

  // Handle selecting a conversation from the sidebar
  function handleSelectConversation(id: string) {
    if (id === conversationId) return;
    loadConversation(id);
  }

  // Handle starting a new chat
  function handleNewChat() {
    setConversationId(null);
    setMessages([]);
    if (error) clearError();
  }

  // Auto-resize textarea
  function handleTextareaChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setInput(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 200) + 'px';
  }

  // Submit message
  function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    if (!input.trim() || isLoading) return;
    if (error) clearError();
    sendMessage({ text: input.trim() });
    setInput('');
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }
  }

  // Submit on Enter (desktop only). Mobile Enter = newline, Shift+Enter = newline on both.
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      // On mobile (< 768px), Enter inserts a newline (default behavior)
      const isMobile = window.innerWidth < 768;
      if (!isMobile) {
        e.preventDefault();
        handleSubmit();
      }
    }
  }

  // Filter messages: only show user and assistant messages with text content
  const visibleMessages = messages.filter((m) => {
    if (m.role !== 'user' && m.role !== 'assistant') return false;
    const text = getMessageText(m);
    return text.trim().length > 0;
  });

  // Extract text content from message parts and clean up LaTeX
  function getMessageText(message: typeof messages[number]): string {
    let text = '';
    if (message.parts) {
      text = message.parts
        .filter((part): part is { type: 'text'; text: string } => part.type === 'text')
        .map((part) => part.text)
        .join('');
    }
    // Clean up LaTeX formatting that doesn't render in markdown
    text = text
      .replace(/\\\(/g, '')
      .replace(/\\\)/g, '')
      .replace(/\\\[/g, '')
      .replace(/\\\]/g, '')
      .replace(/\\times/g, '×')
      .replace(/\\div/g, '÷')
      .replace(/\\cdot/g, '·')
      .replace(/\\pm/g, '±')
      .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
      .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1/$2)')
      .replace(/\\neq/g, '≠')
      .replace(/\\leq/g, '≤')
      .replace(/\\geq/g, '≥')
      .replace(/\\approx/g, '≈');
    return text;
  }

  return (
    <div className="flex h-dvh overflow-hidden">
      {/* Sidebar */}
      <Sidebar
        currentConversationId={conversationId}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        refreshTrigger={sidebarRefresh}
      />

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header — pinned at top (shrink-0 so it never scrolls away or gets squeezed) */}
        <header
          className="shrink-0 flex items-center justify-between border-b border-border px-4 py-3"
          style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
        >
          <div className="flex items-center gap-3">
            {/* Hamburger menu for mobile + sidebar toggle */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="Toggle sidebar"
              aria-label="Toggle sidebar"
              aria-expanded={sidebarOpen}
            >
              <svg className="w-5 h-5" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <Link href="/" className="text-lg font-semibold text-primary hover:opacity-80 transition-opacity">AI Research Agent</Link>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            {/* New chat button — icon-only on mobile */}
            <button
              onClick={handleNewChat}
              className="text-xs text-muted-foreground hover:text-foreground transition-colors border border-border rounded-lg px-2 py-1.5 sm:px-2.5"
              title="New chat"
              aria-label="New chat"
            >
              <span className="hidden sm:inline">New Chat</span>
              <svg className="w-4 h-4 sm:hidden" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
            {user && (
              <a
                href="/chat/memories"
                className="text-xs text-muted-foreground hover:text-foreground transition-colors border border-border rounded-lg px-2 py-1.5 sm:px-2.5"
                title="My Memories"
                aria-label="My Memories"
              >
                <span className="hidden sm:inline">Memories</span>
                <svg className="w-4 h-4 sm:hidden" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342" />
                </svg>
              </a>
            )}
            {user ? (
              <div className="relative" data-profile-menu>
                <button
                  ref={profileButtonRef}
                  onClick={() => setShowMenu(!showMenu)}
                  className="w-8 h-8 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center text-primary text-xs font-medium hover:bg-primary/30 transition-colors"
                  title={user.email}
                  aria-label="Account menu"
                  aria-haspopup="menu"
                  aria-expanded={showMenu}
                >
                  {user.email?.charAt(0).toUpperCase() || 'U'}
                </button>
                {showMenu && (
                  <div className="absolute right-0 top-full mt-1 w-56 rounded-lg border border-border bg-card shadow-lg z-50">
                    <div className="px-4 py-2 border-b border-border">
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>
                    <button
                      onClick={handleSignOut}
                      className="w-full px-4 py-2 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground rounded-b-lg transition-colors"
                    >
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <a
                href="/login"
                onClick={() => {
                  // Save current guest messages so they can be migrated after sign-in
                  if (visibleMessages.length > 0) {
                    const msgs = visibleMessages.map((m) => ({
                      role: m.role,
                      content: getMessageText(m),
                    }));
                    sessionStorage.setItem('guest_messages', JSON.stringify(msgs));
                  }
                }}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Sign in
              </a>
            )}
          </div>
        </header>

        {/* Screen-reader announcements. In-progress status is announced while
            the response streams; the full response text is announced once it
            completes (announcing every token would be too noisy). */}
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {status === 'submitted'
            ? 'Sending your message.'
            : status === 'streaming'
            ? 'The assistant is responding.'
            : status === 'error'
            ? 'An error occurred generating the response.'
            : ''}
        </div>
        <div aria-live="polite" aria-atomic="true" role="status" className="sr-only">
          {srAnnouncement}
        </div>

        {/* Messages — min-h-0 lets this flex child scroll internally instead of
            growing and pushing the header/input off-screen on mobile */}
        <div id="main-content" role="main" tabIndex={-1} ref={scrollContainerRef} className="relative flex-1 min-h-0 overflow-y-auto px-4 py-6 scrollbar-hide focus:outline-none">
          {/* Scroll progress track — center-right, only visible while scrolling */}
          {isScrolling && (
            <div className="fixed right-4 top-1/2 -translate-y-1/2 h-32 w-1.5 rounded-full bg-border/30 z-30 pointer-events-none">
              <div
                className="w-full rounded-full bg-primary/70 transition-all duration-100"
                style={{
                  height: '12px',
                  position: 'absolute',
                  top: `${scrollProgress * 100}%`,
                  transform: 'translateY(-50%)',
                }}
              />
            </div>
          )}

          {/* Scroll to bottom button — only shows when scrolled up AND actively scrolling */}
          {showScrollBottom && isScrolling && (
            <button
              onClick={scrollToBottom}
              className="fixed bottom-28 right-4 z-30 rounded-full bg-card border border-border shadow-lg p-2 text-muted-foreground hover:text-foreground hover:bg-muted transition-all opacity-80 hover:opacity-100"
              title="Scroll to bottom"
              aria-label="Scroll to bottom"
            >
              <svg className="w-4 h-4" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
              </svg>
            </button>
          )}
          <div className="mx-auto max-w-3xl space-y-6">
            {/* Loading skeleton when switching conversations */}
            {loadingConversation && (
              <div className="space-y-6 animate-pulse">
                <div className="flex justify-end">
                  <div className="h-10 w-48 rounded-2xl bg-muted" />
                </div>
                <div className="flex justify-start">
                  <div className="space-y-2 max-w-[70%]">
                    <div className="h-4 w-64 rounded bg-muted" />
                    <div className="h-4 w-80 rounded bg-muted" />
                    <div className="h-4 w-56 rounded bg-muted" />
                  </div>
                </div>
                <div className="flex justify-end">
                  <div className="h-10 w-36 rounded-2xl bg-muted" />
                </div>
                <div className="flex justify-start">
                  <div className="space-y-2 max-w-[70%]">
                    <div className="h-4 w-72 rounded bg-muted" />
                    <div className="h-4 w-60 rounded bg-muted" />
                    <div className="h-4 w-48 rounded bg-muted" />
                  </div>
                </div>
              </div>
            )}

            {!loadingConversation && visibleMessages.length === 0 && !error && (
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
                      onClick={() => setInput(suggestion)}
                      className="rounded-lg border border-border bg-card p-3 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {visibleMessages.map((message) => {
              const text = getMessageText(message);
              if (!text) return null;

              return (
                <div
                  key={message.id}
                  className={`flex ${
                    message.role === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div className="max-w-[85%] overflow-hidden">
                    <div
                      className={`rounded-2xl px-4 py-3 overflow-x-auto ${
                        message.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-card border border-border'
                      }`}
                    >
                      {message.role === 'assistant' ? (
                        <div className="prose prose-invert prose-sm max-w-none [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {text}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <p className="text-sm whitespace-pre-wrap">{text}</p>
                      )}
                    </div>
                    {message.role === 'assistant' && (
                      <MessageActions text={text} messageId={message.id} />
                    )}
                    {message.role === 'user' && (
                      <UserCopyButton text={text} />
                    )}
                  </div>
                </div>
              );
            })}

            {/* Inline error message */}
            {error && (
              <div className="flex justify-start">
                <div className="max-w-[85%] rounded-2xl px-4 py-3 bg-red-500/10 border border-red-500/30">
                  <p className="text-sm text-red-400">
                    {error.message || 'Sorry, something went wrong. Please try again.'}
                  </p>
                </div>
              </div>
            )}

            {/* Loading indicator */}
            {isLoading && (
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

        {/* Input — pinned at bottom (shrink-0), with safe-area padding for the home indicator */}
        <div
          className="shrink-0 border-t border-border px-4 py-4"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        >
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
              aria-label="Message the research agent"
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
    </div>
  );
}

/**
 * Simple copy button for user messages — copies plain text.
 */
function UserCopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mt-1 mr-1 flex justify-end">
      <button
        onClick={handleCopy}
        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        title="Copy message"
      >
        {copied ? '✓ Copied' : 'Copy'}
      </button>
    </div>
  );
}

/**
 * Action buttons below each assistant message — Copy (rich) + PDF + Thumbs up/down feedback.
 */
function MessageActions({ text, messageId }: { text: string; messageId: string }) {
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);

  async function markdownToHtml(md: string): Promise<string> {
    const { marked } = await import('marked');
    const DOMPurify = (await import('dompurify')).default;
    // marked doesn't sanitize; strip any raw HTML/script the model may have
    // emitted before it reaches a document.write / clipboard sink.
    const html = DOMPurify.sanitize(await marked(md, { gfm: true, breaks: true }));
    return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; line-height: 1.7; color: #1a1a1a; max-width: 800px; margin: 0 auto; padding: 40px 20px; }
  table { border-collapse: collapse; width: 100%; margin: 12px 0; }
  th, td { border: 1px solid #d1d5db; padding: 8px 12px; text-align: left; }
  th { background: #f3f4f6; font-weight: 600; }
  code { background: #f3f4f6; padding: 2px 6px; border-radius: 4px; font-size: 13px; font-family: 'SF Mono', Menlo, monospace; }
  pre { background: #f3f4f6; padding: 12px; border-radius: 8px; overflow-x: auto; border: 1px solid #e5e7eb; }
  pre code { background: none; padding: 0; }
  blockquote { border-left: 3px solid #6b7280; margin: 12px 0; padding-left: 12px; color: #4b5563; }
  h1 { font-size: 1.5em; margin: 16px 0 8px; }
  h2 { font-size: 1.3em; margin: 14px 0 6px; }
  h3 { font-size: 1.1em; margin: 12px 0 4px; }
  ul, ol { margin: 8px 0; padding-left: 24px; }
  li { margin: 4px 0; }
  a { color: #2563eb; }
  hr { border: none; border-top: 1px solid #e5e7eb; margin: 16px 0; }
  p { margin: 8px 0; }
  @media print { body { padding: 0; } }
</style></head><body>${html}</body></html>`;
  }

  async function handleCopy() {
    try {
      const { marked } = await import('marked');
      const DOMPurify = (await import('dompurify')).default;
      // Sanitize the rendered markdown before it goes onto the clipboard as
      // text/html — marked passes raw HTML through untouched otherwise.
      const html = DOMPurify.sanitize(await marked(text, { gfm: true, breaks: true }));
      const styledHtml = html
        .replace(/<table>/g, '<table style="border-collapse: collapse; width: 100%; margin: 12px 0;">')
        .replace(/<th>/g, '<th style="border: 1px solid #000; padding: 8px 12px; text-align: left; background: #f3f4f6; font-weight: 600;">')
        .replace(/<th /g, '<th style="border: 1px solid #000; padding: 8px 12px; text-align: left; background: #f3f4f6; font-weight: 600;" ')
        .replace(/<td>/g, '<td style="border: 1px solid #000; padding: 8px 12px; text-align: left;">')
        .replace(/<td /g, '<td style="border: 1px solid #000; padding: 8px 12px; text-align: left;" ')
        .replace(/<code>/g, '<code style="background: #f3f4f6; padding: 2px 6px; border-radius: 4px; font-size: 13px; font-family: monospace;">')
        .replace(/<pre>/g, '<pre style="background: #f3f4f6; padding: 12px; border-radius: 8px; border: 1px solid #e5e7eb; overflow-x: auto;">');
      const wrapper = `<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; line-height: 1.7; color: #1a1a1a;">${styledHtml}</div>`;
      await navigator.clipboard.write([
        new ClipboardItem({
          'text/html': new Blob([wrapper], { type: 'text/html' }),
          'text/plain': new Blob([text], { type: 'text/plain' }),
        }),
      ]);
    } catch {
      await navigator.clipboard.writeText(text);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handlePDF() {
    const html = await markdownToHtml(text);
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.onload = () => printWindow.print();
  }

  async function handleFeedback(type: 'up' | 'down') {
    const newFeedback = feedback === type ? null : type;
    setFeedback(newFeedback);

    if (newFeedback) {
      try {
        await secureFetch('/api/feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messageId,
            rating: type === 'up' ? 5 : 1,
          }),
        });
      } catch {
        // Revert on failure
        setFeedback(feedback);
      }
    }
  }

  return (
    <div className="mt-1 ml-1 flex gap-3 items-center">
      <button
        onClick={handleCopy}
        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        title="Copy (pastes formatted in Docs/Notion)"
      >
        {copied ? '✓ Copied' : 'Copy'}
      </button>
      <button
        onClick={handlePDF}
        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        title="Save as PDF (opens print dialog)"
      >
        PDF
      </button>
      <span className="w-px h-3 bg-border" />
      <button
        onClick={() => handleFeedback('up')}
        className={`transition-colors ${feedback === 'up' ? 'text-green-400' : 'text-muted-foreground hover:text-foreground'}`}
        title="Good response"
        aria-label="Good response"
        aria-pressed={feedback === 'up'}
      >
        <svg className="w-3.5 h-3.5" aria-hidden="true" focusable="false" fill={feedback === 'up' ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3" />
        </svg>
      </button>
      <button
        onClick={() => handleFeedback('down')}
        className={`transition-colors ${feedback === 'down' ? 'text-red-400' : 'text-muted-foreground hover:text-foreground'}`}
        title="Poor response"
        aria-label="Poor response"
        aria-pressed={feedback === 'down'}
      >
        <svg className="w-3.5 h-3.5" aria-hidden="true" focusable="false" fill={feedback === 'down' ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 15v4a3 3 0 003 3l4-9V2H5.72a2 2 0 00-2 1.7l-1.38 9a2 2 0 002 2.3H10z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 2h3a2 2 0 012 2v7a2 2 0 01-2 2h-3" />
        </svg>
      </button>
    </div>
  );
}
