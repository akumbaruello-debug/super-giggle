-- Migration: Fix ticket update audit trigger
-- This migration fixes the broken log_ticket_update_to_audit trigger so that
-- target_user_id contains the ticket creator's profile ID (not the ticket ID),
-- which was violating the audit_logs.target_user_id foreign key to profiles.

CREATE OR REPLACE FUNCTION log_ticket_update_to_audit()
RETURNS TRIGGER AS $$
DECLARE
  v_creator_id UUID;
BEGIN
  SELECT creator_id
  INTO v_creator_id
  FROM tickets
  WHERE id = NEW.ticket_id;

  INSERT INTO audit_logs (
    action,
    actor_id,
    target_user_id,
    metadata
  )
  VALUES (
    'TICKET_UPDATE',
    NEW.admin_id,
    v_creator_id,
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

DROP TRIGGER IF EXISTS trigger_log_ticket_update_to_audit
  ON ticket_updates;

CREATE TRIGGER trigger_log_ticket_update_to_audit
  AFTER INSERT ON ticket_updates
  FOR EACH ROW
  EXECUTE FUNCTION log_ticket_update_to_audit();
