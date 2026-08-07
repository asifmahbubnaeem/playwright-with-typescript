import { Page, expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { ArticleData } from '../utils/test-data';

export class EditorPage extends BasePage {
  private readonly titleInput = this.page.getByPlaceholder('Article Title');
  private readonly descriptionInput = this.page.getByPlaceholder("What's this article about?");
  private readonly bodyTextarea = this.page.getByPlaceholder('Write your article (in markdown)');
  private readonly tagsInput = this.page.getByPlaceholder('Enter tags');
  private readonly publishButton = this.page.getByRole('button', { name: 'Publish Article' });
  private readonly errorList = this.page.locator('.error-messages');

  constructor(page: Page) {
    super(page);
  }

  async openNew(): Promise<void> {
    await this.goto('/editor');
  }

  async openEdit(slug: string): Promise<void> {
    await this.goto(`/editor/${slug}`);
    // The form is populated asynchronously from a GET for the article's
    // current data. Filling fields before that patch resolves lets it arrive
    // late and silently overwrite the new values with the stale originals.
    await expect(this.titleInput).not.toHaveValue('', { timeout: 15_000 });
  }

  async fillArticle(article: Partial<ArticleData>): Promise<void> {
    if (article.title !== undefined) {
      await this.titleInput.fill(article.title);
    }
    if (article.description !== undefined) {
      await this.descriptionInput.fill(article.description);
    }
    if (article.body !== undefined) {
      await this.bodyTextarea.fill(article.body);
    }
    if (article.tagList) {
      for (const tag of article.tagList) {
        await this.tagsInput.fill(tag);
        await this.tagsInput.press('Enter');
      }
    }
  }

  async publish(): Promise<void> {
    await this.publishButton.click();
  }

  async expectValidationError(message: string | RegExp): Promise<void> {
    await expect(this.errorList).toContainText(message);
  }
}
