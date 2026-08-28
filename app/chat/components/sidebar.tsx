'use client';

import { useState, useEffect, useCallback } from 'react';
import { secureFetch } from '@/lib/client-utils';

type Conversation = {
  id: string;
  title: string | null;
  updated_at: string;
};

type SidebarProps = {
  currentConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  isOpen: boolean;
  onClose: () => void;
  refreshTrigger: number;
};

export default function Sidebar({
  currentConversationId,
  onSelectConversation,
  onNewChat,
  isOpen,
  onClose,
  refreshTrigger,
}: SidebarProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/conversations');
      if (res.ok) {
        const data = await res.json();
        setConversations(data.conversations || []);
      }
    } catch (err) {
      console.error('Failed to load conversations:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  // Refresh when refreshTrigger changes (new conversation created)
  useEffect(() => {
    if (refreshTrigger > 0) {
      fetchConversations();
    }
  }, [refreshTrigger, fetchConversations]);

  // Refresh when a conversation might have been created (poll every 10s when open)
  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(fetchConversations, 10000);
    return () => clearInterval(interval);
  }, [isOpen, fetchConversations]);

  // Close menu when clicking elsewhere or pressing Escape
  useEffect(() => {
    if (!menuOpen) return;
    function handleClick() { setMenuOpen(null); }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(null);
    }
    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('click', handleClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  async function handleDelete(id: string) {
    if (!confirm('Delete this conversation?')) return;
    setMenuOpen(null);

    try {
      const res = await secureFetch('/api/conversations', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });

      if (res.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (id === currentConversationId) {
          onNewChat();
        }
      }
    } catch (err) {
      console.error('Failed to delete conversation:', err);
    }
  }

  function startRename(id: string, currentTitle: string) {
    setMenuOpen(null);
    setRenaming(id);
    setRenameValue(currentTitle || '');
  }

  async function submitRename(id: string) {
    const newTitle = renameValue.trim();
    if (!newTitle) {
      setRenaming(null);
      return;
    }

    try {
      const res = await secureFetch('/api/conversations', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, title: newTitle }),
      });

      if (res.ok) {
        setConversations((prev) =>
          prev.map((c) => (c.id === id ? { ...c, title: newTitle } : c))
        );
      }
    } catch (err) {
      console.error('Failed to rename:', err);
    } finally {
      setRenaming(null);
    }
  }

  function formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:relative top-0 left-0 z-50 md:z-auto h-full w-72 bg-card border-r border-border flex flex-col transition-transform duration-200 ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0 md:hidden'
        }`}
      >
        {/* Sidebar header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-sm font-semibold text-foreground">Conversations</h2>
          <button
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="New chat"
            aria-label="New chat"
          >
            <svg className="w-5 h-5" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
          </button>
        </div>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto p-2">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-xs text-muted-foreground">Loading...</div>
            </div>
          ) : conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center px-4">
              <p className="text-xs text-muted-foreground">
                No conversations yet. Start chatting!
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {conversations.map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => {
                    if (renaming !== conv.id) {
                      onSelectConversation(conv.id);
                      onClose();
                    }
                  }}
                  className={`group relative flex items-center justify-between rounded-lg px-3 py-2.5 cursor-pointer transition-colors ${
                    conv.id === currentConversationId
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    {renaming === conv.id ? (
                      <input
                        autoFocus
                        aria-label="Rename conversation"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onBlur={() => submitRename(conv.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') submitRename(conv.id);
                          if (e.key === 'Escape') setRenaming(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full text-sm bg-background border border-border rounded px-1.5 py-0.5 focus:outline-none focus:ring-1 focus:ring-primary/50"
                      />
                    ) : (
                      <>
                        <p className="text-sm truncate">
                          {conv.title || 'New Chat'}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {formatDate(conv.updated_at)}
                        </p>
                      </>
                    )}
                  </div>

                  {/* 3-dot menu button */}
                  {renaming !== conv.id && (
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuOpen(menuOpen === conv.id ? null : conv.id);
                        }}
                        className="flex md:hidden md:group-hover:flex ml-2 p-1 rounded text-muted-foreground hover:text-foreground transition-colors items-center"
                        title="Options"
                        aria-label="Conversation options"
                        aria-haspopup="menu"
                        aria-expanded={menuOpen === conv.id}
                      >
                        <svg className="w-4 h-4" aria-hidden="true" focusable="false" fill="currentColor" viewBox="0 0 24 24">
                          <circle cx="12" cy="5" r="1.5" />
                          <circle cx="12" cy="12" r="1.5" />
                          <circle cx="12" cy="19" r="1.5" />
                        </svg>
                      </button>

                      {/* Dropdown menu */}
                      {menuOpen === conv.id && (
                        <div className="absolute right-0 top-full mt-1 w-32 rounded-lg border border-border bg-card shadow-lg z-50">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              startRename(conv.id, conv.title || '');
                            }}
                            className="w-full px-3 py-2 text-left text-xs text-muted-foreground hover:bg-muted hover:text-foreground rounded-t-lg transition-colors"
                          >
                            Rename
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDelete(conv.id);
                            }}
                            className="w-full px-3 py-2 text-left text-xs text-red-400 hover:bg-muted rounded-b-lg transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
