import 'server-only';
import { botIcons } from '@/lib/bot-emojis';
import { discord } from '@/lib/discord';
import { cleanMessage, fillEmojis, newEmbed, newMessage, youtubeId, type MessageDraft } from '@/lib/message';
import { SITE_URL } from '@/lib/seo';
import { money, safe, shopConfig, shopItems, shortText, videoOf, type ShopItem } from '@/lib/shop';
import type { GroupKey } from '@/lib/shop-list';
import { drawLaunch } from '@/lib/shop-pictures';
import { channelVideos, videoFor } from '@/lib/youtube';

// The post for a new or updated script, written from what is in the store:
// a picture on top, the product's own description, the ways to pay, and the video under it.

export const LOOKS = ['Just dropped', 'Out now', 'New script'] as const;
const UPDATE = LOOKS.length;
/** Which embed holds the title and description: the only one with a link on its title. */
export const textOf = <T extends { url?: string }>(embeds: T[] = []): T | undefined => embeds.find(e => e.url);
export const NO_PING = 'Nobody was notified, because the bot may not mention @everyone. In Discord, open Server Settings, Roles, the bot\'s role, and turn on "Mention @everyone, @here, and All Roles".';

// Each kind of script has its own color, so two launches in a row don't look the same
const COLORS: Record<GroupKey, string> = { drugs: '#16a34a', crime: '#dc2626', weapons: '#d97706', police: '#1f66ff', city: '#8b3ffc', tools: '#0891b2', bundles: '#1f66ff' };

export interface LaunchOptions { look?: number; video?: string; channel?: string; ping?: boolean; update?: boolean }

export async function launchItems(fresh = false): Promise<ShopItem[]> {
  const { items } = await shopItems((await shopConfig()).edits, fresh);
  // The newest product first: that is nearly always the one being announced
  return [...items].sort((a, b) => b.id - a.id);
}

async function findItem(id: number): Promise<{ item: ShopItem; count: number } | null> {
  let items = await launchItems();
  if (!items.some(i => i.id === id)) items = await launchItems(true);
  const item = items.find(i => i.id === id);
  return item ? { item, count: items.length } : null;
}

const watch = (id: string | null) => (id ? `https://www.youtube.com/watch?v=${id}` : '');

/** Every script's video: the one on its Tebex page, or else the one on YouTube with its name in the title. */
export async function launchVideos(items: ShopItem[]): Promise<Record<number, string>> {
  const videos = await channelVideos();
  return Object.fromEntries(items.map(i => [i.id, watch(youtubeId(videoOf(i.pkg) ?? '') ?? videoFor(i.name, videos))]));
}

/** The picture on top. `video` decides whether it says to watch it. Null when there is no such script or look. */
export async function launchPicture(id: number, look: number, video: boolean): Promise<Buffer | null> {
  const found = look >= 0 && look <= UPDATE ? await findItem(id) : null;
  if (!found) return null;
  const { item } = found;
  return drawLaunch({
    look, headline: look === UPDATE ? 'New update' : LOOKS[look], name: item.name, icon: item.icon, color: COLORS[item.group],
    price: look === UPDATE ? '' : money(item.amount, item.currency), before: look !== UPDATE && item.amount < item.before ? money(item.before, item.currency) : '', video,
  });
}

/** What stands above the video. The emoji is the bot's own play button. */
const showcaseText = (item: ShopItem) => `### :flake_youtube: Watch the ${item.fullName.replace(/\s*\([^)]*\)/g, '').trim()} showcase`;

/** Null when the script isn't in the store. */
export async function launchDraft(id: number, o: LaunchOptions = {}): Promise<{ draft: MessageDraft; look: number; name: string } | null> {
  const found = await findItem(id);
  if (!found) return null;
  const { item, count } = found;
  const [{ tickets }, icons, videos] = await Promise.all([shopConfig(), botIcons(), launchVideos([item])]);

  const video = watch(youtubeId(o.video ?? '')) || videos[item.id];
  // Moves on by itself with every script that is added
  const look = o.look ?? count % LOOKS.length;
  const price = money(item.amount, item.currency);
  const page = `${SITE_URL}/product/${item.id}`;
  const color = COLORS[item.group];
  const icon = (name: string) => (icons.some(e => e.name === name) ? `:${name}: ` : '');
  const fill = (s: string) => fillEmojis(s, icons);

  // The end of the address changes with what is on the picture, so an old copy is never shown
  const stamp = encodeURIComponent(`${item.name} ${item.amount} ${item.before}`.replace(/[^\w.]+/g, '-'));
  const banner = { ...newEmbed(), color, image: `${SITE_URL}/api/launch-picture/${item.id}?look=${o.update ? UPDATE : look}&video=${video ? 1 : 0}&v=${stamp}` };

  const details = o.channel ? `\n\nMore pictures and details in <#${o.channel}>` : '';
  const text = {
    ...newEmbed(), color, url: page, title: item.fullName,
    description: o.update
      ? `### What changed\n- {{What is new}}\n- {{What was fixed}}\n\nAlready own it? The update is free. Download it again from your [Cfx.re portal](https://portal.cfx.re/) and restart the script.${details}`
      : [shortText(item.pkg.description), `[See everything it does](${page})${details && `\n${details.trim()}`}`].filter(Boolean).join('\n\n'),
  };

  const pay = {
    ...newEmbed(), color: '#0fc75a', title: `Get it for ${price}`,
    fields: [
      { name: 'On the website', value: fill(`${icon('flake_card')}Card\n${icon('flake_cash')}Cash App`), inline: true },
      { name: 'In a ticket', value: fill(`${icon('flake_cash')}Cash App\n${icon('flake_phonepay')}Apple Pay\n${icon('flake_crypto')}Crypto`), inline: true },
      { name: 'How to buy', value: `Press **Buy for ${price}** below and it's in your Cfx.re account within minutes.${tickets ? `\nPaying in a ticket? Open one in <#${tickets}>` : ''}`, inline: false },
    ],
  };

  return {
    look, name: item.fullName,
    draft: cleanMessage({
      ...newMessage(),
      content: o.update ? '' : '||@everyone||',
      ping: !o.update && o.ping !== false,
      embeds: [banner, text, ...(!o.update && item.amount > 0 ? [pay] : [])],
      buttons: [
        { label: o.update ? 'See the script' : item.amount <= 0 ? 'Get it free' : `Buy for ${price}`, url: page },
        ...(video ? [{ label: 'Watch the video', url: video }] : []),
        ...(o.update ? [] : [{ label: 'All scripts', url: `${SITE_URL}/scripts` }]),
      ],
      video,
      videoText: video ? showcaseText(item) : '',
    }),
  };
}

/** Sent as its own message, because Discord only plays a video from a plain link. */
export async function sendVideo(channelId: string, link: string, text = ''): Promise<boolean> {
  const id = youtubeId(link);
  // Without the icon the text still reads well
  const above = fillEmojis(text, await botIcons()).replace(/(?<!<):flake_\w+: ?/g, '').trim();
  return !!id && discord('POST', `/channels/${channelId}/messages`, { content: `${above}\n${watch(id)}`.trim(), allowed_mentions: { parse: [] } })
    .then(() => true, err => { console.error('[Launch] Video:', err); return false; });
}

/** What Discord shows while the script's name is being typed. */
export async function scriptChoices(typed: string) {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  return (await launchItems())
    .filter(i => words.every(w => `${i.fullName} ${i.name}`.toLowerCase().includes(w))).slice(0, 25)
    .map(i => ({ name: safe(i.fullName).replace(/\\/g, '').slice(0, 80) + ` (${money(i.amount, i.currency)})`, value: String(i.id) }));
}
