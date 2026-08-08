-- Enforce role immutability at the database layer for non-admins.
--
-- A normal authenticated USER must not be able to change profiles.role
-- even by issuing a direct UPDATE against the database (e.g. from a
-- browser, REST client, or compromised token). PostgreSQL RLS
-- policies do not reliably express column-level immutability (the
-- OLD/NEW row variables that the previous WITH CHECK clause relied
-- on are not consistently visible across Postgres versions and
-- Supabase currently strips them, so role changes were unblocked).
--
-- The authoritative enforcement is therefore a BEFORE UPDATE trigger
-- that inspects OLD.role vs NEW.role and raises an exception when a
-- non-admin attempts to alter the role column.

CREATE OR REPLACE FUNCTION guard_profile_role_change()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF NOT is_admin() THEN
      RAISE EXCEPTION 'role column can only be changed by an administrator'
        USING ERRCODE = '55006';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_guard_profile_role_change ON profiles;
CREATE TRIGGER trigger_guard_profile_role_change
  BEFORE UPDATE OF role ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION guard_profile_role_change();
