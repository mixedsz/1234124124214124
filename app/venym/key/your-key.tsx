'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { OrderKey } from '@/lib/venym-orders';
import { BOUGHT } from '../bought';

type Answer = { keys?: OrderKey[]; order?: string; wait?: boolean; error?: string };
const lasts = (d: number) => (d === 0 ? 'Lifetime' : d === 365 ? '1 year' : d === 7 ? '1 week' : d === 30 ? '1 month' : d % 30 === 0 ? `${d / 30} months` : `${d} days`);

export function YourKey({ panel }: { panel: string }) {
  const [keys, setKeys] = useState<OrderKey[] | null>(null);
  const [order, setOrder] = useState('');
  const [busy, setBusy] = useState(true);
  const [problem, setProblem] = useState('');
  const [copied, setCopied] = useState('');
  const started = useRef(false);

  const get = useCallback(async (body: { order?: string; basket?: string }, tries: number) => {
    setBusy(true); setProblem('');
    for (let i = 0; i < tries; i++) {
      if (i) await new Promise(r => setTimeout(r, 3000));
      const a: Answer = await fetch('/api/venym/key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
        .then(r => r.json()).catch(() => ({ error: 'The website did not answer. Check your internet and try again.' }));
      if (a.keys) {
        setKeys(a.keys); setOrder(a.order ?? ''); setBusy(false);
        try { localStorage.setItem(BOUGHT, JSON.stringify({ ...JSON.parse(localStorage.getItem(BOUGHT) ?? '{}'), order: a.order })); } catch { /* storage blocked */ }
        return;
      }
      if (a.error) { setProblem(a.error); setBusy(false); return; }
    }
    if (tries === 1) { setBusy(false); return; }
    setProblem(body.order ? 'Tebex is still working on this payment. Your key is ready as soon as it is done, so try again in a few minutes.' : 'We could not see your payment yet. Enter the order number from the email Tebex sent you.');
    setBusy(false);
  }, []);

  // Straight from the checkout: the order is found by itself
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const tries = window.location.search.includes('paid=1') ? 12 : 1; // right after paying, wait for Tebex
    const found = window.location.search.match(/tbx-[a-z0-9-]+/i)?.[0];
    window.history.replaceState(null, '', '/venym/key');
    let last: { basket?: string; order?: string } = {};
    try { last = JSON.parse(localStorage.getItem(BOUGHT) ?? '{}'); } catch { /* storage blocked */ }
    const number = found ?? last.order;
    if (number) { setOrder(number); get({ order: number }, tries); } else if (last.basket) get({ basket: last.basket }, tries); else setBusy(false);
  }, [get]);

  if (keys) return (
    <>
      <h1>{keys.length > 1 ? 'Here are your keys' : 'Here is your key'}</h1>
      <p className="v-lead">Thank you for buying Venym. Each key works on one Discord server, and its time starts when you enter it.</p>
      <ul>{keys.map(k => (
        <li key={k.key}>
          <p><code>{k.key}</code><span>{lasts(k.days)}{k.ended ? ', ended' : k.used ? ', already in use on a server' : ''}</span></p>
          <button type="button" className="v-button v-main" onClick={async () => { await navigator.clipboard.writeText(k.key).catch(() => {}); setCopied(k.key); setTimeout(() => setCopied(''), 1800); }}>{copied === k.key ? 'Copied' : 'Copy key'}</button>
        </li>
      ))}</ul>
      <h2>Turn it on</h2>
      <ol>
        <li>{panel ? <><a href={`${panel}/panel#license`}>Open the panel</a> and log in with Discord.</> : 'Open the Venym panel and log in with Discord.'} Is Venym not in your server yet? {panel ? <a href={`${panel}/add`}>Add it first</a> : 'Add it first'}.</li>
        <li>Pick your server, go to <b>License</b>, paste the key and press activate. You can also type <code>/license activate</code> in your server.</li>
      </ol>
      <p className="v-note">{order && <>Your order number is <b>{order}</b>. </>}Lost the key? Come back to this page and enter that number.</p>
    </>
  );
  return (
    <>
      <h1>Get your key</h1>
      {busy ? <p className="v-lead" role="status">Making your key. This takes a few seconds, so keep this page open.</p> : (
        <>
          <p className="v-lead">Enter the order number from the email Tebex sent you. It starts with <b>tbx-</b>.</p>
          <form onSubmit={e => { e.preventDefault(); get({ order }, 2); }}>
            <label htmlFor="order">Order number</label>
            <div><input id="order" value={order} onChange={e => setOrder(e.target.value)} placeholder="tbx-" autoComplete="off" spellCheck={false} maxLength={120} required /><button className="v-button v-main">Show my key</button></div>
          </form>
        </>
      )}
      {problem && <p className="v-problem" role="alert">{problem}</p>}
      {!busy && <p className="v-note">Can’t find it? Look for “Tebex” in your spam, or <a href="/discord">ask us in Discord</a>.</p>}
    </>
  );
}
