import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { timingSafeStringEqual } from './auth-core';

const scrypt = promisify(scryptCallback) as (password: string, salt: Buffer, keylen: number, options: { N: number; r: number; p: number; maxmem: number }) => Promise<Buffer>;
const SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = await scrypt(password, salt, 64, SCRYPT);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64url')}$${derived.toString('base64url')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
  const [, n, r, p, saltValue, hashValue] = parts;
  try {
    const expected = Buffer.from(hashValue, 'base64url');
    const derived = await scrypt(password, Buffer.from(saltValue, 'base64url'), expected.length, {
      N: Number(n), r: Number(r), p: Number(p), maxmem: 64 * 1024 * 1024,
    });
    return derived.length === expected.length && timingSafeEqual(derived, expected);
  } catch { return false; }
}

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

export function isValidPasswordHash(value: string | undefined): boolean {
  if (!value) return false;
  const parts = value.split('$');
  return parts.length === 6 && parts[0] === 'scrypt' && parts.slice(1, 4).every((part) => /^\d+$/.test(part) && Number(part) > 0)
    && /^[A-Za-z0-9_-]{16,}$/.test(parts[4]) && /^[A-Za-z0-9_-]{32,}$/.test(parts[5])
    && !value.includes('replace-with');
}

function usableEnvPassword(): string | undefined {
  const password = process.env.AGENT_COMPANY_PASSWORD;
  if (!password || password.includes('replace-with')) return undefined;
  return password;
}

export function authConfigured(): boolean {
  return Boolean(process.env.AGENT_COMPANY_USERNAME?.trim() && (isValidPasswordHash(process.env.AGENT_COMPANY_PASSWORD_HASH) || (process.env.NODE_ENV !== 'production' && usableEnvPassword())));
}

export function setupTokenRequired(): boolean {
  return Boolean(process.env.AGENT_COMPANY_SETUP_TOKEN?.trim());
}

export function verifySetupToken(token: string | undefined): boolean {
  const expected = process.env.AGENT_COMPANY_SETUP_TOKEN?.trim();
  if (!expected) return true;
  return timingSafeStringEqual(token || '', expected);
}

export async function verifyCredentials(username: string, password: string): Promise<boolean> {
  const expectedUsername = normalizeUsername(process.env.AGENT_COMPANY_USERNAME || '');
  const usernameOk = timingSafeStringEqual(normalizeUsername(username), expectedUsername);
  let passwordOk = false;
  if (isValidPasswordHash(process.env.AGENT_COMPANY_PASSWORD_HASH)) {
    passwordOk = await verifyPassword(password, process.env.AGENT_COMPANY_PASSWORD_HASH!);
  } else if (process.env.NODE_ENV !== 'production' && usableEnvPassword()) {
    passwordOk = timingSafeStringEqual(password, usableEnvPassword()!);
  } else {
    // Spend comparable time when auth is not configured.
    await verifyPassword(password, await hashPassword('not-a-real-password'));
  }
  return usernameOk && passwordOk;
}

type Attempt = { count: number; resetAt: number; blockedUntil: number };
const attempts = new Map<string, Attempt>();
export function loginRateLimit(key: string, now = Date.now()): { allowed: boolean; retryAfterSeconds: number } {
  const current = attempts.get(key);
  if (!current || current.resetAt <= now) return { allowed: true, retryAfterSeconds: 0 };
  if (current.blockedUntil > now) return { allowed: false, retryAfterSeconds: Math.ceil((current.blockedUntil - now) / 1000) };
  return { allowed: true, retryAfterSeconds: 0 };
}
export function recordLoginFailure(key: string, now = Date.now()): void {
  const current = attempts.get(key);
  const next: Attempt = !current || current.resetAt <= now
    ? { count: 1, resetAt: now + 15 * 60 * 1000, blockedUntil: 0 }
    : { ...current, count: current.count + 1 };
  if (next.count >= 5) next.blockedUntil = now + Math.min(15 * 60 * 1000, 30 * 1000 * 2 ** (next.count - 5));
  attempts.set(key, next);
}
export function clearLoginFailures(key: string): void { attempts.delete(key); }
export function resetLoginRateLimitForTests(): void { attempts.clear(); }
