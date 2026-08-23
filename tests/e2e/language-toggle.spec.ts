import { test, expect } from '@playwright/test';
import { getTestUser } from './fixtures/test-users';

test.describe('Language toggle (EN/ID)', () => {
  test('switches EN → ID, persists across reload, and switches back', async ({ page }) => {
    const admin = getTestUser('admin');

    // Login through the real flow to reach the app header (toggle lives there).
    await page.goto('/login');
    await page.fill('#email', admin.email);
    await page.fill('#password', admin.password);
    await page.getByRole('button', { name: 'Login' }).click();
    await page.waitForURL('**/dashboard');

    // English default: dashboard heading is translated UI text.
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    // Switch to Indonesian via the header toggle.
    await page.getByRole('button', { name: 'ID', exact: true }).click();

    // Client-rendered chrome (header title, sidebar nav) updates immediately.
    await expect(page.locator('.nav-item', { hasText: 'Tiket Saya' }).first()).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'id');

    // Preference persists across reload; server-rendered content now in ID too.
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Dasbor' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'id');

    // Switch back to English and confirm it persists.
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
});
