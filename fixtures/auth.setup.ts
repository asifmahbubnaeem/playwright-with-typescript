import { test as setup } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { ApiClient } from '../utils/api-client';
import { generateUser } from '../utils/test-data';
import { LoginPage } from '../pages/LoginPage';
import { AUTH_FILE, FIXED_USER_EMAIL, FIXED_USER_PASSWORD, FIXED_USER_USERNAME } from '../utils/constants';

/**
 * Runs once before all test projects (see the "setup" project + "dependencies"
 * wiring in playwright.config.ts). It logs a user in through the real UI once
 * and persists the resulting storageState (cookies + localStorage JWT) to disk.
 * Every subsequent test/project loads that storageState instead of re-logging in,
 * which is the "session management / reuse authenticated sessions" requirement.
 *
 * If USER_EMAIL/USER_PASSWORD/USER_USERNAME are set in .env, that fixed account
 * is used (login only, no registration). Otherwise a throwaway user is
 * registered via the API (fast, no UI flakiness) for this run.
 */
setup('authenticate', async ({ page }) => {
  const useFixedAccount = Boolean(FIXED_USER_EMAIL && FIXED_USER_PASSWORD && FIXED_USER_USERNAME);
  const user = useFixedAccount
    ? { username: FIXED_USER_USERNAME!, email: FIXED_USER_EMAIL!, password: FIXED_USER_PASSWORD! }
    : generateUser();

  if (!useFixedAccount) {
    const api = await ApiClient.create();
    await api.registerUser(user);
    await api.dispose();
  }

  // Persist the credentials used for this run so tests needing a *second*
  // API-authenticated client (e.g. article preconditions) can log in again.
  fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
  fs.writeFileSync(
    path.join(path.dirname(AUTH_FILE), 'credentials.json'),
    JSON.stringify(user, null, 2)
  );

  const loginPage = new LoginPage(page);
  await loginPage.open();
  await loginPage.login(user.email, user.password);

  await page.waitForURL('**/');
  await page.context().storageState({ path: AUTH_FILE });
});
