'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useBasket } from '@/contexts/basket-context';
import { useCurrency } from '@/contexts/currency-context';
import { createBasket, getAuthUrl } from '@/lib/tebex';
import type { HomePlus } from '@/lib/home';
import { lowest, passName, savedOn, short, WITH_IT } from '@/components/home/shop';

export function SubscriptionPlans({ plus, scripts }: { plus: HomePlus; scripts: { id: number; name: string; image: string }[] }) {
  const [term, setTerm] = useState(lowest(plus.passes.flatMap(p => p.plans).concat({ id: 0, price: 1e9, months: 1 })).months);
  const [all, setAll] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [pendingSubId, setPendingSubId] = useState<number | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const [failed, setFailed] = useState<number | null>(null);
  const [fiveMToast, setFiveMToast] = useState(false);
  const [fiveMToastUsername, setFiveMToastUsername] = useState<string | null>(null);
  const { isAuthenticated, addItem, username } = useBasket();
  const { formatPrice } = useCurrency();
  const router = useRouter();

  // After returning from FiveM auth, show toast + redirect simultaneously
  useEffect(() => {
    if (!isAuthenticated) return;
    const pending = localStorage.getItem('tebex_fivem_auth_pending');
    const pendingId = localStorage.getItem('tebex_pending_sub_id');
    if (!pending || !pendingId) return;
    localStorage.removeItem('tebex_fivem_auth_pending');
    localStorage.removeItem('tebex_pending_sub_id');
    // Show toast on this page while redirect is happening
    setFiveMToastUsername(username ?? null);
    setFiveMToast(true);
    // Store flag so the cart page also shows the toast on arrival
    if (username) sessionStorage.setItem('fivem_toast_username', username);
    const subId = Number(pendingId);
    setAdding(subId);
    // Add to basket and redirect immediately — no delay
    addItem(subId, 1)
      .then(() => router.push('/cart'))
      .catch(() => { setAdding(null); setFiveMToast(false); });
  }, [isAuthenticated, username, addItem, router]);

  const handleSubscribeNow = useCallback(async (id: number) => {
    if (!isAuthenticated) {
      setPendingSubId(id);
      setShowLoginModal(true);
      return;
    }
    setAdding(id);
    setFailed(null);
    try {
      await addItem(id, 1);
      router.push('/cart');
    } catch {
      setAdding(null);
      setFailed(id);
    }
  }, [isAuthenticated, addItem, router]);

  const handleFiveMLogin = async () => {
    setLoginLoading(true);
    setLoginError(null);
    try {
      const BASKET_KEY = 'tebex_basket_ident';
      let ident = localStorage.getItem(BASKET_KEY);
      if (!ident) {
        const origin = window.location.origin;
        const b = await createBasket(`${origin}/cart`, `${origin}/checkout-complete`);
        if (!b) throw new Error('Could not create a session. Please try again.');
        ident = b.ident;
        localStorage.setItem(BASKET_KEY, ident);
      }
      const returnUrl = `${window.location.origin}/subscription`;
      const authUrl = await getAuthUrl(ident, returnUrl);
      if (!authUrl) throw new Error('Could not get authentication URL. Please try again.');
      localStorage.setItem('tebex_fivem_auth_pending', '1');
      if (pendingSubId !== null) localStorage.setItem('tebex_pending_sub_id', String(pendingSubId));
      window.location.replace(authUrl);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'An unexpected error occurred.');
      setLoginLoading(false);
    }
  };

  const money = (n: number) => short(formatPrice(n));
  const terms = [...new Set(plus.passes.flatMap(p => p.plans.map(x => x.months)))].sort((a, b) => a - b);
  const saving = (months: number) => Math.max(0, ...plus.passes.map(({ plans }) => { const one = plans.find(p => p.months === 1), it = plans.find(p => p.months === months); return one && it ? savedOn(it, one) : 0; }));
  const maps = plus.mlos.map(m => m.image), covers = scripts.map(x => x.image);
  return (
    <>
      <section className="sub">
        <div className="in">
          <div className="top">
            <h1>Every script. One price.</h1>
            <p className="lead">{plus.total > 0 && `Our ${plus.count} scripts cost ${money(plus.total)} one by one. `}Get them all with a subscription, and add every MLO if you want the maps too.</p>
          </div>
          {plus.passes.length ? <>
            {terms.length > 1 && (
              <div className="term" role="radiogroup" aria-label="How long">
                {terms.map(m => (
                  <label key={m}>
                    <input type="radio" name="term" checked={m === term} onChange={() => { setTerm(m); setFailed(null); }} />
                    <span>{m === 1 ? '1 month' : `${m} months`}{saving(m) > 0 && <b className="save">Save {saving(m)}%</b>}</span>
                  </label>
                ))}
              </div>
            )}
            <div className={`passes ${plus.passes.length === 1 ? 'one' : ''}`}>
              {plus.passes.map(({ mlos, plans }) => {
                const plan = plans.find(p => p.months === term) ?? plans[0], month = plans.find(p => p.months === 1);
                const saved = month ? savedOn(plan, month) : 0, worth = plus.total + (mlos ? plus.mloTotal : 0);
                const shots = mlos ? [...maps.slice(0, 4), ...covers.slice(0, 2)] : covers.slice(0, 6);
                return (
                  <article key={plans[0].id} className={`pass ${mlos ? 'big' : ''}`}>
                    <div className="shots" aria-hidden="true">{shots.map(x => <img key={x} src={x} alt="" width={320} height={180} />)}</div>
                    <div className="body">
                      <h2>{passName(mlos)}</h2>
                      <p className="mut">{mlos ? 'Everything in All Scripts, plus every map we sell.' : 'Every script we sell, plus new ones on release day.'}</p>
                      <div className="amount"><span className="price">{money(plan.price / plan.months)}</span><span>a month</span>{saved > 0 && month && <><s>{money(month.price)}</s><b className="save">Save {saved}%</b></>}</div>
                      <p className="due">{money(plan.price)} today, then every {plan.months === 1 ? 'month' : `${plan.months} months`}.</p>
                      <button type="button" className={`btn ${mlos ? 'blue' : 'white'}`} disabled={adding !== null} onClick={() => handleSubscribeNow(plan.id)} aria-label={`Subscribe to ${passName(mlos)} for ${money(plan.price)}`}>{adding === plan.id && <Loader2 className="w-5 h-5 animate-spin" />}{adding === plan.id ? 'Adding' : `Subscribe for ${money(plan.price)}`}</button>
                      {failed === plan.id && <p role="alert" className="due" style={{ color: '#ff9aa5' }}>The plan could not be added to your cart. Try again.</p>}
                      <ul className="has">
                        <li><span>Scripts</span><b>{plus.count}</b></li>
                        <li className={mlos ? '' : 'no'}><span>MLOs</span><b>{mlos ? plus.mloCount : 'Not included'}</b></li>
                        <li className="sum"><span>Price one by one</span><b>{money(worth)}</b></li>
                      </ul>
                      <ul className="pts" style={{ '--glow': '#5f8dff' } as React.CSSProperties}>{WITH_IT.slice(1).map((x, i) => <li key={x}>{mlos && i === 0 ? 'New scripts and MLOs on release day' : x}</li>)}</ul>
                    </div>
                  </article>
                );
              })}
            </div>
          </> : <div className="pick"><h2>No plans right now</h2><p className="mut" style={{ margin: '12px 0 20px' }}>Subscriptions are not available at the moment. You can still buy every script on its own.</p><Link href="/scripts" className="btn blue">Browse Scripts</Link></div>}
        </div>
      </section>

      {plus.passes.some(p => p.mlos) && plus.mlos.length > 0 && (
        <section className="part" style={{ paddingBottom: 0 }}>
          <div className="in">
            <h2>The MLOs</h2>
            <p className="mut" style={{ fontSize: 18, marginTop: 10 }}>These come with All Scripts + MLOs, and every new one the day it comes out.</p>
            <div className="shelf">{plus.mlos.map(m => <Link key={m.id} href={`/product/${m.id}`}><img src={m.image} alt="" width={640} height={360} loading="lazy" /><span translate="no">{m.name}</span></Link>)}</div>
          </div>
        </section>
      )}

      {scripts.length > 0 && (
        <section className="part">
          <div className="in">
            <h2>{plus.passes.some(p => p.mlos) ? 'The scripts' : <>What&apos;s included</>}</h2>
            <p className="mut" style={{ fontSize: 18, marginTop: 10 }}>All {scripts.length} scripts come with {plus.passes.length > 1 ? 'both plans' : 'the plan'}, and every new one the day it comes out.</p>
            <div className="shelf">
              {(all ? scripts : scripts.slice(0, 12)).map(s => <Link key={s.id} href={`/product/${s.id}`}><img src={s.image} alt="" width={640} height={360} loading="lazy" /><span translate="no">{s.name}</span></Link>)}
            </div>
            {!all && scripts.length > 12 && <button type="button" className="btn ghost" style={{ margin: '28px auto 0', display: 'flex' }} onClick={() => setAll(true)}>Show all {scripts.length} scripts</button>}
          </div>
        </section>
      )}

      {/* FiveM Connected Toast */}
      {fiveMToast && (
        <div className="fixed top-20 right-6 z-50 flex items-center gap-3 bg-orange-500/15 border border-orange-500/30 backdrop-blur-sm rounded-2xl px-5 py-4 shadow-2xl animate-slide-in-right">
          <svg className="w-7 h-7 flex-shrink-0" viewBox="0 0 48 48" fill="#F97316" xmlns="http://www.w3.org/2000/svg">
            <polygon points="5,45 9,34 21,22 15,45"/>
            <polygon points="25,18 33,45 43,45 32,12"/>
            <polygon points="16.059,14.164 20,3 28,3"/>
            <polygon points="10.731,29.002 23,17 23,15 11.58,26.667"/>
            <polygon points="15.142,16.429 13,22 29.724,5.725 28.818,3.178"/>
            <polygon points="23.932,14.055 24.377,15.626 30.941,9.178 30.385,7.702"/>
          </svg>
          <div>
            <p className="text-white font-semibold text-sm">FiveM Connected!</p>
            <p className="text-orange-300 text-xs mt-0.5">
              {fiveMToastUsername ? `Logged in as ${fiveMToastUsername}` : 'Authentication successful'}
            </p>
          </div>
        </div>
      )}

      {/* FiveM Login Modal */}
      {showLoginModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowLoginModal(false); }}
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <div className="relative w-full max-w-md bg-[#131925] rounded-2xl shadow-2xl overflow-hidden border border-neutral-800">
            <div className="flex items-center justify-between px-6 pt-6 pb-4">
              <h2 className="text-xl font-bold text-white">Login with FiveM</h2>
              <button
                onClick={() => setShowLoginModal(false)}
                className="text-neutral-400 hover:text-white transition p-1"
              >
                <svg viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-5 h-5">
                  <path d="M11.7816 4.03157C12.0062 3.80702 12.0062 3.44295 11.7816 3.2184C11.5571 2.99385 11.193 2.99385 10.9685 3.2184L7.50005 6.68682L4.03164 3.2184C3.80708 2.99385 3.44301 2.99385 3.21846 3.2184C2.99391 3.44295 2.99391 3.80702 3.21846 4.03157L6.68688 7.49999L3.21846 10.9684C2.99391 11.193 2.99391 11.557 3.21846 11.7816C3.44301 12.0061 3.80708 12.0061 4.03164 11.7816L7.50005 8.31316L10.9685 11.7816C11.193 12.0061 11.5571 12.0061 11.7816 11.7816C12.0062 11.557 12.0062 11.193 11.7816 10.9684L8.31322 7.49999L11.7816 4.03157Z" fill="currentColor" fillRule="evenodd" clipRule="evenodd"/>
                </svg>
              </button>
            </div>
            <div className="px-6 pb-6">
              <p className="text-neutral-300 mb-4 leading-relaxed">
                Before subscribing, we need you to log in with your Cfx.re/FiveM account so we know which Keymaster to send the assets to after checkout.
              </p>
              <p className="text-neutral-400 text-sm mb-6">
                Click the button below. It only takes a couple of seconds!
              </p>
              {loginError && (
                <p className="mb-4 text-red-400 text-sm text-center">{loginError}</p>
              )}
              <div className="flex justify-center">
                <button
                  onClick={handleFiveMLogin}
                  disabled={loginLoading}
                  className="inline-flex items-center gap-2.5 px-8 py-3.5 rounded-xl font-bold text-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 disabled:cursor-not-allowed text-white transition"
                >
                  {loginLoading ? (
                    <>
                      <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                      </svg>
                      Connecting...
                    </>
                  ) : (
                    <>
                      <svg width="18" height="20" viewBox="0 0 18 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M9 0C4.03 0 0 4.03 0 9C0 13.97 4.03 18 9 18C13.97 18 18 13.97 18 9C18 4.03 13.97 0 9 0ZM9 2.7C10.49 2.7 11.7 3.91 11.7 5.4C11.7 6.89 10.49 8.1 9 8.1C7.51 8.1 6.3 6.89 6.3 5.4C6.3 3.91 7.51 2.7 9 2.7ZM9 15.48C6.75 15.48 4.76 14.33 3.6 12.59C3.63 10.84 7.2 9.882 9 9.882C10.791 9.882 14.37 10.84 14.4 12.59C13.24 14.33 11.25 15.48 9 15.48Z" fill="currentColor"/>
                      </svg>
                      Login with FiveM
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </>
  );
}
