'use client';

import { FormEvent, useEffect, useState } from 'react';
import { LockKeyhole, UserRoundPlus } from 'lucide-react';

type Mode = 'loading' | 'setup' | 'login';

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>('loading');
  const [setupTokenRequired, setSetupTokenRequired] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/status', { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (!response.ok) throw new Error(data?.error || 'Could not check account setup.');
        if (!cancelled) {
          setMode(data.mode === 'setup' ? 'setup' : 'login');
          setSetupTokenRequired(Boolean(data.setupTokenRequired));
        }
      })
      .catch((caught) => {
        if (!cancelled) {
          setMode('login');
          setError(caught instanceof Error ? caught.message : 'Could not check account setup.');
        }
      });
    return () => { cancelled = true; };
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === 'loading') return;

    // Read the real form values so browser autofill cannot leave React state
    // empty while the inputs look filled.
    const form = new FormData(event.currentTarget);
    const username = String(form.get('username') || '').trim();
    const password = String(form.get('password') || '');
    const confirmPassword = String(form.get('confirmPassword') || '');
    const setupToken = String(form.get('setupToken') || '');

    if (!username || !password) {
      setError('Enter your username or email and password.');
      return;
    }
    if (mode === 'setup' && password.length < 10) {
      setError('Use a password of at least 10 characters.');
      return;
    }
    if (mode === 'setup' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const response = await fetch(mode === 'setup' ? '/api/auth/setup' : '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, confirmPassword, setupToken }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        if (data?.code === 'setup_required') setMode('setup');
        setError(data?.error || (mode === 'setup' ? 'Could not create your account.' : 'Sign in failed.'));
        setBusy(false);
        return;
      }
      const next = new URLSearchParams(window.location.search).get('next');
      window.location.assign(next && next.startsWith('/') && !next.startsWith('//') ? next : '/');
    } catch {
      setError('Network error. Check the server is running and try again.');
      setBusy(false);
    }
  }

  const isSetup = mode === 'setup';
  const inputClass = 'mt-1.5 h-11 w-full rounded-xl border border-[#d9ddd8] bg-white px-3 outline-none focus-visible:ring-2 focus-visible:ring-[#8aa0c2]';

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-[410px] rounded-[26px] border border-[#d9ddd8] bg-[#fbfbf8] p-6 shadow-[0_24px_70px_rgba(23,32,43,0.10)] sm:p-8">
        <div className="grid h-11 w-11 place-items-center rounded-full bg-[#17202b] text-white">
          {isSetup ? <UserRoundPlus className="h-5 w-5" /> : <LockKeyhole className="h-5 w-5" />}
        </div>
        <h1 className="mt-5 text-[28px] font-semibold tracking-[-0.02em]">Agent Company</h1>
        <p className="mt-1 text-sm text-[#68736d]">
          {mode === 'loading'
            ? 'Checking your account…'
            : isSetup
              ? 'First run. Create your account to enter your private workspace.'
              : 'Private workspace. Sign in to continue.'}
        </p>

        <label className="mt-6 block text-sm font-medium">Username or email
          <input name="username" autoComplete="username" autoFocus required className={inputClass} />
        </label>
        <label className="mt-4 block text-sm font-medium">Password
          <input name="password" autoComplete={isSetup ? 'new-password' : 'current-password'} type="password" required minLength={isSetup ? 10 : undefined} className={inputClass} />
        </label>
        {isSetup && (
          <label className="mt-4 block text-sm font-medium">Confirm password
            <input name="confirmPassword" autoComplete="new-password" type="password" required minLength={10} className={inputClass} />
          </label>
        )}
        {isSetup && setupTokenRequired && (
          <label className="mt-4 block text-sm font-medium">Setup token
            <input name="setupToken" autoComplete="off" type="password" required className={inputClass} />
          </label>
        )}

        {error && <p role="alert" className="mt-4 rounded-xl bg-[#f3ded8] px-3 py-2 text-sm text-[#8a3b2a]">{error}</p>}

        <button
          type="submit"
          disabled={busy || mode === 'loading'}
          className="mt-6 h-11 w-full rounded-xl bg-[#243b6b] font-medium text-white transition hover:bg-[#1d315a] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {mode === 'loading' ? 'Checking…' : busy ? (isSetup ? 'Creating account…' : 'Signing in…') : isSetup ? 'Create account and enter' : 'Sign in'}
        </button>

        {mode !== 'loading' && (
          <p className="mt-4 text-center text-xs leading-relaxed text-[#68736d]">
            {isSetup
              ? 'This setup works only once, before the first account exists.'
              : 'Forgot your password? Reset the local account with npm run auth:reset.'}
          </p>
        )}
      </form>
    </main>
  );
}
