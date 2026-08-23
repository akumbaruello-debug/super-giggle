import { Page, expect } from '@playwright/test';

export class AdminUsersPage {
  readonly page: Page;
  readonly pageTitle: string;
  readonly inviteButton: string;
  readonly refreshButton: string;
  readonly searchInput: string;
  readonly filterTrigger: string;
  readonly clearFiltersButton: string;
  readonly divisionSelect: string;
  readonly userTable: string;
  readonly userTableRow: string;
  readonly paginationNext: string;
  readonly paginationPrev: string;
  readonly inviteModal: string;
  readonly inviteEmailInput: string;
  readonly inviteRoleTrigger: string;
  readonly inviteSubmitButton: string;
  lastInviteStatus = 0;

  constructor(page: Page) {
    this.page = page;
    this.pageTitle = 'h1:has-text("User Management")';
    this.inviteButton = 'button:has-text("Invite User")';
    this.refreshButton = 'button:has-text("Refresh")';
    this.searchInput = 'input[placeholder*="Search"]';
    this.filterTrigger = '[aria-label="Open filters"]';
    this.clearFiltersButton = 'button:has-text("Clear all filters")';
    this.divisionSelect = 'select[name="division_id"], [role="combobox"]';
    this.userTable = 'table';
    this.userTableRow = 'tbody tr';
    this.paginationNext = 'button:has-text("Next")';
    this.paginationPrev = 'button:has-text("Previous")';
    this.inviteModal = '[role="dialog"]';
    this.inviteEmailInput = 'input[type="email"]';
    this.inviteRoleTrigger = '#invite-role';
    this.inviteSubmitButton = 'button[type="submit"]:has-text("Send Invitation")';
  }

  async goto(): Promise<void> {
    await this.page.goto('/admin/users');
    await this.page.waitForURL('/admin/users');
  }

  async assertIsOnUsersPage(): Promise<void> {
    await expect(this.page).toHaveURL('/admin/users');
    await expect(this.page.locator(this.pageTitle)).toBeVisible();
  }

  async clickInviteUser(): Promise<void> {
    await this.page.click(this.inviteButton);
    await expect(this.page.locator(this.inviteModal)).toBeVisible();
  }

  async inviteUser(email: string, role: 'ADMIN' | 'USER', divisionId?: string): Promise<number> {
    await this.clickInviteUser();
    await this.page.fill(this.inviteEmailInput, email);
    // Role is a Radix Select (combobox), not a native <select>.
    await this.page.click(this.inviteRoleTrigger);
    await this.page.getByRole('option', { name: role === 'ADMIN' ? 'Admin' : 'User' }).click();
    void divisionId;
    this.lastInviteStatus = 0;
    const responsePromise = this.page.waitForResponse(
      (r) => r.url().includes('/api/users/invite') && r.request().method() === 'POST',
      { timeout: 15000 }
    );
    await this.page.click(this.inviteSubmitButton);
    let status = 0;
    try {
      status = (await responsePromise).status();
    } catch {
      status = 0;
    }
    this.lastInviteStatus = status;
    if (status === 201) {
      await expect(this.page.locator(this.inviteModal)).toBeHidden({ timeout: 10000 });
    } else {
      // Failed invite (429 rate limit, 5xx, timeout): close the dialog so
      // subsequent actions in the test are not blocked by the overlay.
      await this.page.keyboard.press('Escape').catch(() => {});
      await this.page
        .locator(this.inviteModal)
        .waitFor({ state: 'hidden', timeout: 5000 })
        .catch(() => {});
    }
    return status;
  }

  /**
   * The filter popover rendered through the DropdownMenu portal. Scoped by its
   * unique "Status" group heading so it never clashes with the header
   * user-menu, which also uses role="menu" (kept mounted while hidden).
   */
  private filterMenu() {
    return this.page.locator('[role="menu"]').filter({ hasText: 'Status' });
  }

  /** Opens the filter dropdown popover. */
  async openFilters(): Promise<void> {
    await this.page.click(this.filterTrigger);
    await this.filterMenu().waitFor({ state: 'visible' });
  }

  async searchUsers(searchTerm: string): Promise<void> {
    await this.page.fill(this.searchInput, searchTerm);
    await this.page.press(this.searchInput, 'Enter');
    await this.page.waitForTimeout(500);
  }

  async filterByRole(role: 'ALL' | 'ADMIN' | 'USER'): Promise<void> {
    const labelMap = { ALL: 'All', ADMIN: 'Admins', USER: 'Users' } as const;
    await this.openFilters();
    await this.filterMenu().getByRole('menuitem', { name: labelMap[role] }).first().click();
  }

  async filterByStatus(status: 'ALL' | 'ACTIVE' | 'BANNED' | 'PENDING' | 'DELETED'): Promise<void> {
    const labelMap = {
      ALL: 'All',
      ACTIVE: 'Active',
      BANNED: 'Banned',
      PENDING: 'Pending',
      DELETED: 'Deleted',
    } as const;
    await this.openFilters();
    await this.filterMenu().getByRole('menuitem', { name: labelMap[status] }).first().click();
  }

  async clearFilters(): Promise<void> {
    await this.openFilters();
    await this.filterMenu().locator(this.clearFiltersButton).click();
  }

  async getUserRowByEmail(email: string) {
    return this.page
      .locator(this.userTableRow)
      .filter({ hasText: email })
      .first();
  }

  async getUserRowCount(): Promise<number> {
    return await this.page.locator(this.userTableRow).count();
  }

  async clickUserAction(email: string, action: 'Edit' | 'Delete' | 'Restore' | 'Ban' | 'Unban' | 'View' | 'Reset Password' | 'Activate' | 'Deactivate' | 'Assign Role' | 'Assign Division' | 'Send Invitation'): Promise<void> {
    const userRow = await this.getUserRowByEmail(email);
    await userRow.locator('button[aria-label="User actions"]').last().click();
    await this.page.locator(`[role="menuitem"]:has-text("${action}")`).first().click();
  }

  async confirmDialog(confirmText: string = 'Delete'): Promise<void> {
    await this.page.locator(`button:has-text("${confirmText}")`).last().click();
    await this.page.waitForTimeout(1000);
  }

  async sortBy(column: 'name' | 'email' | 'role' | 'status' | 'created_at'): Promise<void> {
    const columnMap = {
      'name': 'Name',
      'email': 'Email',
      'role': 'Role',
      'status': 'Status',
      'created_at': 'Created',
    };
    await this.page.click(`th:has-text("${columnMap[column]}")`);
    await this.page.waitForTimeout(500);
  }

  async goToNextPage(): Promise<void> {
    await this.page.click(this.paginationNext);
    await this.page.waitForTimeout(500);
  }

  async goToPreviousPage(): Promise<void> {
    await this.page.click(this.paginationPrev);
    await this.page.waitForTimeout(500);
  }

  async refresh(): Promise<void> {
    await this.page.click(this.refreshButton);
    await this.page.waitForTimeout(500);
  }

  async assertUserExists(email: string): Promise<void> {
    const userRow = await this.getUserRowByEmail(email);
    await expect(userRow).toBeVisible();
  }

  async assertUserNotExists(email: string): Promise<void> {
    const userRow = await this.getUserRowByEmail(email);
    await expect(userRow).not.toBeVisible();
  }

  async assertEmptyState(): Promise<void> {
    await expect(this.page.locator('text=No matching users')).toBeVisible();
  }

  async assertNotificationAppeared(message: string): Promise<void> {
    await expect(this.page.locator(`text=${message}`)).toBeVisible();
  }

  async assertUserRole(email: string, role: 'ADMIN' | 'USER'): Promise<void> {
    const userRow = await this.getUserRowByEmail(email);
    await expect(userRow.locator(`text=${role}`)).toBeVisible();
  }

  async assertUserDivision(email: string, division: string): Promise<void> {
    const userRow = await this.getUserRowByEmail(email);
    await expect(userRow.locator(`text=${division}`)).toBeVisible();
  }

  async changeUserRole(email: string, newRole: 'ADMIN' | 'USER'): Promise<void> {
    const userRow = await this.getUserRowByEmail(email);
    await userRow.locator('select').selectOption(newRole);
    await this.page.waitForTimeout(1000);
  }
}
