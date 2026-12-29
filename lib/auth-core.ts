export const SESSION_COOKIE = 'agent_company_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 12;

type SessionPayload = { sub: string; iat: number; exp: number; nonce: string };

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}
function base64UrlDecode(value: string): Uint8Array {
  const padded = value.replaceAll('-', '+').replaceAll('_', '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
async function hmac(secret: string, value: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(value)));
}
export function timingSafeStringEqual(a: string, b: string): boolean {
  const left = new TextEncoder().encode(a);
  const right = new TextEncoder().encode(b);
  let diff = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i += 1) diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  return diff === 0;
}
export async function createSessionToken(username: string, secret: string, nowSeconds = Math.floor(Date.now() / 1000)): Promise<string> {
  const payload: SessionPayload = {
    sub: username,
    iat: nowSeconds,
    exp: nowSeconds + SESSION_TTL_SECONDS,
    nonce: base64UrlEncode(crypto.getRandomValues(new Uint8Array(18))),
  };
  const encoded = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = base64UrlEncode(await hmac(secret, encoded));
  return `${encoded}.${signature}`;
}
export async function verifySessionToken(token: string | undefined, secret: string | undefined, nowSeconds = Math.floor(Date.now() / 1000)): Promise<SessionPayload | null> {
  if (!token || !secret) return null;
  const [encoded, signature, extra] = token.split('.');
  if (!encoded || !signature || extra) return null;
  const expected = base64UrlEncode(await hmac(secret, encoded));
  if (!timingSafeStringEqual(signature, expected)) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(encoded))) as SessionPayload;
    if (!payload.sub || payload.exp <= nowSeconds || payload.iat > nowSeconds + 60) return null;
    return payload;
  } catch { return null; }
}
export function sessionSecret(): string | undefined {
  const secret = process.env.AGENT_COMPANY_SESSION_SECRET;
  if (secret && secret.length >= 32 && !secret.includes('replace-with')) return secret;
  if (process.env.NODE_ENV !== 'production' && secret && !secret.includes('replace-with')) return secret;
  return undefined;
}
export function bridgeSecret(): string | undefined {
  const secret = process.env.MAX_BRIDGE_SECRET || process.env.MAX_BRIDGE_TOKEN;
  if (!secret || secret === 'change-me-local-only') return undefined;
  if (process.env.NODE_ENV === 'production' && secret.length < 32) return undefined;
  return secret;
}
export function isBridgeAuthorized(headers: Headers): boolean {
  const expected = bridgeSecret();
  if (!expected) return false;
  const bearer = headers.get('authorization')?.replace(/^Bearer\s+/i, '');
  const supplied = bearer || headers.get('x-max-bridge-token') || '';
  return timingSafeStringEqual(supplied, expected);
}
