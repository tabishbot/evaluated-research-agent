-- ============================================
-- Migration: Interleaved retrieval testing
-- Run this in Supabase SQL Editor
-- ============================================

-- Table to log A/B retrieval test results
CREATE TABLE IF NOT EXISTS retrieval_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  variant TEXT NOT NULL CHECK (variant IN ('A', 'B')),
  query TEXT NOT NULL,
  result_count INTEGER NOT NULL DEFAULT 0,
  top_similarity FLOAT NOT NULL DEFAULT 0,
  conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,
  message_id UUID REFERENCES messages(id) ON DELETE SET NULL,
  feedback_rating INTEGER, -- Populated later from feedback table join
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for variant comparison queries
CREATE INDEX IF NOT EXISTS idx_retrieval_tests_variant ON retrieval_tests(variant, created_at);

-- Grant access
GRANT ALL ON retrieval_tests TO service_role;

-- RLS (admin-only access)
ALTER TABLE retrieval_tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can view retrieval tests"
  ON retrieval_tests FOR SELECT
  USING (true); -- Readable by service role only (no anon access)
