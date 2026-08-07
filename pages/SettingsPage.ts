import { Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export interface SettingsUpdate {
  imageUrl?: string;
  username?: string;
  bio?: string;
  email?: string;
  newPassword?: string;
}

export class SettingsPage extends BasePage {
  private readonly imageUrlInput = this.page.getByPlaceholder('URL of profile picture');
  private readonly usernameInput = this.page.getByPlaceholder('Username');
  private readonly bioTextarea = this.page.getByPlaceholder('Short bio about you');
  private readonly emailInput = this.page.getByPlaceholder('Email');
  private readonly passwordInput = this.page.getByPlaceholder('New Password');
  private readonly updateButton = this.page.getByRole('button', { name: 'Update Settings' });
  private readonly errorList = this.page.locator('.error-messages');

  constructor(page: Page) {
    super(page);
  }

  async open(): Promise<void> {
    await this.goto('/settings');
  }

  async updateSettings(update: SettingsUpdate): Promise<void> {
    if (update.imageUrl !== undefined) await this.imageUrlInput.fill(update.imageUrl);
    if (update.username !== undefined) await this.usernameInput.fill(update.username);
    if (update.bio !== undefined) await this.bioTextarea.fill(update.bio);
    if (update.email !== undefined) await this.emailInput.fill(update.email);
    if (update.newPassword !== undefined) await this.passwordInput.fill(update.newPassword);
    await this.updateButton.click();
  }

  async expectUsernameValue(expected: string): Promise<void> {
    await expect(this.usernameInput).toHaveValue(expected);
  }

  async expectBioValue(expected: string): Promise<void> {
    await expect(this.bioTextarea).toHaveValue(expected);
  }

  async expectValidationError(message: string | RegExp): Promise<void> {
    await expect(this.errorList).toContainText(message);
  }
}
