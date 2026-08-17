-- Migration: Add ticket update history and update notifications
-- This migration:
-- 1. Creates ticket_updates table for storing admin progress/update history
-- 2. Adds columns to tickets table for quick access to the latest update
-- 3. Creates triggers to:
--    - Update the latest update fields when a new update is added
--    - Send a notification to the ticket creator
--    - Prevent duplicate notifications within a 5-minute window
-- 4. Updates notifications table CHECK constraint to include TICKET_UPDATE

-- =============================================
-- 1. ticket_updates table
-- =============================================
CREATE TABLE IF NOT EXISTS ticket_updates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID REFERENCES tickets(id) ON DELETE CASCADE NOT NULL,
  admin_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  previous_status TEXT,
  new_status TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by_name TEXT NOT NULL,
  updated_by_email TEXT NOT NULL,

  -- Constraints to ensure data integrity
  CONSTRAINT chk_status_values CHECK (
    (previous_status IS NULL AND new_status IS NULL)
    OR (
      previous_status IN ('OPEN', 'PROCESS', 'DONE', 'REJECTED')
      AND new_status IN ('OPEN', 'PROCESS', 'DONE', 'REJECTED')
    )
  ),
  CONSTRAINT chk_message_not_empty CHECK (TRIM(message) <> '')
);

-- Indexes for ticket_updates
CREATE INDEX IF NOT EXISTS idx_ticket_updates_ticket_id ON ticket_updates(ticket_id);
CREATE INDEX IF NOT EXISTS idx_ticket_updates_admin_id ON ticket_updates(admin_id);
CREATE INDEX IF NOT EXISTS idx_ticket_updates_created_at ON ticket_updates(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ticket_updates_ticket_created_at
  ON ticket_updates(ticket_id, created_at DESC);

-- Enable Row Level Security
ALTER TABLE ticket_updates ENABLE ROW LEVEL SECURITY;

-- =============================================
-- 2. RLS Policies for ticket_updates
-- =============================================

-- Admins can create updates
CREATE POLICY "Admins can create ticket updates"
  ON ticket_updates FOR INSERT
  WITH CHECK (is_admin());

-- Users can view updates for tickets in their division; admins can view all
CREATE POLICY "Users can view ticket updates in their division"
  ON ticket_updates FOR SELECT
  USING (
    is_admin()
    OR EXISTS (
      SELECT 1 FROM tickets
      WHERE tickets.id = ticket_updates.ticket_id
        AND (
          tickets.division_id = current_user_division_id()
          OR tickets.creator_id = current_profile_id()
        )
    )
  );

-- No client can update ticket_updates directly
-- (only SECURITY DEFINER triggers and the service role bypass RLS)
CREATE POLICY "Ticket updates are immutable via API"
  ON ticket_updates FOR UPDATE
  USING (false);

CREATE POLICY "Ticket updates cannot be deleted"
  ON ticket_updates FOR DELETE
  USING (false);

-- =============================================
-- 3. Update tickets table for quick latest-update access
-- =============================================
ALTER TABLE tickets
  ADD COLUMN IF NOT EXISTS last_update_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_update_message TEXT,
  ADD COLUMN IF NOT EXISTS last_update_by TEXT,
  ADD COLUMN IF NOT EXISTS last_update_by_email TEXT;

CREATE INDEX IF NOT EXISTS idx_tickets_last_update_at
  ON tickets(last_update_at DESC NULLS LAST);

-- =============================================
-- 4. Update notifications CHECK constraint to include TICKET_UPDATE
-- =============================================
ALTER TABLE notifications
  DROP CONSTRAINT IF EXISTS notifications_type_check;

ALTER TABLE notifications
  ADD CONSTRAINT notifications_type_check
  CHECK (type IN (
    'STATUS_UPDATED',
    'COMMENT_ADDED',
    'TICKET_COMPLETED',
    'INVITATION_SENT',
    'TICKET_CREATED',
    'TICKET_ASSIGNED',
    'USER_INVITED',
    'USER_BANNED',
    'USER_RESTORED',
    'PASSWORD_RESET',
    'TICKET_UPDATE'
  ));

-- =============================================
-- 5. Trigger: Update last_update_* fields on tickets
-- =============================================
CREATE OR REPLACE FUNCTION update_ticket_last_update_on_update()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE tickets
  SET
    last_update_at = NEW.created_at,
    last_update_message = NEW.message,
    last_update_by = NEW.updated_by_name,
    last_update_by_email = NEW.updated_by_email,
    updated_at = NEW.created_at
  WHERE id = NEW.ticket_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_update_ticket_last_update_on_update ON ticket_updates;

CREATE TRIGGER trigger_update_ticket_last_update_on_update
  AFTER INSERT ON ticket_updates
  FOR EACH ROW
  EXECUTE FUNCTION update_ticket_last_update_on_update();

-- =============================================
-- 6. Trigger: Create notification for ticket creator
--    with 5-minute deduplication window
-- =============================================
CREATE OR REPLACE FUNCTION notify_ticket_update_on_insert()
RETURNS TRIGGER AS $$
DECLARE
  v_creator_id UUID;
  v_existing_count INT;
  v_truncated_message TEXT;
BEGIN
  -- Get ticket creator
  SELECT creator_id INTO v_creator_id
  FROM tickets
  WHERE id = NEW.ticket_id;

  IF v_creator_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Truncate message to 100 chars for notification body
  v_truncated_message := SUBSTRING(NEW.message FROM 1 FOR 100);
  IF LENGTH(NEW.message) > 100 THEN
    v_truncated_message := v_truncated_message || '...';
  END IF;

  -- Check for existing notification within the 5-minute dedup window
  -- Dedup is keyed by (user_id, ticket_id, type) so a fresh update always wins
  SELECT COUNT(*) INTO v_existing_count
  FROM notifications
  WHERE user_id = v_creator_id
    AND ticket_id = NEW.ticket_id
    AND type = 'TICKET_UPDATE'
    AND created_at >= (NEW.created_at - INTERVAL '5 minutes')
    -- If the latest notification's metadata contains an update_message
    -- matching this NEW.message, treat it as a duplicate (retry safety).
    AND (metadata->>'update_message') = NEW.message;

  IF v_existing_count > 0 THEN
    -- Duplicate detected within window; skip notification
    RETURN NEW;
  END IF;

  INSERT INTO notifications (
    user_id,
    ticket_id,
    type,
    title,
    message,
    metadata,
    created_at,
    is_read
  )
  VALUES (
    v_creator_id,
    NEW.ticket_id,
    'TICKET_UPDATE',
    'Ticket Update',
    'Your ticket has been updated: ' || v_truncated_message,
    jsonb_build_object(
      'ticket_id', NEW.ticket_id,
      'ticket_update_id', NEW.id,
      'update_message', NEW.message,
      'new_status', NEW.new_status,
      'previous_status', NEW.previous_status,
      'admin_name', NEW.updated_by_name
    ),
    NEW.created_at,
    FALSE
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_notify_ticket_update ON ticket_updates;

CREATE TRIGGER trigger_notify_ticket_update
  AFTER INSERT ON ticket_updates
  FOR EACH ROW
  EXECUTE FUNCTION notify_ticket_update_on_insert();

-- =============================================
-- 7. Trigger: Audit log entry
-- =============================================
CREATE OR REPLACE FUNCTION log_ticket_update_to_audit()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO audit_logs (action, actor_id, target_user_id, metadata)
  VALUES (
    'TICKET_UPDATE',
    NEW.admin_id,
    NEW.ticket_id,
    jsonb_build_object(
      'ticket_id', NEW.ticket_id,
      'message', NEW.message,
      'previous_status', NEW.previous_status,
      'new_status', NEW.new_status
    )
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_log_ticket_update_to_audit ON ticket_updates;

CREATE TRIGGER trigger_log_ticket_update_to_audit
  AFTER INSERT ON ticket_updates
  FOR EACH ROW
  EXECUTE FUNCTION log_ticket_update_to_audit();

-- =============================================
-- 8. Helper: Get latest ticket update (for queries)
-- =============================================
CREATE OR REPLACE FUNCTION get_latest_ticket_update(p_ticket_id UUID)
RETURNS TABLE (
  id UUID,
  ticket_id UUID,
  admin_id UUID,
  message TEXT,
  previous_status TEXT,
  new_status TEXT,
  created_at TIMESTAMPTZ,
  updated_by_name TEXT,
  updated_by_email TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    tu.id,
    tu.ticket_id,
    tu.admin_id,
    tu.message,
    tu.previous_status,
    tu.new_status,
    tu.created_at,
    tu.updated_by_name,
    tu.updated_by_email
  FROM ticket_updates tu
  WHERE tu.ticket_id = p_ticket_id
  ORDER BY tu.created_at DESC
  LIMIT 1;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
