import { APIRequestContext, request } from '@playwright/test';
import * as fs from 'fs';
import { API_BASE_URL, AUTH_FILE, JWT_LOCAL_STORAGE_KEY } from './constants';
import { ArticleData, UserRegistration } from './test-data';

export interface ConduitUser {
  email: string;
  token: string;
  username: string;
  bio: string;
  image: string;
}

/**
 * Thin wrapper around Conduit's REST API. Used to set up/tear down state
 * (e.g. "create the article via API as a pre-condition") so UI tests stay
 * focused on the behaviour under test rather than repeating setup steps
 * through the UI, which would be slower and more brittle.
 */
export class ApiClient {
  private constructor(private readonly context: APIRequestContext, public readonly token?: string) {}

  static async create(token?: string): Promise<ApiClient> {
    const context = await request.newContext({
      baseURL: API_BASE_URL,
      extraHTTPHeaders: token ? { Authorization: `Token ${token}` } : undefined,
    });
    return new ApiClient(context, token);
  }

  /** Reads the JWT that auth.setup.ts persisted into storageState, so API calls
   *  reuse the exact same authenticated session as the UI tests. */
  static tokenFromStorageState(path: string = AUTH_FILE): string {
    const raw = fs.readFileSync(path, 'utf-8');
    const state = JSON.parse(raw);
    for (const origin of state.origins ?? []) {
      const entry = origin.localStorage?.find((item: { name: string }) => item.name === JWT_LOCAL_STORAGE_KEY);
      if (entry) return entry.value;
    }
    throw new Error(`Could not find "${JWT_LOCAL_STORAGE_KEY}" in storage state at ${path}`);
  }

  async registerUser(user: UserRegistration): Promise<ConduitUser> {
    const response = await this.context.post('users', {
      data: { user: { username: user.username, email: user.email, password: user.password } },
    });
    if (!response.ok()) {
      throw new Error(`User registration failed: ${response.status()} ${await response.text()}`);
    }
    return (await response.json()).user;
  }

  async login(email: string, password: string): Promise<ConduitUser> {
    const response = await this.context.post('users/login', { data: { user: { email, password } } });
    if (!response.ok()) {
      throw new Error(`Login failed: ${response.status()} ${await response.text()}`);
    }
    return (await response.json()).user;
  }

  async createArticle(article: ArticleData): Promise<{ slug: string }> {
    const response = await this.context.post('articles', { data: { article } });
    if (!response.ok()) {
      throw new Error(`Article creation failed: ${response.status()} ${await response.text()}`);
    }
    const body = await response.json();
    return { slug: body.article.slug };
  }

  async getArticle(slug: string) {
    const response = await this.context.get(`articles/${slug}`);
    if (!response.ok()) {
      throw new Error(`Get article failed: ${response.status()} ${await response.text()}`);
    }
    return (await response.json()).article;
  }

  async deleteArticle(slug: string): Promise<void> {
    const response = await this.context.delete(`articles/${slug}`);
    if (!response.ok() && response.status() !== 404) {
      throw new Error(`Article deletion failed: ${response.status()} ${await response.text()}`);
    }
  }

  async getCurrentUser(): Promise<ConduitUser> {
    const response = await this.context.get('user');
    if (!response.ok()) {
      throw new Error(`Get current user failed: ${response.status()} ${await response.text()}`);
    }
    return (await response.json()).user;
  }

  async updateCurrentUser(update: Partial<{ email: string; bio: string; username: string; image: string }>): Promise<ConduitUser> {
    const response = await this.context.put('user', { data: { user: update } });
    if (!response.ok()) {
      throw new Error(`Update current user failed: ${response.status()} ${await response.text()}`);
    }
    return (await response.json()).user;
  }

  async listTags(): Promise<string[]> {
    const response = await this.context.get('tags');
    if (!response.ok()) {
      throw new Error(`List tags failed: ${response.status()} ${await response.text()}`);
    }
    return (await response.json()).tags as string[];
  }

  async listArticlesByTag(tag: string) {
    const response = await this.context.get(`articles?tag=${encodeURIComponent(tag)}`);
    if (!response.ok()) {
      throw new Error(`List by tag failed: ${response.status()} ${await response.text()}`);
    }
    return (await response.json()).articles as Array<{ slug: string; tagList: string[] }>;
  }

  async dispose(): Promise<void> {
    await this.context.dispose();
  }
}
