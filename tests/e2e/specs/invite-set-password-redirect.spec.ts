import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || '';
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000';

const RUN_ID = Date.now().toString();

const makeSecretClient = () =>
  createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

test.describe('Invite set-password redirect', () => {
  const invitedEmail = `invite-e2e-${RUN_ID}@test.com`;

  test.afterAll(async () => {
    const secretClient = makeSecretClient();
    const { data: authUsers } = await secretClient.auth.admin.listUsers();
    const user = authUsers?.users?.find((u) => u.email === invitedEmail);
    if (user) {
      await secretClient.from('profiles').delete().eq('auth_id', user.id);
      await secretClient.auth.admin.deleteUser(user.id);
    }
  });

  test('successful password creation redirects into the application', async ({ page }) => {
    const secretClient = makeSecretClient();

    // 1. Create the invited auth user plus the profile row exactly like
    //    POST /api/users/invite does (PENDING_INVITATION until accepted).
    const { data: linkData, error: linkError } = await secretClient.auth.admin.generateLink({
      type: 'invite',
      email: invitedEmail,
    });
    expect(linkError).toBeNull();
    const actionLink = linkData?.properties?.action_link;
    expect(actionLink).toBeTruthy();

    const { data: profile } = await secretClient
      .from('profiles')
      .select('id')
      .eq('email', invitedEmail)
      .single();
    if (!profile && linkData?.user?.id) {
      const inserted = await secretClient.from('profiles').insert({
        auth_id: linkData.user.id,
        email: invitedEmail,
        role: 'USER',
        status: 'PENDING_INVITATION',
        full_name: 'Invite E2E User',
      });
      expect(inserted.error).toBeNull();
    }

    // 2. Point the verify link at this app's invite callback instead of SITE_URL.
    const verifyUrl = new URL(actionLink as string);
    verifyUrl.searchParams.set('redirect_to', `${BASE_URL}/auth/invite`);

    // 3. Follow it: Supabase verifies the token and lands on /auth/invite,
    //    which establishes the session and routes to set-password.
    await page.goto(verifyUrl.toString());
    await page.waitForURL('**/auth/invite/set-password', { timeout: 20000 });
    await expect(page.getByRole('heading', { name: 'Set Your Password' })).toBeVisible();

    const password = 'InvitePass123!';
    await page.locator('#password').fill(password);
    await page.locator('#confirmPassword').fill(password);
    await page.getByRole('button', { name: 'Continue' }).click();

    // 4. The user must land in the application, not stay on the password form.
    await page.waitForURL('/dashboard', { timeout: 15000 });
    await expect(page.locator('h1')).toContainText(/Dashboard/i);

    // 5. Invite acceptance marked the profile ACTIVE before redirecting.
    const { data: updatedProfile } = await secretClient
      .from('profiles')
      .select('status')
      .eq('email', invitedEmail)
      .single();
    expect(updatedProfile?.status).toBe('ACTIVE');
  });
});
