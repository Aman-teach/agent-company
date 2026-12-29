import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  authConfigured,
  clearLoginFailures,
  loginRateLimit,
  normalizeUsername,
  recordLoginFailure,
  verifyCredentials,
  verifyPassword,
} from '@/lib/auth';
import { clientKey, sessionNotConfiguredResponse, sessionResponse } from '@/lib/auth-server';
import { prisma } from '@/lib/prisma';

const schema = z.object({ username: z.string().trim().min(1).max(120), password: z.string().min(1).max(500) });

export async function POST(req: Request) {
  const key = `login:${clientKey(req)}`;
  const limit = loginRateLimit(key);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many attempts. Try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } },
    );
  }

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    recordLoginFailure(key);
    return NextResponse.json({ error: 'Enter your username or email and password.' }, { status: 400 });
  }

  const username = normalizeUsername(parsed.data.username);
  let account: { username: string; passwordHash: string } | null = null;
  try {
    account = await prisma.account.findUnique({ where: { username } });
  } catch {
    return NextResponse.json(
      { error: 'Account database is not ready. Run npm run db:setup, then restart.' },
      { status: 503 },
    );
  }

  if (!account && !authConfigured()) {
    const count = await prisma.account.count().catch(() => 0);
    if (count === 0) {
      return NextResponse.json(
        { error: 'No account exists yet. Create your account first.', code: 'setup_required' },
        { status: 409 },
      );
    }
  }

  const dbPasswordOk = account ? await verifyPassword(parsed.data.password, account.passwordHash) : false;
  const envPasswordOk = !dbPasswordOk && authConfigured()
    ? await verifyCredentials(username, parsed.data.password)
    : false;

  if (!dbPasswordOk && !envPasswordOk) {
    recordLoginFailure(key);
    return NextResponse.json({ error: 'Wrong username/email or password.' }, { status: 401 });
  }

  const response = await sessionResponse(username);
  if (!response) return sessionNotConfiguredResponse();
  clearLoginFailures(key);
  return response;
}
