import { test, expect } from '@playwright/test';
import { EditorPage } from '../pages/EditorPage';
import { ArticlePage } from '../pages/ArticlePage';
import { generateArticle } from '../utils/test-data';
import { ApiClient } from '../utils/api-client';

test.describe('Edit Article', () => {
  let api: ApiClient;
  let slug: string;
  let originalArticle: ReturnType<typeof generateArticle>;

  test.beforeEach(async () => {
    // Pre-condition created via API: faster and decoupled from the UI-under-test.
    const token = ApiClient.tokenFromStorageState();
    api = await ApiClient.create(token);
    originalArticle = generateArticle();
    const created = await api.createArticle(originalArticle);
    slug = created.slug;
  });

  test.afterEach(async () => {
    await api.deleteArticle(slug).catch(() => undefined);
    await api.dispose();
  });

  test('user can edit an existing article and changes persist @positive', async ({ page }) => {
    const editorPage = new EditorPage(page);
    const articlePage = new ArticlePage(page);
    const updated = generateArticle();

    await editorPage.openEdit(slug);
    await editorPage.fillArticle({ title: updated.title, description: updated.description, body: updated.body });
    await editorPage.publish();

    await page.waitForURL(/\/article\//);
    const newSlug = new URL(page.url()).pathname.split('/').pop()!;
    slug = newSlug; // slug changes when title changes, keep afterEach cleanup accurate

    await articlePage.expectTitle(updated.title);
    await articlePage.expectBodyContains(updated.body);

    // Data persistence check via API, independent of the UI render path.
    const saved = await api.getArticle(newSlug);
    expect(saved.title).toBe(updated.title);
    expect(saved.body).toBe(updated.body);
  });

  test('clearing the title before saving leaves the article unchanged @negative', async ({ page }) => {
    // Unlike the create form, the edit form shows no client-side validation
    // error for a blank title: the app submits it anyway, the API silently
    // ignores the empty field (title keeps its previous value), and the user
    // is navigated to the article as if the save succeeded. The meaningful
    // guarantee to assert here is that no data was actually lost.
    const editorPage = new EditorPage(page);
    const articlePage = new ArticlePage(page);

    await editorPage.openEdit(slug);
    await editorPage.fillArticle({ title: '' });
    await editorPage.publish();

    await page.waitForURL(/\/article\//);
    await articlePage.expectTitle(originalArticle.title);

    const stillOriginal = await api.getArticle(slug);
    expect(stillOriginal.title).toBe(originalArticle.title);
  });
});
