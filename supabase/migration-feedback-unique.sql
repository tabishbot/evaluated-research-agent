-- Add unique constraint for upsert support (one feedback per user per message)
-- Run this in Supabase SQL Editor

ALTER TABLE feedback
  ADD CONSTRAINT feedback_message_user_unique
  UNIQUE (message_id, user_id);

-- Grant service role access (needed for API route inserts)
GRANT ALL ON feedback TO service_role;
