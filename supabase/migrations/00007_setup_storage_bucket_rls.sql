-- Storage bucket RLS policies for attachments bucket
-- Note: Storage RLS requires enabling RLS on the bucket itself via SQL

-- Create helper function to check file ownership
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
  -- and check if the ticket belongs to this user or their division
  IF file_path LIKE 'tickets/%' THEN
    owner_profile_id := (
      SELECT tickets.creator_id
      FROM tickets
      WHERE tickets.id::TEXT = split_part(file_path, '/', 2)
      LIMIT 1
    );
    
    RETURN (
      owner_profile_id = user_profile_id
      OR EXISTS (
        SELECT 1 FROM tickets
        WHERE tickets.id::TEXT = split_part(file_path, '/', 2)
        AND tickets.division_id = current_user_division_id()
      )
      OR is_admin()
    );
  END IF;

  RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Storage RLS policies (applied to storage.objects table)
-- Note: These policies are applied when storage RLS is enabled on the bucket

-- Allow authenticated users to upload files
CREATE POLICY "Authenticated users can upload files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'attachments'
    AND auth.uid() IS NOT NULL
  );

-- Allow users to read their own files and files from tickets in their division
CREATE POLICY "Users can read their files and division tickets"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'attachments'
    AND (
      check_file_owner(name)
      OR auth.uid() = storage.objects.owner
    )
  );

-- Allow users to update their own files
CREATE POLICY "Users can update their own files"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'attachments'
    AND check_file_owner(name)
  )
  WITH CHECK (
    bucket_id = 'attachments'
    AND check_file_owner(name)
  );

-- Allow users to delete their own files
CREATE POLICY "Users can delete their own files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'attachments'
    AND check_file_owner(name)
  );
