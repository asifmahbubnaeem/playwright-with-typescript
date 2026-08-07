import { test, expect } from '@playwright/test';
import { SettingsPage } from '../pages/SettingsPage';
import { generateBio } from '../utils/test-data';
import { ApiClient } from '../utils/api-client';

test.describe('Update User Settings', () => {
  test('user can update their bio and see it persisted @positive', async ({ page }) => {
    // KNOWN APP BUG (confirmed 2026-08-08): the Settings form never renders
    // the fetched profile back into its fields (bio/username/email/image all
    // stay blank), even though PUT /api/user and the follow-up GET /api/user
    // both correctly persist/return the new bio - verified via network capture.
    // Left failing intentionally so it flips to an unexpected pass (Playwright
    // flags this) if the app is ever fixed, as a signal to remove test.fail().
    test.fail();

    // Only bio/image are changed here (not username/email/password) so this test
    // cannot disturb the shared authenticated identity that other parallel
    // specs in this run rely on for login/session reuse.
    const newBio = generateBio();
    const settingsPage = new SettingsPage(page);

    await settingsPage.open();
    await settingsPage.updateSettings({ bio: newBio });

    // Redirect assertion: Conduit navigates to the user's profile after a successful update.
    await page.waitForURL(/\/profile\//);

    // Data persistence: reload settings and confirm the field still reflects the change.
    await settingsPage.open();
    await settingsPage.expectBioValue(newBio);

    // Cross-check against the API as the source of truth.
    const token = ApiClient.tokenFromStorageState();
    const api = await ApiClient.create(token);
    const me = await api.getCurrentUser();
    expect(me.bio).toBe(newBio);
    await api.dispose();
  });

  test('user can update their username and see it reflected on their profile @positive', async ({ page }) => {
    // Unlike bio (see the known-bug test above), a username change is
    // verifiable straight off the post-save redirect - the profile page and
    // nav bar render it correctly, so this doesn't depend on the Settings
    // form's broken re-population and can assert real, passing behaviour.
    const settingsPage = new SettingsPage(page);
    const token = ApiClient.tokenFromStorageState();
    const api = await ApiClient.create(token);
    const before = await api.getCurrentUser();
    const newUsername = `qa_${Date.now()}`;

    try {
      await settingsPage.open();
      await settingsPage.updateSettings({ username: newUsername });

      // Redirect assertion: Conduit navigates to the (now renamed) user's profile after a successful update.
      await page.waitForURL(new RegExp(`/profile/${newUsername}$`));
      await expect(page.locator('.user-info h4')).toHaveText(newUsername);

      // Cross-check against the API as the source of truth.
      const me = await api.getCurrentUser();
      expect(me.username).toBe(newUsername);
    } finally {
      // Restore the shared fixed account's real username regardless of outcome -
      // auth.setup.ts's login relies on the identity other parallel specs expect.
      await api.updateCurrentUser({ username: before.username });
      await api.dispose();
    }
  });

  test('setting an email without an "@" shows a validation error and does not save @negative', async ({ page }) => {
    // KNOWN APP BUG (confirmed 2026-08-08): this app has no email format
    // validation at all, client or server side - PUT /api/user accepts and
    // persists a syntactically invalid email with 200 OK (verified directly
    // against the API). Left failing intentionally so it flips to an
    // unexpected pass (Playwright flags this) if validation is ever added,
    // as a signal to remove test.fail().
    test.fail();

    const settingsPage = new SettingsPage(page);
    const token = ApiClient.tokenFromStorageState();
    const api = await ApiClient.create(token);
    const before = await api.getCurrentUser();

    try {
      // Unique per run: a shared literal string would coincidentally "fail to
      // save" via a duplicate-email constraint instead of actually exercising
      // (the total absence of) format validation.
      await settingsPage.open();
      await settingsPage.updateSettings({ email: `not-a-valid-email-${Date.now()}` });

      await settingsPage.expectValidationError(/email/i);
      await expect(page).toHaveURL(/\/settings$/);

      const after = await api.getCurrentUser();
      expect(after.email).toBe(before.email);
    } finally {
      // The app persists the malformed email (the bug under test), so restore
      // the shared fixed account's real email regardless of outcome -
      // auth.setup.ts depends on it for every subsequent test run.
      await api.updateCurrentUser({ email: before.email });
      await api.dispose();
    }
  });
});
