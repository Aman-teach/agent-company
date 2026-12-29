import { NextResponse } from 'next/server';
import { authConfigured } from './auth';
import { createSessionToken, SESSION_COOKIE, SESSION_TTL_SECONDS, sessionSecret } from './auth-core';
import { prisma } from './prisma';

export function clientKey(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || req.headers.get('x-real-ip') || 'local';
}

export async function authMode(): Promise<'setup' | 'login'> {
  if (authConfigured()) return 'login';
  const count = await prisma.account.count();
  return count === 0 ? 'setup' : 'login';
}

export async function sessionResponse(username: string): Promise<NextResponse | null> {
  const secret = sessionSecret();
  if (!secret) return null;
  const token = await createSessionToken(username, secret);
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

export function sessionNotConfiguredResponse(): NextResponse {
  return NextResponse.json(
    { error: 'Session secret is missing. Run npm run db:setup locally, or set AGENT_COMPANY_SESSION_SECRET in production, then restart.' },
    { status: 503 },
  );
}
