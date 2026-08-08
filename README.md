# Conduit Playwright E2E Framework

Playwright + TypeScript end-to-end test suite for [conduit.bondaracademy.com](https://conduit.bondaracademy.com/), the Angular "RealWorld" reference app.

## Scenarios covered

| # | Scenario | File | Positive | Negative |
|---|----------|------|----------|----------|
| 1 | Create New Article | `tests/create-article.spec.ts` | ✅ | ✅ empty title / empty body |
| 2 | Edit Article (API pre-condition) | `tests/edit-article.spec.ts` | ✅ | ✅ empty title on edit |
| 3 | Delete Article (API pre-condition) | `tests/delete-article.spec.ts` | ✅ | ✅ stale/already-deleted article |
| 4 | Filter Articles by Tag | `tests/filter-by-tag.spec.ts` | ✅ | ✅ tag with zero matches |
| 5 | Update User Settings | `tests/update-settings.spec.ts` | ✅ | ✅ invalid email format |

## Architecture

```
fixtures/auth.setup.ts   # runs once per test run: registers a throwaway user via
                          # API, logs in through the real UI, saves storageState
pages/                    # Page Object Model - one class per screen/component
utils/api-client.ts        # REST client for setup/teardown/data-assertions
utils/test-data.ts         # Faker-based dynamic data generators
utils/constants.ts         # URLs, timeouts, storage paths
tests/                     # one spec file per scenario
playwright.config.ts       # projects, reporters, tracing, parallelism
```

### Session management
`fixtures/auth.setup.ts` is wired as a Playwright **setup project** that every
browser project (`chromium`, `firefox`, `webkit`) declares as a `dependency`.
It logs in once and writes `playwright/.auth/user.json` (cookies + the
`jwtToken` the Angular app keeps in `localStorage`). Every test then launches
its browser context with that `storageState` already loaded — no test logs in
through the UI itself, which removes the slowest and flakiest step from every
spec.

### API pre-conditions
`utils/api-client.ts` wraps Playwright's `APIRequestContext` against Conduit's
REST API (`/articles`, `/user`, `/tags`, ...). It reuses the same JWT the UI
session holds (`ApiClient.tokenFromStorageState()`), so "create the article via
API as a pre-condition" tests are provably acting on the same logged-in user
the UI test then exercises.

### Resilience
- Locators favor `getByRole` / `getByPlaceholder` (matches accessible name/
  role, survives class-name/styling churn) over brittle CSS chains.
- The tag-filter test clicks the tag pill on the freshly created article's own
  preview card (Global Feed is sorted newest-first) instead of depending on
  the "Popular Tags" sidebar, which only shows a rotating subset and would be
  flaky for a brand-new tag.
- `expect(...).toPass()` / built-in auto-retrying assertions are used where a
  UI state depends on an async API round-trip.

### Dynamic data
All articles, users, bios and tags are generated per-test with
`@faker-js/faker` plus a random suffix, so tests are parallel-safe and never
collide on duplicate slugs/usernames.

## Setup

```bash
npm install
npx playwright install --with-deps
cp .env.example .env   # optional - defaults already point at the public site
```

## Running

```bash
npm test                    # all browsers, parallel
npm run test:chromium       # single browser
npm run test:ui             # Playwright UI mode
npm run test:headed
```

## Reports

```bash
npm run report:html                 # opens the Playwright HTML report
npm run report:allure:generate       # builds ./allure-report from allure-results
npm run report:allure:open
```

Traces (`trace: 'on-first-retry'`), screenshots and video are captured
automatically on failure and land in `test-results/`, and are uploaded as CI
artifacts (see below) for post-mortem debugging without re-running locally.

## CI/CD

`.github/workflows/playwright.yml` runs on every push/PR to `main`:
- matrix across Chromium / Firefox / WebKit (parallel jobs)
- installs only the browser needed per matrix leg
- uploads the HTML report, Allure results, and (on failure) traces as build
  artifacts for each browser