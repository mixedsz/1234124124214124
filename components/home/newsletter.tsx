'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check, Copy, Loader2 } from 'lucide-react';

type Result = { emailed?: boolean; code?: string };

export function Newsletter() {
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [copied, setCopied] = useState(false);

  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const res = await fetch('/api/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, website }) });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error);
      // The cart fills this in by itself, unless a holiday code is already waiting there
      if (d.code) try { if (!localStorage.getItem('holiday_code')) localStorage.setItem('holiday_code', d.code); } catch { /* storage blocked */ }
      setResult(d);
    } catch (err) { setError((err as Error).message || 'Something went wrong. Try again in a minute.'); }
    setBusy(false);
  };

  if (result) return (
    <div className="mail fade" role="status" style={{ flexDirection: 'column' }}>
      {result.code ? <>
        <b style={{ fontSize: 18 }}>You&apos;re in. Here&apos;s your 10% off code:</b>
        <div className="row" style={{ width: '100%' }}>
          <span className="btn white" style={{ flex: 1, minHeight: 52, fontSize: 21, letterSpacing: 2, cursor: 'text', userSelect: 'all' }} translate="no">{result.code}</span>
          <button type="button" className="btn blue" onClick={() => { navigator.clipboard?.writeText(result.code!).then(() => setCopied(true)).catch(() => {}); }}>{copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}{copied ? 'Copied' : 'Copy'}</button>
        </div>
        <p className="mut" style={{ fontSize: 14 }}>Enter it in your cart. Works once per customer, on one-time purchases.</p>
      </> : result.emailed ? <><b style={{ fontSize: 18 }}>Check your inbox</b><p style={{ color: '#c5cede' }}>We sent your 10% off code to {email}. Can&apos;t find it? Look in spam.</p></>
        : <><b style={{ fontSize: 18 }}>You&apos;re on the list</b><p style={{ color: '#c5cede' }}>We couldn&apos;t load your code right now. <Link href="/discord" className="underline">Ask us in Discord</Link> and we&apos;ll give it to you.</p></>}
    </div>
  );
  return (
    <>
      <form className="mail" onSubmit={send}>
        <input type="email" required maxLength={254} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="handle@example.info" aria-label="Email address" />
        <input type="text" name="website" value={website} onChange={e => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: -9999, width: 1, flex: 'none' }} />
        <button type="submit" className="btn white" disabled={busy}>{busy && <Loader2 className="w-4 h-4 animate-spin" />}Subscribe</button>
      </form>
      {error && <p role="alert" style={{ color: '#ff9aa6', marginTop: 10, fontWeight: 600 }}>{error}</p>}
      <p className="mut" style={{ fontSize: 14, marginTop: 12 }}>By clicking subscribe you accept our <Link href="/privacy" className="underline">privacy statement</Link>. The code works once per customer.</p>
    </>
  );
}
