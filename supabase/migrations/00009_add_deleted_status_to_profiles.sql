-- Allow DELETED status in profiles table CHECK constraint
-- Required for user soft-delete functionality

ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS profiles_status_check,
ADD CONSTRAINT profiles_status_check CHECK (status IN ('ACTIVE', 'BANNED', 'PENDING_INVITATION', 'DELETED'));
