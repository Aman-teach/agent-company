import { NextResponse } from 'next/server';
import { z } from 'zod';
import { authConfigured, clearLoginFailures, loginRateLimit, recordLoginFailure, verifyCredentials } from '@/lib/auth';
import { createSessionToken, SESSION_COOKIE, SESSION_TTL_SECONDS, sessionSecret } from '@/lib/auth-core';

const schema = z.object({ username: z.string().min(1).max(120), password: z.string().min(1).max(500) });

export async function POST(req: Request) {
  const secret = sessionSecret();
  if (!authConfigured() || !secret) {
    return NextResponse.json({ error: 'Login is not configured. Set the Agent Company auth environment variables and restart.' }, { status: 503 });
  }
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const key = forwarded || req.headers.get('x-real-ip') || 'local';
  const limit = loginRateLimit(key);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Try again later.' }, { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !(await verifyCredentials(parsed.data.username, parsed.data.password))) {
    recordLoginFailure(key);
    return NextResponse.json({ error: 'Invalid username or password.' }, { status: 401 });
  }
  clearLoginFailures(key);
  const token = await createSessionToken(parsed.data.username, secret);
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
  return response;
}
