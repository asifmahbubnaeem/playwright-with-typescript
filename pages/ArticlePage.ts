import { Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { BASE_URL } from '../utils/constants';

export class ArticlePage extends BasePage {
  private readonly title = this.page.locator('h1');
  private readonly body = this.page.locator('.article-content');
  private readonly deleteButton = this.page.getByRole('button', { name: /Delete Article/i }).first();
  private readonly tagPills = this.page.locator('.tag-list li');

  constructor(page: Page) {
    super(page);
  }

  async openBySlug(slug: string): Promise<void> {
    await this.goto(`/article/${slug}`);
  }

  async expectTitle(expected: string): Promise<void> {
    await expect(this.title).toHaveText(expected);
  }

  async expectBodyContains(expected: string): Promise<void> {
    await expect(this.body).toContainText(expected.slice(0, 30));
  }

  async expectUrlContainsSlug(slug: string): Promise<void> {
    await expect(this.page).toHaveURL(new RegExp(`${BASE_URL}/article/${slug}`));
  }

  async deleteArticle(): Promise<void> {
    await this.deleteButton.click();
  }

  async expectTagVisible(tag: string): Promise<void> {
    await expect(this.tagPills.getByText(tag, { exact: true })).toBeVisible();
  }
}
