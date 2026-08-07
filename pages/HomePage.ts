import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  private readonly yourFeedTab = this.page.getByRole('link', { name: 'Your Feed' });
  private readonly globalFeedTab = this.page.getByRole('link', { name: 'Global Feed' });
  // Only the sidebar renders clickable tag links (<a class="tag-pill">) - an
  // article preview's own tag is a plain, non-interactive <li> nested inside
  // the preview's link to the article itself, so it can't be used as a filter.
  private readonly sidebarTags = this.page.locator('.sidebar a.tag-pill');
  private readonly activeFeedTab = this.page.locator('.feed-toggle .nav-link.active');
  private readonly articlePreviews = this.page.locator('.article-preview');
  private readonly loadingIndicator = this.page.getByText('Loading articles...');

  constructor(page: Page) {
    super(page);
  }

  async open(): Promise<void> {
    await this.goto('/');
    await this.waitForFeedToLoad();
  }

  /** The feed briefly renders a loading placeholder that shares the
   *  ".article-preview"/tab markup with the real content, which can make
   *  assertions run against a transient, not-yet-settled DOM state. */
  private async waitForFeedToLoad(): Promise<void> {
    await expect(this.loadingIndicator).toHaveCount(0, { timeout: 15_000 });
  }

  articleTitleLink(title: string): Locator {
    return this.page.locator('.article-preview').getByText(title, { exact: false });
  }

  async openArticleByTitle(title: string): Promise<void> {
    await this.articleTitleLink(title).first().click();
  }

  async filterByTag(tag: string): Promise<void> {
    await this.sidebarTags.getByText(tag, { exact: true }).click();
    await this.waitForFeedToLoad();
  }

  async expectActiveTabIs(tabName: string): Promise<void> {
    // The feed toggle always renders a 3rd, empty tab slot that's stuck with
    // the "active" class whenever no tag is selected, alongside the real
    // "Global Feed"/"Your Feed" tab - so the check is scoped by expected text
    // rather than assuming a single ".active" element exists.
    await expect(this.activeFeedTab.filter({ hasText: tabName })).toHaveCount(1);
  }

  async expectAllVisibleArticlesHaveTag(tag: string): Promise<void> {
    const count = await this.articlePreviews.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const tags = this.articlePreviews.nth(i).locator('.tag-list li, .tag-default');
      await expect(tags.getByText(tag, { exact: true })).toBeVisible();
    }
  }

  async expectArticleVisibleInFeed(title: string): Promise<void> {
    await expect(this.articleTitleLink(title).first()).toBeVisible();
  }
}
