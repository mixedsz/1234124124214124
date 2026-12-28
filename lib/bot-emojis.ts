import 'server-only';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { unstable_cache } from 'next/cache';
import { discord } from '@/lib/discord';
import type { Emoji } from '@/lib/message';

// The bot's own icons and the server's emojis. Discord limits how often these may be asked for, so both are remembered.

const ICONS: Record<string, () => Promise<Buffer>> = {
  // Written out in full, so Vercel sees which files to include
  flake_web: () => readFile(join(process.cwd(), 'assets/emoji/flake_web.png')),
  flake_site: () => readFile(join(process.cwd(), 'assets/emoji/flake_site.png')),
  flake_docs: () => readFile(join(process.cwd(), 'assets/emoji/flake_docs.png')),
  flake_buy: () => readFile(join(process.cwd(), 'assets/emoji/flake_buy.png')),
  flake_youtube: () => readFile(join(process.cwd(), 'assets/emoji/flake_youtube.png')),
  flake_card: () => readFile(join(process.cwd(), 'assets/emoji/flake_card.png')),
  flake_cash: () => readFile(join(process.cwd(), 'assets/emoji/flake_cash.png')),
  flake_phonepay: () => readFile(join(process.cwd(), 'assets/emoji/flake_phonepay.png')),
  flake_crypto: () => readFile(join(process.cwd(), 'assets/emoji/flake_crypto.png')),
};

const icons = unstable_cache(async (): Promise<Emoji[]> => {
  const app = await discord<{ id: string }>('GET', '/applications/@me');
  const { items } = await discord<{ items: { id: string; name: string }[] }>('GET', `/applications/${app.id}/emojis`);
  const out: Emoji[] = [];
  for (const [name, file] of Object.entries(ICONS)) {
    const e = items.find(x => x.name === name)
      ?? await discord<{ id: string; name: string }>('POST', `/applications/${app.id}/emojis`, { name, image: `data:image/png;base64,${(await file()).toString('base64')}` });
    out.push({ id: e.id, name: e.name, animated: false });
  }
  return out;
}, ['bot-icons-3'], { revalidate: 3600 });

/** The bot's icons, uploaded the first time. Messages still work without them. */
export const botIcons = (): Promise<Emoji[]> => icons().catch(err => { console.error('[Bot icons]', err); return []; });

export interface ServerLook { emojis: Emoji[]; roles: { id: string; name: string; color: number }[] }

/** One request for both, instead of one each. */
export const serverLook = unstable_cache(async (guildId: string): Promise<ServerLook> => {
  const g = await discord<{
    emojis: { id: string; name: string; animated?: boolean; available?: boolean }[];
    roles: { id: string; name: string; color: number; position: number }[];
  }>('GET', `/guilds/${guildId}`);
  return {
    emojis: g.emojis.filter(e => e.available !== false && e.name).map(e => ({ id: e.id, name: e.name, animated: !!e.animated })),
    roles: g.roles.filter(r => r.id !== guildId).sort((a, b) => b.position - a.position).map(({ id, name, color }) => ({ id, name, color })),
  };
}, ['server-look'], { revalidate: 120 });
