'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, House } from 'lucide-react';

const PLACES = [
  { href: '/venym', image: '/venym/v-192.png', name: 'Venym home page', text: 'Pricing, guide and docs' },
  { href: '/', image: '/flake-f.png', name: 'Flake Development', text: 'The FiveM script store' },
];

/** "Go to website" on the documentation pages: the same two choices as in the Venym panel. */
export function SiteMenu({ align = 'left' }: { align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('focusin', outside); document.removeEventListener('keydown', key); };
  }, [open]);
  return (
    <div ref={box} className="relative flex-shrink-0">
      <button ref={button} type="button" aria-label="Go to website" aria-expanded={open} aria-controls="site-places" onClick={() => setOpen(!open)}
        className="flex items-center gap-2 h-10 px-3 rounded-md border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 hover:border-neutral-500 text-neutral-200 text-[15px] font-semibold whitespace-nowrap transition cursor-pointer">
        <House className="w-4 h-4" /><span className="hidden min-[821px]:inline">Go to website</span><ChevronDown className={`w-4 h-4 text-neutral-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div id="site-places" className={`absolute top-full mt-1.5 z-50 w-64 p-1.5 rounded-lg border border-neutral-700 bg-[#1b1b1f] shadow-2xl ${align === 'right' ? 'right-0 max-sm:fixed max-sm:right-4 max-sm:top-15' : 'left-0'}`}>
          {PLACES.map(p => (
            <Link key={p.href} href={p.href} onClick={() => setOpen(false)} className="flex items-center gap-3 px-2.5 py-2 rounded-md hover:bg-neutral-800 transition">
              <img src={p.image} alt="" className="w-7 h-6 object-contain flex-shrink-0" />
              <span className="min-w-0"><span className="block text-[15px] font-semibold leading-snug text-white">{p.name}</span><span className="block text-[13px] font-normal leading-snug text-neutral-400">{p.text}</span></span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
