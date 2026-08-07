import { Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  private readonly emailInput = this.page.getByPlaceholder('Email');
  private readonly passwordInput = this.page.getByPlaceholder('Password');
  private readonly signInButton = this.page.getByRole('button', { name: 'Sign in' });
  private readonly errorList = this.page.locator('.error-messages');

  constructor(page: Page) {
    super(page);
  }

  async open(): Promise<void> {
    await this.goto('/login');
  }

  async login(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.signInButton.click();
  }

  async expectLoginError(message: string | RegExp): Promise<void> {
    await expect(this.errorList).toContainText(message);
  }
}
