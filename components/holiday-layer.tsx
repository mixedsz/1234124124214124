'use client';

import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Check, Copy, X } from 'lucide-react';
import { Falling, findHoliday, HolidayPublic } from '@/lib/holidays';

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
.hl-bulb { animation: hl-glow 2.4s ease-in-out infinite }
@media (max-width: 640px) { .hl-item:nth-child(2n) { display: none } }
@media (prefers-reduced-motion: reduce) { .hl-item { display: none } .hl-bulb { animation: none } }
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

function Offer({ holiday, onClose }: { holiday: HolidayPublic; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const offer = holiday.offer!;
  const color = findHoliday(holiday.id)?.colors[0] ?? '#3b82f6';
  // The offer ends at midnight, so show the last full day
  const ends = new Date(new Date(offer.ends).getTime() - 60_000).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric' });
  const copy = () => {
    navigator.clipboard?.writeText(offer.code).catch(() => {});
    try { localStorage.setItem('holiday_code', offer.code); } catch { /* storage blocked */ }
    setCopied(true);
  };
  return (
    <aside aria-label="Holiday offer" className="fixed z-50 left-4 right-4 top-24 sm:top-auto sm:right-auto sm:left-6 sm:bottom-6 sm:w-80 rounded-2xl bg-neutral-900 border border-neutral-700 shadow-2xl p-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <button onClick={onClose} aria-label="Close offer" className="absolute top-3 right-3 p-1.5 text-neutral-500 hover:text-white transition"><X className="w-4 h-4" /></button>
      <p className="text-sm text-neutral-300 pr-8">{holiday.message}</p>
      <p className="text-3xl font-black text-white mt-1">{offer.percent}% off</p>
      <button onClick={copy} className="mt-4 w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-dashed text-left transition hover:bg-neutral-800" style={{ borderColor: color }}>
        <span className="font-mono font-bold text-white tracking-wider" translate="no">{offer.code}</span>
        <span className="flex items-center gap-1.5 text-sm text-neutral-300">{copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}{copied ? 'Copied' : 'Copy'}</span>
      </button>
      <p className="text-xs text-neutral-500 mt-3">{copied ? "It's ready in your cart, just press Apply." : `Use it in your cart by ${ends}. One-time purchases only.`}</p>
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
  const hidden = pathname.startsWith('/admin');

  useEffect(() => {
    if (hidden) return;
    // ?holiday=halloween shows a look early (used by the preview links in the admin panel)
    const preview = findHoliday(new URLSearchParams(window.location.search).get('holiday') ?? '');
    if (preview) { setHoliday({ id: preview.id, message: preview.message, decorations: true, offer: null }); return; }
    let timer: ReturnType<typeof setTimeout>;
    fetch('/api/holiday').then(r => r.json()).then((h: HolidayPublic | null) => {
      setHoliday(h);
      let seen = false;
      try { seen = !!h?.offer && localStorage.getItem('holiday_offer_closed') === h.offer.key + h.offer.percent; } catch { /* storage blocked */ }
      if (h?.offer && !seen) timer = setTimeout(() => setShowOffer(true), 2500);
    }).catch(() => {});
    return () => clearTimeout(timer);
  }, [hidden]);

  const shown = hidden ? null : holiday;
  const theme = shown ? findHoliday(shown.id) : undefined;

  const close = () => {
    setShowOffer(false);
    try { localStorage.setItem('holiday_offer_closed', holiday!.offer!.key + holiday!.offer!.percent); } catch { /* storage blocked */ }
  };
  return (
    <HolidayContext.Provider value={shown}>
      {theme && <style>{CSS}</style>}
      {children}
      {shown?.decorations && theme && (
        <div aria-hidden="true" className="fixed inset-0 z-30 pointer-events-none"><FallingItems type={theme.falling} colors={theme.colors} /></div>
      )}
      {showOffer && shown?.offer && pathname !== '/cart' && <Offer holiday={shown} onClose={close} />}
    </HolidayContext.Provider>
  );
}
