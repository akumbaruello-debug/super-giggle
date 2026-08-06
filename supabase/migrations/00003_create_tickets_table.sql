-- Create tickets table
-- Table for storing IT tickets with division-based access control

CREATE TABLE IF NOT EXISTS tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number VARCHAR(20) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  creator_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  division_id UUID REFERENCES divisions(id) ON DELETE CASCADE NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ON_PROGRESS', 'DONE')),
  resolution_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  created_by_division_id UUID
);

-- Trigger to automatically populate created_by_division_id from creator's profile
CREATE OR REPLACE FUNCTION set_created_by_division_id()
RETURNS TRIGGER AS $$
BEGIN
  SELECT division_id INTO NEW.created_by_division_id
  FROM profiles
  WHERE id = NEW.creator_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_created_by_division_id
  BEFORE INSERT ON tickets
  FOR EACH ROW
  EXECUTE FUNCTION set_created_by_division_id();

-- Trigger to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_tickets
  BEFORE UPDATE ON tickets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create index on ticket_number for quick lookups
CREATE INDEX IF NOT EXISTS idx_tickets_ticket_number ON tickets(ticket_number);

-- Create index on creator_id for relationship queries
CREATE INDEX IF NOT EXISTS idx_tickets_creator_id ON tickets(creator_id);

-- Create index on division_id for division-based access
CREATE INDEX IF NOT EXISTS idx_tickets_division_id ON tickets(division_id);

-- Create index on status for status-based queries
CREATE INDEX IF NOT EXISTS idx_tickets_status ON tickets(status);

-- Create index on created_at for chronological queries
CREATE INDEX IF NOT EXISTS idx_tickets_created_at ON tickets(created_at);

-- Create index on updated_at for activity tracking
CREATE INDEX IF NOT EXISTS idx_tickets_updated_at ON tickets(updated_at);

-- Create view for tickets with division-based access
CREATE OR REPLACE VIEW tickets_with_division_access AS
SELECT 
  t.id,
  t.ticket_number,
  t.title,
  t.description,
  t.creator_id,
  t.division_id,
  t.status,
  t.resolution_notes,
  t.created_at,
  t.updated_at,
  t.completed_at,
  p.full_name as creator_name,
  p.email as creator_email,
  d.name as division_name
FROM tickets t
JOIN profiles p ON t.creator_id = p.id
JOIN divisions d ON t.division_id = d.id
WHERE t.status != 'DONE'  -- Hide completed tickets from division access unless admin
   OR p.role = 'ADMIN';  -- Admins can see all tickets including completed ones