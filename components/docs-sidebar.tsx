'use client';

import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { DOCS_SEARCH_INDEX, DocsSearchEntry } from '@/data/docs-search-index';
import { docName } from '@/data/docs-scripts';
import { useDocsNav } from '@/components/docs-nav-context';
import {
  Activity, Ambulance, ChevronRight, Cigarette, Crosshair, FileText, House, KeyRound, LifeBuoy, ListOrdered, Menu, MonitorPlay,
  Pill, Search, Shirt, ShoppingCart, Skull, VenetianMask, X, type LucideIcon,
} from 'lucide-react';

interface NavSection { label: string; id: string }
interface NavItem { title: string; href: string; sections?: NavSection[] }
interface NavGroup { title: string; items: NavItem[] }

const ICONS: Record<string, LucideIcon> = {
  '/docs': House, '/docs/smoking': Cigarette, '/docs/shops': ShoppingCart, '/docs/addiction': Pill, '/docs/flake_bodybag': Skull,
  '/docs/flake_loading': MonitorPlay, '/docs/flake_physicaltherapy': Activity, '/docs/flake_onehandweapon': Crosshair,
  '/docs/flake_blackmarkets': VenetianMask, '/docs/flake_aiems': Ambulance, '/docs/flake_scoreboard': ListOrdered,
  '/docs/flake_wearables': Shirt, '/docs/escrow-errors': KeyRound,
};

const NAV: NavGroup[] = [
  {
    title: '',
    items: [
      {
        title: 'Home',
        href: '/docs',
        sections: [
          { label: 'Scripts', id: 'browse' },
          { label: 'Installing a script', id: 'getting-started' },
        ],
      },
    ],
  },
  {
    title: 'Scripts',
    items: [
      {
        title: 'Smoking & Vaping',
        href: '/docs/smoking',
        sections: [
          { label: 'Overview', id: 'overview' },
          { label: 'Installation', id: 'installation' },
          { label: 'Configuration', id: 'configuration' },
          { label: 'Usage & Controls', id: 'usage' },
          { label: 'Items', id: 'items' },
          { label: 'Troubleshooting', id: 'troubleshooting' },
        ],
      },
      {
        title: 'Shops',
        href: '/docs/shops',
        sections: [
          { label: 'Overview', id: 'overview' },
          { label: 'Installation', id: 'installation' },
          { label: 'Configuration', id: 'configuration' },
          { label: 'Pickup System', id: 'pickup-system' },
          { label: 'Admin Panel', id: 'admin-panel' },
          { label: 'Events', id: 'events' },
          { label: 'Commands', id: 'commands' },
          { label: 'Troubleshooting', id: 'troubleshooting' },
        ],
      },
      {
        title: 'Addiction',
        href: '/docs/addiction',
        sections: [
          { label: 'Overview', id: 'overview' },
          { label: 'Installation', id: 'installation' },
          { label: 'Configuration', id: 'configuration' },
          { label: 'Usage & Effects', id: 'usage-effects' },
          { label: 'Items', id: 'items' },
          { label: 'Addiction Creator', id: 'addiction-creator' },
          { label: 'Database', id: 'database' },
          { label: 'Events', id: 'events' },
          { label: 'Commands', id: 'commands' },
          { label: 'Troubleshooting', id: 'troubleshooting' },
        ],
      },
      {
        title: 'Bodybag',
        href: '/docs/flake_bodybag',
        sections: [
          { label: 'Overview', id: 'overview' },
          { label: 'Installation', id: 'installation' },
          { label: 'Configuration', id: 'configuration' },
          { label: 'Usage', id: 'usage' },
          { label: 'Features', id: 'features' },
          { label: 'Commands', id: 'commands' },
          { label: 'Troubleshooting', id: 'troubleshooting' },
        ],
      },
      {
        title: 'Loading Screen',
        href: '/docs/flake_loading',
        sections: [
          { label: 'Overview', id: 'overview' },
          { label: 'Installation', id: 'installation' },
          { label: 'Video & Music', id: 'videos' },
          { label: 'Configuration', id: 'configuration' },
          { label: 'Troubleshooting', id: 'troubleshooting' },
        ],
      },
      {
        title: 'Physical Therapy',
        href: '/docs/flake_physicaltherapy',
        sections: [
          { label: 'Overview', id: 'overview' },
          { label: 'Installation', id: 'installation' },
          { label: 'Configuration', id: 'configuration' },
          { label: 'Usage', id: 'usage' },
          { label: 'Crutch Support', id: 'crutch' },
          { label: 'Adding Locations', id: 'locations' },
          { label: 'Troubleshooting', id: 'troubleshooting' },
        ],
      },
      {
        title: 'One-Hand Weapons',
        href: '/docs/flake_onehandweapon',
        sections: [
          { label: 'Overview', id: 'overview' },
          { label: 'Installation', id: 'installation' },
          { label: 'Configuration', id: 'configuration' },
          { label: 'Commands', id: 'commands' },
          { label: 'Troubleshooting', id: 'troubleshooting' },
        ],
      },
      {
        title: 'Blackmarkets',
        href: '/docs/flake_blackmarkets',
        sections: [
          { label: 'Overview', id: 'overview' },
          { label: 'Installation', id: 'installation' },
          { label: 'Configuration', id: 'configuration' },
          { label: 'Usage', id: 'usage' },
          { label: 'Pickup Mechanics', id: 'pickup' },
          { label: 'Troubleshooting', id: 'troubleshooting' },
        ],
      },
      {
        title: 'AI EMS',
        href: '/docs/flake_aiems',
        sections: [
          { label: 'Overview', id: 'overview' },
          { label: 'Installation', id: 'installation' },
          { label: 'Configuration', id: 'configuration' },
          { label: 'Framework Compatibility', id: 'frameworks' },
          { label: 'Troubleshooting', id: 'troubleshooting' },
        ],
      },
      {
        title: 'Scoreboard',
        href: '/docs/flake_scoreboard',
        sections: [
          { label: 'Overview', id: 'overview' },
          { label: 'Installation', id: 'installation' },
          { label: 'Configuration', id: 'configuration' },
          { label: 'Customization', id: 'customization' },
          { label: 'Troubleshooting', id: 'troubleshooting' },
        ],
      },
      {
        title: 'Wearables',
        href: '/docs/flake_wearables',
        sections: [
          { label: 'Overview', id: 'overview' },
          { label: 'Installation', id: 'installation' },
          { label: 'Configuration', id: 'configuration' },
          { label: 'Adding Items', id: 'adding-items' },
          { label: 'Troubleshooting', id: 'troubleshooting' },
        ],
      },
    ],
  },
  {
    title: 'Help',
    items: [
      {
        title: 'Escrow errors',
        href: '/docs/escrow-errors',
        sections: [
          { label: 'Syntax error near <\\1>', id: 'syntax' },
          { label: 'Failed to verify resource', id: 'verify' },
          { label: 'You lack entitlement', id: 'entitlement' },
        ],
      },
    ],
  },
];

// The list above plus any pages published from the admin panel
function useNav(): NavGroup[] {
  const pages = useDocsNav();
  if (pages.length === 0) return NAV;
  return NAV.map(group =>
    group.title !== 'Scripts' ? group : {
      ...group,
      items: [
        ...group.items,
        ...pages.map(p => ({ title: docName(p.title), href: `/docs/${p.slug}`, sections: p.sections })),
      ],
    },
  );
}

function useSearchIndex(): DocsSearchEntry[] {
  const pages = useDocsNav();
  return [
    ...DOCS_SEARCH_INDEX,
    ...pages.flatMap(p => [
      { href: `/docs/${p.slug}`, title: p.title, content: p.summary },
      ...p.sections.map(s => ({ href: `/docs/${p.slug}#${s.id}`, title: p.title, section: s.label, content: s.content })),
    ]),
  ];
}

const row = 'flex min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-2 text-[15px] transition';

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const nav = useNav(), path = usePathname();
  // The page you are on is open; the arrow opens or closes any other
  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  useEffect(() => setToggled({}), [path]);
  const isOpen = (href: string) => toggled[href] ?? (href === path && href !== '/docs');
  return (
    <nav aria-label="Documentation" className="space-y-6">
      {nav.map(group => (
        <div key={group.title}>
          {group.title && <p className="mb-1.5 px-3 text-sm font-semibold text-neutral-500">{group.title}</p>}
          <ul className="space-y-0.5">
            {group.items.map(item => {
              const active = path === item.href, open = isOpen(item.href), Icon = ICONS[item.href] ?? FileText;
              const arrow = item.href !== '/docs' && !!item.sections?.length;
              return (
                <li key={item.href}>
                  <div className={`flex items-center rounded-lg transition ${active ? 'bg-neutral-800' : 'hover:bg-neutral-800/50'}`}>
                    <Link href={item.href} onClick={onNavigate} aria-current={active ? 'page' : undefined} className={`${row} ${active ? 'font-semibold text-white' : 'text-neutral-300 hover:text-white'}`}>
                      <Icon className={`h-[18px] w-[18px] flex-shrink-0 ${active ? 'text-white' : 'text-neutral-500'}`} strokeWidth={1.8} /><span className="truncate">{item.title}</span>
                    </Link>
                    {arrow && <button type="button" onClick={() => setToggled(t => ({ ...t, [item.href]: !open }))} aria-expanded={open} aria-label={`Sections of ${item.title}`} className="flex-shrink-0 rounded-lg p-2.5 text-neutral-500 hover:text-white transition"><ChevronRight className={`h-4 w-4 transition-transform ${open ? 'rotate-90' : ''}`} /></button>}
                  </div>
                  {arrow && open && (
                    <ul className="my-1 ml-[21px] border-l border-neutral-800 pl-3">
                      {item.sections!.map(s => <li key={s.id}><a href={`${item.href}#${s.id}`} onClick={onNavigate} className="block truncate rounded-md px-2.5 py-1.5 text-sm text-neutral-400 hover:text-white transition">{s.label}</a></li>)}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarLinks({ onNavigate }: { onNavigate?: () => void }) {
  const link = `${row} text-neutral-300 hover:bg-neutral-800/50 hover:text-white`;
  return (
    <div className="space-y-0.5">
      <Link href="/support" onClick={onNavigate} className={link}><LifeBuoy className="h-[18px] w-[18px] text-neutral-500" strokeWidth={1.8} />Open a ticket</Link>
    </div>
  );
}

function DocsSearchModal({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const index = useSearchIndex();

  useEffect(() => {
    inputRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const results = query.trim()
    ? index.filter(entry => {
        const q = query.toLowerCase();
        return (
          entry.title.toLowerCase().includes(q) ||
          entry.content.toLowerCase().includes(q) ||
          (entry.section?.toLowerCase().includes(q) ?? false)
        );
      })
    : [];

  return (
    <div
      className="fixed inset-0 z-[200] flex items-start justify-center pt-20 px-4"
      onClick={onClose}
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative w-full max-w-lg bg-neutral-900 border border-neutral-700/80 rounded-xl shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Input row */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-neutral-800">
          <svg className="w-4 h-4 text-neutral-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search the docs"
            className="flex-1 bg-transparent text-white placeholder-neutral-500 text-sm focus:outline-none"
          />
          <button
            onClick={onClose}
            className="flex items-center gap-1 px-2 py-1 rounded-md bg-neutral-800 border border-neutral-700 text-neutral-400 hover:text-white transition text-[11px] font-mono"
          >
            ESC
          </button>
        </div>

        {/* Body */}
        <div className="max-h-80 overflow-y-auto">
          {query.trim() === '' ? (
            <div className="flex flex-col items-center justify-center py-12 text-neutral-600">
              <svg className="w-10 h-10 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
              <span className="text-sm">Type to search across all pages…</span>
            </div>
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-neutral-600">
              <span className="text-sm">No results for &ldquo;{query}&rdquo;</span>
            </div>
          ) : (
            <div className="py-2">
              {results.map((entry, i) => {
                const q = query.toLowerCase();
                const idx = entry.content.toLowerCase().indexOf(q);
                let excerpt = '';
                if (idx !== -1) {
                  const start = Math.max(0, idx - 40);
                  const raw = entry.content.slice(start, idx + query.length + 60);
                  excerpt = (start > 0 ? '…' : '') + raw + (start + raw.length < entry.content.length ? '…' : '');
                } else {
                  excerpt = entry.content.slice(0, 100) + '…';
                }
                return (
                  <Link
                    key={i}
                    href={entry.href}
                    onClick={onClose}
                    className="flex flex-col px-4 py-3 hover:bg-neutral-800 transition border-b border-neutral-800/60 last:border-0"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-white text-sm font-medium">{entry.title}</span>
                      {entry.section && (
                        <span className="text-sm text-neutral-400">{entry.section}</span>
                      )}
                    </div>
                    <span className="text-neutral-400 text-[13px] mt-1 leading-relaxed line-clamp-2">{excerpt}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** The search box, in the sidebar or as an icon. "/" and Ctrl K open it from anywhere. */
function DocsSearch({ icon = false }: { icon?: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (icon) return;
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if ((e.key.toLowerCase() === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !/^(INPUT|TEXTAREA)$/.test(t.tagName))) { e.preventDefault(); setOpen(true); }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [icon]);
  return (
    <>
      {icon
        ? <button type="button" aria-label="Search the docs" onClick={() => setOpen(true)} className="flex-shrink-0 rounded-lg p-2.5 text-neutral-300 hover:bg-neutral-800 hover:text-white transition"><Search className="h-5 w-5" /></button>
        : <button type="button" onClick={() => setOpen(true)} className="flex h-10 w-full items-center gap-2.5 rounded-full border border-neutral-700 px-4 text-sm text-neutral-400 hover:border-neutral-500 hover:text-white transition"><Search className="h-4 w-4" /><span className="flex-1 text-left">Search</span><kbd className="font-sans text-xs text-neutral-500">Ctrl K</kbd></button>}
      {open && createPortal(<DocsSearchModal onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

export function DocsSidebar() {
  return (
    <aside className="sticky top-0 hidden h-screen w-[280px] flex-shrink-0 flex-col border-r border-neutral-800 lg:flex">
      <div className="flex-shrink-0 px-5 pb-4 pt-5">
        <Link href="/docs" className="mb-5 flex items-center gap-3 px-1"><img src="/flake-f.png" alt="Flake Development" width={43} height={32} className="h-7 w-auto" /><span className="text-[17px] font-bold text-white">Docs</span></Link>
        <DocsSearch />
      </div>
      <div className="flex-1 overflow-y-auto px-3 pb-6 docs-scrollbar"><SidebarContent /></div>
      <div className="flex-shrink-0 border-t border-neutral-800 p-3"><SidebarLinks /></div>
    </aside>
  );
}

/** Name of the page you are on, for the slim row at the top. */
export function DocsCrumb() {
  const nav = useNav(), path = usePathname();
  const group = nav.find(g => g.items.some(i => i.href === path)), item = group?.items.find(i => i.href === path);
  if (!group?.title || !item) return null;
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 text-sm text-neutral-500 lg:flex">
      <Link href="/docs" aria-label="Docs home" className="hover:text-white transition"><House className="h-4 w-4" /></Link>
      <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" /><span>{group.title}</span><ChevronRight className="h-3.5 w-3.5 flex-shrink-0" /><span className="truncate text-white">{item.title}</span>
    </nav>
  );
}

export function DocsMobileNav() {
  const nav = useNav(), path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);
  const title = nav.flatMap(g => g.items).find(i => i.href === path)?.title ?? 'Docs';
  return (
    <div className="sticky top-16 z-40 border-b border-neutral-800 bg-[#0e0e10] lg:hidden">
      <div className="flex items-center gap-1 px-2 py-1">
        <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2.5 py-2.5 text-left text-[15px] font-semibold text-white">
          {open ? <X className="h-5 w-5 flex-shrink-0 text-neutral-400" /> : <Menu className="h-5 w-5 flex-shrink-0 text-neutral-400" />}<span className="truncate">{title === 'Home' ? 'All docs' : title}</span>
        </button>
        <DocsSearch icon />
      </div>
      {open && <div className="max-h-[calc(100dvh-7.5rem)] space-y-6 overflow-y-auto overscroll-contain border-t border-neutral-800 px-2 py-4"><SidebarContent onNavigate={() => setOpen(false)} /><SidebarLinks onNavigate={() => setOpen(false)} /></div>}
    </div>
  );
}
