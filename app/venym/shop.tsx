'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useBasket } from '@/contexts/basket-context';
import { getAuthUrl } from '@/lib/tebex';
import { BOUGHT } from './bought';

export interface Plan { id: number; days: number; name: string; image: string | null; price: number; before: number | null; currency: string }

const WAITING = 'venym_waiting';
const money = (n: number, currency: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency, ...(Number.isInteger(n) && { maximumFractionDigits: 0 }) }).format(n);
/** How long it lasts, and what you save compared to buying single months. Never "per month": nobody is charged monthly. */
function each(p: Plan, plans: Plan[]) {
  if (p.days === 0) return 'Pay once, never runs out';
  const month = plans.find(x => x.days === 30);
  const saved = month && p.days > 30 ? month.price * Math.round(p.days / 30.4) - p.price : 0;
  return saved > 0 ? `${p.days} days, you save ${money(saved, p.currency)}` : `${p.days} days`;
}

/** The licenses from the Venym category in Tebex. Buying uses the same cart and checkout as the scripts. */
export function Shop({ plans }: { plans: Plan[] }) {
  const { basket, loading, isAuthenticated, addItem } = useBasket();
  const [busy, setBusy] = useState(0);
  const [problem, setProblem] = useState('');
  const resumed = useRef(false);

  const add = useCallback(async (id: number) => {
    setBusy(id); setProblem('');
    try {
      if (!basket?.packages?.some(p => p.id === id)) await addItem(id);
      try { localStorage.setItem(BOUGHT, JSON.stringify({ basket: basket?.ident, ids: plans.map(p => p.id) })); } catch { /* storage blocked: they use their order number */ }
      window.location.href = '/cart';
    } catch (e) {
      setProblem(`That didn't work: ${(e as Error).message}`);
      setBusy(0);
    }
  }, [basket, addItem, plans]);

  const buy = async (id: number) => {
    if (isAuthenticated) return add(id);
    setBusy(id); setProblem('');
    // Tebex needs to know who is buying first. It sends people back here and the license is added then.
    const url = basket && await getAuthUrl(basket.ident, `${window.location.origin}/venym/pricing?buy=1`);
    if (!url) { setBusy(0); return setProblem('The checkout did not open. Please try again in a moment.'); }
    try { sessionStorage.setItem(WAITING, String(id)); } catch { /* storage blocked: they press buy again */ }
    window.location.href = url;
  };

  // Back from logging in: carry on with the license they picked
  useEffect(() => {
    if (loading || resumed.current) return;
    resumed.current = true;
    if (!new URLSearchParams(window.location.search).has('buy')) return;
    window.history.replaceState(null, '', '/venym/pricing');
    let id = 0;
    try { id = Number(sessionStorage.getItem(WAITING)); sessionStorage.removeItem(WAITING); } catch { /* storage blocked */ }
    if (isAuthenticated && plans.some(p => p.id === id)) add(id);
  }, [loading, isAuthenticated, plans, add]);

  return (
    <>
      <ul className="v-shop">
        {plans.map(p => (
          <li key={p.id}>
            {p.image && <img src={p.image} alt="" width={1920} height={1080} loading="lazy" />}
            <div>
              <h3>{p.name}</h3>
              <p className="v-price">{p.price > 0 ? money(p.price, p.currency) : 'Free'}{p.before !== null && <s>{money(p.before, p.currency)}</s>}</p>
              <p className="v-each">{each(p, plans)}</p>
              <button type="button" className="v-button v-main" disabled={loading || busy > 0} onClick={() => buy(p.id)}>{busy === p.id ? 'One moment' : `Buy ${p.name}`}</button>
            </div>
          </li>
        ))}
      </ul>
      {problem && <p className="v-problem" role="alert">{problem}</p>}
    </>
  );
}
