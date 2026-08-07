import { test, expect } from '@playwright/test';
import { ArticlePage } from '../pages/ArticlePage';
import { HomePage } from '../pages/HomePage';
import { generateArticle } from '../utils/test-data';
import { ApiClient } from '../utils/api-client';

test.describe('Delete Article', () => {
  let api: ApiClient;

  test.beforeEach(async () => {
    const token = ApiClient.tokenFromStorageState();
    api = await ApiClient.create(token);
  });

  test.afterEach(async () => {
    await api.dispose();
  });

  test('user can delete their own article and it disappears from the feed @positive', async ({ page }) => {
    const article = generateArticle();
    const { slug } = await api.createArticle(article);

    const articlePage = new ArticlePage(page);
    const homePage = new HomePage(page);

    await articlePage.openBySlug(slug);
    await articlePage.expectTitle(article.title);

    await articlePage.deleteArticle();

    // Redirect assertion: Conduit sends the user back to the home feed after deletion.
    await page.waitForURL(/\/$/);

    // Data correctness: article no longer exists server-side.
    await expect(async () => {
      await expect(api.getArticle(slug)).rejects.toThrow();
    }).toPass();

    // Visual correctness: it should not resurface in the global feed.
    await homePage.open();
    const stillThere = await page.locator('.article-preview').getByText(article.title).count();
    expect(stillThere).toBe(0);
  });

  test('navigating to an already-deleted article does not crash the app @negative', async ({ page }) => {
    const article = generateArticle();
    const { slug } = await api.createArticle(article);
    await api.deleteArticle(slug); // delete up-front via API to simulate stale link

    const articlePage = new ArticlePage(page);
    await articlePage.openBySlug(slug);

    // The article fetch 404s, so the SPA redirects to the home feed rather than
    // showing a broken/blank page - it should not render the deleted article's
    // content there either.
    await page.waitForURL(/\/$/);
    await expect(page.locator('.article-preview')).not.toContainText(article.title);
  });
});
