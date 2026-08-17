-- Add optional attachment path to tickets (PNG screenshot evidence).
-- ponytail: nullable + no default. RLS/storage already enforces owner + division
-- access on the storage bucket; the ticket only stores the resulting object path.
ALTER TABLE tickets
  ADD COLUMN IF NOT EXISTS attachment_path TEXT;
