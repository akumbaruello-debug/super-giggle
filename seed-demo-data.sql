-- ============================================================
-- Demo seed: divisions + users + tickets
-- Run once in the Supabase SQL Editor (project: ticketing-system)
-- ============================================================

-- 1. Divisions -------------------------------------------------
UPDATE public.divisions
SET name = 'General Support', description = 'General IT support and helpdesk'
WHERE id = '195a822f-9eef-4720-9907-9e287386d9ca';

INSERT INTO public.divisions (id, name, description) VALUES
  ('21a00000-0000-4000-8000-000000000002', 'IT Operations', 'Infrastructure, networking, and systems operations'),
  ('21a00000-0000-4000-8000-000000000003', 'Human Resources', 'HR systems, payroll, and employee services')
ON CONFLICT (id) DO NOTHING;

-- 2. Auth users (so sample accounts can actually log in) -------
-- Password for every sample account: SeedPass123!
INSERT INTO auth.users (
  id, instance_id, aud, role, email,
  encrypted_password, email_confirmed_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at
) VALUES
  ('a1000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'sarah.chen@example.com',  crypt('SeedPass123!', gen_salt('bf')), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('a1000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'marcus.bell@example.com', crypt('SeedPass123!', gen_salt('bf')), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('a1000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'emily.wong@example.com',   crypt('SeedPass123!', gen_salt('bf')), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('a1000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'james.lee@example.com',   crypt('SeedPass123!', gen_salt('bf')), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('a1000000-0000-4000-8000-000000000005', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'maya.gupta@example.com',   crypt('SeedPass123!', gen_salt('bf')), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('a1000000-0000-4000-8000-000000000006', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'adam.miller@example.com',  crypt('SeedPass123!', gen_salt('bf')), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('a1000000-0000-4000-8000-000000000007', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'olivia.martin@example.com', crypt('SeedPass123!', gen_salt('bf')), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('a1000000-0000-4000-8000-000000000008', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'liam.walker@example.com',  crypt('SeedPass123!', gen_salt('bf')), now(), '', '', '', '', '{"provider":"email","providers":["email"]}', '{}', now(), now())
ON CONFLICT (id) DO NOTHING;

-- 3. Profiles ---------------------------------------------------
INSERT INTO public.profiles (id, auth_id, full_name, email, role, status, division_id) VALUES
  ('a1000000-0000-4000-8000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'Sarah Chen',     'sarah.chen@example.com',     'USER',  'ACTIVE', '195a822f-9eef-4720-9907-9e287386d9ca'),
  ('a1000000-0000-4000-8000-000000000002', 'a1000000-0000-4000-8000-000000000002', 'Marcus Bell',    'marcus.bell@example.com',    'USER',  'ACTIVE', '195a822f-9eef-4720-9907-9e287386d9ca'),
  ('a1000000-0000-4000-8000-000000000003', 'a1000000-0000-4000-8000-000000000003', 'Emily Wong',     'emily.wong@example.com',     'USER',  'ACTIVE', '21a00000-0000-4000-8000-000000000002'),
  ('a1000000-0000-4000-8000-000000000004', 'a1000000-0000-4000-8000-000000000004', 'James Lee',      'james.lee@example.com',      'USER',  'ACTIVE', '21a00000-0000-4000-8000-000000000002'),
  ('a1000000-0000-4000-8000-000000000005', 'a1000000-0000-4000-8000-000000000005', 'Maya Gupta',     'maya.gupta@example.com',     'USER',  'ACTIVE', '21a00000-0000-4000-8000-000000000003'),
  ('a1000000-0000-4000-8000-000000000006', 'a1000000-0000-4000-8000-000000000006', 'Adam Miller',    'adam.miller@example.com',    'USER',  'ACTIVE', '195a822f-9eef-4720-9907-9e287386d9ca'),
  ('a1000000-0000-4000-8000-000000000007', 'a1000000-0000-4000-8000-000000000007', 'Olivia Martin',  'olivia.martin@example.com',  'ADMIN', 'ACTIVE', '21a00000-0000-4000-8000-000000000002'),
  ('a1000000-0000-4000-8000-000000000008', 'a1000000-0000-4000-8000-000000000008', 'Liam Walker',    'liam.walker@example.com',    'USER',  'ACTIVE', '21a00000-0000-4000-8000-000000000003');

-- 4. Tickets ----------------------------------------------------
INSERT INTO public.tickets (
  ticket_number, title, description, creator_id, division_id,
  category, priority, status,
  created_at, updated_at, completed_at, resolution_notes
) VALUES
  ('TCK-260817-KX7Q2', 'Laptop screen flickering after OS update',
   'After the latest OS update my display flickers every few seconds when the screen is not at full brightness. Tried reinstalling the graphics driver already.',
   'a1000000-0000-4000-8000-000000000001', '195a822f-9eef-4720-9907-9e287386d9ca',
   'Hardware', 'URGENT', 'OPEN', now() - interval '2 hours', now() - interval '2 hours', NULL, NULL),

  ('TCK-260817-MB3F9', 'Cannot access shared drive on third floor',
   'The team shared drive is unreachable from all third-floor machines. Other floors seem fine.',
   'a1000000-0000-4000-8000-000000000002', '195a822f-9eef-4720-9907-9e287386d9ca',
   'Network', 'HIGH', 'PROCESS', now() - interval '4 hours', now() - interval '1 hour', NULL, NULL),

  ('TCK-260816-8PL2W', 'VPN drops connection every 20 minutes',
   'VPN session drops roughly every 20 minutes while working remotely. Reconnecting works but it interrupts calls.',
   'a1000000-0000-4000-8000-000000000003', '21a00000-0000-4000-8000-000000000002',
   'Network', 'HIGH', 'OPEN', now() - interval '1 day', now() - interval '1 day', NULL, NULL),

  ('TCK-260816-QR5T1', 'New hire onboarding: missing email account',
   'New starter starts Monday but the email account has not been provisioned yet. Need mailbox plus distribution list access.',
   'a1000000-0000-4000-8000-000000000006', '195a822f-9eef-4720-9907-9e287386d9ca',
   'Access', 'MEDIUM', 'PROCESS', now() - interval '1 day 3 hours', now() - interval '3 hours', NULL, NULL),

  ('TCK-260815-ZX9C4', 'Printer in Room 204 offline',
   'The shared printer in Room 204 shows offline in the queue for all users.',
   'a1000000-0000-4000-8000-000000000004', '21a00000-0000-4000-8000-000000000002',
   'Hardware', 'LOW', 'DONE', now() - interval '2 days', now() - interval '2 days', now() - interval '2 days',
   'Restarted print spooler and reseated network cable. Printer back online.'),

  ('TCK-260815-BN7K8', 'Salary slip portal shows 401 error',
   'Opening the salary slip portal returns a 401 error from any browser. Works for a colleague.',
   'a1000000-0000-4000-8000-000000000005', '21a00000-0000-4000-8000-000000000003',
   'Software', 'HIGH', 'OPEN', now() - interval '2 days 5 hours', now() - interval '2 days 5 hours', NULL, NULL),

  ('TCK-260814-JM4R6', 'Request access to payroll reporting tool',
   'Need read access to the payroll reporting module for monthly audit preparation.',
   'a1000000-0000-4000-8000-000000000005', '21a00000-0000-4000-8000-000000000003',
   'Access', 'MEDIUM', 'DONE', now() - interval '3 days', now() - interval '3 days', now() - interval '3 days',
   'Granted read-only access to payroll reporting module.'),

  ('TCK-260814-DF2S3', 'Mouse not detected after docking',
   'External mouse stops being detected after the laptop goes through the docking station. USB keyboard works.',
   'a1000000-0000-4000-8000-000000000008', '21a00000-0000-4000-8000-000000000003',
   'Hardware', 'LOW', 'REJECTED', now() - interval '3 days 6 hours', now() - interval '3 days 6 hours', now() - interval '3 days 6 hours',
   'Replacement mouse provided by local IT stock.'),

  ('TCK-260812-TG6H1', 'Outlook calendar sync failing',
   'Calendar entries created on mobile do not appear in desktop Outlook. Sync error in the status bar.',
   'a1000000-0000-4000-8000-000000000003', '21a00000-0000-4000-8000-000000000002',
   'Software', 'MEDIUM', 'PROCESS', now() - interval '5 days', now() - interval '1 day', NULL, NULL),

  ('TCK-260812-WE8U0', 'Monitor stand broken - replacement request',
   'Height-adjustable monitor stand is cracked and no longer holds position.',
   'a1000000-0000-4000-8000-000000000006', '195a822f-9eef-4720-9907-9e287386d9ca',
   'Hardware', 'LOW', 'DONE', now() - interval '5 days 4 hours', now() - interval '5 days 4 hours', now() - interval '5 days 4 hours',
   'Replacement stand delivered and installed.'),

  ('TCK-260811-HK3N5', 'Phishing email reported - suspicious link',
   'Received an email pretending to be from IT asking to verify credentials via a link. Reported before clicking.',
   'a1000000-0000-4000-8000-000000000002', '195a822f-9eef-4720-9907-9e287386d9ca',
   'Security', 'URGENT', 'DONE', now() - interval '6 days', now() - interval '6 days', now() - interval '6 days',
   'Link blocked domain-wide; sender mailbox quarantined.'),

  ('TCK-260810-PL7D4', 'Password reset for shared kiosk account',
   'Shared kiosk account password needs rotation after the printed password was left visible at the desk.',
   'a1000000-0000-4000-8000-000000000004', '21a00000-0000-4000-8000-000000000002',
   'Access', 'MEDIUM', 'REJECTED', now() - interval '7 days', now() - interval '7 days', now() - interval '7 days',
   'Policy requires kiosk accounts to be reset by division admins; ticket closed with guidance.');

-- 5. Verify -----------------------------------------------------
SELECT t.ticket_number, t.title, t.status, t.priority, p.full_name, p.email
FROM public.tickets t
JOIN public.profiles p ON p.id = t.creator_id
ORDER BY t.created_at DESC;
