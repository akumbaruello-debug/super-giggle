import { test } from '@playwright/test';

test.describe('Invitation Link Investigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should reveal /auth/invite callback parameters from server logs', async ({ page }) => {
    const consoleLogs: string[] = [];
    page.on('console', msg => {
      const text = msg.text();
      if (text.includes('INVITE CALLBACK DEBUG')) {
        consoleLogs.push(text);
      }
    });

    await page.goto('/auth/invite?code=INVITE_CALLBACK_TEST_CODE');

    await page.waitForTimeout(1500);

    const lastLog = consoleLogs[consoleLogs.length - 1] || '';
    console.log('Captured invite callback log:', lastLog);
  });

  test('should reveal /auth/invite callback parameters with token_hash format', async ({ page }) => {
    const consoleLogs: string[] = [];
    page.on('console', msg => {
      const text = msg.text();
      if (text.includes('INVITE CALLBACK DEBUG')) {
        consoleLogs.push(text);
      }
    });

    await page.goto('/auth/invite?token_hash=INVITE_CALLBACK_TEST_TOKEN&type=invite');

    await page.waitForTimeout(1500);

    const lastLog = consoleLogs[consoleLogs.length - 1] || '';
    console.log('Captured invite callback log (token_hash):', lastLog);
  });

  test('should reveal /auth/invite callback parameters with error format', async ({ page }) => {
    const consoleLogs: string[] = [];
    page.on('console', msg => {
      const text = msg.text();
      if (text.includes('INVITE CALLBACK DEBUG')) {
        consoleLogs.push(text);
      }
    });

    await page.goto('/auth/invite?error=access_denied&error_description=User+denied+access');

    await page.waitForTimeout(1500);

    const lastLog = consoleLogs[consoleLogs.length - 1] || '';
    console.log('Captured invite callback log (error):', lastLog);
  });
});