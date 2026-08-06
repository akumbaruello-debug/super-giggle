import { Page, expect } from '@playwright/test';
import type { TestUser } from '../fixtures/test-users';

export class LoginPage {
  readonly page: Page;
  readonly emailInput: string;
  readonly passwordInput: string;
  readonly loginButton: string;
  readonly errorMessage: string;

  constructor(page: Page) {
    this.page = page;
    this.emailInput = '#email';
    this.passwordInput = '#password';
    this.loginButton = 'button[type="submit"]';
    this.errorMessage = '.text-red-500';
  }

  async goto(): Promise<void> {
    await this.page.goto('/login');
    await this.page.waitForURL('/login');
  }

  async login(email: string, password: string): Promise<void> {
    await this.page.fill(this.emailInput, email);
    await this.page.fill(this.passwordInput, password);
    await this.page.click(this.loginButton);
  }

  async loginWithTestUser(testUser: TestUser): Promise<void> {
    await this.goto();
    await this.login(testUser.email, testUser.password);
    await this.page.waitForURL('/dashboard');
  }

  async getErrorMessage(): Promise<string> {
    return await this.page.textContent(this.errorMessage) || '';
  }

  async assertIsOnLoginPage(): Promise<void> {
    await expect(this.page).toHaveURL('/login');
    await expect(this.page.locator(this.emailInput)).toBeVisible();
  }

  async assertLoginFailed(expectedError?: string): Promise<void> {
    await expect(this.page).toHaveURL('/login');
    await expect(this.page.locator(this.emailInput)).toBeVisible();
    if (expectedError) {
      await expect(this.page.locator(this.errorMessage)).toContainText(expectedError);
    }
  }
}