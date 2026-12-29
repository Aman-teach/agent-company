import { afterEach, describe, expect, it } from 'vitest';
import { createSessionToken, isBridgeAuthorized, verifySessionToken } from '../lib/auth-core';
import { clearLoginFailures, hashPassword, loginRateLimit, recordLoginFailure, resetLoginRateLimitForTests, verifyPassword } from '../lib/auth';

const originalEnv = { ...process.env };
afterEach(() => { process.env = { ...originalEnv }; resetLoginRateLimitForTests(); });

describe('auth', () => {
  it('hashes and verifies passwords with scrypt', async () => {
    const hash = await hashPassword('a-long-test-password');
    expect(hash.startsWith('scrypt$32768$8$1$')).toBe(true);
    expect(await verifyPassword('a-long-test-password', hash)).toBe(true);
    expect(await verifyPassword('wrong-password', hash)).toBe(false);
  });

  it('signs sessions and rejects tampering or expiry', async () => {
    const secret = 'test-session-secret-with-more-than-32-characters';
    const token = await createSessionToken('aman', secret, 1_000);
    expect((await verifySessionToken(token, secret, 1_100))?.sub).toBe('aman');
    expect(await verifySessionToken(`${token}x`, secret, 1_100)).toBeNull();
    expect(await verifySessionToken(token, secret, 1_000 + 60 * 60 * 12 + 1)).toBeNull();
  });

  it('requires a configured bridge secret', () => {
    delete process.env.MAX_BRIDGE_SECRET;
    delete process.env.MAX_BRIDGE_TOKEN;
    expect(isBridgeAuthorized(new Headers({ authorization: 'Bearer anything' }))).toBe(false);
    process.env.MAX_BRIDGE_SECRET = 'bridge-secret-with-more-than-32-characters';
    expect(isBridgeAuthorized(new Headers({ authorization: 'Bearer bridge-secret-with-more-than-32-characters' }))).toBe(true);
    expect(isBridgeAuthorized(new Headers({ authorization: 'Bearer wrong' }))).toBe(false);
  });

  it('rate limits repeated login failures', () => {
    for (let i = 0; i < 5; i += 1) recordLoginFailure('test-ip', 1_000);
    expect(loginRateLimit('test-ip', 1_001).allowed).toBe(false);
    clearLoginFailures('test-ip');
    expect(loginRateLimit('test-ip', 1_001).allowed).toBe(true);
  });
});
