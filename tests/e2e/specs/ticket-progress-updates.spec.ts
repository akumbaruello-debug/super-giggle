import { test, expect } from '@playwright/test';
import { LoginPage } from '../page-objects/login.page';
import { getTestUser } from '../fixtures/test-users';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseSecret = process.env.SUPABASE_SECRET_KEY || '';

const supabaseAdmin = createClient(supabaseUrl, supabaseSecret, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function createTicketForUser(
  userEmail: string,
  ticketNumber: string,
): Promise<string> {
  const { data: authUsers } = await supabaseAdmin.auth.admin.listUsers();
  const authUser = authUsers?.users?.find((u) => u.email === userEmail);
  if (!authUser) throw new Error(`Auth user not found for ${userEmail}`);

  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('id, division_id')
    .eq('auth_id', authUser.id)
    .single();
  if (!profile) throw new Error(`Profile not found for ${userEmail}`);

  let divisionId = profile.division_id;
  if (!divisionId) {
    const { data: divisions } = await supabaseAdmin
      .from('divisions')
      .select('id')
      .order('name')
      .limit(1);
    divisionId = divisions?.[0]?.id ?? null;
  }
  if (!divisionId) {
    throw new Error('No division available to assign to test ticket');
  }

  const { data: ticket, error } = await supabaseAdmin
    .from('tickets')
    .insert({
      ticket_number: ticketNumber,
      title: 'Test ticket for progress update',
      description: 'Testing the new progress update flow.',
      creator_id: profile.id,
      division_id: divisionId,
      status: 'OPEN',
      priority: 'MEDIUM',
      category: 'GENERAL',
    })
    .select()
    .single();

  if (error || !ticket) {
    throw new Error(`Failed to create ticket: ${error?.message}`);
  }
  return ticket.id;
}

async function deleteTicket(ticketId: string): Promise<void> {
  await supabaseAdmin.from('ticket_updates').delete().eq('ticket_id', ticketId);
  await supabaseAdmin.from('notifications').delete().eq('ticket_id', ticketId);
  await supabaseAdmin.from('tickets').delete().eq('id', ticketId);
}

test.describe('Ticket progress updates', () => {
  test('admin submits update → update is saved → history preserves it', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginWithTestUser(getTestUser('admin'));

    const ticketNumber = `TCK-${String(Date.now()).slice(-4)}-TPU1`;
    const ticketId = await createTicketForUser('user@test.com', ticketNumber);

    try {
      await page.goto(`/admin/tickets/${ticketId}`);
      await page.waitForLoadState('networkidle');

      const message1 = 'Technician inspected the laptop.';
      const message2 = 'Replacement display has arrived.';

      const textarea = page.locator('textarea').first();
      await textarea.fill(message1);

      const statusSelect = page.locator('select').filter({ has: page.locator('option', { hasText: 'PROCESS' }) });
      await statusSelect.first().selectOption('PROCESS');

      const submit = page.getByRole('button', { name: /save update/i });
      await submit.click();
      await page.waitForTimeout(1500);

      await expect(page.getByText(message1)).toBeVisible();

      const updateRows = await supabaseAdmin
        .from('ticket_updates')
        .select('*')
        .eq('ticket_id', ticketId);
      expect(updateRows.data?.length).toBe(1);

      await textarea.fill(message2);
      const submit2 = page.getByRole('button', { name: /save update/i });
      await submit2.click();
      await page.waitForTimeout(1500);

      await expect(page.getByText(message2)).toBeVisible();
      await expect(page.getByText(message1)).toBeVisible();

      const allRows = await supabaseAdmin
        .from('ticket_updates')
        .select('*')
        .eq('ticket_id', ticketId);
      expect(allRows.data?.length).toBe(2);
    } finally {
      await deleteTicket(ticketId);
    }
  });

  test('latest update appears in admin ticket management and overview', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginWithTestUser(getTestUser('admin'));

    const ticketNumber = `TCK-${String(Date.now()).slice(-4)}-LUP`;
    const ticketId = await createTicketForUser('user@test.com', ticketNumber);

    try {
      const latestMessage = 'Spare part is en route.';

      const { error } = await supabaseAdmin.from('ticket_updates').insert({
        ticket_id: ticketId,
        message: latestMessage,
        previous_status: 'OPEN',
        new_status: 'PROCESS',
        updated_by_name: 'Test Admin User',
        updated_by_email: 'admin@test.com',
      });
      expect(error).toBeNull();

      await page.goto('/admin/tickets');
      await page.waitForLoadState('networkidle');

      const updateCell = page.locator('table tbody tr', { hasText: ticketNumber }).first();
      await expect(updateCell.getByText(latestMessage)).toBeVisible();

      await page.goto('/admin/dashboard');
      await page.waitForLoadState('networkidle');

      const recentSection = page.locator('section', { hasText: 'Latest ticket activity' });
      await expect(recentSection.getByText(ticketNumber)).toBeVisible();
    } finally {
      await deleteTicket(ticketId);
    }
  });

  test('Creator is displayed (no Unknown) in admin ticket management', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginWithTestUser(getTestUser('admin'));

    const ticketNumber = `TCK-${String(Date.now()).slice(-4)}-CRT`;
    const ticketId = await createTicketForUser('user@test.com', ticketNumber);

    try {
      await page.goto('/admin/tickets');
      await page.waitForLoadState('networkidle');

      const row = page.locator('table tbody tr', { hasText: ticketNumber }).first();
      await expect(row.getByText('Test Regular User')).toBeVisible();
    } finally {
      await deleteTicket(ticketId);
    }
  });

  test('Ticket update triggers a TICKET_UPDATE notification for creator', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginWithTestUser(getTestUser('admin'));

    const ticketNumber = `TCK-${String(Date.now()).slice(-4)}-NTF`;
    const ticketId = await createTicketForUser('user@test.com', ticketNumber);

    try {
      const updateMessage = 'Inspection completed. Awaiting replacement part.';

      await page.goto(`/admin/tickets/${ticketId}`);
      await page.waitForLoadState('networkidle');

      await page.locator('textarea').first().fill(updateMessage);
      await page.getByRole('button', { name: /save update/i }).click();
      await page.waitForTimeout(2000);

      const { data: notifications, error } = await supabaseAdmin
        .from('notifications')
        .select('*')
        .eq('ticket_id', ticketId)
        .eq('type', 'TICKET_UPDATE');

      expect(error).toBeNull();
      expect(notifications?.length).toBeGreaterThanOrEqual(1);
      const notif = notifications?.[0];
      expect(notif).toBeDefined();
      expect(notif?.metadata).toBeDefined();
      const meta = notif?.metadata as Record<string, unknown> | null;
      expect(meta?.['ticket_id']).toBe(ticketId);

      const userPage = new LoginPage(page);
      await userPage.loginWithTestUser(getTestUser('regularUser'));

      await page.goto('/dashboard');
      await page.waitForLoadState('networkidle');

      const bell = page.locator('[data-testid="notification-bell"]').or(page.getByLabel(/notification/i)).first();
      if (await bell.count()) {
        await bell.click().catch(() => {});
      }

      await page.waitForTimeout(500);
      const html = await page.content();
      const contains = html.includes(ticketNumber) || html.includes(updateMessage);
      expect(contains).toBeTruthy();
    } finally {
      await deleteTicket(ticketId);
    }
  });

  test('Duplicate updates within 5 minutes do not create duplicate notifications', async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.loginWithTestUser(getTestUser('admin'));

    const ticketNumber = `TCK-${String(Date.now()).slice(-4)}-DUP`;
    const ticketId = await createTicketForUser('user@test.com', ticketNumber);

    try {
      const dupMessage = 'Identical update for dedup test.';

      const { error: e1 } = await supabaseAdmin.from('ticket_updates').insert({
        ticket_id: ticketId,
        message: dupMessage,
        previous_status: 'OPEN',
        new_status: 'PROCESS',
        updated_by_name: 'Test Admin User',
        updated_by_email: 'admin@test.com',
      });
      expect(e1).toBeNull();

      await page.goto(`/admin/tickets/${ticketId}`);
      await page.waitForLoadState('networkidle');

      await page.locator('textarea').first().fill(dupMessage);
      await page.getByRole('button', { name: /save update/i }).click();
      await page.waitForTimeout(2000);

      const { data: notifications } = await supabaseAdmin
        .from('notifications')
        .select('*')
        .eq('ticket_id', ticketId)
        .eq('type', 'TICKET_UPDATE');

      expect(notifications?.length).toBe(1);
    } finally {
      await deleteTicket(ticketId);
    }
  });
});
