-- ============================================
-- Migration: Add prospective memory (reminders)
-- Run this in Supabase SQL Editor
-- ============================================

-- Add 'reminder' to the type check constraint
ALTER TABLE memories DROP CONSTRAINT IF EXISTS memories_type_check;
ALTER TABLE memories
  ADD CONSTRAINT memories_type_check
  CHECK (type IN ('explicit', 'episode', 'implicit', 'reminder'));

-- Add due_at column for future-dated reminders
ALTER TABLE memories
  ADD COLUMN IF NOT EXISTS due_at TIMESTAMPTZ;

-- Index for efficiently querying due reminders
CREATE INDEX IF NOT EXISTS idx_memories_reminders_due
  ON memories(user_id, due_at)
  WHERE type = 'reminder';
