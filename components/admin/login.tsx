'use client';

import { useState } from 'react';
import { Check, Lock } from 'lucide-react';
import { Header } from '@/components/header';
import { useBasket } from '@/contexts/basket-context';
import { getAuthUrl } from '@/lib/tebex';
import { api, Button, Notice } from './ui';

const ERRORS: Record<string, string> = {
  denied: 'That Discord account does not have access.',
  expired: 'That login took too long or was cancelled. Try again.',
  discord: 'Discord could not confirm your account. Try again.',
};

export function AdminLogin({ error: code }: { error?: string }) {
  const { loading, isAuthenticated, username, getBasketIdent } = useBasket();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(code ? ERRORS[code] ?? '' : '');

  const run = (work: () => Promise<string>) => async () => {
    setBusy(true);
    setError('');
    try { window.location.assign(await work()); } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  const fivem = run(async () => {
    const ident = getBasketIdent();
    const url = ident && (await getAuthUrl(ident, `${window.location.origin}/admin`));
    if (!url) throw new Error('FiveM login is not available right now. Try again in a moment.');
    return url;
  });
  const discord = run(async () => (await api<{ url: string }>('/api/admin/auth/start', { basketIdent: getBasketIdent() })).url);

  return (
    <div className="min-h-screen bg-neutral-900 flex flex-col">
      <Header />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-950 p-8">
          <Lock className="w-7 h-7 text-blue-400 mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">Owner login</h1>
          <p className="text-neutral-400 text-sm leading-relaxed mb-6">Log in with both of the owner&apos;s accounts to open the admin panel.</p>
          {error && <div className="mb-5"><Notice kind="error">{error}</Notice></div>}
          <ol className="space-y-4">
            <li>
              <p className="text-sm font-semibold text-white mb-2">1. FiveM</p>
              {isAuthenticated ? (
                <p className="flex items-center gap-2 text-sm text-neutral-300"><Check className="w-4 h-4 text-green-400" /> Logged in as {username}</p>
              ) : (
                <Button kind="primary" className="w-full" busy={busy || loading} onClick={fivem}>Login with FiveM</Button>
              )}
            </li>
            <li>
              <p className="text-sm font-semibold text-white mb-2">2. Discord</p>
              <Button kind={isAuthenticated ? 'primary' : 'plain'} className="w-full" disabled={!isAuthenticated} busy={busy && isAuthenticated} onClick={discord}>Continue with Discord</Button>
            </li>
          </ol>
        </div>
      </main>
    </div>
  );
}
