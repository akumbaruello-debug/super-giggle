import { Page, expect } from '@playwright/test';

export class AdminUsersEditPage {
  readonly page: Page;
  readonly dialog: string;
  readonly dialogTitle: string;
  readonly fullNameInput: string;
  readonly emailInput: string;
  readonly roleSelect: string;
  readonly statusSelect: string;
  readonly divisionSelect: string;
  readonly saveButton: string;
  readonly cancelButton: string;
  readonly closeButton: string;
  readonly confirmDialog: string;
  readonly confirmSaveButton: string;
  readonly successNotification: string;
  readonly backdrop: string;

  constructor(page: Page) {
    this.page = page;
    this.dialog = '[role="dialog"][aria-labelledby]:not([aria-label="Save Changes"]):not([aria-label="Reset Password"]):not([aria-label="Ban User"]):not([aria-label="Unban User"]):not([aria-label="Delete User"]):not([aria-label="Restore User"])';
    this.dialogTitle = '[role="dialog"][aria-labelledby]:not([aria-label="Save Changes"]):not([aria-label="Reset Password"]):not([aria-label="Ban User"]):not([aria-label="Unban User"]):not([aria-label="Delete User"]):not([aria-label="Restore User"]) h2:has-text("Edit User")';
    this.fullNameInput = '[role="dialog"][aria-labelledby] input[placeholder="John Doe"]';
    this.emailInput = '[role="dialog"][aria-labelledby] input[type="email"]';
    this.roleSelect = '[role="dialog"][aria-labelledby] [role="combobox"]';
    this.statusSelect = '[role="dialog"][aria-labelledby] [role="combobox"]';
    this.divisionSelect = '[role="dialog"][aria-labelledby] [role="combobox"]';
    this.saveButton = '[role="dialog"][aria-labelledby] button:has-text("Save Changes")';
    this.cancelButton = '[role="dialog"][aria-labelledby] button:has-text("Cancel")';
    this.closeButton = '[role="dialog"][aria-labelledby] button:has(span:text-is("Close"))';
    this.confirmDialog = '[role="dialog"]:has(h2:text-is("Save Changes"))';
    this.confirmSaveButton = '[role="dialog"]:has(h2:text-is("Save Changes")) button:has-text("Save")';
    this.successNotification = 'text=User updated successfully';
    this.backdrop = '[data-radix-dialog-overlay], [role="dialog"][aria-labelledby]';
  }

  async goto(userId: string): Promise<void> {
    await this.page.goto(`/admin/users/${userId}/edit`);
    await this.page.waitForURL(`/admin/users/${userId}/edit`);
  }

  async assertDialogVisible(): Promise<void> {
    await expect(this.page.locator(this.dialog).first()).toBeVisible({ timeout: 15000 });
  }

  async assertDialogPositionInViewport(): Promise<void> {
    const dialog = this.page.locator(this.dialog).first();
    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    const viewport = this.page.viewportSize();
    expect(viewport).not.toBeNull();
    if (!viewport) return;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height);
  }

  async assertDialogHorizontallyCentered(): Promise<void> {
    const dialog = this.page.locator(this.dialog).first();
    const box = await dialog.boundingBox();
    const viewport = this.page.viewportSize();
    expect(box).not.toBeNull();
    expect(viewport).not.toBeNull();
    if (!box || !viewport) return;
    const center = box.x + box.width / 2;
    const viewportCenter = viewport.width / 2;
    expect(Math.abs(center - viewportCenter)).toBeLessThanOrEqual(2);
  }

  async fillFullName(fullName: string): Promise<void> {
    await this.page.fill(this.fullNameInput, fullName);
  }

  async selectRole(role: 'ADMIN' | 'USER'): Promise<void> {
    const dialog = this.page.locator(this.dialog).first();
    const trigger = dialog.locator('[role="combobox"]').first();
    await trigger.click();
    await this.page.click(`[role="option"]:has-text("${role}")`);
  }

  async selectDivision(divisionId: string): Promise<void> {
    const dialog = this.page.locator(this.dialog).first();
    const triggers = dialog.locator('[role="combobox"]');
    const total = await triggers.count();
    const trigger = triggers.nth(total - 1);
    await trigger.click();
    await this.page.click(`[role="option"]:has-text("${divisionId}")`);
  }

  async clickSave(): Promise<void> {
    await this.page.click(this.saveButton);
  }

  async confirmSave(): Promise<void> {
    await expect(this.page.locator(this.confirmDialog)).toBeVisible({ timeout: 5000 });
    await this.page.click(this.confirmSaveButton);
  }

  async cancelSave(): Promise<void> {
    await this.page.click('[role="dialog"]:has(h2:text-is("Save Changes")) button:has-text("Cancel")');
  }

  async clickResetPassword(): Promise<void> {
    const dialog = this.page.locator(this.dialog).first();
    await dialog.locator('button:has-text("Reset Password")').click();
    await this.page.click('[role="dialog"]:has(h2:text-is("Reset Password")) button:has-text("Send Reset")');
  }

  async clickCancel(): Promise<void> {
    await this.page.click(this.cancelButton);
  }

  async clickClose(): Promise<void> {
    await this.page.click(this.closeButton);
  }

  async assertDialogHidden(): Promise<void> {
    await expect(this.page.locator(this.dialog).first()).toBeHidden({ timeout: 10000 });
  }

  async assertSuccessNotification(): Promise<void> {
    await expect(this.page.locator(this.successNotification)).toBeVisible({ timeout: 10000 });
  }

  async closeViaEsc(): Promise<void> {
    await this.page.keyboard.press('Escape');
  }

  async closeViaBackdrop(): Promise<void> {
    await this.page.mouse.click(5, 5);
  }

  async assertIsOnEditPage(): Promise<void> {
    await expect(this.page).toHaveURL(/\/admin\/users\/.*\/edit/);
    await expect(this.page.locator('h1:has-text("Edit User")')).toBeVisible({ timeout: 15000 });
  }

  async openFromRow(email: string, actionOpener: (email: string, label: string) => Promise<void>): Promise<void> {
    await actionOpener(email, 'Edit');
    await this.assertDialogVisible();
  }
}
