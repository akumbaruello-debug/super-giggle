import { Page, expect } from '@playwright/test';

export class AdminUsersEditPage {
  readonly page: Page;
  readonly pageTitle: string;
  readonly fullNameInput: string;
  readonly emailInput: string;
  readonly roleSelect: string;
  readonly divisionSelect: string;
  readonly saveButton: string;
  readonly cancelButton: string;
  readonly resetPasswordButton: string;
  readonly editTitle: string;

  constructor(page: Page) {
    this.page = page;
    this.pageTitle = 'h1';
    this.fullNameInput = 'input[placeholder="John Doe"]';
    this.emailInput = 'input[type="email"]';
    this.roleSelect = '[role="combobox"]';
    this.divisionSelect = '[role="combobox"]';
    this.saveButton = 'button:has-text("Save Changes")';
    this.cancelButton = 'button:has-text("Back")';
    this.resetPasswordButton = 'button:has-text("Reset Password")';
    this.editTitle = 'h1:has-text("Edit User")';
  }

  async goto(userId: string): Promise<void> {
    await this.page.goto(`/admin/users/${userId}/edit`);
    await this.page.waitForURL(`/admin/users/${userId}/edit`);
  }

  async fillFullName(fullName: string): Promise<void> {
    await this.page.fill(this.fullNameInput, fullName);
  }

  async selectRole(role: 'ADMIN' | 'USER'): Promise<void> {
    await this.page.click(this.roleSelect);
    await this.page.click(`[role="option"]:has-text("${role}")`);
  }

  async selectDivision(divisionId: string): Promise<void> {
    await this.page.click(this.divisionSelect);
    await this.page.click(`[role="option"]:has-text("${divisionId}")`);
  }

  async clickSave(): Promise<void> {
    await this.page.click(this.saveButton);
    await this.page.waitForTimeout(1000);
  }

  async clickResetPassword(): Promise<void> {
    await this.page.click(this.resetPasswordButton);
  }

  async clickConfirmDialog(confirmText: string): Promise<void> {
    await this.page.locator(`button:has-text("${confirmText}")`).last().click();
    await this.page.waitForTimeout(1000);
  }

  async clickCancel(): Promise<void> {
    await this.page.click(this.cancelButton);
  }

  async assertIsOnEditPage(): Promise<void> {
    await expect(this.page).toHaveURL(/\/admin\/users\/.*\/edit/);
    await expect(this.page.locator(this.editTitle)).toBeVisible({ timeout: 15000 });
  }
}
