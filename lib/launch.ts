import 'server-only';
import { createHmac, timingSafeEqual } from 'crypto';
import { botIcons } from '@/lib/bot-emojis';
import { discord } from '@/lib/discord';
import { cleanMessage, fillEmojis, newEmbed, newMessage, videoIds, youtubeId, type MessageDraft } from '@/lib/message';
import { SITE_URL } from '@/lib/seo';
import { dropText, LINE_MAX, MOST_SCRIPTS } from '@/lib/drop';
import { bannerLine, miniText, money, safe, shopConfig, shopItems, shortText, videoOf, type ShopItem } from '@/lib/shop';
import type { GroupKey } from '@/lib/shop-list';
import { drawDrop, drawLaunch } from '@/lib/shop-pictures';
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

/** `video`: links in the same order as the scripts, split by commas. Empty ones are looked up. */
export interface LaunchOptions { look?: number; video?: string; channel?: string; ping?: boolean; update?: boolean; lines?: string[] }

export async function launchItems(fresh = false): Promise<ShopItem[]> {
  const { items } = await shopItems((await shopConfig()).edits, fresh);
  // The newest product first: that is nearly always the one being announced
  return [...items].sort((a, b) => b.id - a.id);
}

/** Null when one of them isn't in the store. */
async function findItems(ids: number[]): Promise<{ items: ShopItem[]; count: number } | null> {
  if (ids.length < 1 || ids.length > MOST_SCRIPTS || new Set(ids).size !== ids.length) return null;
  let all = await launchItems();
  if (!ids.every(id => all.some(i => i.id === id))) all = await launchItems(true);
  const items = ids.flatMap(id => all.find(i => i.id === id) ?? []);
  return items.length === ids.length ? { items, count: all.length } : null;
}

const watch = (id: string | null) => (id ? `https://www.youtube.com/watch?v=${id}` : '');

/** Every script's video: the one on its Tebex page, or else the one on YouTube with its name in the title. */
export async function launchVideos(items: ShopItem[]): Promise<Record<number, string>> {
  const videos = await channelVideos();
  return Object.fromEntries(items.map(i => [i.id, watch(youtubeId(videoOf(i.pkg) ?? '') ?? videoFor(i.name, videos))]));
}

/** A picture from the trailer, or null when there is none. YouTube only has the big one for HD videos. */
async function still(id: string | null): Promise<string | null> {
  if (!id) return null;
  for (const size of ['maxresdefault', 'hqdefault']) {
    const res = await fetch(`https://i.ytimg.com/vi/${id}/${size}.jpg`, { signal: AbortSignal.timeout(4000) }).catch(() => null);
    if (res?.ok) return `data:image/jpeg;base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`;
  }
  return null;
}

/** What was typed for a banner. It travels in the picture's address, signed, so nobody else can put words on Flake's banner. */
export interface Art { videos: (string | null)[]; lines: string[] }
function sign(text: string): string {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.DISCORD_CLIENT_SECRET || process.env.DISCORD_BOT_TOKEN;
  if (!secret) throw new Error('No secret to sign the banner with.');
  return createHmac('sha256', secret).update(`launch-banner:${text}`).digest('base64url').slice(0, 32);
}
export function readArt(ids: string, art: string | null, key: string | null): Art | undefined {
  if (!art || !key || art.length > 1500) return undefined;
  const good = Buffer.from(sign(`${ids}:${art}`)), given = Buffer.from(key);
  if (good.length !== given.length || !timingSafeEqual(good, given)) return undefined;
  return JSON.parse(Buffer.from(art, 'base64url').toString()) as Art;
}

/** The picture on top. `video` decides whether it says to watch it. Null when there is no such script or look. */
export async function launchPicture(wanted: number[], look: number, video: boolean, art?: Art): Promise<{ png: Buffer; done: boolean } | null> {
  const found = look >= 0 && look <= UPDATE ? await findItems(wanted) : null;
  if (!found) return null;
  const { items } = found;
  if (items.length > 1) {
    const own = await launchVideos(items);
    const ids = items.map((i, n) => art?.videos[n] ?? youtubeId(own[i.id]));
    const photos = await Promise.all(ids.map(still));
    const png = await drawDrop(items.map((i, n) => ({
      name: i.name, icon: i.icon, color: COLORS[i.group], price: money(i.amount, i.currency),
      line: (art?.lines[n] ?? bannerLine(i.pkg.description, LINE_MAX)).slice(0, LINE_MAX),
      photo: photos[n],
    })));
    // YouTube didn't answer for one of them: this version must not be kept
    return { png, done: ids.every((id, n) => !id || !!photos[n]) };
  }
  const [item] = items;
  const png = await drawLaunch({
    look, headline: look === UPDATE ? 'New update' : LOOKS[look], name: item.name, icon: item.icon, color: COLORS[item.group],
    price: look === UPDATE ? '' : money(item.amount, item.currency), before: look !== UPDATE && item.amount < item.before ? money(item.before, item.currency) : '', video,
  });
  return { png, done: true };
}

/** What stands above the video. The emoji is the bot's own play button. */
const showcaseText = (item: ShopItem) => `### :flake_youtube: Watch the ${item.fullName.replace(/\s*\([^)]*\)/g, '').trim()} showcase`;

/** Null when the script isn't in the store. */
export async function launchDraft(ids: number[], o: LaunchOptions = {}): Promise<{ draft: MessageDraft; look: number; name: string } | null> {
  const found = await findItems(ids);
  if (!found) return null;
  const { items, count } = found;
  const [item] = items;
  const [{ tickets }, icons, videos] = await Promise.all([shopConfig(), botIcons(), launchVideos(items)]);

  const given = (o.video ?? '').split(',');
  const links = items.map((i, n) => watch(youtubeId(given[n]?.trim() ?? '')) || videos[i.id]);
  const video = links[0];
  // Moves on by itself with every script that is added
  const look = o.look ?? count % LOOKS.length;
  const price = money(item.amount, item.currency);
  const page = `${SITE_URL}/product/${item.id}`;
  const color = COLORS[item.group];
  const pageOf = (i: ShopItem) => `${SITE_URL}/product/${i.id}`;
  const icon = (name: string) => (icons.some(e => e.name === name) ? `:${name}: ` : '');
  const fill = (s: string) => fillEmojis(s, icons);

  // The end of the address changes with what is on the picture, so an old copy is never shown
  const stamp = encodeURIComponent(items.map(i => `${i.name} ${i.amount} ${i.before}`).join(' ').replace(/[^\w.]+/g, '-'));
  const banner = { ...newEmbed(), color, image: `${SITE_URL}/api/launch-picture/${ids.join('-')}?look=${o.update ? UPDATE : look}&video=${links.some(Boolean) ? 1 : 0}&v=${stamp}` };

  const details = o.channel ? `\n\nMore pictures and details in <#${o.channel}>` : '';
  const text = {
    ...newEmbed(), color, url: page, title: item.fullName,
    description: o.update
      ? `### What changed\n- {{What is new}}\n- {{What was fixed}}\n\nAlready own it? The update is free. Download it again from your [Cfx.re portal](https://portal.cfx.re/) and restart the script.${details}`
      : [shortText(item.pkg.description), `[See everything it does](${page})${details && `\n${details.trim()}`}`].filter(Boolean).join('\n\n'),
  };

  const total = items.reduce((n, i) => n + i.amount, 0);
  const several = items.length > 1;
  const pay = {
    ...newEmbed(), color: '#0fc75a', title: `Get it for ${price}`,
    fields: [
      { name: 'On the website', value: fill(`${icon('flake_card')}Card\n${icon('flake_cash')}Cash App`), inline: true },
      { name: 'In a ticket', value: fill(`${icon('flake_cash')}Cash App\n${icon('flake_phonepay')}Apple Pay\n${icon('flake_crypto')}Crypto`), inline: true },
      { name: 'How to buy', value: `Press **Buy for ${price}** below and it's in your Cfx.re account within minutes.${tickets ? `\nPaying in a ticket? Open one in <#${tickets}>` : ''}`, inline: false },
    ],
  };

  if (several) {
    // One message with one frame: the banner, a line about each script, how to pay, and the videos behind a button
    const clean = (i: ShopItem) => i.fullName.replace(/\s*\([^)]*\)/g, '').trim();
    const found = links.filter(Boolean);
    const art = Buffer.from(JSON.stringify({
      videos: links.map(youtubeId), lines: items.map((i, n) => (o.lines?.[n]?.trim() || bannerLine(i.pkg.description, LINE_MAX)).slice(0, LINE_MAX)),
    } satisfies Art)).toString('base64url');
    const key = ids.join('-');
    return {
      look, name: items.map(i => i.fullName).join(' and '),
      draft: cleanMessage({
        ...newMessage(), box: true, content: '||@everyone||', ping: o.ping !== false,
        embeds: [
          { ...newEmbed(), color: '#1f66ff', image: `${SITE_URL}/api/launch-picture/${key}?a=${art}&k=${sign(`${key}:${art}`)}&v=2-${stamp}`, description: dropText(items.map(i => ({ name: clean(i), page: pageOf(i), price: money(i.amount, i.currency), mini: miniText(i.pkg.description) }))) },
          ...(total > 0 ? [{
            ...newEmbed(), color: '',
            description: fill(`**Pay with** ${icon('flake_card')}Card  ${icon('flake_cash')}Cash App  ${icon('flake_phonepay')}Apple Pay  ${icon('flake_crypto')}Crypto`) + (tickets ? `\n-# For Apple Pay and crypto, open a ticket in <#${tickets}>` : ''),
          }] : []),
        ],
        buttons: [...items.map(i => ({ label: i.amount > 0 ? `Buy ${i.name}` : `Get ${i.name} free`, url: pageOf(i) })), { label: 'All scripts', url: `${SITE_URL}/scripts` }],
        video: found.join(' '), videoText: found.length > 1 ? 'Watch the showcases' : 'Watch the showcase',
      }),
    };
  }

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

/** The answer to the showcase button: every video with its script's name, for the person who pressed it. */
export async function showcases(ids: string[]): Promise<string> {
  const items = await launchItems().catch(() => []);
  const own = await launchVideos(items).catch(() => ({} as Record<number, string>));
  return ids.map(id => {
    const item = items.find(i => own[i.id] === watch(id));
    return `${item ? `### ${item.fullName.replace(/\s*\([^)]*\)/g, '').trim()}\n` : ''}${watch(id)}`;
  }).join('\n');
}

/** Sent as its own message, because Discord only plays a video from a plain link. */
export async function sendVideo(channelId: string, link: string, text = ''): Promise<boolean> {
  const found = videoIds(link).flatMap(id => id ?? []);
  // Without the icon the text still reads well
  const above = fillEmojis(text, await botIcons()).replace(/(?<!<):flake_\w+: ?/g, '').trim();
  return found.length > 0 && discord('POST', `/channels/${channelId}/messages`, { content: [above, ...found.map(watch)].filter(Boolean).join('\n'), allowed_mentions: { parse: [] } })
    .then(() => true, err => { console.error('[Launch] Video:', err); return false; });
}

/** What Discord shows while the script's name is being typed. */
export async function scriptChoices(typed: string) {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  return (await launchItems())
    .filter(i => words.every(w => `${i.fullName} ${i.name}`.toLowerCase().includes(w))).slice(0, 25)
    .map(i => ({ name: safe(i.fullName).replace(/\\/g, '').slice(0, 80) + ` (${money(i.amount, i.currency)})`, value: String(i.id) }));
}
