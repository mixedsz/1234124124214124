'use client';

import { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ArrowRight, Check, Copy, X } from 'lucide-react';
import Link from 'next/link';
import { pastTop, ScriptPopup, scriptPopupResting } from '@/components/script-popup';
import { endMoment, findHoliday, Holiday, HolidayPublic, nextOccurrence } from '@/lib/holidays';

interface Preview { id: string; message: string; percent: number; code: string }
const PREVIEW_KEY = 'holiday_preview';
/** The admin panel hands over what's on screen, so changes can be previewed before saving. */
export const saveHolidayPreview = (p: Preview) => { try { localStorage.setItem(PREVIEW_KEY, JSON.stringify(p)); } catch { /* storage blocked */ } };

/** Pictures live in /public/holidays: <id>-garland, <id>-scene, <id>-hat and piece-<name>. All rendered for this website. */
const art = (name: string) => `/holidays/${name}.webp`;

const CSS = `
@keyframes hl-fall { from { transform: translate3d(0,-8vh,0); opacity: 0 } 14%, 48% { opacity: var(--see) } to { transform: translate3d(var(--drift),50vh,0); opacity: 0 } }
@keyframes hl-turn { from { transform: rotate3d(.4,1,.3,-20deg) } to { transform: rotate3d(.4,1,.3,var(--spin)) } }
@keyframes hl-foil { from { transform: rotate(var(--tilt)) rotateX(0) rotateY(0) } to { transform: rotate(var(--tilt)) rotateX(720deg) rotateY(360deg) } }
@keyframes hl-drop { from { transform: translateY(-30px); opacity: 0 } }
@keyframes hl-pop { from { opacity: 0; transform: translateY(40px) scale(.92) } 60% { transform: translateY(-6px) scale(1.01) } to { opacity: 1; transform: none } }
/* The rope lies on the bottom edge of the header; bows go up over it, the small things hang just below */
.hl-garland { position: absolute; top: calc(100% - 14px); left: 0; right: 0; height: 37px; transition: opacity .25s, visibility .25s; pointer-events: none; background-repeat: repeat-x; background-position: 50% 0; background-size: 139px 37px; animation: hl-drop .6s cubic-bezier(.2,.8,.3,1) both; filter: drop-shadow(0 3px 4px #0008) }
.hl-garland.away { opacity: 0; visibility: hidden }
.hl-item { position: absolute; top: 0; animation: hl-fall linear infinite; will-change: transform }
.hl-item > * { display: block; width: 100%; height: 100% }
.hl-hat { position: absolute; pointer-events: none; aspect-ratio: 1; filter: drop-shadow(0 10px 10px #0008); animation: hl-drop .7s .1s cubic-bezier(.2,.8,.3,1) both }
.hl-scene { position: absolute; pointer-events: none; bottom: -9px; left: -3%; width: 41%; height: auto; filter: drop-shadow(0 12px 14px #000a); animation: hl-pop .6s .15s cubic-bezier(.2,.8,.3,1) both }
.hl-logo { position: absolute; pointer-events: none; width: 46px; height: 46px; max-width: none; left: 11px; top: -25px; rotate: 13deg; animation: hl-drop .6s .1s cubic-bezier(.2,.8,.3,1) both }
.hl-pop { animation: hl-pop .6s cubic-bezier(.2,.8,.3,1) both }
@keyframes hl-fall-phone { from { transform: translate3d(0,50px,0); opacity: 0 } 30%, 55% { opacity: var(--see) } to { transform: translate3d(0,124px,0); opacity: 0 } }
/* Phones: gone before the headline starts */
@media (max-width: 640px) { .hl-item { scale: .55; animation-name: hl-fall-phone } .hl-item:nth-child(3n), .hl-item:nth-child(4n) { display: none } .hl-garland { top: calc(100% - 12px); height: 32px; background-size: 120px 32px } }
@media (prefers-reduced-motion: reduce) { .hl-item { display: none } .hl-pop, .hl-garland, .hl-hat, .hl-scene, .hl-logo { animation: none } }
`;

// Fixed "random" numbers, so the scene looks natural but never jumps on re-render
const noise = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** Falls along the two sides at the top of the page and fades out before the middle of the screen. It scrolls away with the page. */
function FallingItems({ holiday }: { holiday: Holiday }) {
  const { pieces, foil } = holiday;
  return (
    <div className="absolute inset-0 overflow-hidden">
      {Array.from({ length: 14 }, (_, i) => {
        const near = noise(i, 1), time = 8 + noise(i, 2) * 7, side = noise(i, 3) * 6;
        const isFoil = !!foil && (pieces.length === 0 || i % 4 !== 0), isSnow = holiday.id === 'christmas' && i % 4 !== 0;
        const size = isSnow ? 4 + near * 9 : isFoil ? 7 + near * 7 : 20 + near * 26;
        const style = {
          [i % 4 < 2 ? 'left' : 'right']: `${side}%`, width: isFoil ? size * 0.62 : size, height: isFoil ? size * 1.5 : size,
          '--see': 0.45 + near * 0.5, animationDuration: `${time}s`, animationDelay: `-${noise(i, 5) * time}s`, filter: near > 0.86 ? 'blur(2px)' : near < 0.2 ? 'blur(1px)' : undefined,
          '--drift': `${(noise(i, 6) - 0.5) * 60}px`, '--spin': `${(noise(i, 7) - 0.5) * 560}deg`, '--tilt': `${noise(i, 8) * 180}deg`,
        } as React.CSSProperties;
        const turn = { animation: `${isFoil ? 'hl-foil' : 'hl-turn'} ${isFoil ? 3 + noise(i, 9) * 4 : time}s linear infinite` };
        const color = foil?.[i % foil.length];
        return (
          <span key={i} className="hl-item" style={style}>
            {isSnow ? <span style={{ borderRadius: '50%', background: 'radial-gradient(circle, #fff, #e3f0ff 45%, #e3f0ff00 72%)' }} />
              : isFoil ? <span style={{ ...turn, borderRadius: 1.5, background: `linear-gradient(115deg, ${color}, #fff 48%, ${color} 62%)` }} />
              : <img src={art(`piece-${pieces[i % pieces.length]}`)} alt="" style={turn} />}
          </span>
        );
      })}
    </div>
  );
}

function Offer({ holiday, preview, onClose }: { holiday: HolidayPublic; preview: boolean; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const offer = holiday.offer!;
  const { colors, sky } = findHoliday(holiday.id) ?? { colors: ['#3b82f6', '#60a5fa'], sky: ['#0a0a23', '#312e81'] };
  // The offer ends at midnight, so show the last full day
  const ends = new Date(new Date(offer.ends).getTime() - 60_000).toLocaleDateString('en-US', { timeZone: 'America/New_York', month: 'long', day: 'numeric' });
  const copy = () => {
    navigator.clipboard?.writeText(offer.code).catch(() => {});
    if (!preview) try { localStorage.setItem('holiday_code', offer.code); } catch { /* storage blocked */ }
    setCopied(true);
  };
  return (
    <aside aria-label="Holiday offer" className="hl-pop fixed z-50 inset-x-0 mx-auto w-[270px] top-24 sm:top-auto sm:right-auto sm:mx-0 sm:left-5 sm:bottom-5 rounded-[20px] p-[2px] font-[FlakeText,var(--font-sans),sans-serif]"
      style={{ background: `linear-gradient(135deg, ${colors.join(', ')})`, boxShadow: `0 20px 60px -12px ${colors[0]}66` }}>
      <div className="rounded-[18px] overflow-hidden bg-[#131925]">
        <div className="relative">
          <div className="h-[132px] flex items-end justify-center overflow-hidden" style={{ background: `radial-gradient(120% 130% at 50% 110%, ${sky[1]}, ${sky[0]} 75%)` }}><img src={art(`${holiday.id}-scene`)} alt="" width={1066} height={820} className="h-[128px] w-auto max-w-none" /></div>
          {preview && <span className="absolute top-2 left-2 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-black/70 text-white">Preview, only you see this</span>}
          <button onClick={onClose} aria-label="Close offer" className="absolute top-2 right-2 p-1.5 rounded-full bg-black/50 hover:bg-black/80 text-white transition"><X className="w-4 h-4" /></button>
        </div>
        <div className="px-4 pt-3 pb-3.5 text-center">
          <p className="text-white text-sm font-semibold text-balance">{holiday.message}</p>
          <p className="text-4xl font-[FlakeWide] mt-0.5 leading-tight" style={{ color: colors.find(c => c !== '#b45309' && c !== '#3b82f6') ?? colors[0] }}>{offer.percent}% off</p>
          <button onClick={copy} className="relative mt-2.5 w-full flex items-center justify-between gap-2 pl-4 pr-3.5 py-2.5 rounded-lg bg-white text-neutral-950 text-left transition hover:bg-neutral-100">
            <span aria-hidden="true" className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#131925]" /><span aria-hidden="true" className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-[#131925]" />
            <span className={`font-mono font-bold ${offer.code.length > 11 ? 'text-sm tracking-wide' : 'text-base tracking-wider'}`} translate="no">{offer.code}</span>
            <span className="flex items-center gap-1.5 text-xs font-semibold border-l-2 border-dashed border-neutral-300 pl-3">{copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}{copied ? 'Copied' : 'Copy'}</span>
          </button>
          <Link href="/scripts" onClick={copy} className="mt-2 w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-semibold text-white bg-[#1f5cff] hover:bg-[#3f74ff] transition">Shop scripts <ArrowRight className="w-4 h-4" /></Link>
          <p className="text-[11px] text-neutral-400 mt-2 text-balance">{copied ? "The code is ready in your cart. Just press Apply." : <><span className="inline-block">Ends {ends}.</span> <span className="inline-block">One-time purchases only.</span></>}</p>
        </div>
      </div>
    </aside>
  );
}

/** The docs are for reading: no decorations and no holiday offer there. */
const isDocs = (path: string) => path === '/docs' || path.startsWith('/docs/');

const HolidayContext = createContext<HolidayPublic | null>(null);

function useDecorations(): Holiday | undefined {
  const holiday = useContext(HolidayContext);
  const docs = isDocs(usePathname());
  return holiday?.decorations && !docs ? findHoliday(holiday.id) : undefined;
}

/** The garland under the site's menu. Only at the top of the page: it fades away on scrolling, so it never covers text. */
export function HolidayLights() {
  const theme = useDecorations();
  const [away, setAway] = useState(false);
  useEffect(() => {
    const check = () => setAway(window.scrollY > 24);
    check();
    window.addEventListener('scroll', check, { passive: true });
    return () => window.removeEventListener('scroll', check);
  }, []);
  return theme ? <div aria-hidden="true" className={`hl-garland ${away ? 'away' : ''}`} style={{ backgroundImage: `url(${art(`${theme.id}-garland`)})` }} /> : null;
}

/** The same hat, small, on the logo in the menu */
export function HolidayLogoHat() {
  const theme = useDecorations();
  return theme ? <img src={art(`${theme.id}-hat`)} alt="" className="hl-logo" /> : null;
}

/** What the character on the homepage wears. Goes inside a box with the size of his picture. */
export function HolidayHat() {
  const theme = useDecorations();
  if (!theme) return null;
  const { left, top, width, turn } = theme.hat;
  return <img src={art(`${theme.id}-hat`)} alt="" className="hl-hat" style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, rotate: `${turn}deg` }} />;
}

/** The holiday set standing on top of the video on the homepage */
export function HolidayProps() {
  const theme = useDecorations();
  return theme ? <img src={art(`${theme.id}-scene`)} alt="" width={1066} height={820} className="hl-scene" /> : null;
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
  const plans = pathname === '/subscription'; // nothing may cover the plans
  const noOffer = pathname === '/cart' || plans || isDocs(pathname);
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
    if (hidden || plans || !loaded) return;
    let page = 0;
    if (offerDue && !noOffer) try { page = Number(sessionStorage.getItem('popup_turn')) || 0; sessionStorage.setItem('popup_turn', String(page + 1)); } catch { /* storage blocked */ }
    if (offerDue && !noOffer && (preview || page % 2 === 0 || scriptPopupResting())) {
      let stop = () => {};
      const timer = setTimeout(() => { stop = pastTop(preview ? '' : pathname, () => setShowOffer(true)); }, preview ? 500 : 2500);
      return () => { clearTimeout(timer); stop(); };
    }
    setScriptIn(justClosed.current ? 20_000 : 5_000);
    justClosed.current = false;
  }, [pathname, noOffer, plans, hidden, loaded, offerDue, preview]);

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
      {shown?.decorations && theme && !isDocs(pathname) && (
        <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[52vh] z-30 overflow-hidden pointer-events-none"><FallingItems holiday={theme} /></div>
      )}
      {showOffer && shown?.offer && !noOffer && <Offer holiday={shown} preview={preview} onClose={close} />}
      <ScriptPopup wait={scriptIn} />
    </HolidayContext.Provider>
  );
}
