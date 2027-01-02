'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { useCurrency } from '@/contexts/currency-context';
import type { HomePlus, HomeProduct, Plan } from '@/lib/home';
import { useBuy } from './use-buy';

/** $30 instead of $30.00 */
export const short = (s: string) => s.replace(/[.,]00(?!\d)/, '');

const Price = ({ p }: { p: HomeProduct }) => {
  const { formatPrice } = useCurrency();
  if (p.price <= 0) return <>Free</>;
  return <>{short(formatPrice(p.price))}{p.price < p.before && <> <s style={{ fontSize: '.55em' }}>{short(formatPrice(p.before))}</s></>}</>;
};

function BuyButton({ id, items, label = 'Add to cart', className = 'blue' }: { id: string; items: HomeProduct[]; label?: string; className?: string }) {
  const { buy, busy, done } = useBuy();
  if (done === id) return <Link href="/cart" className="btn white"><Check className="w-4 h-4" />Go to cart</Link>;
  return <button type="button" className={`btn ${className}`} disabled={busy === id} onClick={() => buy(id, items)}>{busy === id && <Loader2 className="w-4 h-4 animate-spin" />}{label}</button>;
}

export function LatestDrops({ items, monthly }: { items: HomeProduct[]; monthly?: number }) {
  const { formatPrice } = useCurrency();
  const [at, setAt] = useState(0);
  const [moved, setMoved] = useState(false);
  if (items.length === 0) return null;
  const p = items[at];
  const go = (n: number) => { setAt((n + items.length) % items.length); setMoved(true); };
  return (
    <section className="part drops" style={{ '--glow': p.color } as React.CSSProperties}>
      <div className="in">
        <h2>Latest drops</h2>
        <p className="mut" style={{ fontSize: 18, marginTop: 10 }}>The newest scripts and maps in the store.</p>
        <div className="turn">
          <div className="box spot">
            <Link key={`a${p.id}`} href={`/product/${p.id}`} className={`pic ${moved ? 'fade' : ''}`}><img src={p.image} alt={p.name} width={1280} height={720} /></Link>
            <div key={`b${p.id}`} className={`txt ${moved ? 'fade' : ''}`}>
              <h3 className="wide" style={{ fontSize: 'clamp(25px,2.5vw,33px)' }} translate="no">{p.name}</h3>
              {p.line && <p style={{ fontSize: 18, color: '#cfd8ea', marginTop: 10 }}>{p.line}</p>}
              {p.points.length > 0 && <ul className="pts">{p.points.map(x => <li key={x}>{x}</li>)}</ul>}
              <div className="row" style={{ marginTop: 26, flexWrap: 'wrap', gap: '14px 18px' }}>
                <span className="price"><Price p={p} /></span>
                <BuyButton id={`drop${p.id}`} items={[p]} />
                <Link href={`/product/${p.id}`} className="btn ghost">See everything</Link>
              </div>
              {!!monthly && <Link href="/subscription" className="mut hover:text-white transition-colors" style={{ marginTop: 16, fontSize: 15 }}>Or get our full collection for <b className="text-white">{short(formatPrice(monthly))}/month</b></Link>}
            </div>
          </div>
          {items.length > 1 && (
            <div className="thumbs">
              {items.map((x, i) => (
                <button key={x.id} type="button" aria-current={i === at} aria-label={`Show ${x.name}`} onClick={() => go(i)}>
                  <img src={x.image} alt="" width={320} height={180} loading="lazy" />
                  {i === at && <i className="bar" onAnimationEnd={() => go(at + 1)} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function BestSellers({ tabs }: { tabs: { name: string; items: HomeProduct[] }[] }) {
  const [open, setOpen] = useState(0);
  const tab = tabs[open];
  if (!tab) return null;
  return (
    <section className="part" id="shop" style={{ paddingTop: 0 }}>
      <div className="in">
        <div className="row apart"><h2>{tab.name}</h2><Link href="/scripts" className="btn ghost">View All</Link></div>
        <div className="row apart" style={{ marginTop: 22, flexWrap: 'wrap', gap: 16 }}>
          <div className="tabs" role="tablist" aria-label="Products">
            {tabs.map((t, i) => <button key={t.name} type="button" role="tab" aria-selected={i === open} onClick={() => setOpen(i)}>{t.name}</button>)}
          </div>
        </div>
        <div className="cards" key={tab.name}>
          {tab.items.map(p => (
            <article key={p.id} className={`box card ${open ? 'fade' : ''}`} style={{ '--g': p.color } as React.CSSProperties}>
              <Link href={`/product/${p.id}`} className="pic" tabIndex={-1} aria-hidden="true"><img src={p.image} alt="" width={1280} height={720} loading="lazy" /></Link>
              {p.price < p.before ? <span className="new" style={{ background: 'var(--blue)', color: '#fff' }}>SALE</span> : p.isNew && <span className="new">NEW</span>}
              <div className="body">
                <h3 style={{ fontSize: 21, lineHeight: 1.25 }} translate="no"><Link href={`/product/${p.id}`} className="hover:text-[#93b6ff] transition-colors">{p.name}</Link></h3>
                {p.line && <p className="mut" style={{ marginTop: 4 }}>{p.line}</p>}
                <div className="chips">{(p.chips.length ? p.chips : ['QBCore', 'Qbox', 'ESX']).map(x => <span key={x}>{x}</span>)}</div>
                <div className="row apart" style={{ marginTop: 'auto', paddingTop: 18 }}>
                  <span><b style={{ fontSize: 25 }}><Price p={p} /></b>{p.price > 0 && <span className="mut" style={{ fontSize: 14, display: 'block', lineHeight: 1.2 }}>Tax Included</span>}</span>
                  <BuyButton id={`card${p.id}`} items={[p]} />
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HospitalSet({ items }: { items: HomeProduct[] }) {
  const { formatPrice } = useCurrency();
  if (items.length === 0) return null;
  return (
    <section className="part" style={{ paddingTop: 0 }}>
      <div className="in">
        <div className="box kit">
          <div>
            <h2>Build the whole hospital</h2>
            <p style={{ fontSize: 18, marginTop: 14, color: '#cfe4e4' }}>The building, the job and the recovery after it. Break a leg on the ambulance job and the crutch script takes over by itself.</p>
            <div className="row" style={{ marginTop: 24, flexWrap: 'wrap', gap: '14px 20px' }}><BuyButton id="hospital" items={items} label="Add all three" className="white" /><span className="price" style={{ fontSize: 30 }}>{short(formatPrice(items.reduce((n, p) => n + p.price, 0)))}</span></div>
          </div>
          <div className="pics">{items.map(p => <Link key={p.id} href={`/product/${p.id}`}><img src={p.image} alt="" width={640} height={360} loading="lazy" /><span>{p.name}<br /><span className="mut" style={{ padding: 0 }}><Price p={p} /></span></span></Link>)}</div>
        </div>
      </div>
    </section>
  );
}

/** Next to the headline */
export function SubscribeCard({ plus }: { plus: HomePlus }) {
  const { formatPrice } = useCurrency();
  const month = plus.plans.find(p => p.months === 1);
  if (!month) return null;
  return (
    <Link href="/subscription" className="deal">
      <span className="fan" aria-hidden="true">{[2, 1, 0].map(i => plus.pictures[i] && <img key={i} src={plus.pictures[i]} alt="" />)}</span>
      <span style={{ minWidth: 0 }}>
        <span className="wide" style={{ display: 'block', fontSize: 'clamp(20px,2vw,25px)' }}>Every script, {short(formatPrice(month.price))}/month</span>
        <span style={{ display: 'block', marginTop: 5, color: '#dbe5ff', lineHeight: 1.35 }}>Our full collection, plus new scripts on release day.</span>
      </span>
    </Link>
  );
}

/** The lowest price per month over all plans */
export const cheapest = (plus: HomePlus) => Math.min(...plus.plans.map(p => p.price / p.months));
export const lowest = (plans: Plan[]) => plans.reduce((a, b) => (b.price / b.months < a.price / a.months ? b : a));
export const savedOn = (p: Plan, month: Plan) => Math.round((1 - p.price / (month.price * p.months)) * 100);
export const passName = (mlos: boolean) => (mlos ? 'All Scripts + MLOs' : 'All Scripts');
export const WITH_IT = ['Access to all current scripts', 'New scripts on release day', 'Priority support', 'Early access to new features', 'Exclusive Discord channels', 'Script customization help'];

export function Subscription({ plus }: { plus: HomePlus }) {
  const { formatPrice } = useCurrency();
  const month = plus.plans.find(p => p.months === 1);
  if (!month) return null;
  const half = Math.ceil(plus.pictures.length / 2), rows = [plus.pictures.slice(0, half), plus.pictures.slice(half)].filter(r => r.length > 4);
  return (
    <section className="part" style={{ paddingTop: 0 }}>
      <div className="in">
        <div className="plus">
          <div className="wall" aria-hidden="true">{rows.map((r, n) => <div key={n}>{[...r, ...r].map((src, i) => <img key={i} src={src} alt="" loading="lazy" width={224} height={126} />)}</div>)}</div>
          <div className="offer">
            <div>
              <h2>Every script. One price.</h2>
              {plus.total > month.price && <p style={{ fontSize: 18, marginTop: 14, color: '#cfdaff' }}>Our {plus.count} scripts cost {short(formatPrice(plus.total))} one by one. With a subscription you get them all from {short(formatPrice(cheapest(plus)))} a month.</p>}
              <ul className="pts sm:grid-cols-2" style={{ '--glow': '#5f8dff' } as React.CSSProperties}>{WITH_IT.map(x => <li key={x}>{x}</li>)}</ul>
            </div>
            <div className="plans">
              {plus.passes.map(pass => {
                const low = lowest(pass.plans), one = pass.plans.find(p => p.months === 1), saved = one ? savedOn(low, one) : 0;
                return (
                  <Link key={pass.plans[0].id} href="/subscription" className={`plan ${pass.mlos ? 'best' : ''}`}>
                    <span><b style={{ fontSize: 19 }}>{passName(pass.mlos)}</b>{saved > 0 && <span className="save">Save {saved}%</span>}<br /><small>{pass.mlos ? `${plus.count} scripts and ${plus.mloCount} MLOs` : `${plus.count} scripts`}{low.months > 1 && `, ${short(formatPrice(low.price))} every ${low.months} months`}</small></span>
                    <span style={{ textAlign: 'right' }}><span className="price">{short(formatPrice(low.price / low.months))}</span><br /><small>a month</small></span>
                  </Link>
                );
              })}
              <Link href="/subscription" className="btn blue" style={{ minHeight: 56, fontSize: 18 }}>Subscribe</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
