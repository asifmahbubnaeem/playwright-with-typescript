import { test, expect } from '@playwright/test';
import { EditorPage } from '../pages/EditorPage';
import { ArticlePage } from '../pages/ArticlePage';
import { HomePage } from '../pages/HomePage';
import { generateArticle, slugify } from '../utils/test-data';
import { ApiClient } from '../utils/api-client';

test.describe('Create New Article', () => {
  test('user can publish a new article and is redirected to it with correct data @positive', async ({ page }) => {
    const article = generateArticle();
    const editorPage = new EditorPage(page);
    const articlePage = new ArticlePage(page);

    await editorPage.openNew();
    await editorPage.fillArticle(article);
    await editorPage.publish();

    // Functional correctness: redirect to the new article's own URL/slug.
    await page.waitForURL(/\/article\//);
    await expect(page).toHaveURL(new RegExp(slugify(article.title)));

    // Visual/data correctness: title, body and tags are rendered on the page.
    await articlePage.expectTitle(article.title);
    await articlePage.expectBodyContains(article.body);
    for (const tag of article.tagList) {
      await articlePage.expectTagVisible(tag);
    }

    // Data persistence: confirm via API that it was actually saved, not just rendered client-side.
    const token = ApiClient.tokenFromStorageState();
    const api = await ApiClient.create(token);
    const slug = new URL(page.url()).pathname.split('/').pop()!;
    const saved = await api.getArticle(slug);
    expect(saved.title).toBe(article.title);
    expect(saved.body).toBe(article.body);
    await api.deleteArticle(slug); // cleanup
    await api.dispose();
  });

  test('publishing with an empty title shows a validation error and does not navigate away @negative', async ({ page }) => {
    const article = generateArticle({ title: '' });
    const editorPage = new EditorPage(page);

    await editorPage.openNew();
    await editorPage.fillArticle(article);
    await editorPage.publish();

    await editorPage.expectValidationError(/title/i);
    await expect(page).toHaveURL(/\/editors$/);
  });

  test('publishing with an empty body shows a validation error @negative', async ({ page }) => {
    const article = generateArticle({ body: '' });
    const editorPage = new EditorPage(page);

    await editorPage.openNew();
    await editorPage.fillArticle(article);
    await editorPage.publish();

    await editorPage.expectValidationError(/body/i);
    await expect(page).toHaveURL(/\/editors$/);
  });
});
