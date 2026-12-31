'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useCurrency } from '@/contexts/currency-context';

interface Script { id: number; name: string; image: string; amount: number; before: number; currency: string; isNew: boolean; mlo?: boolean; text: string }

const CLOSED = 'script_popup_closed', REST = 30 * 60_000;
export const scriptPopupResting = () => { try { return Date.now() - Number(localStorage.getItem(CLOSED)) < REST; } catch { return false; } };
/** On the homepage popups wait until the top is scrolled away, so they never cover the video or the subscription. */
export function pastTop(path: string, open: () => void): () => void {
  const ready = () => path !== '/' || window.scrollY > window.innerHeight * 0.7;
  if (ready()) { open(); return () => {}; }
  const check = () => { if (ready()) { window.removeEventListener('scroll', check); open(); } };
  window.addEventListener('scroll', check, { passive: true });
  return () => window.removeEventListener('scroll', check);
}

let scripts: Promise<Script[]> | null = null;
let last = 0; // never the same script twice in a row

const CSS = `
@keyframes sp-in { from { opacity: 0; transform: translateY(28px) } to { opacity: 1; transform: none } }
.sp-in { animation: sp-in .5s cubic-bezier(.2,.8,.3,1) both }
@media (prefers-reduced-motion: reduce) { .sp-in { animation: none } }
`;

/** A random script in the corner, a new one on every page. `wait` is how long until it opens; null keeps it closed. */
export function ScriptPopup({ wait }: { wait: number | null }) {
  const path = usePathname();
  const { formatPrice } = useCurrency();
  const [script, setScript] = useState<Script | null>(null);
  const hidden = /^\/(admin|venym|cart|map)(\/|$)/.test(path);

  useEffect(() => {
    setScript(null);
    if (hidden || wait === null || scriptPopupResting()) return;
    let stopped = false, stop = () => {};
    const timer = setTimeout(() => { stop = pastTop(path, async () => {
      const all: Script[] = await (scripts ??= fetch('/api/featured').then(r => r.json()).catch(() => { scripts = null; return []; }));
      if (stopped || scriptPopupResting()) return;
      const others = all.filter(s => path !== `/product/${s.id}`), sale = others.filter(s => s.amount < s.before);
      const pool = path === '/' && sale.length ? sale : others;
      const fresh = pool.filter(s => s.id !== last), from = fresh.length ? fresh : pool;
      const pick = from[Math.floor(Math.random() * from.length)];
      if (pick) { last = pick.id; setScript(pick); }
    }); }, wait);
    return () => { stopped = true; clearTimeout(timer); stop(); };
  }, [path, hidden, wait]);

  if (!script) return null;
  const close = () => { try { localStorage.setItem(CLOSED, String(Date.now())); } catch { /* storage blocked */ } setScript(null); };
  const sale = script.amount < script.before;
  const price = script.amount <= 0 ? 'Free' : formatPrice(script.amount).replace(/[.,]00(?!\d)/, '');
  const tag = sale ? `${Math.round((1 - script.amount / script.before) * 100)}% off` : `${script.isNew ? 'New' : 'Featured'} ${script.mlo ? 'MLO' : 'script'}`;
  const text = script.text || `${script.mlo ? '' : 'Works with QBCore, Qbox and ESX. '}You get it in your Cfx.re account within minutes.`;
  // Product pages have a buy bar along the bottom
  return (
    <aside aria-label="Featured script" style={{ fontFamily: 'FlakeText, var(--font-sans), sans-serif' }} className={`sp-in fixed left-3 right-3 z-40 overflow-hidden rounded-[18px] border border-[#2b3750] bg-[#131925] text-white shadow-[0_24px_60px_-12px_#000] sm:left-auto sm:right-5 sm:w-[324px] ${path.startsWith('/product/') ? 'bottom-24' : 'bottom-3 sm:bottom-5'}`}>
      <style>{CSS}</style>
      <button type="button" onClick={close} aria-label="Close" className="absolute right-2.5 top-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#0a0d15cc] transition hover:bg-[#0a0d15]"><X className="h-4 w-4" /></button>
      <Link href={`/product/${script.id}`} className="group block max-sm:flex max-sm:gap-3.5 max-sm:p-3 max-sm:pr-14">
        <span className="relative block aspect-video overflow-hidden max-sm:w-32 max-sm:flex-shrink-0 max-sm:self-start max-sm:rounded-lg">
          <img src={script.image} alt="" width={1672} height={941} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.05]" />
          <span className={`absolute left-2.5 top-2.5 rounded-[7px] px-2.5 py-0.5 text-sm font-semibold max-sm:hidden ${sale || !script.isNew ? 'bg-[#1f5cff]' : 'bg-[#16c65a] text-[#04130a]'}`}>{tag}</span>
        </span>
        <span className="block min-w-0 sm:px-4 sm:pt-3.5">
          <span translate="no" className="line-clamp-2 text-[19px] font-semibold leading-tight max-sm:text-base">{script.name}</span>
          <span className="mt-1.5 line-clamp-2 text-[15px] leading-snug text-[#9aa5ba] max-sm:hidden">{text}</span>
          <span className="mt-1 block font-semibold sm:hidden">{price}</span>
        </span>
      </Link>
      <div className="flex items-center justify-between gap-3 px-4 pb-4 pt-3.5 max-sm:px-3 max-sm:pb-3 max-sm:pt-0">
        <span className="text-[24px] font-semibold max-sm:hidden">{price}{sale && <s className="ml-2 text-base font-medium text-[#9aa5ba]">{formatPrice(script.before)}</s>}</span>
        <Link href={`/product/${script.id}`} className="flex h-11 items-center justify-center rounded-[11px] bg-[#1f5cff] px-5 font-semibold transition hover:bg-[#3f74ff] max-sm:flex-1">View {script.mlo ? 'MLO' : 'script'}</Link>
      </div>
      <Link href="/subscription" className="block border-t border-[#222b3c] bg-[#0e121c] px-4 py-3 text-center text-[15px] text-[#c5cede] transition hover:text-white">Get every script with a <b className="font-semibold text-white">subscription</b></Link>
    </aside>
  );
}
