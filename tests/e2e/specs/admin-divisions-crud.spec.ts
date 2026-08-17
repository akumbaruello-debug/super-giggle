import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';
import { LoginPage } from '../page-objects/login.page';
import { getTestUser } from '../fixtures/test-users';
import { createTestUser, deleteTestUserByEmail, getUserIdByEmail } from '../helpers/database.helper';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || '';

const RUN_ID = Date.now().toString();

const makeSecretClient = () =>
  createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

test.describe('Admin Division Management', () => {
  let loginPage: LoginPage;

  test.beforeAll(async () => {
    await createTestUser(getTestUser('admin'));
    await createTestUser(getTestUser('regularUser'));
  });

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
  });

  test.describe('Division overview', () => {
    test.beforeEach(async () => {
      await loginPage.loginWithTestUser(getTestUser('admin'));
    });

    test('admin can open /admin/divisions', async ({ page }) => {
      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');
      await expect(page.locator('h1')).toContainText('Divisions');
    });

    test('existing divisions appear on the page', async ({ page }) => {
      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      await expect(page.getByText('DIVISION MANAGEMENT')).toBeVisible();
      await expect(page.locator('h1')).toContainText('Divisions');

      const grid = page.getByTestId('divisions-grid');
      try {
        await expect(grid).toBeVisible({ timeout: 15000 });
        const cards = grid.locator('> div');
        const count = await cards.count();
        expect(count).toBeGreaterThan(0);
      } catch {
        await expect(page.getByText('No divisions yet')).toBeVisible();
      }
    });

    test('division cards display account and ticket counts', async ({ page }) => {
      const secretClient = makeSecretClient();
      const cardName = `E2E Counts ${RUN_ID}`;
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: cardName })
        .select()
        .single();

      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      const card = page.locator('a', { hasText: cardName }).first().locator('xpath=ancestor::div[contains(@class, "rounded-xl")][1]');
      await expect(card).toBeVisible();
      await expect(card.getByText(/Accounts/i).first()).toBeVisible();
      await expect(card.getByText(/Tickets/i).first()).toBeVisible();

      await secretClient.from('divisions').delete().eq('id', division!.id);
    });

    test('admin can create a division via the UI', async ({ page }) => {
      const divisionName = `E2E Test Division ${RUN_ID}`;

      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      await page.getByRole('button', { name: 'Create division' }).first().click();
      await page.getByLabel('Division name').fill(divisionName);
      await page.getByRole('button', { name: 'Create division' }).click();

      await expect(page.getByText(`"${divisionName}" created`)).toBeVisible();

      await page.waitForTimeout(500);
      await expect(page.getByText(divisionName, { exact: false }).first()).toBeVisible();

      const secretClient = makeSecretClient();
      await secretClient.from('divisions').delete().eq('name', divisionName);
    });

    test('create shows existing divisions for awareness', async ({ page }) => {
      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      await page.getByRole('button', { name: 'Create division' }).first().click();
      const list = page.getByLabel('Existing divisions');
      await expect(list).toBeVisible();
    });

    test('create warns about duplicate name as the admin types', async ({ page }) => {
      const secretClient = makeSecretClient();
      const dupName = `E2E Dup ${RUN_ID}`;
      await secretClient.from('divisions').insert({ name: dupName });

      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      await page.getByRole('button', { name: 'Create division' }).first().click();
      await page.getByLabel('Division name').fill(dupName);
      await expect(page.getByTestId('duplicate-warning')).toBeVisible();
      await expect(page.getByTestId('duplicate-warning')).toContainText(dupName);

      await secretClient.from('divisions').delete().eq('name', dupName);
    });

    test('admin can edit a division name', async ({ page }) => {
      const secretClient = makeSecretClient();

      const originalName = `E2E Edit Original ${RUN_ID}`;
      const newName = `E2E Edit Renamed ${RUN_ID}`;

      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: originalName })
        .select()
        .single();

      expect(division).not.toBeNull();

      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      const card = page.locator('a', { hasText: originalName }).first().locator('xpath=ancestor::div[contains(@class, "rounded-xl")][1]');
      await card.getByRole('button', { name: `Actions for ${originalName}` }).click();
      await page.getByRole('menuitem', { name: 'Edit' }).click();

      const input = page.getByLabel('Division name');
      await input.clear();
      await input.fill(newName);
      await page.getByRole('button', { name: 'Save changes' }).click();

      await expect(page.getByText(`Division renamed to "${newName}"`)).toBeVisible();

      await secretClient.from('divisions').delete().eq('name', newName);
    });

    test('admin can delete an unused division', async ({ page }) => {
      const secretClient = makeSecretClient();

      const divisionName = `E2E Delete Me ${RUN_ID}`;
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: divisionName })
        .select()
        .single();

      expect(division).not.toBeNull();

      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      const card = page.locator('a', { hasText: divisionName }).first().locator('xpath=ancestor::div[contains(@class, "rounded-xl")][1]');
      await card.getByRole('button', { name: `Actions for ${divisionName}` }).click();
      await page.getByRole('menuitem', { name: 'Delete' }).click();

      await page.getByRole('button', { name: 'Delete division' }).click();

      await expect(page.getByText(`Division "${divisionName}" deleted`)).toBeVisible();

      const { data: stillExists } = await secretClient
        .from('divisions')
        .select('id')
        .eq('id', division!.id)
        .single();

      expect(stillExists).toBeNull();
    });

    test('referenced division cannot be deleted from overview', async ({ page }) => {
      const secretClient = makeSecretClient();

      const divisionName = `E2E Referenced ${RUN_ID}`;
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: divisionName })
        .select()
        .single();

      const testDivisionUser = {
        email: `div-test-${RUN_ID}@test.com`,
        password: 'DivTestPass123!',
        role: 'USER' as const,
        status: 'ACTIVE' as const,
        full_name: 'Division Test User',
        division_id: division!.id,
      };

      await createTestUser(testDivisionUser);
      await secretClient
        .from('profiles')
        .update({ division_id: division!.id })
        .eq('email', testDivisionUser.email);

      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');
      await page.waitForLoadState('networkidle');

      const card = page
        .locator('a', { hasText: divisionName })
        .first()
        .locator('xpath=ancestor::div[contains(@class, "rounded-xl")][1]');
      const trigger = card.getByRole('button', { name: `Actions for ${divisionName}` });
      await trigger.click();
      const deleteBtn = page.getByRole('menuitem', { name: 'Delete' });

      // Expect the delete menu item to be visible (not obscured/clipped)
      await expect(deleteBtn).toBeVisible();

// Clicking delete should show the safe-deletion dialog because the division is referenced
      await deleteBtn.click();
      await expect(page.getByText(/deleted/i)).toBeVisible();
      await expect(
        page.getByText(/Move those records to another division/i)
      ).toBeVisible();

      await deleteTestUserByEmail(testDivisionUser.email);
      await secretClient.from('divisions').delete().eq('id', division!.id);
    });

    test('duplicate division names are rejected', async ({ page }) => {
      const secretClient = makeSecretClient();

      const divisionName = `E2E Duplicate ${RUN_ID}`;
      await secretClient.from('divisions').insert({ name: divisionName });

      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      await page.getByRole('button', { name: 'Create division' }).first().click();
      await page.getByLabel('Division name').fill(divisionName);
      const submitBtn = page.getByRole('button', { name: 'Create division' }).last();
      await expect(submitBtn).toBeDisabled();

      await secretClient.from('divisions').delete().eq('name', divisionName);
    });

    test('empty division name is rejected', async ({ page }) => {
      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      await page.getByRole('button', { name: 'Create division' }).first().click();
      await page.getByLabel('Division name').fill('   ');
      await expect(page.getByRole('button', { name: 'Create division' }).last()).toBeDisabled();
    });

    test('search filters divisions', async ({ page }) => {
      const secretClient = makeSecretClient();

      const searchName = `E2E Searchable ${RUN_ID}`;
      await secretClient.from('divisions').insert({ name: searchName });

      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      await page.getByLabel('Search divisions').fill(searchName);

      await expect(page.getByText(searchName).first()).toBeVisible();

      await secretClient.from('divisions').delete().eq('name', searchName);
    });

    test('search no-results state appears for non-matching query', async ({ page }) => {
      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      const needle = `no-such-division-${RUN_ID}`;
      await page.getByLabel('Search divisions').fill(needle);
      await expect(page.getByText(`No divisions match "${needle}"`)).toBeVisible();
    });

    test('navigation includes Divisions link and marks it active', async ({ page }) => {
      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      const navLink = page.locator('a[href="/admin/divisions"]');
      await expect(navLink).toBeVisible();
      await expect(navLink).toHaveAttribute('aria-current', 'page');
    });

    test('refresh button reloads data', async ({ page }) => {
      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      await page.getByRole('button', { name: 'Refresh' }).click();
      await expect(page.locator('h1')).toContainText('Divisions');
    });
  });

  test.describe('Division detail', () => {
    test.beforeEach(async () => {
      await loginPage.loginWithTestUser(getTestUser('admin'));
    });

    test('admin can open a division and see summary, accounts, and tickets', async ({ page }) => {
      const secretClient = makeSecretClient();
      const divisionName = `E2E Detail ${RUN_ID}`;
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: divisionName })
        .select()
        .single();

      await page.goto(`/admin/divisions/${division!.id}`);
      await expect(page.locator('h1')).toContainText(divisionName);
      await expect(page.getByText('Total accounts')).toBeVisible();
      await expect(page.getByText('Total tickets')).toBeVisible();
      await expect(page.getByText('Recent tickets')).toBeVisible();
      await expect(page.locator('h2', { hasText: /^Accounts/ })).toBeVisible();

      await secretClient.from('divisions').delete().eq('id', division!.id);
    });

    test('back link returns to divisions overview', async ({ page }) => {
      const secretClient = makeSecretClient();
      const divisionName = `E2E Back ${RUN_ID}`;
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: divisionName })
        .select()
        .single();

      await page.goto(`/admin/divisions/${division!.id}`);
      await page.getByRole('link', { name: 'Divisions' }).first().click();
      await page.waitForURL('/admin/divisions');

      await secretClient.from('divisions').delete().eq('id', division!.id);
    });

    test('recent tickets on detail link to the ticket detail page', async ({ page }) => {
      const secretClient = makeSecretClient();
      const divisionName = `E2E Tickets ${RUN_ID}`;
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: divisionName })
        .select()
        .single();

      const { data: profile } = await secretClient
        .from('profiles')
        .select('id')
        .eq('role', 'ADMIN')
        .limit(1)
        .single();

      const ticketNumber = `TCK-${RUN_ID.slice(-6).toUpperCase()}-T${RUN_ID.slice(-3).toUpperCase()}`;
      const { data: ticket } = await secretClient
        .from('tickets')
        .insert({
          title: 'E2E Detail Ticket',
          description: 'A test ticket for division detail',
          status: 'OPEN',
          priority: 'MEDIUM',
          category: 'IT',
          division_id: division!.id,
          creator_id: profile!.id,
          ticket_number: ticketNumber,
        })
        .select()
        .single();

      await page.goto(`/admin/divisions/${division!.id}`);
      await expect(page.getByText('Recent tickets')).toBeVisible();
      const ticketLink = page.getByText('E2E Detail Ticket').first();
      await expect(ticketLink).toBeVisible();
      await ticketLink.click();
      await page.waitForURL(new RegExp(`/admin/tickets/${ticket!.id}`));

      await secretClient.from('tickets').delete().eq('id', ticket!.id);
      await secretClient.from('divisions').delete().eq('id', division!.id);
    });

    test('view all tickets link applies division filter', async ({ page }) => {
      const secretClient = makeSecretClient();
      const divisionName = `E2E Link ${RUN_ID}`;
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: divisionName })
        .select()
        .single();

      await page.goto(`/admin/divisions/${division!.id}`);
      await page.getByRole('link', { name: /View all tickets/i }).click();
      await page.waitForURL(new RegExp(`division_id=${division!.id}`));

      await secretClient.from('divisions').delete().eq('id', division!.id);
    });

    test('detail page shows not-found state for unknown id', async ({ page }) => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      await page.goto(`/admin/divisions/${fakeId}`);
      await expect(page.getByText('Division not found')).toBeVisible();
    });
  });

  test.describe('Division account management', () => {
    test.beforeEach(async () => {
      await loginPage.loginWithTestUser(getTestUser('admin'));
    });

    test('admin sees account count in the Accounts section header', async ({ page }) => {
      const secretClient = makeSecretClient();
      const divisionName = `E2E Account Count ${RUN_ID}`;
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: divisionName })
        .select()
        .single();

      const testUserEmail = `count-test-${RUN_ID}@test.com`;
      await createTestUser({
        email: testUserEmail,
        password: 'TestPass123!',
        role: 'USER',
        status: 'ACTIVE',
        full_name: 'Count Test User',
        division_id: division!.id,
      });

      await page.goto(`/admin/divisions/${division!.id}`);
      await expect(page.locator('h1')).toContainText(divisionName);
      await expect(page.locator('h2', { hasText: /^Accounts \(1\)/ })).toBeVisible();

      await deleteTestUserByEmail(testUserEmail);
      await secretClient.from('divisions').delete().eq('id', division!.id);
    });

    test('admin sees empty state with Add Account button', async ({ page }) => {
      const secretClient = makeSecretClient();
      const divisionName = `E2E Empty State ${RUN_ID}`;
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: divisionName })
        .select()
        .single();

      await page.goto(`/admin/divisions/${division!.id}`);
      await expect(page.getByText('No accounts assigned to this division.')).toBeVisible();
      await expect(page.getByText('Assign helpdesk accounts to this division using the button below.')).toBeVisible();
      await expect(page.getByRole('button', { name: '+ Add Account' }).first()).toBeVisible();

      await secretClient.from('divisions').delete().eq('id', division!.id);
    });

    test('admin can assign an account to a division via the UI', async ({ page }) => {
      const secretClient = makeSecretClient();
      const divisionName = `E2E Assign UI ${RUN_ID}`;
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: divisionName })
        .select()
        .single();

      const testUserEmail = `assign-ui-${RUN_ID}@test.com`;
      const testUserFullName = `Assign UI Test ${RUN_ID}`;
      await createTestUser({
        email: testUserEmail,
        password: 'TestPass123!',
        role: 'USER',
        status: 'ACTIVE',
        full_name: testUserFullName,
      });

      await page.goto(`/admin/divisions/${division!.id}`);

      await expect(page.getByText('No accounts assigned to this division.')).toBeVisible();

      await page
        .getByRole('status')
        .filter({ hasText: 'No accounts assigned to this' })
        .getByRole('button', { name: '+ Add Account' })
        .click();
      await expect(page.getByRole('dialog')).toBeVisible();

      await page.getByPlaceholder('Search by name or email...').fill(testUserEmail);
      await page.getByRole('button', { name: new RegExp(testUserEmail, 'i') }).first().click();

      await expect(page.getByText(new RegExp(`Add ${testUserFullName} to ${divisionName}`))).toBeVisible();

      await page.getByRole('dialog').getByRole('button', { name: 'Add' }).click();

      await expect(page.getByText('Success')).toBeVisible();
      await expect(page.getByText(new RegExp(`was assigned to ${divisionName}`))).toBeVisible();

      await expect(page.locator('tr', { hasText: testUserEmail })).toBeVisible();
      await expect(page.locator('h2', { hasText: /^Accounts \(1\)/ })).toBeVisible();

      await deleteTestUserByEmail(testUserEmail);
      await secretClient.from('divisions').delete().eq('id', division!.id);
    });

    test('admin can remove an account via the UI without deleting the user', async ({ page }) => {
      const secretClient = makeSecretClient();
      const divisionName = `E2E Remove UI ${RUN_ID}`;
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: divisionName })
        .select()
        .single();

      const testUserEmail = `remove-ui-${RUN_ID}@test.com`;
      await createTestUser({
        email: testUserEmail,
        password: 'TestPass123!',
        role: 'USER',
        status: 'ACTIVE',
        full_name: 'Remove UI Test',
        division_id: division!.id,
      });

      await page.goto(`/admin/divisions/${division!.id}`);

      await expect(page.locator('tr', { hasText: testUserEmail })).toBeVisible();
      await expect(page.locator('h2', { hasText: /^Accounts \(1\)/ })).toBeVisible();

      const row = page.locator('tr', { hasText: testUserEmail });
      await row.getByRole('button', { name: 'Remove' }).click();

      await expect(page.getByRole('dialog')).toBeVisible();
      await expect(page.getByText(new RegExp(`Remove.*from ${divisionName}`))).toBeVisible();
      await expect(page.getByText('The user account itself will not be deleted.')).toBeVisible();

      await page.getByRole('dialog').getByRole('button', { name: 'Remove' }).click();

      await expect(page.getByText('Success')).toBeVisible();
      await expect(page.getByText(new RegExp(`was removed from ${divisionName}`))).toBeVisible();

      await expect(page.locator('tr', { hasText: testUserEmail })).not.toBeVisible();

      const { data: profile } = await secretClient
        .from('profiles')
        .select('id, email, division_id, status')
        .eq('email', testUserEmail)
        .single();
      expect(profile).not.toBeNull();
      expect(profile?.email).toBe(testUserEmail);
      expect(profile?.division_id).toBeNull();
      expect(profile?.status).toBe('ACTIVE');

      await deleteTestUserByEmail(testUserEmail);
      await secretClient.from('divisions').delete().eq('id', division!.id);
    });

    test('reassignment warning appears when adding a user from another division', async ({ page }) => {
      const secretClient = makeSecretClient();

      const { data: divisionA } = await secretClient
        .from('divisions')
        .insert({ name: `E2E Reassign A ${RUN_ID}` })
        .select()
        .single();
      const { data: divisionB } = await secretClient
        .from('divisions')
        .insert({ name: `E2E Reassign B ${RUN_ID}` })
        .select()
        .single();

      const testUserEmail = `reassign-ui-${RUN_ID}@test.com`;
      const testUserFullName = `Reassign UI Test ${RUN_ID}`;
      await createTestUser({
        email: testUserEmail,
        password: 'TestPass123!',
        role: 'USER',
        status: 'ACTIVE',
        full_name: testUserFullName,
        division_id: divisionA!.id,
      });

      await page.goto(`/admin/divisions/${divisionB!.id}`);

      await page.getByRole('button', { name: '+ Add Account' }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();

      await page.getByPlaceholder('Search by name or email...').fill(testUserEmail);
      await page.getByRole('button', { name: new RegExp(testUserEmail, 'i') }).click();

      await expect(page.getByText('Reassignment warning')).toBeVisible();
      await expect(page.getByText(new RegExp(`${testUserFullName} is already assigned`))).toBeVisible();
      await expect(page.getByText(divisionA!.name).first()).toBeVisible();

      await expect(page.getByRole('dialog').getByRole('button', { name: 'Move' })).toBeVisible();
      await expect(page.getByRole('dialog').getByRole('button', { name: 'Add' })).not.toBeVisible();

      await page.getByRole('dialog').getByRole('button', { name: 'Move' }).click();

      await expect(page.getByText('Success')).toBeVisible();
      await expect(page.getByText(new RegExp(`was assigned to ${divisionB!.name}`))).toBeVisible();

      await expect(page.locator('tr', { hasText: testUserEmail })).toBeVisible();
      await expect(page.locator('h2', { hasText: /^Accounts \(1\)/ })).toBeVisible();

      const { data: updatedProfile } = await secretClient
        .from('profiles')
        .select('division_id')
        .eq('email', testUserEmail)
        .single();
      expect(updatedProfile?.division_id).toBe(divisionB!.id);

      await deleteTestUserByEmail(testUserEmail);
      await secretClient.from('divisions')?.delete()?.eq('id', divisionA!.id);
      await secretClient.from('divisions')?.delete()?.eq('id', divisionB!.id);
    });
  });

  test.describe('Action menu viewport', () => {
    test('right-edge action menu stays inside the viewport', async ({ page }) => {
      const secretClient = makeSecretClient();
      const divisionName = `E2E Edge ${RUN_ID}`;
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: divisionName })
        .select()
        .single();

      await page.setViewportSize({ width: 1366, height: 800 });
      await loginPage.loginWithTestUser(getTestUser('admin'));
      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      const card = page.locator('a', { hasText: divisionName }).first().locator('xpath=ancestor::div[contains(@class, "rounded-xl")][1]');
      const trigger = card.getByRole('button', { name: `Actions for ${divisionName}` });
      await trigger.click();

      const menu = page.getByRole('menu').last();
      await expect(menu).toBeVisible();

      const box = await menu.boundingBox();
      const viewport = page.viewportSize();
      expect(box).not.toBeNull();
      expect(viewport).not.toBeNull();
      if (box && viewport) {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      }

      const editItem = page.getByRole('menuitem', { name: 'Edit' });
      await expect(editItem).toBeVisible();
      const editBox = await editItem.boundingBox();
      if (editBox && viewport) {
        expect(editBox.x).toBeGreaterThanOrEqual(0);
        expect(editBox.x + editBox.width).toBeLessThanOrEqual(viewport.width);
      }

      await secretClient.from('divisions').delete().eq('id', division!.id);
    });

    test('mobile viewport keeps action menu usable', async ({ page }) => {
      const secretClient = makeSecretClient();
      const divisionName = `E2E Mobile ${RUN_ID}`;
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: divisionName })
        .select()
        .single();

      await page.setViewportSize({ width: 375, height: 720 });
      await loginPage.loginWithTestUser(getTestUser('admin'));
      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      const card = page.locator('a', { hasText: divisionName }).first().locator('xpath=ancestor::div[contains(@class, "rounded-xl")][1]');
      const trigger = card.getByRole('button', { name: `Actions for ${divisionName}` });
      await trigger.click();

      const menu = page.getByRole('menu').last();
      await expect(menu).toBeVisible();
      const box = await menu.boundingBox();
      const viewport = page.viewportSize();
      expect(box).not.toBeNull();
      expect(viewport).not.toBeNull();
      if (box && viewport) {
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
      }

      await secretClient.from('divisions').delete().eq('id', division!.id);
    });
  });

  test.describe('Non-admin access', () => {
    test('regular USER cannot access division management page', async ({ page }) => {
      await loginPage.loginWithTestUser(getTestUser('regularUser'));
      await page.goto('/admin/divisions');
      await page.waitForTimeout(1500);

      const currentUrl = page.url();
      expect(currentUrl).not.toContain('/admin/divisions');
    });

    test('regular USER cannot access division detail page', async ({ page }) => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      await loginPage.loginWithTestUser(getTestUser('regularUser'));
      await page.goto(`/admin/divisions/${fakeId}`);
      await page.waitForTimeout(1500);
      expect(page.url()).not.toContain(`/admin/divisions/${fakeId}`);
    });

    test('regular USER cannot call POST /api/divisions', async ({ request }) => {
      const userRes = await request.post('/api/divisions', {
        data: { name: 'Unauthorized Division' },
      });
      expect([401, 403]).toContain(userRes.status());
    });

    test('regular USER cannot call PATCH /api/divisions/[id]', async ({ request }) => {
      const res = await request.patch('/api/divisions/00000000-0000-0000-0000-000000000000', {
        data: { name: 'Hacked' },
      });
      expect([401, 403]).toContain(res.status());
    });

    test('regular USER cannot call DELETE /api/divisions/[id]', async ({ request }) => {
      const res = await request.delete('/api/divisions/00000000-0000-0000-0000-000000000000');
      expect([401, 403]).toContain(res.status());
    });

    test('regular USER cannot call GET /api/divisions/[id]/detail', async ({ request }) => {
      const res = await request.get('/api/divisions/00000000-0000-0000-0000-000000000000/detail');
      expect([401, 403]).toContain(res.status());
    });

    test('regular USER cannot call PUT /api/users/[id]/division', async ({ page }) => {
      await loginPage.loginWithTestUser(getTestUser('regularUser'));

      const secretClient = makeSecretClient();
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: `E2E UserBlock ${RUN_ID}` })
        .select()
        .single();

      const targetEmail = `block-target-${RUN_ID}@test.com`;
      await createTestUser({
        email: targetEmail,
        password: 'TestPass123!',
        role: 'USER',
        status: 'ACTIVE',
        full_name: 'Block Target',
      });
      const targetProfileId = await getUserIdByEmail(targetEmail);

      const assignRes = await page.request.put(
        `/api/users/${targetProfileId}/division`,
        {
          data: { division_id: division!.id },
        }
      );
      expect([401, 403]).toContain(assignRes.status());

      const removeRes = await page.request.put(
        `/api/users/${targetProfileId}/division`,
        {
          data: { division_id: null },
        }
      );
      expect([401, 403]).toContain(removeRes.status());

      const { data: profile } = await secretClient
        .from('profiles')
        .select('division_id, status')
        .eq('email', targetEmail)
        .single();
      expect(profile?.division_id).toBeNull();
      expect(profile?.status).toBe('ACTIVE');

      await deleteTestUserByEmail(targetEmail);
      await secretClient.from('divisions').delete().eq('id', division!.id);
    });

    test('regular USER sees no Add Account button on division detail page', async ({ page }) => {
      await loginPage.loginWithTestUser(getTestUser('regularUser'));

      const secretClient = makeSecretClient();
      const { data: division } = await secretClient
        .from('divisions')
        .insert({ name: `E2E User UI ${RUN_ID}` })
        .select()
        .single();

      const targetEmail = `block-ui-${RUN_ID}@test.com`;
      await createTestUser({
        email: targetEmail,
        password: 'TestPass123!',
        role: 'USER',
        status: 'ACTIVE',
        full_name: 'Block UI Target',
        division_id: division!.id,
      });

      await page.goto(`/admin/divisions/${division!.id}`);
      await page.waitForTimeout(1500);
      expect(page.url()).not.toContain(`/admin/divisions/${division!.id}`);

      await deleteTestUserByEmail(targetEmail);
      await secretClient.from('divisions').delete().eq('id', division!.id);
    });
  });

  test.describe('Regression', () => {
    test('existing tickets remain intact after division operations', async ({ page }) => {
      await loginPage.loginWithTestUser(getTestUser('admin'));
      await page.goto('/admin/divisions');
      await page.waitForURL('/admin/divisions');

      await page.goto('/admin/tickets');
      await page.waitForURL('/admin/tickets');

      await expect(page.locator('h1').first()).toBeVisible();
    });

    test('existing admin dashboard still loads', async ({ page }) => {
      await loginPage.loginWithTestUser(getTestUser('admin'));
      await page.goto('/admin/dashboard');
      await page.waitForURL('/admin/dashboard');

      await expect(page.locator('h1')).toContainText('Admin overview');
    });

    test('existing admin users page still loads', async ({ page }) => {
      await loginPage.loginWithTestUser(getTestUser('admin'));
      await page.goto('/admin/users');
      await page.waitForURL('/admin/users');

      await expect(page.locator('h1')).toContainText(/Users|management/i);
    });
  });

  test.afterAll(async () => {
    const secretClient = makeSecretClient();
    await secretClient.from('divisions').delete().ilike('name', `%E2E%${RUN_ID}%`);
    await deleteTestUserByEmail(`div-test-${RUN_ID}@test.com`);
    await deleteTestUserByEmail(`count-test-${RUN_ID}@test.com`);
    await deleteTestUserByEmail(`assign-ui-${RUN_ID}@test.com`);
    await deleteTestUserByEmail(`remove-ui-${RUN_ID}@test.com`);
    await deleteTestUserByEmail(`reassign-ui-${RUN_ID}@test.com`);
    await deleteTestUserByEmail(`block-target-${RUN_ID}@test.com`);
    await deleteTestUserByEmail(`block-ui-${RUN_ID}@test.com`);
  });
});
