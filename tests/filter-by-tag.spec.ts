import { test, expect } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { generateArticle } from '../utils/test-data';
import { ApiClient } from '../utils/api-client';

test.describe('Filter Articles by Tag', () => {
  let api: ApiClient;

  test.beforeEach(async () => {
    const token = ApiClient.tokenFromStorageState();
    api = await ApiClient.create(token);
  });

  test.afterEach(async () => {
    await api.dispose();
  });

  test('clicking a tag filters the feed to only articles with that tag @positive', async ({ page }) => {
    // Only tags already listed in the "Popular Tags" sidebar are clickable in
    // this app - an article preview's own tag is a plain, non-interactive <li>
    // nested inside the preview's link to the article, not a filter control -
    // so the article must reuse an existing tag rather than a brand-new one.
    const [existingTag] = await api.listTags();
    const article = generateArticle({ tagList: [existingTag] });
    const { slug } = await api.createArticle(article);

    const homePage = new HomePage(page);
    await homePage.open();

    // The tag feed is sorted newest-first, so the article just created is first
    // regardless of how many other articles already share this tag.
    await homePage.filterByTag(existingTag);

    await homePage.expectActiveTabIs(existingTag);
    await homePage.expectAllVisibleArticlesHaveTag(existingTag);
    await homePage.expectArticleVisibleInFeed(article.title);

    // Functional/data correctness cross-check against the API's own tag filter.
    const apiResults = await api.listArticlesByTag(existingTag);
    expect(apiResults.some((a) => a.slug === slug)).toBe(true);
    expect(apiResults.every((a) => a.tagList.includes(existingTag))).toBe(true);

    await api.deleteArticle(slug);
  });

  test('a tag with no articles returns an empty result set @negative', async ({ page }) => {
    const neverUsedTag = `nonexistent-tag-${Date.now()}`;

    // There is no dedicated route/query-param for tag filtering in this SPA and
    // a tag with zero articles can never render a clickable pill in the UI, so
    // the meaningful edge-case assertion here is functional: the API must
    // resolve this gracefully (empty array, not an error) for a tag that has
    // never been used, which is what backs the UI's "No articles are here...
    // yet." empty state whenever a filtered feed is empty.
    const results = await api.listArticlesByTag(neverUsedTag);
    expect(results).toEqual([]);

    const homePage = new HomePage(page);
    await homePage.open();
    await homePage.expectActiveTabIs('Global Feed');
  });
});
