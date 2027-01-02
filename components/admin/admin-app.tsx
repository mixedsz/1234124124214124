'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, ExternalLink, Gift, Globe, Hash, KeyRound, LayoutDashboard, LogOut, Map, MessageSquareHeart, Package, PartyPopper, Receipt, Search, Send, ShoppingBag, Star, Tag, Youtube, type LucideIcon } from 'lucide-react';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Select } from './select';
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

interface Page { id: string; label: string; icon: LucideIcon; group: string; view: React.ReactNode; find?: string[] }
// `find` is what else the search finds a page by
const PAGES: Page[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Store', view: <><QuickActions /><Overview /></>, find: ['Sales', 'Most viewed products'] },
  { id: 'orders', label: 'Orders', icon: Receipt, group: 'Store', view: <Orders />, find: ['Look up a customer', 'Payments'] },
  { id: 'products', label: 'Products', icon: Package, group: 'Store', view: <Products />, find: ['Change a product picture or description'] },
  { id: 'mlos', label: 'MLO map', icon: Map, group: 'Store', view: <Mlos />, find: ['Put an MLO on the map'] },
  { id: 'discounts', label: 'Discounts', icon: Tag, group: 'Store', view: <Discounts />, find: ['Make a discount code', 'Make a gift card', 'Newsletter sign-ups'] },
  { id: 'holidays', label: 'Holidays', icon: PartyPopper, group: 'Store', view: <Holidays />, find: ['Holiday decorations and sales'] },
  { id: 'embeds', label: 'Send a message', icon: Send, group: 'Discord', view: <EmbedSender />, find: ['Embed sender', 'Templates', 'Edit a sent message', 'Copy an embed from a screenshot'] },
  { id: 'giveaways', label: 'Giveaways', icon: Gift, group: 'Discord', view: <DiscordBot section="giveaways" />, find: ['Start a giveaway', 'Pick a new winner'] },
  { id: 'videos', label: 'New video posts', icon: Youtube, group: 'Discord', view: <DiscordBot section="videos" />, find: ['Launch posts', 'Code under launch posts'] },
  { id: 'scripts-channel', label: 'Scripts channel', icon: ShoppingBag, group: 'Discord', view: <DiscordBot section="scripts-channel" />, find: ['Scripts, MLOs and free scripts lists'] },
  { id: 'channels', label: 'Channels', icon: Hash, group: 'Discord', view: <DiscordBot section="channels" />, find: ['Make a channel', 'Lock or hide a category'] },
  { id: 'discord', label: 'Review message', icon: MessageSquareHeart, group: 'Discord', view: <DiscordBot section="discord" />, find: ['Discord bot', 'Reviews channel', 'Lock the reviews channel'] },
  { id: 'reviews', label: 'Reviews', icon: Star, group: 'Website', view: <Reviews />, find: ['Delete a review'] },
  { id: 'docs', label: 'Documentation', icon: BookOpen, group: 'Website', view: <Docs />, find: ['Write docs for a script'] },
  { id: 'website', label: 'Website', icon: Globe, group: 'Website', view: <Website />, find: ['Homepage video', 'Featured servers', 'Discord invite', 'Is everything working?', 'Database'] },
  { id: 'venym', label: 'Venym keys', icon: KeyRound, group: 'Website', view: <Venym />, find: ['Make a key'] },
];
const GROUPS = ['Store', 'Discord', 'Website'];

/** What gets used most, one click from the first page */
function QuickActions() {
  const actions: [string, string, LucideIcon][] = [['embeds', 'Send a message', Send], ['giveaways', 'Giveaways', Gift], ['discounts', 'Make a discount code', Tag], ['products', 'Edit a product', Package], ['channels', 'Make or lock channels', Hash], ['docs', 'Write docs', BookOpen]];
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-3 mb-6">
      {actions.map(([id, label, Icon]) => (
        <a key={id} href={`#${id}`} className="flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-900 hover:border-blue-500 hover:bg-blue-600/10 p-3.5 text-[15px] font-semibold text-white leading-tight transition">
          <span className="w-9 h-9 rounded-lg bg-blue-600/15 text-blue-300 grid place-items-center flex-shrink-0"><Icon className="w-[18px] h-[18px]" /></span>{label}
        </a>
      ))}
    </div>
  );
}

export function AdminApp() {
  const [tab, setTab] = useState('overview');
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    const read = () => { const id = window.location.hash.slice(1); if (PAGES.some(t => t.id === id)) { setTab(id); window.scrollTo(0, 0); } };
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearching(s => !s); } };
    read();
    window.addEventListener('hashchange', read);
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('hashchange', read); window.removeEventListener('keydown', key); };
  }, []);
  const current = PAGES.find(t => t.id === tab) ?? PAGES[0];
  const go = (id: string) => { setSearching(false); window.location.hash = id; };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-300" translate="no">
      <header className="sticky top-0 z-50 h-14 border-b border-neutral-800 bg-neutral-900 flex items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <img src="/flake-f.png" alt="Flake Development" width={43} height={32} className="h-7 w-auto" />
          <span className="text-white font-bold text-sm">Admin</span>
        </Link>
        <button type="button" onClick={() => setSearching(true)} className="hidden sm:flex items-center gap-2.5 w-72 h-9 px-3 rounded-lg border border-neutral-700 bg-neutral-800/60 hover:border-neutral-600 text-sm text-neutral-400 transition">
          <Search className="w-4 h-4" /> Find anything <kbd className="ml-auto text-xs font-sans">Ctrl K</kbd>
        </button>
        <div className="flex items-center gap-5 text-sm">
          <button type="button" aria-label="Find anything" onClick={() => setSearching(true)} className="sm:hidden p-1.5 text-neutral-300"><Search className="w-5 h-5" /></button>
          <Link href="/" className="flex items-center gap-1.5 text-neutral-400 hover:text-white transition"><ExternalLink className="w-4 h-4" /> View site</Link>
          <button onClick={() => api('/api/admin/auth/logout', {}).finally(() => window.location.assign('/'))} className="flex items-center gap-1.5 text-neutral-400 hover:text-white transition">
            <LogOut className="w-4 h-4" /> Log out
          </button>
        </div>
      </header>
      <div className="lg:flex max-w-[1500px] mx-auto">
        <nav aria-label="Admin sections" className="hidden lg:block w-60 flex-shrink-0 overflow-y-auto docs-scrollbar p-4 sticky top-14 h-[calc(100vh-56px)] border-r border-neutral-800">
          {GROUPS.map(g => (
            <div key={g} className="mb-5">
              <p className="px-3 mb-1.5 text-sm font-semibold text-neutral-500">{g}</p>
              {PAGES.filter(t => t.group === g).map(t => (
                <a key={t.id} href={`#${t.id}`} aria-current={t.id === current.id ? 'page' : undefined}
                  className={`flex items-center gap-2.5 px-3 py-[7px] rounded-lg text-[15px] whitespace-nowrap transition ${t.id === current.id ? 'bg-blue-600 text-white font-semibold' : 'text-neutral-300 hover:text-white hover:bg-neutral-800'}`}>
                  <t.icon className="w-[18px] h-[18px] flex-shrink-0" /> {t.label}
                </a>
              ))}
            </div>
          ))}
        </nav>
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">
          <div className="lg:hidden mb-5"><Select label="Page" value={current.id} onChange={go} groups={GROUPS.map(g => ({ label: g, options: PAGES.filter(t => t.group === g).map(t => ({ value: t.id, label: t.label, icon: <t.icon className="w-4 h-4" /> })) }))} /></div>
          <h1 className="text-2xl font-bold text-white mb-6">{current.label}</h1>
          {current.view}
        </main>
      </div>
      <CommandDialog open={searching} onOpenChange={setSearching} title="Find anything" description="Type what you want to do" showCloseButton={false} className="bg-neutral-900 border-neutral-700 text-neutral-300">
        <CommandInput placeholder="What do you want to do?" className="text-white placeholder:text-neutral-500" />
        <CommandList className="max-h-96 docs-scrollbar pb-2">
          <CommandEmpty className="py-8 text-center text-sm text-neutral-500">Nothing found. Try another word.</CommandEmpty>
          {GROUPS.map(g => (
            <CommandGroup key={g} heading={g}>
              {PAGES.filter(t => t.group === g).flatMap(t => [t.label, ...(t.find ?? [])].map((text, i) => (
                <CommandItem key={t.id + text} value={`${text} ${t.id}`} onSelect={() => go(t.id)} className="gap-3 text-[15px] text-neutral-300 cursor-pointer data-[selected=true]:bg-neutral-800 data-[selected=true]:text-white">
                  <t.icon className="text-neutral-500" /> {text}{i > 0 && <span className="ml-auto text-sm text-neutral-500">{t.label}</span>}
                </CommandItem>
              )))}
            </CommandGroup>
          ))}
        </CommandList>
      </CommandDialog>
    </div>
  );
}
