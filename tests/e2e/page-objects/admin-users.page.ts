import { Page, expect } from '@playwright/test';

export class AdminUsersPage {
  readonly page: Page;
  readonly pageTitle: string;
  readonly inviteButton: string;
  readonly refreshButton: string;
  readonly searchInput: string;
  readonly filterAllStatusButton: string;
  readonly filterAllRolesButton: string;
  readonly filterActiveButton: string;
  readonly filterBannedButton: string;
  readonly filterPendingButton: string;
  readonly filterDeletedButton: string;
  readonly filterAdminButton: string;
  readonly filterUserButton: string;
  readonly clearFiltersButton: string;
  readonly divisionSelect: string;
  readonly userTable: string;
  readonly userTableRow: string;
  readonly paginationNext: string;
  readonly paginationPrev: string;
  readonly inviteModal: string;
  readonly inviteEmailInput: string;
  readonly inviteRoleSelect: string;
  readonly inviteDivisionSelect: string;
  readonly inviteSubmitButton: string;

  constructor(page: Page) {
    this.page = page;
    this.pageTitle = 'h1:has-text("User Management")';
    this.inviteButton = 'button:has-text("Invite User")';
    this.refreshButton = 'button:has-text("Refresh")';
    this.searchInput = 'input[placeholder*="Search"]';
    this.filterAllStatusButton = 'button:has-text("All statuses")';
    this.filterAllRolesButton = 'button:has-text("All roles")';
    this.filterActiveButton = 'button:has-text("Active")';
    this.filterBannedButton = 'button:has-text("Banned")';
    this.filterPendingButton = 'button:has-text("Pending")';
    this.filterDeletedButton = 'button:has-text("Deleted")';
    this.filterAdminButton = 'button:has-text("Admins")';
    this.filterUserButton = 'button:has-text("Users")';
    this.clearFiltersButton = 'button:has-text("Clear")';
    this.divisionSelect = 'select[name="division_id"], [role="combobox"]';
    this.userTable = 'table';
    this.userTableRow = 'tbody tr';
    this.paginationNext = 'button:has-text("Next")';
    this.paginationPrev = 'button:has-text("Previous")';
    this.inviteModal = '[role="dialog"]';
    this.inviteEmailInput = 'input[type="email"]';
    this.inviteRoleSelect = 'select:near(:text("Role"))';
    this.inviteDivisionSelect = 'select:near(:text("Division"))';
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

  async inviteUser(email: string, role: 'ADMIN' | 'USER', divisionId?: string): Promise<void> {
    await this.clickInviteUser();
    await this.page.fill(this.inviteEmailInput, email);
    await this.page.selectOption(this.inviteRoleSelect, role);
    if (divisionId) {
      await this.page.selectOption(this.inviteDivisionSelect, divisionId);
    }
    await this.page.click(this.inviteSubmitButton);
    await this.page.waitForTimeout(1000);
  }

  async searchUsers(searchTerm: string): Promise<void> {
    await this.page.fill(this.searchInput, searchTerm);
    await this.page.press(this.searchInput, 'Enter');
    await this.page.waitForTimeout(500);
  }

  async filterByRole(role: 'ALL' | 'ADMIN' | 'USER'): Promise<void> {
    const filterMap = {
      'ALL': this.filterAllRolesButton,
      'ADMIN': this.filterAdminButton,
      'USER': this.filterUserButton,
    };
    await this.page.click(filterMap[role]);
    await this.page.waitForTimeout(500);
  }

  async filterByStatus(status: 'ALL' | 'ACTIVE' | 'BANNED' | 'PENDING' | 'DELETED'): Promise<void> {
    const filterMap = {
      'ALL': this.filterAllStatusButton,
      'ACTIVE': this.filterActiveButton,
      'BANNED': this.filterBannedButton,
      'PENDING': this.filterPendingButton,
      'DELETED': this.filterDeletedButton,
    };
    await this.page.click(filterMap[status]);
    await this.page.waitForTimeout(500);
  }

  async clearFilters(): Promise<void> {
    await this.page.click(this.clearFiltersButton);
    await this.page.waitForTimeout(500);
  }

  async getUserRowByEmail(email: string) {
    return this.page.locator(this.userTableRow, { hasText: email });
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
    await expect(this.page.locator('text=No users found')).toBeVisible();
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
