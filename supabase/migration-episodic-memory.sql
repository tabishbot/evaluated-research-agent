-- ============================================
-- Migration: Add episodic memory support
-- Run this in Supabase SQL Editor
-- ============================================

-- Add type column to memories (default 'explicit' for existing memories)
ALTER TABLE memories
  ADD COLUMN IF NOT EXISTS type TEXT NOT NULL DEFAULT 'explicit'
    CHECK (type IN ('explicit', 'episode', 'implicit'));

-- Add embedding column for semantic retrieval of episodes
ALTER TABLE memories
  ADD COLUMN IF NOT EXISTS embedding VECTOR(768);

-- Add conversation_id to link episodes to their source conversation
ALTER TABLE memories
  ADD COLUMN IF NOT EXISTS conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL;

-- Index for filtering by type
CREATE INDEX IF NOT EXISTS idx_memories_type ON memories(user_id, type);

-- Function to search memories by embedding similarity
CREATE OR REPLACE FUNCTION search_memories(
  query_embedding VECTOR(768),
  match_user_id UUID,
  match_type TEXT DEFAULT NULL,
  match_limit INTEGER DEFAULT 5,
  match_threshold FLOAT DEFAULT 0.7
)
RETURNS TABLE (
  id UUID,
  content TEXT,
  type TEXT,
  similarity FLOAT,
  created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    m.id,
    m.content,
    m.type,
    1 - (m.embedding <=> query_embedding) AS similarity,
    m.created_at
  FROM memories m
  WHERE m.user_id = match_user_id
    AND m.embedding IS NOT NULL
    AND (match_type IS NULL OR m.type = match_type)
    AND 1 - (m.embedding <=> query_embedding) > match_threshold
  ORDER BY m.embedding <=> query_embedding
  LIMIT match_limit;
END;
$$ LANGUAGE plpgsql;

-- Grant access to service role
GRANT EXECUTE ON FUNCTION search_memories TO service_role;
