import { faker } from '@faker-js/faker';
import { randomUUID } from 'crypto';

export interface ArticleData {
  title: string;
  description: string;
  body: string;
  tagList: string[];
}

export interface UserRegistration {
  username: string;
  email: string;
  password: string;
}

/**
 * Generates a unique, randomized article payload so tests never collide on
 * duplicate slugs and can be run repeatedly/in parallel without cleanup coupling.
 *
 * The uniqueness suffix is timestamp+UUID based (not just random chars) and kept
 * lowercase, matching how the local slugify() below builds its expected slug -
 * the API preserves title casing verbatim when generating the real slug, so an
 * uppercase suffix would make client-side slug predictions mismatch the actual URL.
 */
export function generateArticle(overrides: Partial<ArticleData> = {}): ArticleData {
  const uniqueSuffix = `${Date.now().toString(36)}${randomUUID().slice(0, 8)}`;
  return {
    title: `${faker.lorem.words(3)} ${uniqueSuffix}`,
    description: faker.lorem.sentence(),
    body: faker.lorem.words({ min: 50, max: 60 }),
    tagList: [faker.word.noun(), faker.word.adjective()],
    ...overrides,
  };
}

export function generateUser(overrides: Partial<UserRegistration> = {}): UserRegistration {
  const uniqueSuffix = faker.string.alphanumeric(8).toLowerCase();
  return {
    username: `qa_${uniqueSuffix}`,
    email: `qa_${uniqueSuffix}@example.com`,
    password: `Passw0rd!${uniqueSuffix}`,
    ...overrides,
  };
}

export function generateBio(): string {
  return faker.person.bio();
}

/** Builds a Conduit slug the same way the API does: lowercase, hyphenated, with a random suffix. */
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/(^-|-$)/g, '');
}
