'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { useCurrency } from '@/contexts/currency-context';

interface Script { id: number; name: string; image: string; amount: number; before: number; currency: string; isNew: boolean; mlo?: boolean; text: string }

const CLOSED = 'script_popup_closed', REST = 30 * 60_000;
export const scriptPopupResting = () => { try { return Date.now() - Number(localStorage.getItem(CLOSED)) < REST; } catch { return false; } };
let scripts: Promise<Script[]> | null = null;
let last = 0; // never the same script twice in a row

// Cut corners and slanted ends, from the shape of the F in the logo
const CARD = 'polygon(0 0, 100% 0, 100% calc(100% - 22px), calc(100% - 22px) 100%, 0 100%)';
const TAG = 'polygon(0 0, 100% 0, calc(100% - 12px) 100%, 0 100%)';
const BUTTON = 'polygon(0 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%)';
const CSS = `
@keyframes sp-in { from { opacity: 0; transform: translateY(28px) } to { opacity: 1; transform: none } }
@keyframes sp-shine { 0% { transform: translateX(-130%) skewX(-22deg) } 100% { transform: translateX(420%) skewX(-22deg) } }
.sp-in { animation: sp-in .55s cubic-bezier(.2,.8,.3,1) both }
.sp-shine { animation: sp-shine 1.1s ease-out .6s both }
@media (prefers-reduced-motion: reduce) { .sp-in { animation: none } .sp-shine { display: none } }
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
    let stopped = false;
    const timer = setTimeout(async () => {
      const all: Script[] = await (scripts ??= fetch('/api/featured').then(r => r.json()).catch(() => { scripts = null; return []; }));
      if (stopped || scriptPopupResting()) return;
      const others = all.filter(s => path !== `/product/${s.id}`), sale = others.filter(s => s.amount < s.before);
      const pool = path === '/' && sale.length ? sale : others;
      const fresh = pool.filter(s => s.id !== last), from = fresh.length ? fresh : pool;
      const pick = from[Math.floor(Math.random() * from.length)];
      if (pick) { last = pick.id; setScript(pick); }
    }, wait);
    return () => { stopped = true; clearTimeout(timer); };
  }, [path, hidden, wait]);

  if (!script) return null;
  const close = () => { try { localStorage.setItem(CLOSED, String(Date.now())); } catch { /* storage blocked */ } setScript(null); };
  const sale = script.amount < script.before;
  const price = script.amount <= 0 ? 'Free' : formatPrice(script.amount);
  const tag = sale ? `${Math.round((1 - script.amount / script.before) * 100)}% off` : `${script.isNew ? 'New' : 'Featured'} ${script.mlo ? 'MLO' : 'script'}`;
  const text = script.text || `${script.mlo ? '' : 'Works with QBCore, Qbox and ESX. '}You get it in your Cfx.re account within minutes.`;
  // Product pages have a buy bar along the bottom
  return (
    <aside aria-label="Featured script" className={`sp-in fixed left-3 right-3 z-40 drop-shadow-[0_18px_40px_rgba(0,0,0,.75)] sm:left-auto sm:right-5 sm:w-[350px] ${path.startsWith('/product/') ? 'bottom-24' : 'bottom-3 sm:bottom-5'}`}>
      <style>{CSS}</style>
      <div className="bg-[#2f4672] p-px" style={{ clipPath: CARD }}>
        <div className="relative bg-[#0b1120]" style={{ clipPath: CARD }}>
          <div className="h-1 bg-gradient-to-r from-[#0b4dff] via-[#2f8bff] to-[#8fd0ff]" />
          <button type="button" onClick={close} aria-label="Close" className="absolute right-2 top-3 z-10 flex h-9 w-9 items-center justify-center bg-white/10 text-white transition hover:bg-white/20"><X className="h-4 w-4" /></button>
          <div className="px-3.5 pb-3.5 pt-3 sm:px-4 sm:pb-4">
            <p className="mb-3 inline-flex h-7 items-center bg-[#1257ff] pl-3 pr-6 text-[13px] font-bold text-white" style={{ clipPath: TAG }}>{tag}</p>
            <Link href={`/product/${script.id}`} className="group block max-sm:flex max-sm:gap-3.5">
              <span className="relative block aspect-video overflow-hidden max-sm:w-36 max-sm:flex-shrink-0 max-sm:self-start">
                <img src={script.image} alt="" width={1672} height={941} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" />
                <span aria-hidden="true" className="sp-shine absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
              </span>
              <span className="block min-w-0 sm:mt-3.5">
                <span translate="no" className="line-clamp-2 text-base font-extrabold leading-snug text-white text-balance sm:text-xl">{script.name}</span>
                <span className="mt-1.5 line-clamp-3 text-sm leading-[1.55] text-slate-300 max-sm:hidden">{text}</span>
                <span className="mt-1 block text-[15px] font-bold text-white sm:hidden">{price}{sale && <s className="ml-2 font-normal text-slate-400">{formatPrice(script.before)}</s>}</span>
              </span>
            </Link>
            <Link href={`/product/${script.id}`} className="group mt-3.5 flex h-11 items-center bg-[#1257ff] text-[15px] font-bold text-white transition hover:bg-[#2f6dff] sm:mt-4 sm:h-12" style={{ clipPath: BUTTON }}>
              <span className="flex flex-1 items-center justify-center gap-2">View {script.mlo ? 'MLO' : 'script'}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
              <span className="flex h-full items-center gap-2 bg-black/20 px-5 max-sm:hidden">{sale && <s className="text-sm font-normal text-blue-200">{formatPrice(script.before)}</s>}{price}</span>
            </Link>
          </div>
        </div>
      </div>
    </aside>
  );
}
