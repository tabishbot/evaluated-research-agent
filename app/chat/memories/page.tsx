'use client';

import { useState, useEffect } from 'react';
import { secureFetch } from '@/lib/client-utils';

type Memory = {
  id: string;
  content: string;
  created_at: string;
};

export default function MemoriesPage() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [newMemory, setNewMemory] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchMemories();
  }, []);

  async function fetchMemories() {
    try {
      const res = await fetch('/api/memories');
      if (res.ok) {
        const data = await res.json();
        setMemories(data.memories || []);
      } else if (res.status === 401) {
        setError('Sign in to manage memories.');
      }
    } catch {
      setError('Failed to load memories.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddMemory(e: React.FormEvent) {
    e.preventDefault();
    if (!newMemory.trim() || saving) return;

    setSaving(true);
    try {
      const res = await secureFetch('/api/memories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newMemory.trim() }),
      });

      if (res.ok) {
        const data = await res.json();
        setMemories((prev) => [data.memory, ...prev]);
        setNewMemory('');
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to save memory.');
      }
    } catch {
      setError('Failed to save memory.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMemory(id: string) {
    try {
      const res = await secureFetch('/api/memories', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });

      if (res.ok) {
        setMemories((prev) => prev.filter((m) => m.id !== id));
      }
    } catch {
      setError('Failed to delete memory.');
    }
  }

  async function handleExportData() {
    if (exporting) return;
    setExporting(true);
    setError(null);
    try {
      const res = await fetch('/api/account/export');
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Failed to export data.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `research-agent-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to export data.');
    } finally {
      setExporting(false);
    }
  }

  function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  return (
    <div className="flex h-screen flex-col">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <a
            href="/chat"
            className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="Back to chat"
            aria-label="Back to chat"
          >
            <svg className="w-5 h-5" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </a>
          <h1 className="text-lg font-semibold text-foreground">My Memories</h1>
        </div>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto max-w-2xl">
          {/* Info */}
          <div className="mb-6 rounded-xl border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">
              Memories help the AI personalize responses for you. Say &quot;remember that I prefer Python&quot; in chat,
              or add memories manually below. The AI will use these across all your conversations.
            </p>
          </div>

          {/* Add new memory form */}
          <form onSubmit={handleAddMemory} className="mb-6">
            <div className="flex gap-2">
              <input
                type="text"
                value={newMemory}
                onChange={(e) => setNewMemory(e.target.value)}
                placeholder="Add a memory (e.g., I prefer concise explanations)"
                maxLength={500}
                className="flex-1 rounded-xl border border-border bg-card px-4 py-2.5 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
              <button
                type="submit"
                disabled={!newMemory.trim() || saving}
                className="rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {saving ? '...' : 'Add'}
              </button>
            </div>
          </form>

          {/* Error */}
          {error && (
            <div className="mb-4 rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          {/* Memory list */}
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <p className="text-sm text-muted-foreground">Loading memories...</p>
            </div>
          ) : memories.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-muted-foreground">No memories yet.</p>
              <p className="text-sm text-muted-foreground mt-1">
                Say &quot;remember...&quot; in chat or add one above.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {memories.map((memory) => (
                <div
                  key={memory.id}
                  className="group flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground">{memory.content}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {formatDate(memory.created_at)}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDeleteMemory(memory.id)}
                    className="ml-3 p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-muted transition-colors opacity-0 group-hover:opacity-100"
                    title="Delete memory"
                    aria-label="Delete memory"
                  >
                    <svg className="w-4 h-4" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Privacy & data */}
          <div className="mt-10 border-t border-border pt-6">
            <h2 className="text-sm font-semibold text-foreground mb-2">Privacy &amp; data</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Download a copy of all your data (conversations, messages, memories, and feedback)
              as a JSON file.
            </p>
            <button
              onClick={handleExportData}
              disabled={exporting}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {exporting ? 'Preparing export...' : 'Export my data'}
            </button>
            <p className="text-xs text-muted-foreground mt-3">
              To request deletion of your account and data, contact{' '}
              <a href="mailto:support@tabishbot.com" className="text-primary underline">
                support@tabishbot.com
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
