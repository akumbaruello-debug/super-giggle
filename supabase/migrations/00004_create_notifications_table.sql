-- Create notifications table
-- Table for storing user notifications related to tickets

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  ticket_id UUID REFERENCES tickets(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('STATUS_UPDATED', 'COMMENT_ADDED', 'TICKET_COMPLETED', 'INVITATION_SENT', 'TICKET_CREATED', 'TICKET_ASSIGNED', 'USER_INVITED', 'USER_BANNED', 'USER_RESTORED', 'PASSWORD_RESET')),
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Create index on user_id for user's notification queries
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);

-- Create index on ticket_id for ticket-related notifications
CREATE INDEX IF NOT EXISTS idx_notifications_ticket_id ON notifications(ticket_id);

-- Create index on type for type-based queries
CREATE INDEX IF NOT EXISTS idx_notifications_type ON notifications(type);

-- Create index on is_read for unread filter queries
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);

-- Create index on created_at for chronological queries
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);

-- Create composite index for user's notifications sorted by date
CREATE INDEX IF NOT EXISTS idx_notifications_user_created_at 
  ON notifications(user_id, is_read, created_at DESC);