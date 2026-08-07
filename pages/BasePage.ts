import { Page } from '@playwright/test';
import { BASE_URL } from '../utils/constants';

export class BasePage {
  constructor(protected readonly page: Page) {}

  async goto(path = '/'): Promise<void> {
    await this.page.goto(`${BASE_URL}${path}`);
  }

  /** Generic small-retry wait for elements that can render asynchronously
   *  after an API call resolves (feed refresh, banner updates, etc.). */
  async waitForToast(text: string | RegExp) {
    await this.page.getByText(text).first().waitFor({ state: 'visible' });
  }
}
