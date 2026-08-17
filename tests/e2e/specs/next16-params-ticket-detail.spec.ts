import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

// Regression: Next 16 turns route `params` into a Promise. The page
// previously read `params.id` synchronously and got `undefined`, which
// caused PostgREST to return 22P02 ("invalid input syntax for type
// uuid: 'undefined'") and the page rendered the generic "Couldn't
// load ticket" error state instead of the actual ticket.
//
// Verify: log in as the ticket's creator, navigate to the detail
// page, and confirm the ticket title is rendered (not the error
// state).

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || '';
const TICKET_ID = '53d8748a-8cb0-40d8-8059-9f94a0bd26ac';

const adminClient = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

test.describe('Next 16 params Promise fix', () => {
  test('dashboard ticket detail page renders the ticket title', async ({ page, request: _request }) => {
    const { data: ticket } = await adminClient
      .from('tickets')
      .select('id, ticket_number, title, creator_id')
      .eq('id', TICKET_ID)
      .single();
    if (!ticket) test.skip(true, 'seed ticket missing');

    const { data: creator } = await adminClient
      .from('profiles')
      .select('auth_id, email')
      .eq('id', ticket!.creator_id)
      .single();
    if (!creator) test.skip(true, 'seed creator missing');

    const password = 'TempPass1234!';
    await adminClient.auth.admin.updateUserById(creator!.auth_id, { password });

    await page.goto('/login');
    await page.fill('#email', creator!.email);
    await page.fill('#password', password);
    await page.click('button[type="submit"]');
    await page.waitForURL(/\/dashboard/);

    await page.goto(`/dashboard/tickets/${TICKET_ID}`);

    // Success renders the title in an h1; error state renders an h3 "Couldn't load ticket".
    await expect(page.locator('h1', { hasText: ticket!.title })).toBeVisible({ timeout: 20000 });
    await expect(page.locator('text=Couldn\'t load ticket')).toHaveCount(0);
  });
});