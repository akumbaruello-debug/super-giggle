-- Update tickets table to add category and priority fields
-- Update status enum to include all ticket management statuses

ALTER TABLE tickets
ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'GENERAL',
ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'MEDIUM';

ALTER TABLE tickets
DROP CONSTRAINT IF EXISTS tickets_status_check,
ADD CONSTRAINT tickets_status_check CHECK (status IN ('OPEN', 'PROCESS', 'DONE', 'REJECTED'));

UPDATE tickets SET status = 'OPEN' WHERE status = 'PENDING';
UPDATE tickets SET status = 'PROCESS' WHERE status = 'ON_PROGRESS';

ALTER TABLE tickets
ADD COLUMN IF NOT EXISTS admin_notes TEXT;

CREATE INDEX IF NOT EXISTS idx_tickets_category ON tickets(category);
CREATE INDEX IF NOT EXISTS idx_tickets_priority ON tickets(priority);
