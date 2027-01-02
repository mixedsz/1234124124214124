import 'server-only';
import { createHmac, timingSafeEqual } from 'crypto';
import { botIcons } from '@/lib/bot-emojis';
import { codeLine } from '@/lib/code-text';
import { launchCode } from '@/lib/codes';
import { discord } from '@/lib/discord';
import { cleanMessage, fillEmojis, newEmbed, newMessage, videoIds, youtubeId, type MessageDraft } from '@/lib/message';
import { SCRIPT_DOCS, docName } from '@/data/docs-scripts';
import { getPublishedDocs } from '@/lib/docs/store';
import { SITE_URL } from '@/lib/seo';
import { dropText, LINE_MAX, MOST_SCRIPTS, newCount, whereLine } from '@/lib/drop';
import { mapPicture } from '@/lib/mlo/picture';
import { soldMlos, soundsLikeMlo } from '@/lib/mlo/store';
import type { MloSpot } from '@/lib/mlo/types';
import { bannerLine, introText, miniText, money, safe, shopConfig, shopItems, videoOf, type ShopItem } from '@/lib/shop';
import type { GroupKey } from '@/lib/shop-list';
import { drawDrop, drawLaunch } from '@/lib/shop-pictures';
import { channelVideos, videoFor } from '@/lib/youtube';

// The post for a new or updated script, written from what is in the store:
// a picture on top, the product's own description, the ways to pay, and the video under it.

export const LOOKS = ['Just dropped', 'Out now', 'New script'] as const;
const MLO_LOOK = 2; // the one with the MLO's own picture
const UPDATE = LOOKS.length;
export const NO_PING = 'Nobody was notified, because the bot may not mention @everyone. In Discord, open Server Settings, Roles, the bot\'s role, and turn on "Mention @everyone, @here, and All Roles".';

// Each kind of script has its own color, so two launches in a row don't look the same
const COLORS: Record<GroupKey, string> = { drugs: '#16a34a', crime: '#dc2626', weapons: '#d97706', police: '#1f66ff', city: '#8b3ffc', tools: '#0891b2', bundles: '#1f66ff' };

/** `video`: links in the same order as the scripts, split by commas. Empty ones are looked up. */
export interface LaunchOptions { look?: number; video?: string; channel?: string; ping?: boolean; update?: boolean; lines?: string[] }

/** `mlo` is set for a map. Its spots are empty until it is linked to the product on the MLO map. */
export interface LaunchItem extends ShopItem { mlo?: { id: string; spots: MloSpot[]; onMap: boolean; image?: string } }

export async function launchItems(fresh = false): Promise<LaunchItem[]> {
  const [{ items: all }, mlos] = await Promise.all([shopItems((await shopConfig()).edits, fresh), soldMlos()]);
  const items = all.map((i): LaunchItem => {
    const m = mlos.get(i.id);
    return m ? { ...i, icon: 'home', mlo: { id: m.id, spots: m.spots, onMap: !m.hidden, image: m.image } }
      : soundsLikeMlo(i.fullName, i.pkg.category?.name) ? { ...i, icon: 'home', mlo: { id: '', spots: [], onMap: false } } : i;
  });
  // The newest product first: that is nearly always the one being announced
  return [...items].sort((a, b) => b.id - a.id);
}

/** Null when one of them isn't in the store. */
async function findItems(ids: number[]): Promise<{ items: LaunchItem[]; count: number } | null> {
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

/** The MLO's own picture. The banner can't hold WebP, which is what the admin panel uploads, so then it's the one from Tebex. */
async function photoOf(item: LaunchItem): Promise<string | null> {
  for (const url of [item.mlo?.image, item.pkg.image]) {
    if (!url || /\.webp(\?|$)/i.test(url)) continue;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) }).catch(() => null);
    const bytes = res?.ok ? Buffer.from(await res.arrayBuffer()) : null;
    const type = bytes?.[0] === 0xff ? 'jpeg' : bytes?.[0] === 0x89 ? 'png' : '';
    if (type && bytes!.length < 8_000_000) return `data:image/${type};base64,${bytes!.toString('base64')}`;
  }
  return null;
}
// YouTube keeps a frame from a quarter, the middle and three quarters of every video. The middle one is nearly always gameplay.
// These were picked by eye because another one is better. 0 is the video's own thumbnail, and the zoom cuts off black bars
const FRAMES: Record<string, [frame: 0 | 1 | 2 | 3, zoom?: number]> = {
  VlEGZp1hKhE: [3], x5HS0iSLJvE: [3], '8VyDMKzCvUQ': [3], j42wkCN2SQY: [0], '-C9TFnx2Di4': [3, 1.3],
};
/** Gameplay from the trailer. The store's own pictures are often title cards, so those only fill in when there is no video. */
export async function giveawayPhoto(item: LaunchItem): Promise<{ src: string; zoom: number } | null> {
  const id = youtubeId((await launchVideos([item]))[item.id]);
  const [frame, zoom = 1] = FRAMES[id ?? ''] ?? [2];
  if (id && frame) {
    const res = await fetch(`https://i.ytimg.com/vi/${id}/maxres${frame}.jpg`, { signal: AbortSignal.timeout(4000) }).catch(() => null);
    if (res?.ok) return { src: `data:image/jpeg;base64,${Buffer.from(await res.arrayBuffer()).toString('base64')}`, zoom };
  }
  const src = (await still(id)) ?? await photoOf(item);
  return src ? { src, zoom: 1 } : null;
}
const colorOf = (i: LaunchItem) => (i.mlo ? '#1f66ff' : COLORS[i.group]);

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
    const photos = await Promise.all(items.map(async (i, n) => (i.mlo && await photoOf(i)) || still(ids[n])));
    const png = await drawDrop(newCount(items.map(i => !!i.mlo)), items.map((i, n) => ({
      name: i.name, icon: i.icon, color: colorOf(i), price: money(i.amount, i.currency),
      line: (art?.lines[n] ?? bannerLine(i.pkg.description, LINE_MAX)).slice(0, LINE_MAX),
      photo: photos[n],
    })));
    // YouTube didn't answer for one of them: this version must not be kept
    return { png, done: ids.every((id, n) => !id || !!photos[n]) };
  }
  const [item] = items;
  const photo = item.mlo && look === MLO_LOOK ? await photoOf(item) : null;
  const png = await drawLaunch({
    look, headline: look === UPDATE ? 'New update' : item.mlo && look === MLO_LOOK ? 'New MLO' : LOOKS[look], name: item.name, icon: item.icon, color: colorOf(item), photo,
    map: item.mlo?.spots.length ? (w, h, x, width, shape) => mapPicture(item.mlo!.spots, w, h, x, width, shape).catch(err => { console.error('[Launch map]', err); return null; }) : undefined,
    price: look === UPDATE ? '' : money(item.amount, item.currency), before: look !== UPDATE && item.amount < item.before ? money(item.before, item.currency) : '', video,
  });
  return { png, done: !item.mlo || look !== MLO_LOOK || !!photo };
}

const bare = (s: string) => docName(s).toLowerCase().replace(/\b(script|system|mlo)\b|\([^)]*\)|[^a-z0-9]/g, '');
/** The documentation page of a product, or '' when there is none. */
async function docsOf(item: LaunchItem): Promise<string> {
  const pages = await getPublishedDocs().catch(() => []);
  const slug = pages.find(d => d.productId === String(item.id))?.slug ?? SCRIPT_DOCS.find(d => d.product === item.id)?.slug
    ?? pages.find(d => !d.productId && [bare(item.fullName), bare(item.name)].includes(bare(d.title)))?.slug;
  return slug ? `${SITE_URL}/docs/${slug}` : '';
}

/** What stands above the video. The emoji is the bot's own play button. */
const showcaseText = (item: LaunchItem) => `### :flake_youtube: Watch the ${item.fullName.replace(/\s*\([^)]*\)/g, '').trim()} showcase`;

/** Null when the script isn't in the store. */
export async function launchDraft(ids: number[], o: LaunchOptions = {}): Promise<{ draft: MessageDraft; look: number; name: string; unplaced: string[] } | null> {
  const found = await findItems(ids);
  if (!found) return null;
  const { items, count } = found;
  const [item] = items;
  const paid = items.filter(i => i.amount > 0);
  const [{ tickets }, icons, videos, code] = await Promise.all([
    shopConfig(), botIcons(), launchVideos(items),
    o.update || !paid.length ? null : launchCode(paid.map(i => ({ id: i.id, category: i.pkg.category?.id, price: i.amount })), item.currency),
  ]);

  const given = (o.video ?? '').split(',');
  const links = items.map((i, n) => watch(youtubeId(given[n]?.trim() ?? '')) || videos[i.id]);
  const video = links[0];
  // Moves on by itself with every script that is added
  const look = o.look ?? (item.mlo ? MLO_LOOK : count % LOOKS.length);
  // MLOs without coordinates, because they aren't linked on the MLO map
  const unplaced = items.flatMap(i => (i.mlo && !i.mlo.spots.length ? [i.fullName] : []));
  const price = money(item.amount, item.currency);
  const page = `${SITE_URL}/product/${item.id}`;
  const color = colorOf(item);
  const pageOf = (i: ShopItem) => `${SITE_URL}/product/${i.id}`;
  const icon = (name: string) => (icons.some(e => e.name === name) ? `:${name}: ` : '');
  const fill = (s: string) => fillEmojis(s, icons);

  // The end of the address changes with what is on the picture, so an old copy is never shown
  const stamp = encodeURIComponent(items.map(i => `${i.name} ${i.amount} ${i.before}${i.mlo ? ` mlo ${i.mlo.spots[0]?.x ?? ''} ${i.mlo.spots.length}` : ''}`).join(' ').replace(/[^\w.]+/g, '-'));
  const banner = { ...newEmbed(), color, image: `${SITE_URL}/api/launch-picture/${ids.join('-')}?look=${o.update ? UPDATE : look}&video=${links.some(Boolean) ? 1 : 0}&v=3-${stamp}` };

  const details = o.channel ? `\n\nMore pictures and details in <#${o.channel}>` : '';
  const text = {
    ...newEmbed(), color, url: page, title: item.fullName,
    description: `### What changed\n- {{What is new}}\n- {{What was fixed}}\n\nAlready own it? The update is free. Download it again from your [Cfx.re portal](https://portal.cfx.re/) and ${item.mlo ? 'replace the old map' : 'restart the script'}.${details}`,
  };

  const mapUrl = (i: LaunchItem) => (i.mlo?.onMap && i.mlo.spots.length ? `${SITE_URL}/map#${i.mlo.id}` : '');
  const total = items.reduce((n, i) => n + i.amount, 0);
  const several = items.length > 1;
  const payLine = {
    ...newEmbed(), color: '',
    description: fill(`**Pay with** ${icon('flake_card')}Card  ${icon('flake_cash')}Cash App  ${icon('flake_phonepay')}Apple Pay  ${icon('flake_crypto')}Crypto`) + (tickets ? `\n-# For Apple Pay and crypto, open a ticket in <#${tickets}>` : '') + (code ? `\n${codeLine(code)}` : ''),
  };

  if (several) {
    // One message with one frame: the banner, a line about each script, how to pay, and the videos behind a button
    const clean = (i: ShopItem) => i.fullName.replace(/\s*\([^)]*\)/g, '').trim();
    const found = links.filter(Boolean);
    const art = Buffer.from(JSON.stringify({
      videos: links.map(youtubeId), lines: items.map((i, n) => (o.lines?.[n]?.trim() || bannerLine(i.pkg.description, LINE_MAX)).slice(0, LINE_MAX)),
    } satisfies Art)).toString('base64url');
    const key = ids.join('-');
    const allButton = items.some(mapUrl) && items.every(i => i.mlo) ? { label: 'See the map', url: `${SITE_URL}/map` } : { label: items.some(i => i.mlo) ? 'Whole store' : 'All scripts', url: `${SITE_URL}/scripts` };
    return {
      look, unplaced, name: items.map(i => i.fullName).join(' and '),
      draft: cleanMessage({
        ...newMessage(), box: true, content: '||@everyone||', ping: o.ping !== false,
        embeds: [
          { ...newEmbed(), color: '#1f66ff', image: `${SITE_URL}/api/launch-picture/${key}?a=${art}&k=${sign(`${key}:${art}`)}&v=2-${stamp}`, description: dropText(items.map(i => ({ name: clean(i), page: pageOf(i), price: money(i.amount, i.currency), mini: miniText(i.pkg.description), where: i.mlo?.spots.length ? whereLine(i.mlo.spots) : undefined }))) },
          ...(total > 0 ? [payLine] : []),
        ],
        buttons: [...items.map(i => ({ label: i.amount > 0 ? `Buy ${i.name}` : `Get ${i.name} free`, url: pageOf(i) })), allButton],
        video: found.join(' '), videoText: found.length > 1 ? 'Watch the showcases' : 'Watch the showcase',
      }),
    };
  }

  if (!o.update) {
    // One frame as well: the picture, what it is, how to pay and the buttons. The video plays in its own message under it
    const docs = await docsOf(item);
    return {
      look, unplaced, name: item.fullName,
      draft: cleanMessage({
        ...newMessage(), box: true, under: true, content: '||@everyone||', ping: o.ping !== false,
        embeds: [
          { ...banner, description: [`### [${safe(item.fullName)}](${page})\n${introText(item.pkg.description)}`.trim(), item.mlo?.spots.length && whereLine(item.mlo.spots, 5), details.trim()].filter(Boolean).join('\n\n') },
          ...(item.amount > 0 ? [payLine] : []),
        ],
        buttons: [
          { label: item.amount > 0 ? `Buy for ${price}` : 'Get it free', url: page },
          ...(docs ? [{ label: 'Read the docs', url: docs }] : []),
          ...(mapUrl(item) ? [{ label: 'See it on the map', url: mapUrl(item) }] : []),
        ],
        video, videoText: video ? showcaseText(item) : '',
      }),
    };
  }

  return {
    look, unplaced, name: item.fullName,
    draft: cleanMessage({
      ...newMessage(), embeds: [banner, text],
      buttons: [
        { label: item.mlo ? 'See the MLO' : 'See the script', url: page },
        ...(video ? [{ label: 'Watch the video', url: video }] : []),
        ...(mapUrl(item) ? [{ label: 'See it on the map', url: mapUrl(item) }] : []),
      ],
      video, videoText: video ? showcaseText(item) : '',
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
export async function sendVideo(channelId: string, link: string, text = '', nonce = ''): Promise<boolean> {
  const found = videoIds(link).flatMap(id => id ?? []);
  // Without the icon the text still reads well
  const above = fillEmojis(text, await botIcons()).replace(/(?<!<):flake_\w+: ?/g, '').trim();
  return found.length > 0 && discord('POST', `/channels/${channelId}/messages`, { content: [above, ...found.map(watch)].filter(Boolean).join('\n'), allowed_mentions: { parse: [] }, ...(nonce && { nonce, enforce_nonce: true }) })
    .then(() => true, err => { console.error('[Launch] Video:', err); return false; });
}

/** What Discord shows while the script's name is being typed. */
export async function scriptChoices(typed: string) {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  return (await launchItems())
    .filter(i => words.every(w => `${i.fullName} ${i.name}`.toLowerCase().includes(w))).slice(0, 25)
    .map(i => ({ name: `${i.mlo ? 'MLO: ' : ''}${i.fullName}`.slice(0, 80) + ` (${money(i.amount, i.currency)})`, value: String(i.id) }));
}
