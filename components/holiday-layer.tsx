'use client';

import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowRight, Check, Copy, X } from 'lucide-react';
import Link from 'next/link';
import { ScriptPopup, scriptPopupResting } from '@/components/script-popup';
import { HolidayScene } from '@/components/holiday-art';
import { endMoment, Falling, findHoliday, HolidayPublic, nextOccurrence } from '@/lib/holidays';

interface Preview { id: string; message: string; percent: number; code: string }
const PREVIEW_KEY = 'holiday_preview';
/** The admin panel hands over what's on screen, so changes can be previewed before saving. */
export const saveHolidayPreview = (p: Preview) => { try { localStorage.setItem(PREVIEW_KEY, JSON.stringify(p)); } catch { /* storage blocked */ } };

const SHAPES: Record<Exclude<Falling, 'snow' | 'confetti'>, string> = {
  hearts: 'M12 21s-7.5-4.9-10-9.3C.3 8.5 1.8 4.5 5.5 4c2.6-.3 4.9 1.1 6.5 3.3C13.6 5.1 15.9 3.7 18.5 4c3.7.5 5.2 4.5 3.5 7.7C19.5 16.1 12 21 12 21z',
  clovers: 'M12 11.5C9.5 9 8 7.5 8 5.5a3 3 0 0 1 4-2.8 3 3 0 0 1 4 2.8c0 2-1.5 3.5-4 6zm-.7.7C8.8 14.7 7.3 16 5.3 16a3 3 0 0 1-2.8-4 3 3 0 0 1 2.8-4c2 0 3.5 1.7 6 4.2zm1.4 0c2.5-2.5 4-4.2 6-4.2a3 3 0 0 1 2.8 4 3 3 0 0 1-2.8 4c-2 0-3.5-1.3-6-3.8zM11.5 13h1c0 4 1 6.5 3 8.5l-1.5.5c-2-2-2.8-5-2.5-9z',
  eggs: 'M12 2c4 0 7.5 6.5 7.5 11.5a7.5 7.5 0 0 1-15 0C4.5 8.5 8 2 12 2z',
  stars: 'M12 2l2.9 6.6 7.1.7-5.4 4.7 1.6 7L12 17.3 5.8 21l1.6-7L2 9.3l7.1-.7L12 2z',
  leaves: 'M12 2c1 3 3 4 6 4-1 2 0 4 3 5-3 1-5 3-5 6-2-1-3-1-3.5 0l.5 5h-2l.5-5C11 16 10 16 8 17c0-3-2-5-5-6 3-1 4-3 3-5 3 0 5-1 6-4z',
  bats: 'M1 9c3-1.5 6-1.5 8.5.5L10 6.5l1 1.5h2l1-1.5.5 3C17 7.5 20 7.5 23 9c-1.5 1-2.5 3-2.5 5.5-1.5-1-3.5-.8-4.5 1-1-.8-2.5 0-4 3-1.5-3-3-3.8-4-3-1-1.8-3-2-4.5-1C3.5 12 2.5 10 1 9z',
};

const CSS = `
@keyframes hl-fall { from { transform: translate3d(0,-8vh,0) rotate(0) } to { transform: translate3d(var(--drift),108vh,0) rotate(var(--spin)) } }
@keyframes hl-glow { 0%,100% { opacity: 1 } 50% { opacity: .35 } }
.hl-item { position: absolute; top: 0; animation: hl-fall linear infinite; will-change: transform }
@keyframes hl-pop { from { opacity: 0; transform: translateY(40px) scale(.92) } 60% { transform: translateY(-6px) scale(1.01) } to { opacity: 1; transform: none } }
.hl-pop { animation: hl-pop .6s cubic-bezier(.2,.8,.3,1) both }
.hl-bulb { animation: hl-glow 2.4s ease-in-out infinite }
@media (max-width: 640px) { .hl-item:nth-child(2n) { display: none } }
@media (prefers-reduced-motion: reduce) { .hl-item { display: none } .hl-bulb, .hl-pop { animation: none } }
`;

// Fixed "random" numbers, so the scene looks natural but never jumps on re-render
const noise = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

function FallingItems({ type, colors }: { type: Falling; colors: string[] }) {
  const count = type === 'snow' ? 40 : 18;
  return (
    <div className="absolute inset-0 overflow-hidden">
      {Array.from({ length: count }, (_, i) => {
        const size = type === 'snow' ? 3 + noise(i, 1) * 5 : type === 'bats' ? 20 + noise(i, 1) * 14 : 10 + noise(i, 1) * 10;
        const time = (type === 'snow' ? 11 : 14) + noise(i, 2) * 12;
        const color = type === 'snow' ? '#e0f2fe' : colors[i % colors.length];
        const style = {
          left: `${noise(i, 3) * 100}%`, width: size, height: type === 'confetti' ? size * 0.45 : size,
          opacity: 0.25 + noise(i, 4) * 0.4, animationDuration: `${time}s`, animationDelay: `-${noise(i, 5) * time}s`,
          '--drift': `${(noise(i, 6) - 0.5) * 160}px`, '--spin': type === 'snow' ? '0deg' : type === 'bats' ? `${(noise(i, 7) - 0.5) * 50}deg` : `${(noise(i, 7) - 0.5) * 540}deg`,
        } as React.CSSProperties;
        if (type === 'snow' || type === 'confetti') return <span key={i} className="hl-item" style={{ ...style, background: color, borderRadius: type === 'snow' ? '50%' : 2 }} />;
        return <svg key={i} className="hl-item" style={style} viewBox="0 0 24 24" fill={color}><path d={SHAPES[type]} /></svg>;
      })}
    </div>
  );
}

function Lights({ colors }: { colors: string[] }) {
  const spacing = 56;
  return (
    <svg className="absolute top-full left-0 w-full h-7 pointer-events-none" aria-hidden="true">
      <defs>
        <pattern id="hl-lights" width={spacing * colors.length} height="28" patternUnits="userSpaceOnUse">
          {colors.map((c, i) => {
            const x = i * spacing;
            return (
              <g key={i}>
                <path d={`M${x} 0 Q${x + spacing / 2} 18 ${x + spacing} 0`} fill="none" stroke="#404040" strokeWidth="1.5" />
                <rect x={x + spacing / 2 - 2} y="8" width="4" height="4" rx="1" fill="#525252" />
                <g className="hl-bulb" style={{ animationDelay: `${(i % 2) * -1.2}s` }}>
                  <ellipse cx={x + spacing / 2} cy="17" rx="7" ry="8" fill={c} opacity=".18" />
                  <ellipse cx={x + spacing / 2} cy="16.5" rx="3.5" ry="5" fill={c} />
                </g>
              </g>
            );
          })}
        </pattern>
      </defs>
      <rect width="100%" height="28" fill="url(#hl-lights)" />
    </svg>
  );
}

function Offer({ holiday, preview, onClose }: { holiday: HolidayPublic; preview: boolean; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const offer = holiday.offer!;
  const colors = findHoliday(holiday.id)?.colors ?? ['#3b82f6', '#60a5fa'];
  // The offer ends at midnight, so show the last full day
  const ends = new Date(new Date(offer.ends).getTime() - 60_000).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric' });
  const copy = () => {
    navigator.clipboard?.writeText(offer.code).catch(() => {});
    if (!preview) try { localStorage.setItem('holiday_code', offer.code); } catch { /* storage blocked */ }
    setCopied(true);
  };
  return (
    <aside aria-label="Holiday offer" className="hl-pop fixed z-50 inset-x-0 mx-auto w-[270px] top-24 sm:top-auto sm:right-auto sm:mx-0 sm:left-5 sm:bottom-5 rounded-2xl p-[2px]"
      style={{ background: `linear-gradient(135deg, ${colors.join(', ')})`, boxShadow: `0 20px 60px -12px ${colors[0]}66` }}>
      <div className="rounded-[14px] overflow-hidden bg-neutral-950">
        <div className="relative">
          <HolidayScene id={holiday.id} className="block w-full h-[100px]" />
          {preview && <span className="absolute top-2 left-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-black/70 text-white">Preview, only you see this</span>}
          <button onClick={onClose} aria-label="Close offer" className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 hover:bg-black/80 text-white transition"><X className="w-4 h-4" /></button>
        </div>
        <div className="px-4 pt-3 pb-3.5 text-center">
          <p className="text-white text-sm font-semibold text-balance">{holiday.message}</p>
          <p className="text-4xl font-black mt-0.5 leading-tight" style={{ color: colors.find(c => c !== '#b45309' && c !== '#3b82f6') ?? colors[0] }}>{offer.percent}% off</p>
          <button onClick={copy} className="relative mt-2.5 w-full flex items-center justify-between gap-2 pl-4 pr-3.5 py-2.5 rounded-lg bg-white text-neutral-950 text-left transition hover:bg-neutral-100">
            <span aria-hidden="true" className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-neutral-950" /><span aria-hidden="true" className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-neutral-950" />
            <span className={`font-mono font-bold ${offer.code.length > 11 ? 'text-sm tracking-wide' : 'text-base tracking-wider'}`} translate="no">{offer.code}</span>
            <span className="flex items-center gap-1.5 text-xs font-semibold border-l-2 border-dashed border-neutral-300 pl-3">{copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <Link href="/scripts" onClick={copy} className="mt-2 w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold text-white bg-white/10 hover:bg-white/15 transition">Shop scripts <ArrowRight className="w-4 h-4" /></Link>
          <p className="text-[11px] text-neutral-400 mt-2 text-balance">{copied ? "The code is ready in your cart. Just press Apply." : <><span className="inline-block">Ends {ends}.</span> <span className="inline-block">One-time purchases only.</span></>}</p>
        </div>
      </div>
    </aside>
  );
}

const HolidayContext = createContext<HolidayPublic | null>(null);

/** Lights hanging from the site's menu. Goes inside the header, so it always moves with it. */
export function HolidayLights() {
  const holiday = useContext(HolidayContext);
  const theme = holiday?.decorations ? findHoliday(holiday.id) : undefined;
  return theme ? <Lights colors={theme.colors} /> : null;
}

export function HolidayProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [holiday, setHoliday] = useState<HolidayPublic | null>(null);
  const [showOffer, setShowOffer] = useState(false);
  const [preview, setPreview] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [offerDue, setOfferDue] = useState(false); // there is an offer, and this visitor hasn't closed it
  const [scriptIn, setScriptIn] = useState<number | null>(null);
  const justClosed = useRef(false);
  const hidden = pathname.startsWith('/admin') || pathname.startsWith('/venym'); // Venym has its own look

  useEffect(() => {
    if (hidden) return;
    let stopped = false;
    const showNormal = () => fetch('/api/holiday').then(r => r.json()).then((h: HolidayPublic | null) => {
      if (stopped) return;
      setHoliday(h);
      let seen = false;
      try { seen = !!h?.offer && localStorage.getItem('holiday_offer_closed') === h.offer.key + h.offer.percent; } catch { /* storage blocked */ }
      setOfferDue(!!h?.offer && !seen);
      setLoaded(true);
    }).catch(() => { if (!stopped) setLoaded(true); });

    // ?holiday=halloween previews a holiday. It only works for the logged-in owner: for anyone
    // else the server refuses, and they see the normal website.
    const theme = findHoliday(new URLSearchParams(window.location.search).get('holiday') ?? '');
    if (!theme) showNormal();
    else fetch('/api/admin/holidays').then(res => {
      if (!res.ok) return showNormal();
      if (stopped) return;
      let p: Partial<Preview> = {};
      try { p = JSON.parse(localStorage.getItem(PREVIEW_KEY) ?? '{}'); } catch { /* storage blocked */ }
      if (p.id !== theme.id) p = {};
      const next = nextOccurrence(theme);
      setPreview(true);
      setHoliday({ id: theme.id, message: p.message || theme.message, decorations: true, offer: { key: 'preview', code: next.code, percent: p.percent || 20, ends: endMoment(next).toISOString() } });
      setOfferDue(true);
      setLoaded(true);
    }).catch(showNormal);
    return () => { stopped = true; };
  }, [hidden]);

  // The holiday offer and the script popup take turns, one per page, so they are never open together.
  useEffect(() => {
    setShowOffer(false);
    setScriptIn(null);
    if (hidden || !loaded) return;
    let page = 0;
    if (offerDue && pathname !== '/cart') try { page = Number(sessionStorage.getItem('popup_turn')) || 0; sessionStorage.setItem('popup_turn', String(page + 1)); } catch { /* storage blocked */ }
    if (offerDue && pathname !== '/cart' && (preview || page % 2 === 0 || scriptPopupResting())) {
      const timer = setTimeout(() => setShowOffer(true), preview ? 500 : 2500);
      return () => clearTimeout(timer);
    }
    setScriptIn(justClosed.current ? 20_000 : 5_000);
    justClosed.current = false;
  }, [pathname, hidden, loaded, offerDue, preview]);

  const shown = hidden ? null : holiday;
  const theme = shown ? findHoliday(shown.id) : undefined;

  const close = () => {
    justClosed.current = true;
    setOfferDue(false);
    if (!preview) try { localStorage.setItem('holiday_offer_closed', holiday!.offer!.key + holiday!.offer!.percent); } catch { /* storage blocked */ }
  };
  return (
    <HolidayContext.Provider value={shown}>
      {theme && <style>{CSS}</style>}
      {children}
      {shown?.decorations && theme && (
        <div aria-hidden="true" className="fixed inset-0 z-30 pointer-events-none"><FallingItems type={theme.falling} colors={theme.colors} /></div>
      )}
      {showOffer && shown?.offer && pathname !== '/cart' && <Offer holiday={shown} preview={preview} onClose={close} />}
      <ScriptPopup wait={scriptIn} />
    </HolidayContext.Provider>
  );
}
