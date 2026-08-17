## -- Phase 4: Cleanup E2E / development test data from production database.

-- PRESERVED:
--   - [akumbaruello@gmail.com](mailto:akumbaruello@gmail.com) (bda1c731-3856-4a26-9d22-aac34165bfe6)
--     including its auth.users row, profile, notification, and audit_logs entries.
-----------------------------------------------------------------------------------

-- DELETED:
--   - [tempoadmin@gmail.com](mailto:tempoadmin@gmail.com)
--   - [admin@example.com](mailto:admin@example.com)
--   - [user@example.com](mailto:user@example.com)
--   - all generated E2E/test users (%@test.com, %@daamul.com, %@mihba.space, %@ufiwi.space,
--     restoreuser-, deleteuser-, newuser-, duplicate-, diaguser-, diagdup-,
--     banneduser-, unbanneduser-, activateduser-, deactivateduser-,
--     resetpassworduser-, roleassignuser-, divisionassignuser-,
--     updateuser-, viewuser-, inviteuser-)
--   - all test/development divisions
--   - all tickets/notifications/audit_logs tied to the above
-------------------------------------------------------------

-- FK behavior (verified directly from pg_constraint on the remote database):
--   profiles.auth_id_fkey            ON DELETE CASCADE
--   tickets.creator_id_fkey          ON DELETE CASCADE
--   tickets.division_id_fkey         ON DELETE CASCADE
--   notifications.user_id_fkey       ON DELETE CASCADE
--   profiles.division_id_fkey        ON DELETE SET NULL
--   notifications.ticket_id_fkey     ON DELETE SET NULL
--   audit_logs.actor_id_fkey         ON DELETE SET NULL
--   audit_logs.target_user_id_fkey   ON DELETE SET NULL
--------------------------------------------------------

-- CLEANUP ORDER:
--   audit_logs -> notifications -> tickets -> profiles -> divisions -> auth.users
----------------------------------------------------------------------------------

-- This preserves akumbaruello's audit_logs/notifications even if they mention
-- test divisions/users, because the user asked to keep that account's history.

BEGIN;

-- Verification: preserve exactly 1 production profile
WITH preserved AS (
SELECT id, email FROM profiles
WHERE email = '[akumbaruello@gmail.com](mailto:akumbaruello@gmail.com)'
)
SELECT (SELECT COUNT(*) FROM preserved) AS preserved_profiles;

-- Step 1: delete audit_logs tied to test profiles or test data.
-- Intentionally preserves audit_logs where actor_id/target_user_id = akumbaruello.
WITH test_profile_fingerprints AS (
SELECT id FROM profiles
WHERE email != '[akumbaruello@gmail.com](mailto:akumbaruello@gmail.com)'
AND (
email LIKE '%@test.com'
OR email LIKE '%@daamul.com'
OR email LIKE '%@mihba.space'
OR email LIKE '%@ufiwi.space'
OR email ~ '^(restoreuser|deleteuser|newuser|duplicate|diaguser|diagdup|banneduser|unbanneduser|activateduser|deactivateduser|resetpassworduser|roleassignuser|divisionassignuser|updateuser|viewuser|inviteuser)-'
)
),
test_division_fingerprints AS (
SELECT id FROM divisions
WHERE name LIKE 'Attacker Div %'
OR name LIKE 'Victim Division %'
OR name LIKE 'Target Division %'
OR name LIKE 'Owner Division %'
OR name LIKE 'Owner Only Division %'
OR name LIKE 'Owner Admin Division %'
OR name LIKE 'Owner Arb Division %'
OR name LIKE 'Attacker Division %'
OR name LIKE 'Attacker Arb Division %'
OR name LIKE 'Anon Division %'
OR name LIKE 'Empty Division %'
OR name LIKE 'Public Probe Division %'
OR name LIKE 'PolicyTest %'
OR name LIKE 'Dedicated Division %'
OR name = 'test division'
)
DELETE FROM audit_logs
WHERE actor_id IN (SELECT id FROM test_profile_fingerprints)
OR target_user_id IN (SELECT id FROM test_profile_fingerprints)
OR (
actor_id IS NULL
AND target_user_id IS NULL
AND metadata::text ILIKE ANY (ARRAY[
'%Attacker%',
'%Victim%',
'%Target%',
'%Owner%',
'%Anon%',
'%Empty%',
'%Public Probe%',
'%PolicyTest%',
'%Dedicated%',
'%test division%',
'%tempoadmin%',
'%[admin@example.com](mailto:admin@example.com)%',
'%[user@example.com](mailto:user@example.com)%'
])
);

-- Step 2: delete notifications tied to test profiles or test tickets.
-- Preserves akumbaruello's USER_INVITED notification.
WITH test_profile_fingerprints AS (
SELECT id FROM profiles
WHERE email != '[akumbaruello@gmail.com](mailto:akumbaruello@gmail.com)'
AND (
email LIKE '%@test.com'
OR email LIKE '%@daamul.com'
OR email LIKE '%@mihba.space'
OR email LIKE '%@ufiwi.space'
OR email ~ '^(restoreuser|deleteuser|newuser|duplicate|diaguser|diagdup|banneduser|unbanneduser|activateduser|deactivateduser|resetpassworduser|roleassignuser|divisionassignuser|updateuser|viewuser|inviteuser)-'
)
),
test_ticket_fingerprints AS (
SELECT t.id
FROM tickets t
WHERE t.creator_id IN (SELECT id FROM test_profile_fingerprints)
OR t.division_id IN (
SELECT id FROM divisions
WHERE name LIKE 'Attacker Div %'
OR name LIKE 'Victim Division %'
OR name LIKE 'Target Division %'
OR name LIKE 'Owner Division %'
OR name LIKE 'Owner Only Division %'
OR name LIKE 'Owner Admin Division %'
OR name LIKE 'Owner Arb Division %'
OR name LIKE 'Attacker Division %'
OR name LIKE 'Attacker Arb Division %'
OR name LIKE 'Anon Division %'
OR name LIKE 'Empty Division %'
OR name LIKE 'Public Probe Division %'
OR name LIKE 'PolicyTest %'
OR name LIKE 'Dedicated Division %'
OR name = 'test division'
)
)
DELETE FROM notifications
WHERE user_id IN (SELECT id FROM test_profile_fingerprints)
OR ticket_id IN (SELECT id FROM test_ticket_fingerprints);

-- Step 3: delete tickets whose creator or division is test.
WITH test_profile_fingerprints AS (
SELECT id FROM profiles
WHERE email != '[akumbaruello@gmail.com](mailto:akumbaruello@gmail.com)'
AND (
email LIKE '%@test.com'
OR email LIKE '%@daamul.com'
OR email LIKE '%@mihba.space'
OR email LIKE '%@ufiwi.space'
OR email ~ '^(restoreuser|deleteuser|newuser|duplicate|diaguser|diagdup|banneduser|unbanneduser|activateduser|deactivateduser|resetpassworduser|roleassignuser|divisionassignuser|updateuser|viewuser|inviteuser)-'
)
)
DELETE FROM tickets
WHERE creator_id IN (SELECT id FROM test_profile_fingerprints)
OR division_id IN (
SELECT id FROM divisions
WHERE name LIKE 'Attacker Div %'
OR name LIKE 'Victim Division %'
OR name LIKE 'Target Division %'
OR name LIKE 'Owner Division %'
OR name LIKE 'Owner Only Division %'
OR name LIKE 'Owner Admin Division %'
OR name LIKE 'Owner Arb Division %'
OR name LIKE 'Attacker Division %'
OR name LIKE 'Attacker Arb Division %'
OR name LIKE 'Anon Division %'
OR name LIKE 'Empty Division %'
OR name LIKE 'Public Probe Division %'
OR name LIKE 'PolicyTest %'
OR name LIKE 'Dedicated Division %'
OR name = 'test division'
);

-- Step 4: delete test profiles.
-- The profiles.auth_id_fkey cascade direction is auth.users -> profiles,
-- so deleting profiles does NOT delete auth.users.
-- Matching auth.users rows are explicitly removed in Step 6.
-- tempoadmin, admin@example, user@example, and all test fingerprints removed.
-- [akumbaruello@gmail.com](mailto:akumbaruello@gmail.com) is explicitly preserved.
DELETE FROM profiles
WHERE email != '[akumbaruello@gmail.com](mailto:akumbaruello@gmail.com)'
AND (
email LIKE '%@test.com'
OR email LIKE '%@daamul.com'
OR email LIKE '%@mihba.space'
OR email LIKE '%@ufiwi.space'
OR email ~ '^(restoreuser|deleteuser|newuser|duplicate|diaguser|diagdup|banneduser|unbanneduser|activateduser|deactivateduser|resetpassworduser|roleassignuser|divisionassignuser|updateuser|viewuser|inviteuser)-'
OR email IN ('[tempoadmin@gmail.com](mailto:tempoadmin@gmail.com)','[admin@example.com](mailto:admin@example.com)','[user@example.com](mailto:user@example.com)')
);

-- Step 5: delete test divisions.
-- Any remaining tickets referencing these divisions would be removed by
-- tickets.division_id_fkey ON DELETE CASCADE. All 6 test tickets are
-- explicitly deleted in Step 3 before this step.
-- profiles.division_id_fkey is ON DELETE SET NULL.
DELETE FROM divisions
WHERE name LIKE 'Attacker Div %'
OR name LIKE 'Victim Division %'
OR name LIKE 'Target Division %'
OR name LIKE 'Owner Division %'
OR name LIKE 'Owner Only Division %'
OR name LIKE 'Owner Admin Division %'
OR name LIKE 'Owner Arb Division %'
OR name LIKE 'Attacker Division %'
OR name LIKE 'Attacker Arb Division %'
OR name LIKE 'Anon Division %'
OR name LIKE 'Empty Division %'
OR name LIKE 'Public Probe Division %'
OR name LIKE 'PolicyTest %'
OR name LIKE 'Dedicated Division %'
OR name = 'test division';

-- Step 6: explicitly delete matching auth.users rows.
-- profiles.auth_id_fkey is ON DELETE CASCADE from auth.users -> profiles,
-- but deleting profiles in Step 4 does not delete auth.users.
-- This explicit deletion removes the remaining matching test auth accounts.
DELETE FROM auth.users
WHERE email != '[akumbaruello@gmail.com](mailto:akumbaruello@gmail.com)'
AND (
email LIKE '%@test.com'
OR email LIKE '%@daamul.com'
OR email LIKE '%@mihba.space'
OR email LIKE '%@ufiwi.space'
OR email ~ '^(restoreuser|deleteuser|newuser|duplicate|diaguser|diagdup|banneduser|unbanneduser|activateduser|deactivateduser|resetpassworduser|roleassignuser|divisionassignuser|updateuser|viewuser|inviteuser)-'
OR email IN ('[tempoadmin@gmail.com](mailto:tempoadmin@gmail.com)','[admin@example.com](mailto:admin@example.com)','[user@example.com](mailto:user@example.com)')
);

-- Verification queries:
-- SELECT COUNT(*) AS preserved_profiles FROM profiles WHERE email = '[akumbaruello@gmail.com](mailto:akumbaruello@gmail.com)';
-- SELECT COUNT(*) AS total_profiles FROM profiles;
-- SELECT COUNT(*) AS total_divisions FROM divisions;
-- SELECT COUNT(*) AS total_tickets FROM tickets;
-- SELECT COUNT(*) AS total_notifications FROM notifications;
-- SELECT COUNT(*) AS total_audit_logs FROM audit_logs;
-- SELECT COUNT(*) AS preserved_auth FROM auth.users WHERE email = '[akumbaruello@gmail.com](mailto:akumbaruello@gmail.com)';
-- SELECT COUNT(*) AS total_auth FROM auth.users;
-- SELECT COUNT(*) AS orphan_tickets FROM tickets t WHERE NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id = t.creator_id);
-- SELECT COUNT(*) AS orphan_notifs FROM notifications n WHERE NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id = n.user_id);
-- SELECT COUNT(*) AS orphan_audit_actor FROM audit_logs a WHERE a.actor_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id = a.actor_id);
-- SELECT COUNT(*) AS orphan_audit_target FROM audit_logs a WHERE a.target_user_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id = a.target_user_id);

COMMIT;
