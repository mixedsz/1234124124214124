'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, MapPin, Search, X } from 'lucide-react';
import { CityMap } from '@/components/city-map';
import { useCurrency } from '@/contexts/currency-context';
import { vector, type MapMlo } from '@/lib/mlo/types';

const keyOf = (id: string, spot: number) => `${id}.${spot}`;

export function MloMap({ mlos }: { mlos: MapMlo[] }) {
  const [open, setOpen] = useState<{ id: string; spot: number } | null>(null);
  const [search, setSearch] = useState('');
  const pins = useMemo(() => mlos.flatMap(m => m.spots.map((s, i) => ({ key: keyOf(m.id, i), x: s.x, y: s.y, label: m.name }))), [mlos]);
  const mlo = mlos.find(m => m.id === open?.id);
  const spot = mlo?.spots[open!.spot];
  const show = (id: string, i = 0) => { setOpen({ id, spot: i }); window.history.replaceState(null, '', `#${id}`); };
  const close = () => { setOpen(null); window.history.replaceState(null, '', window.location.pathname); };

  // flakedev.com/map#id opens that MLO, so a location can be shared
  useEffect(() => {
    const read = () => { const id = window.location.hash.slice(1); if (mlos.some(m => m.id === id)) setOpen({ id, spot: 0 }); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [mlos]);

  const found = mlos.filter(m => `${m.name} ${m.spots.map(s => s.place).join(' ')}`.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <div className="mx-auto max-w-7xl rounded-2xl border border-neutral-800 overflow-hidden lg:flex lg:h-[calc(100vh-240px)] lg:min-h-[560px]">
      <CityMap pins={pins} active={open ? keyOf(open.id, open.spot) : undefined} onPin={key => { const at = key.lastIndexOf('.'); show(key.slice(0, at), Number(key.slice(at + 1))); }}
        focus={spot && { x: spot.x, y: spot.y, zoom: 0.8, key: keyOf(open!.id, open!.spot), above: typeof window !== 'undefined' && window.innerWidth < 640 ? 150 : 0 }} className="h-[70vh] min-h-[440px] lg:min-h-0 lg:h-auto flex-1 lg:order-2">
        {mlo && spot && <Details key={mlo.id} mlo={mlo} spot={open!.spot} onSpot={i => show(mlo.id, i)} onClose={close} />}
      </CityMap>
      {mlos.length > 0 && (
        <aside className="lg:order-1 lg:w-80 flex-shrink-0 bg-neutral-900 border-t lg:border-t-0 lg:border-r border-neutral-800 flex flex-col min-h-0">
          {mlos.length > 6 && (
            <label className="relative block p-3 border-b border-neutral-800">
              <span className="sr-only">Search MLOs</span>
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name or area" className="w-full pl-9 pr-3 py-2.5 rounded-lg bg-neutral-800/60 border border-neutral-700 text-white text-sm placeholder-neutral-500 focus:outline-none focus:border-blue-500" />
            </label>
          )}
          <ul className="overflow-y-auto docs-scrollbar p-2 flex-1">
            {found.map(m => (
              <li key={m.id}>
                <button type="button" onClick={() => show(m.id)} aria-pressed={m.id === open?.id}
                  className={`w-full flex items-center gap-3 p-2 rounded-xl text-left transition ${m.id === open?.id ? 'bg-blue-600/15' : 'hover:bg-neutral-800/60'}`}>
                  <Picture mlo={m} className="w-20 h-12 rounded-lg" />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-white truncate">{m.name}</span>
                    <span className="block text-xs text-neutral-400 truncate mt-0.5">{m.spots.length > 1 ? `${m.spots.length} locations` : m.spots[0].place || 'Los Santos'}</span>
                  </span>
                </button>
              </li>
            ))}
            {!found.length && <li className="p-6 text-center text-sm text-neutral-500">No MLO matches that search.</li>}
          </ul>
        </aside>
      )}
    </div>
  );
}

function Picture({ mlo, className }: { mlo: MapMlo; className: string }) {
  return mlo.image
    ? <img src={mlo.image} alt="" loading="lazy" className={`${className} object-cover bg-neutral-800 flex-shrink-0`} />
    : <span className={`${className} bg-neutral-800 flex items-center justify-center flex-shrink-0`}><MapPin className="w-5 h-5 text-neutral-500" /></span>;
}

function Details({ mlo, spot, onSpot, onClose }: { mlo: MapMlo; spot: number; onSpot: (i: number) => void; onClose: () => void }) {
  const { formatPrice } = useCurrency();
  const [copied, setCopied] = useState(false);
  const here = mlo.spots[spot];
  const copy = async () => { try { await navigator.clipboard.writeText(vector(here)); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* not allowed here */ } };
  return (
    <article className="absolute left-3 right-3 bottom-3 sm:right-auto sm:w-[340px] max-h-[calc(100%-24px)] overflow-y-auto docs-scrollbar rounded-2xl bg-neutral-900 border border-neutral-700 shadow-2xl select-text">
      <button type="button" onClick={onClose} aria-label="Close" className="absolute right-2.5 top-2.5 z-10 w-8 h-8 rounded-full bg-neutral-950/70 text-white flex items-center justify-center hover:bg-neutral-950 transition"><X className="w-4 h-4" /></button>
      {mlo.image && <img src={mlo.image} alt={mlo.name} className="w-full aspect-video object-cover bg-neutral-800 max-sm:max-h-32" />}
      <div className="p-4">
        <h2 className="text-lg font-bold text-white pr-8">{mlo.name}</h2>
        {here.place && <p className="text-sm text-neutral-400 mt-0.5">{here.place}</p>}
        {mlo.spots.length > 1 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {mlo.spots.map((_, i) => (
              <button key={i} type="button" onClick={() => onSpot(i)} aria-pressed={i === spot} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${i === spot ? 'bg-blue-600 text-white' : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'}`}>Location {i + 1}</button>
            ))}
          </div>
        )}
        {mlo.text && <p className="text-sm text-neutral-300 leading-relaxed mt-3 whitespace-pre-line line-clamp-6">{mlo.text}</p>}
        <button type="button" onClick={copy} className="mt-3 w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg bg-neutral-800/70 border border-neutral-700 hover:border-neutral-500 text-left transition" translate="no">
          <span className="text-xs text-neutral-200 tabular-nums truncate">{vector(here)}</span>
          <span className="flex items-center gap-1.5 text-xs text-blue-400 flex-shrink-0">{copied ? <><Check className="w-3.5 h-3.5" /> Copied</> : <><Copy className="w-3.5 h-3.5" /> Copy</>}</span>
        </button>
        {mlo.product ? (
          <div className="flex items-center justify-between gap-3 mt-4">
            <span>
              <span className="text-lg font-bold text-white">{mlo.product.price === 0 ? 'Free' : formatPrice(mlo.product.price)}</span>
              {mlo.product.before > mlo.product.price && <span className="ml-2 text-sm text-neutral-500 line-through">{formatPrice(mlo.product.before)}</span>}
            </span>
            <Link href={`/product/${mlo.product.id}`} className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition">View in store</Link>
          </div>
        ) : <p className="mt-4 text-sm font-semibold text-neutral-300">Coming soon</p>}
      </div>
    </article>
  );
}
