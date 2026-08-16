-- Tighten check_file_owner function to creator + admin only
-- Previously allowed same-division non-creators; now matches app-layer authorization (-- api/upload/route.ts)

CREATE OR REPLACE FUNCTION check_file_owner(file_path TEXT)
RETURNS BOOLEAN AS $$
DECLARE
  user_profile_id UUID;
  owner_profile_id UUID;
BEGIN
  -- Get current user's profile ID
  SELECT id INTO user_profile_id
  FROM profiles
  WHERE profiles.auth_id = auth.uid()
  LIMIT 1;

  -- Extract ticket_id from path pattern: "tickets/{ticket_id}/{filename}"
  -- Access granted only to the ticket creator or an admin.
  -- (Does NOT grant access to same-division non-creators — see HIGH-8.)
  IF file_path LIKE 'tickets/%' THEN
    owner_profile_id := (
      SELECT tickets.creator_id
      FROM tickets
      WHERE tickets.id::TEXT = split_part(file_path, '/', 2)
      LIMIT 1
    );

    RETURN (
      owner_profile_id = user_profile_id
      OR is_admin()
    );
  END IF;

  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fix SELECT policy: remove "auth.uid() = owner" bypass that allows same-division
-- non-creators to download directly, bypassing check_file_owner restrictions.
-- Now uses check_file_owner only — creator + admin only.
DROP POLICY IF EXISTS "Users can read their files and division tickets" ON storage.objects;
DROP POLICY IF EXISTS "Users can read their own attachments" ON storage.objects;
CREATE POLICY "Users can read their own attachments"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'attachments'
  AND check_file_owner(name)
);