import { NextResponse } from 'next/server';
import { setupTokenRequired } from '@/lib/auth';
import { authMode } from '@/lib/auth-server';

export async function GET() {
  try {
    const mode = await authMode();
    return NextResponse.json(
      { mode, setupTokenRequired: mode === 'setup' && setupTokenRequired() },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return NextResponse.json(
      { error: 'Account database is not ready. Run npm run db:setup, then restart.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
