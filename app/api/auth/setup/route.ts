import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  authConfigured,
  clearLoginFailures,
  hashPassword,
  loginRateLimit,
  normalizeUsername,
  recordLoginFailure,
  verifySetupToken,
} from '@/lib/auth';
import { clientKey, sessionNotConfiguredResponse, sessionResponse } from '@/lib/auth-server';
import { prisma } from '@/lib/prisma';

const schema = z.object({
  username: z.string().trim().min(3).max(120),
  password: z.string().min(10).max(500),
  confirmPassword: z.string().min(10).max(500),
  setupToken: z.string().max(500).optional(),
});

export async function POST(req: Request) {
  const key = `setup:${clientKey(req)}`;
  const limit = loginRateLimit(key);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many setup attempts. Try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    );
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    recordLoginFailure(key);
    return NextResponse.json(
      { error: 'Enter a username or email and a password of at least 10 characters.' },
      { status: 400 },
    );
  }
  if (parsed.data.password !== parsed.data.confirmPassword) {
    recordLoginFailure(key);
    return NextResponse.json({ error: 'Passwords do not match.' }, { status: 400 });
  }
  if (!verifySetupToken(parsed.data.setupToken)) {
    recordLoginFailure(key);
    return NextResponse.json({ error: 'Setup token is incorrect.' }, { status: 403 });
  }
  if (authConfigured()) {
    return NextResponse.json(
      { error: 'An environment account is already configured. Use sign in.' },
      { status: 409 },
    );
  }

  const username = normalizeUsername(parsed.data.username);
  const passwordHash = await hashPassword(parsed.data.password);

  try {
    const created = await prisma.$transaction(async (tx) => {
      const count = await tx.account.count();
      if (count > 0) return false;
      await tx.account.create({ data: { username, passwordHash } });
      return true;
    });
    if (!created) {
      return NextResponse.json(
        { error: 'Account already created. Use sign in.' },
        { status: 409 },
      );
    }
  } catch {
    return NextResponse.json(
      { error: 'Could not create the account. Run npm run db:setup, then try again.' },
      { status: 503 },
    );
  }

  const response = await sessionResponse(username);
  if (!response) return sessionNotConfiguredResponse();
  clearLoginFailures(key);
  return response;
}
