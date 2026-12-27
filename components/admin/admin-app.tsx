'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Bot, ExternalLink, Globe, KeyRound, Map, PartyPopper, Send, Tag, LayoutDashboard, LogOut, Package, Receipt, Star } from 'lucide-react';
import { api } from './ui';
import { Overview, Orders } from './store-tabs';
import { Products } from './products-tab';
import { Discounts } from './discounts-tab';
import { Holidays } from './holidays-tab';
import { Reviews, Website } from './site-tabs';
import { DiscordBot } from './discord-tab';
import { EmbedSender } from './embeds-tab';
import { Docs } from './docs-tab';
import { Venym } from './venym-tab';
import { Mlos } from './mlos-tab';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, view: Overview },
  { id: 'orders', label: 'Orders', icon: Receipt, view: Orders },
  { id: 'products', label: 'Products', icon: Package, view: Products },
  { id: 'mlos', label: 'MLO map', icon: Map, view: Mlos },
  { id: 'discounts', label: 'Discounts', icon: Tag, view: Discounts },
  { id: 'holidays', label: 'Holidays', icon: PartyPopper, view: Holidays },
  { id: 'docs', label: 'Documentation', icon: BookOpen, view: Docs },
  { id: 'reviews', label: 'Reviews', icon: Star, view: Reviews },
  { id: 'discord', label: 'Discord bot', icon: Bot, view: DiscordBot },
  { id: 'embeds', label: 'Embed sender', icon: Send, view: EmbedSender },
  { id: 'venym', label: 'Venym keys', icon: KeyRound, view: Venym },
  { id: 'website', label: 'Website', icon: Globe, view: Website },
];

export function AdminApp() {
  const [tab, setTab] = useState('overview');
  useEffect(() => {
    const read = () => { const id = window.location.hash.slice(1); if (TABS.some(t => t.id === id)) setTab(id); };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, []);
  const current = TABS.find(t => t.id === tab) ?? TABS[0];

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-300" translate="no">
      <header className="sticky top-0 z-50 h-14 border-b border-neutral-800 bg-neutral-900 flex items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <img src="/flake-f.png" alt="Flake Development" width={43} height={32} className="h-7 w-auto" />
          <span className="text-white font-bold text-sm">Admin</span>
        </Link>
        <div className="flex items-center gap-5 text-sm">
          <Link href="/" className="flex items-center gap-1.5 text-neutral-400 hover:text-white transition"><ExternalLink className="w-4 h-4" /> View site</Link>
          <button onClick={() => api('/api/admin/auth/logout', {}).finally(() => window.location.assign('/'))} className="flex items-center gap-1.5 text-neutral-400 hover:text-white transition">
            <LogOut className="w-4 h-4" /> Log out
          </button>
        </div>
      </header>
      <div className="lg:flex max-w-[1500px] mx-auto">
        <nav aria-label="Admin sections" className="lg:w-56 flex-shrink-0 flex lg:flex-col gap-1 overflow-x-auto p-3 lg:p-4 lg:sticky lg:top-14 lg:h-[calc(100vh-56px)] border-b lg:border-b-0 lg:border-r border-neutral-800">
          {TABS.map(t => (
            <a key={t.id} href={`#${t.id}`} aria-current={t.id === current.id ? 'page' : undefined}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm whitespace-nowrap transition ${t.id === current.id ? 'bg-blue-600/15 text-blue-300 font-semibold' : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'}`}>
              <t.icon className="w-4 h-4 flex-shrink-0" /> {t.label}
            </a>
          ))}
        </nav>
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <h1 className="text-2xl font-bold text-white mb-6">{current.label}</h1>
          <current.view />
        </main>
      </div>
    </div>
  );
}
