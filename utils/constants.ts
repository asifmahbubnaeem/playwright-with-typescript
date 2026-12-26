import * as dotenv from 'dotenv';
dotenv.config();

export const BASE_URL = process.env.BASE_URL ?? 'https://conduit.bondaracademy.com';
// Trailing slash is required: Playwright's APIRequestContext resolves a baseURL
// with a path segment (e.g. "/api") + a leading-slash relative URL (e.g. "/articles")
// per WHATWG URL rules, which replaces the whole path and silently drops "/api".
// A trailing slash on the base + no leading slash on relative paths avoids that.
const rawApiBaseUrl = process.env.API_BASE_URL ?? 'https://conduit-api.bondaracademy.com/api';
export const API_BASE_URL = rawApiBaseUrl.endsWith('/') ? rawApiBaseUrl : `${rawApiBaseUrl}/`;

// When all three are set, auth.setup.ts logs in with this fixed account instead of
// registering a fresh random one. Leave any of them blank to auto-register instead.
export const FIXED_USER_EMAIL = process.env.USER_EMAIL;
export const FIXED_USER_PASSWORD = process.env.USER_PASSWORD;
export const FIXED_USER_USERNAME = process.env.USER_USERNAME;

// Path where the authenticated storage state (localStorage JWT + cookies) is persisted
// so every test project can reuse the same logged-in session instead of logging in per test.
export const AUTH_FILE = 'playwright/.auth/user.json';

// The Conduit (Angular RealWorld) SPA persists its JWT under this localStorage key.
export const JWT_LOCAL_STORAGE_KEY = 'jwt-token';

export const DEFAULT_TIMEOUT = 15_000;
