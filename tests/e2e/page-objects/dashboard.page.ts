import { Page } from '@playwright/test';

export class DashboardPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(): Promise<void> {
    await this.page.goto('/dashboard');
    await this.page.waitForURL(/\/dashboard/);
  }

  async logout(): Promise<void> {
    await this.page.goto('/logout');
    await this.page.waitForURL('/login');
  }
}