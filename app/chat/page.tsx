'use client';

import { useChat } from '@ai-sdk/react';
import { useRef, useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export default function ChatPage() {
  const { messages, sendMessage, status, error, setMessages } = useChat();

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [input, setInput] = useState('');
  const [user, setUser] = useState<{ email?: string } | null>(null);
  const [showMenu, setShowMenu] = useState(false);

  const isLoading = status === 'submitted' || status === 'streaming';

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
    sendMessage({ text: input.trim() });
    setInput('');
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
    }
  }

  // Submit on Enter (Shift+Enter for newline)
  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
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
      .replace(/\\\(/g, '') // remove \(
      .replace(/\\\)/g, '') // remove \)
      .replace(/\\\[/g, '') // remove \[
      .replace(/\\\]/g, '') // remove \]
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
          {visibleMessages.length === 0 && !error && (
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
                <div className="max-w-[85%]">
                  <div
                    id={`msg-${message.id}`}
                    className={`rounded-2xl px-4 py-3 ${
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
                  {/* Action buttons — outside the message, bottom-left, always visible */}
                  {message.role === 'assistant' && (
                    <MessageActions text={text} messageId={message.id} />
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
                  {error.message?.includes('rate')
                    ? "You've hit the rate limit. Please wait a moment before sending another message."
                    : error.message || 'Something went wrong. Please try again.'}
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
 * Action buttons below each assistant message — Copy (markdown) + PDF download.
 */
function MessageActions({ text, messageId }: { text: string; messageId: string }) {
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handlePDF() {
    setGenerating(true);
    try {
      // Dynamically import html2pdf (client-side only)
      const html2pdf = (await import('html2pdf.js')).default;

      // Find the rendered message element and clone it for PDF
      const messageEl = document.getElementById(`msg-${messageId}`);
      if (!messageEl) {
        // Fallback: create a temporary element from markdown
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = text;
        document.body.appendChild(tempDiv);
        await html2pdf()
          .set({
            margin: [10, 10, 10, 10],
            filename: 'response.pdf',
            html2canvas: { scale: 2 },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
          })
          .from(tempDiv)
          .save();
        document.body.removeChild(tempDiv);
        return;
      }

      // Clone the element to avoid modifying the DOM
      const clone = messageEl.cloneNode(true) as HTMLElement;
      // Style for PDF (light theme for readability)
      clone.style.cssText = 'color: #1a1a1a; background: #fff; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 14px; line-height: 1.6; max-width: 800px;';
      // Fix prose colors for print
      clone.querySelectorAll('*').forEach((el) => {
        const htmlEl = el as HTMLElement;
        htmlEl.style.color = '#1a1a1a';
        htmlEl.style.borderColor = '#e5e7eb';
      });
      clone.querySelectorAll('code').forEach((el) => {
        el.style.background = '#f3f4f6';
        el.style.color = '#1a1a1a';
      });
      clone.querySelectorAll('pre').forEach((el) => {
        el.style.background = '#f3f4f6';
        el.style.border = '1px solid #e5e7eb';
      });
      clone.querySelectorAll('th').forEach((el) => {
        el.style.background = '#f9fafb';
        el.style.fontWeight = '600';
      });

      // Temporarily add to DOM for rendering
      clone.style.position = 'absolute';
      clone.style.left = '-9999px';
      document.body.appendChild(clone);

      await html2pdf()
        .set({
          margin: [15, 15, 15, 15],
          filename: 'ai-response.pdf',
          html2canvas: { scale: 2, useCORS: true },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        })
        .from(clone)
        .save();

      document.body.removeChild(clone);
    } catch (err) {
      console.error('PDF generation failed:', err);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="mt-1 ml-1 flex gap-3">
      <button
        onClick={handleCopy}
        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        title="Copy as markdown"
      >
        {copied ? '✓ Copied' : 'Copy'}
      </button>
      <button
        onClick={handlePDF}
        disabled={generating}
        className="text-xs text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
        title="Download as PDF"
      >
        {generating ? 'Generating...' : 'PDF'}
      </button>
    </div>
  );
}
