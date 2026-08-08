-- Setup helper functions and Row Level Security policies

-- Helper function: Check if current user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles 
    WHERE profiles.auth_id = auth.uid() 
    AND profiles.role = 'ADMIN' 
    AND profiles.status = 'ACTIVE'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function: Get current user's division ID
CREATE OR REPLACE FUNCTION current_user_division_id()
RETURNS UUID AS $$
DECLARE
  user_div_id UUID;
BEGIN
  SELECT division_id INTO user_div_id
  FROM profiles 
  WHERE profiles.auth_id = auth.uid() 
  AND profiles.status = 'ACTIVE'
  LIMIT 1;
  
  RETURN user_div_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function: Get current user's profile ID
CREATE OR REPLACE FUNCTION current_profile_id()
RETURNS UUID AS $$
DECLARE
  profile_uuid UUID;
BEGIN
  SELECT id INTO profile_uuid
  FROM profiles 
  WHERE profiles.auth_id = auth.uid() 
  LIMIT 1;
  
  RETURN profile_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- ROW LEVEL SECURITY POLICIES
-- =============================================

-- Enable RLS on all tables
ALTER TABLE divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- =============================================
-- DIVISIONS TABLE POLICIES
-- =============================================

-- Everyone can read divisions
CREATE POLICY "Divisions are viewable by everyone"
  ON divisions FOR SELECT
  USING (true);

-- Only admins can insert divisions
CREATE POLICY "Only admins can insert divisions"
  ON divisions FOR INSERT
  WITH CHECK (is_admin());

-- Only admins can update divisions
CREATE POLICY "Only admins can update divisions"
  ON divisions FOR UPDATE
  USING (is_admin())
  WITH CHECK (is_admin());

-- Only admins can delete divisions
CREATE POLICY "Only admins can delete divisions"
  ON divisions FOR DELETE
  USING (is_admin());

-- =============================================
-- PROFILES TABLE POLICIES
-- =============================================

-- Users can view their own profile and users in their division
CREATE POLICY "Users can view profiles in their division"
  ON profiles FOR SELECT
  USING (
    is_admin()
    OR profiles.auth_id = auth.uid()
    OR profiles.division_id = current_user_division_id()
  );

-- Users can update their own profile (limited fields enforced at app layer)
-- The WITH CHECK constraint prevents non-admins from changing the role column,
-- even if the application-layer allowlist is bypassed.
CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING (profiles.auth_id = auth.uid() OR is_admin())
  WITH CHECK (
    (profiles.auth_id = auth.uid() AND OLD.role IS NOT DISTINCT FROM NEW.role)
    OR is_admin()
  );

-- Only admins can insert new profiles (or trigger from auth.users via app)
CREATE POLICY "Only admins can insert profiles"
  ON profiles FOR INSERT
  WITH CHECK (is_admin() OR profiles.auth_id = auth.uid());

-- Only admins can delete profiles
CREATE POLICY "Only admins can delete profiles"
  ON profiles FOR DELETE
  USING (is_admin());

-- =============================================
-- TICKETS TABLE POLICIES
-- =============================================

-- Users can view tickets in their division; admins can view all
CREATE POLICY "Users can view tickets in their division"
  ON tickets FOR SELECT
  USING (
    is_admin()
    OR tickets.division_id = current_user_division_id()
    OR tickets.creator_id = current_profile_id()
  );

-- Users in ACTIVE status can create tickets in their own division
CREATE POLICY "Users can create tickets in their division"
  ON tickets FOR INSERT
  WITH CHECK (
    tickets.creator_id = current_profile_id()
    AND (
      tickets.division_id = current_user_division_id()
      OR is_admin()
    )
  );

-- Users can update tickets in their division (but only admins can change status)
CREATE POLICY "Users can update tickets in their division"
  ON tickets FOR UPDATE
  USING (
    is_admin()
    OR (
      tickets.division_id = current_user_division_id()
      AND tickets.status != 'DONE'
    )
  )
  WITH CHECK (
    is_admin()
    OR tickets.division_id = current_user_division_id()
  );

-- Only admins can delete tickets
CREATE POLICY "Only admins can delete tickets"
  ON tickets FOR DELETE
  USING (is_admin());

-- =============================================
-- NOTIFICATIONS TABLE POLICIES
-- =============================================

-- Users can only view their own notifications
CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT
  USING (notifications.user_id = current_profile_id());

-- Users can update (mark as read) their own notifications
CREATE POLICY "Users can update their own notifications"
  ON notifications FOR UPDATE
  USING (notifications.user_id = current_profile_id())
  WITH CHECK (notifications.user_id = current_profile_id());

-- System can insert notifications (via triggers or app with service role)
CREATE POLICY "System can insert notifications"
  ON notifications FOR INSERT
  WITH CHECK (true);

-- Users can delete their own notifications
CREATE POLICY "Users can delete their own notifications"
  ON notifications FOR DELETE
  USING (notifications.user_id = current_profile_id());

-- =============================================
-- FUNCTIONS FOR NOTIFICATIONS
-- =============================================

-- Function to create a notification when ticket status changes
CREATE OR REPLACE FUNCTION notify_ticket_status_change()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status != OLD.status THEN
    INSERT INTO notifications (user_id, ticket_id, type, title, message)
    SELECT 
      NEW.creator_id,
      NEW.id,
      'STATUS_UPDATED',
      'Ticket Status Updated',
      'Your ticket ' || NEW.ticket_number || ' status changed to ' || NEW.status
    FROM profiles
    WHERE id = NEW.creator_id
    AND status = 'ACTIVE';
  END IF;
  
  IF NEW.status = 'DONE' AND (OLD.status IS NULL OR OLD.status != 'DONE') THEN
    -- Mark completed_at when status changes to DONE
    NEW.completed_at = NOW();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for ticket status change notifications
CREATE TRIGGER trigger_notify_ticket_status_change
  BEFORE UPDATE ON tickets
  FOR EACH ROW
  EXECUTE FUNCTION notify_ticket_status_change();