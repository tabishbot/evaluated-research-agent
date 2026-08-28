-- ============================================
-- Migration: Performance indexes
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New Query)
--
-- Fixes slow sidebar loads, slow conversation switching, and slow vector
-- search by adding the composite / vector indexes the hot queries need.
-- Safe to re-run (all IF NOT EXISTS).
-- ============================================

-- 1. Sidebar conversation list:
--    SELECT ... FROM conversations WHERE user_id = $1 ORDER BY updated_at DESC LIMIT 50
--    Composite index serves both the filter and the ordering (no separate sort).
CREATE INDEX IF NOT EXISTS idx_conversations_user_updated
  ON conversations (user_id, updated_at DESC);

-- 2. Conversation switching (load messages):
--    SELECT ... FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC
--    Composite index serves the per-conversation filter + chronological ordering.
CREATE INDEX IF NOT EXISTS idx_messages_conversation_created
  ON messages (conversation_id, created_at);

-- 3. Knowledge base vector search (match_knowledge_docs uses cosine distance <=>).
--    Without a vector index this is a sequential scan over every doc.
--    ivfflat with cosine ops; lists=100 is a good default for a small/medium KB.
CREATE INDEX IF NOT EXISTS idx_knowledge_docs_embedding
  ON knowledge_docs USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- 4. Episodic memory vector search (search_memories uses cosine distance <=>).
CREATE INDEX IF NOT EXISTS idx_memories_embedding
  ON memories USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- Refresh planner statistics so the new indexes are used immediately.
ANALYZE conversations;
ANALYZE messages;
ANALYZE knowledge_docs;
ANALYZE memories;
