'use client';

import { FormEvent, useState } from 'react';
import { LockKeyhole } from 'lucide-react';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    if (!response.ok) {
      const data = await response.json().catch(() => null);
      setError(data?.error || 'Login failed.');
      setBusy(false);
      return;
    }
    const next = new URLSearchParams(window.location.search).get('next');
    window.location.assign(next && next.startsWith('/') && !next.startsWith('//') ? next : '/');
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <form onSubmit={submit} className="w-full max-w-[390px] rounded-[26px] border border-[#d9ddd8] bg-[#fbfbf8] p-6 shadow-[0_24px_70px_rgba(23,32,43,0.10)] sm:p-8">
        <div className="grid h-11 w-11 place-items-center rounded-full bg-[#17202b] text-white"><LockKeyhole className="h-5 w-5" /></div>
        <h1 className="mt-5 text-[28px] font-semibold tracking-[-0.02em]">Agent Company</h1>
        <p className="mt-1 text-sm text-[#68736d]">Private workspace. Sign in to continue.</p>
        <label className="mt-6 block text-sm font-medium">Username
          <input autoComplete="username" autoFocus value={username} onChange={(e) => setUsername(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-[#d9ddd8] bg-white px-3 outline-none focus-visible:ring-2 focus-visible:ring-[#8aa0c2]" />
        </label>
        <label className="mt-4 block text-sm font-medium">Password
          <input autoComplete="current-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1.5 h-11 w-full rounded-xl border border-[#d9ddd8] bg-white px-3 outline-none focus-visible:ring-2 focus-visible:ring-[#8aa0c2]" />
        </label>
        {error && <p role="alert" className="mt-4 rounded-xl bg-[#f3ded8] px-3 py-2 text-sm text-[#8a3b2a]">{error}</p>}
        <button disabled={busy || !username || !password} className="mt-6 h-11 w-full rounded-xl bg-[#243b6b] font-medium text-white transition hover:bg-[#1d315a] disabled:opacity-40">{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}
