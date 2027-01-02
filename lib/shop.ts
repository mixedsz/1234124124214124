import 'server-only';
import { createHash } from 'crypto';
import { discord, DiscordError } from '@/lib/discord';
import { readBoxes } from '@/lib/description';
import { activeOffer } from '@/lib/holiday-sync';
import { getCategories } from '@/lib/products';
import { SITE_URL } from '@/lib/seo';
import type { IconName } from '@/lib/shop-icons';
import { DEFAULT_NOTES, fillNote, GROUPS, knownOrder, placeOf, postInfo, POSTS, type PostKey, type ShopEdits, type Spot } from '@/lib/shop-list';
import { drawBanner, drawGroup, drawIcon, type PictureGroup } from '@/lib/shop-pictures';
import { cachedJson, readJson, writeJson } from '@/lib/store';
import type { TebexPackage } from '@/lib/tebex';

// The scripts channel: one Discord message with every script, kept the same as the store.
// MLOs and free scripts can each have a message in a channel of their own. Until that is posted they stay with the scripts.

export const SHOP_FILE = 'config/discord-shop.json';
const DESIGN = 4; // raise this when the pictures change, so the message is redrawn
const V2 = 1 << 15;
const PRIVATE = 1 << 6;
const BLUE = 0x2f6bff;

interface Emoji { id: string; name: string }
export interface ShopPost {
  channelId?: string;
  messageId?: string;  // empty = nothing is posted
  drawn?: string;      // fingerprint of what the message shows now
  updatedAt?: string;
  note?: string;       // the normal message under it. Not set = the standard text, '' = none
  noteId?: string;
}
/** The scripts message is saved at the top level, the way it was before there were others. */
export interface ShopConfig extends ShopPost {
  edits: ShopEdits;
  emojis?: Record<string, Emoji>;
  tickets?: string;    // ticket channel linked in the messages under them
  mlos?: ShopPost;
  free?: ShopPost;
}

export const postOf = (c: ShopConfig, post: PostKey): ShopPost => (post === 'scripts' ? c : c[post] ?? {});
const withPost = (c: ShopConfig, post: PostKey, change: ShopPost): ShopConfig => (post === 'scripts' ? { ...c, ...change } : { ...c, [post]: { ...c[post], ...change } });
/** Where something really is: with the scripts, as long as its own message isn't posted. */
const placeNow = (c: ShopConfig, item: { post: PostKey }): PostKey => (postOf(c, item.post).messageId ? item.post : 'scripts');

export const shopConfig = async (): Promise<ShopConfig> => (await cachedJson<ShopConfig>(SHOP_FILE)) ?? { edits: {} };
const freshConfig = async (): Promise<ShopConfig> => (await readJson<ShopConfig>(SHOP_FILE)) ?? { edits: {} };
const save = (c: ShopConfig) => writeJson(SHOP_FILE, c);

// ── What is in the store ──────────────────────────────────────────────────────

export interface ShopItem extends Spot { id: number; fullName: string; amount: number; before: number; currency: string; isNew: boolean; pkg: TebexPackage; auto: Spot }

export function money(amount: number, currency: string): string {
  if (amount <= 0) return 'Free';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD', minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount);
}

const isSubscription = (name: string) => /subscription|recurring/i.test(name);

/** Everything that could be shown, in order: new ones first. Throws when the store can't be read, so nothing is ever emptied by mistake. */
export async function shopItems(edits: ShopEdits, fresh = false): Promise<{ items: ShopItem[]; monthly: string | null }> {
  const categories = await getCategories(fresh);
  const seen = new Set<number>();
  const items = categories.filter(c => !isSubscription(c.name)).flatMap(c => (c.packages ?? []).map(pkg => ({ pkg, category: c.name })))
    .filter(({ pkg }) => pkg.type !== 'subscription' && !seen.has(pkg.id) && seen.add(pkg.id))
    .map(({ pkg, category }): ShopItem => {
      const before = Number(pkg.discount > 0 ? pkg.base_price : pkg.total_price);
      const amount = pkg.discount > 0 ? Math.max(0, pkg.base_price - pkg.discount) : before;
      const info = { id: pkg.id, name: pkg.name, price: before, category };
      return {
        ...placeOf(info, edits[pkg.id]), auto: placeOf(info),
        id: pkg.id, fullName: pkg.name.trim(), amount, before, currency: pkg.currency, pkg,
        isNew: !!pkg.created_at && Date.now() - new Date(pkg.created_at).getTime() <= 7 * 86_400_000, // same week as the website's badge
      };
    });
  if (items.length === 0) throw new Error('The store did not answer. Try again in a minute.');
  const place = (i: ShopItem) => knownOrder[i.id] ?? 999;
  items.sort((a, b) => Number(b.isNew) - Number(a.isNew) || place(a) - place(b));

  const plan = categories.filter(c => isSubscription(c.name)).flatMap(c => c.packages ?? []).find(p => /\bmonthly\b|\b1 month\b/i.test(p.name));
  return { items, monthly: plan ? money(plan.discount > 0 ? plan.base_price - plan.discount : plan.total_price, plan.currency) : null };
}

interface Section { title: string; count: string; items: ShopItem[] }

/** Discord menus hold 25 choices, so a bigger group becomes two. */
function sections(items: ShopItem[], post: PostKey): Section[] {
  const own = postInfo(post);
  const groups = own.section ? [{ key: '', title: own.section, noun: own.one }] : GROUPS;
  return groups.flatMap(g => {
    const all = items.filter(i => i.show && (!g.key || i.group === g.key));
    const count = `${all.length} ${g.noun}${all.length === 1 ? '' : 's'}`;
    const parts: Section[] = [];
    for (let i = 0; i < all.length; i += 24) parts.push({ title: i ? `${g.title} ${i / 24 + 1}` : g.title, count, items: all.slice(i, i + 24) });
    return parts;
  }).slice(0, 9); // ten pictures per message, and one is the banner
}

const picture = (s: Section, post: PostKey): PictureGroup => ({
  title: s.title, count: s.count, ...(post === 'free' && { hint: postInfo(post).hint }),
  items: s.items.map(i => ({ name: i.name, price: money(i.amount, i.currency), icon: i.icon, isNew: i.isNew, sale: i.amount < i.before, free: i.amount <= 0 })),
});

export interface Shop { post: PostKey; sections: Section[]; monthly: string | null; offer: { code: string; percent: number; ends: string } | null; print: string }
type Stock = Awaited<ReturnType<typeof readStock>>;

/** The store and the discount code, read once for all messages. */
const readStock = async (edits: ShopEdits, fresh = false) => {
  const [{ items, monthly }, offer] = await Promise.all([shopItems(edits, fresh), activeOffer()]);
  return { items, monthly, offer };
};

/** What one message should show. `posted`: as if it was up, for the preview and for posting it. */
function shopFrom({ items, monthly, offer: code }: Stock, config: ShopConfig, post: PostKey, posted = false): Shop {
  const list = sections(items.filter(i => (posted && post !== 'scripts' ? i.post : placeNow(config, i)) === post), post);
  const offer = post === 'free' ? null : code; // a discount says nothing about free things
  const print = createHash('sha1').update(JSON.stringify([DESIGN, list.map(s => [picture(s, post), s.items.map(i => i.id)]), monthly, offer, ...(post === 'scripts' ? [] : [post])])).digest('hex').slice(0, 16);
  return { post, sections: list, monthly, offer, print };
}

export async function readShops(config: ShopConfig, fresh = false): Promise<{ items: ShopItem[]; shops: Record<PostKey, Shop> }> {
  const stock = await readStock(config.edits, fresh);
  return { items: stock.items, shops: Object.fromEntries(POSTS.map(p => [p.key, shopFrom(stock, config, p.key, true)])) as Record<PostKey, Shop> };
}

export async function shopPicture(config: ShopConfig, post: PostKey, index: number): Promise<Buffer | null> {
  if (index === 0) return drawBanner(post);
  const s = shopFrom(await readStock(config.edits, true), config, post, true).sections[index - 1];
  return s ? drawGroup(picture(s, post)) : null;
}

// ── The message ───────────────────────────────────────────────────────────────

const EMOJIS: Record<string, IconName> = { shop_buy: 'shopping-cart', shop_watch: 'player-play', shop_next: 'chevron-right', shop_store: 'external-link', shop_all: 'stack-2', shop_help: 'ticket', shop_map: 'map' };

/** The bot's own button icons, uploaded once. The buttons work without them. */
async function buttonEmojis(): Promise<Record<string, Emoji>> {
  const app = await discord<{ id: string }>('GET', '/applications/@me');
  const { items } = await discord<{ items: Emoji[] }>('GET', `/applications/${app.id}/emojis`);
  const out: Record<string, Emoji> = {};
  for (const [name, icon] of Object.entries(EMOJIS)) {
    const e = items.find(x => x.name === name)
      ?? await discord<Emoji>('POST', `/applications/${app.id}/emojis`, { name, image: `data:image/png;base64,${(await drawIcon(icon)).toString('base64')}` });
    out[name] = { id: e.id, name: e.name };
  }
  return out;
}

const linkButton = (label: string, url: string, emoji?: Emoji) => ({ type: 2, style: 5, label, url, ...(emoji && { emoji }) });
const text = (content: string) => ({ type: 10, content });
const row = (...components: unknown[]) => ({ type: 1, components });

const BANNER_TEXT: Record<PostKey, string> = { scripts: 'Every Flake Development script in one place', mlos: 'Every Flake Development MLO in one place', free: 'Free scripts from Flake Development' };

function shopMessage(shop: Shop, emojis: Record<string, Emoji> = {}) {
  const gallery = (i: number, description: string) => ({ type: 12, items: [{ media: { url: `attachment://flake-${i}.png` }, description }] });
  return {
    flags: V2,
    allowed_mentions: { parse: [] },
    attachments: [0, ...shop.sections.map((_, i) => i + 1)].map(id => ({ id, filename: `flake-${id}.png` })),
    components: [{
      type: 17,
      accent_color: BLUE,
      components: [
        gallery(0, BANNER_TEXT[shop.post]),
        ...shop.sections.flatMap((s, n) => [
          // Also read out loud to people who can't see the picture
          gallery(n + 1, `${s.title}: ${s.items.map(i => `${i.name} ${money(i.amount, i.currency)}`).join(', ')}`.slice(0, 1000)),
          row({
            type: 3, custom_id: `shop_pick:${n}`, placeholder: postInfo(shop.post).menu,
            options: s.items.map(i => ({ label: i.name, value: String(i.id), description: `${money(i.amount, i.currency)}${i.isNew ? ' · New' : ''}` })),
          }),
        ]),
        row(
          linkButton('Open the store', `${SITE_URL}/scripts`, emojis.shop_store),
          ...(shop.post === 'mlos' ? [linkButton('See them on the map', `${SITE_URL}/map`, emojis.shop_map)] : []),
          ...(shop.post !== 'scripts' ? [] : [linkButton(shop.monthly ? `All scripts for ${shop.monthly} a month` : 'Subscription', `${SITE_URL}/subscription`, emojis.shop_all)]),
          linkButton('Get help', `${SITE_URL}/support`, emojis.shop_help),
        ),
        // At the very bottom, like a footer. A real footer can't highlight the code
        ...(shop.offer ? [{ type: 14 }, text(`**${shop.offer.percent}% off** with code \`${shop.offer.code}\` · Ends <t:${Math.floor(new Date(shop.offer.ends).getTime() / 1000)}:R>`)] : []),
      ],
    }],
  };
}

async function withPictures(shop: Shop, emojis?: Record<string, Emoji>): Promise<FormData> {
  const form = new FormData();
  form.append('payload_json', JSON.stringify(shopMessage(shop, emojis)));
  const files = await Promise.all([drawBanner(shop.post), ...shop.sections.map(s => drawGroup(picture(s, shop.post)))]);
  files.forEach((f, i) => form.append(`files[${i}]`, new Blob([new Uint8Array(f)], { type: 'image/png' }), `flake-${i}.png`));
  return form;
}

const VIEW = 1n << 10n, SEND = 1n << 11n, EMBED = 1n << 14n, ATTACH = 1n << 15n, HISTORY = 1n << 16n;

/** Channels only staff can type in also stop the bot, so it asks for its own exception there. */
export async function letBotPost(channelId: string) {
  const [me, channel] = await Promise.all([
    discord<{ id: string }>('GET', '/users/@me'),
    discord<{ permission_overwrites?: { id: string; allow: string; deny: string }[] }>('GET', `/channels/${channelId}`),
  ]);
  const mine = channel.permission_overwrites?.find(o => o.id === me.id);
  const need = VIEW | SEND | EMBED | ATTACH | HISTORY;
  await discord('PUT', `/channels/${channelId}/permissions/${me.id}`, { type: 1, allow: String(BigInt(mine?.allow ?? 0) | need), deny: String(BigInt(mine?.deny ?? 0) & ~need) });
}

const noAccess = (err: unknown) => err instanceof DiscordError && err.status === 403;
const gone = (err: unknown) => err instanceof DiscordError && err.status === 404;
const drop = (channelId?: string, messageId?: string) =>
  channelId && messageId ? discord('DELETE', `/channels/${channelId}/messages/${messageId}`).catch(err => { if (!gone(err)) throw err; }) : null;

/** Posts, edits or removes the plain text under the scripts. Returns its ID. */
async function putNote(channelId: string, note: string, tickets: string | undefined, id: string | undefined): Promise<string | undefined> {
  const content = fillNote(note, tickets);
  if (!content) { await drop(channelId, id); return undefined; }
  const body = { content, flags: 1 << 2, allowed_mentions: { parse: [] } }; // links in it don't open a preview
  if (id) {
    try { await discord('PATCH', `/channels/${channelId}/messages/${id}`, body); return id; } catch (err) { if (!gone(err)) throw err; }
  }
  return (await discord<{ id: string }>('POST', `/channels/${channelId}/messages`, body)).id;
}

/** From the admin panel: saves the list, then posts the message or updates the one that is there. The other messages follow with syncShop. */
export async function publishShop(post: PostKey, channelId: string, edits: ShopEdits, note = DEFAULT_NOTES[post], tickets?: string, again = false): Promise<{ posted: boolean; warning?: string }> {
  const config = await freshConfig();
  const old = postOf(config, post);
  const shop = shopFrom(await readStock(edits, true), config, post, true);
  if (shop.sections.length === 0) throw new DiscordError(0, 0, `Tick at least one ${postInfo(post).one} first.`);
  const have = config.emojis?.shop_map ? config.emojis : undefined; // saved before the map button existed: look again
  const emojis = have ?? await buttonEmojis().catch(err => { console.error('[Shop] Button icons:', err); return config.emojis; });

  let messageId = old.channelId === channelId && !again ? old.messageId : undefined;
  let posted = false;
  if (messageId) {
    // A FormData can only be sent once, so it is made again for each try
    await discord('PATCH', `/channels/${channelId}/messages/${messageId}`, await withPictures(shop, emojis))
      .catch(err => { if (!gone(err)) throw err; messageId = undefined; });
  }
  if (!messageId) {
    const send = async () => (await discord<{ id: string }>('POST', `/channels/${channelId}/messages`, await withPictures(shop, emojis))).id;
    try {
      messageId = await send();
    } catch (err) {
      if (!noAccess(err)) throw err;
      try { await letBotPost(channelId); messageId = await send(); } catch (again) {
        if (!noAccess(again)) throw again;
        throw new DiscordError(403, 0, 'the bot is not allowed to post there. In that channel\'s settings, open Permissions, add the bot and allow View Channel, Send Messages, Embed Links and Attach Files. Then try again.');
      }
    }
    posted = true;
  }
  // A new scripts message goes to the bottom, so the text has to be sent again to stay under it
  const keep = posted ? undefined : old.noteId;
  let noteId = keep;
  let warning: string | undefined;
  try {
    noteId = await putNote(channelId, note, tickets, keep);
  } catch (err) {
    console.error('[Shop] Text message:', err);
    warning = `The message is up, but the text under it could not be sent (${(err as Error).message}). Save again to retry.`;
  }
  try {
    await save(withPost({ ...config, edits, emojis, tickets }, post, { channelId, messageId, drawn: shop.print, updatedAt: new Date().toISOString(), note: note === DEFAULT_NOTES[post] ? undefined : note, noteId }));
  } catch (err) {
    if (posted) await drop(channelId, messageId)?.catch(() => {});
    if (noteId && noteId !== old.noteId) await drop(channelId, noteId)?.catch(() => {});
    throw err;
  }
  if (posted) {
    if (old.messageId !== messageId) await drop(old.channelId, old.messageId)?.catch(err => console.error('[Shop] Old message:', err));
    await drop(old.channelId, old.noteId)?.catch(err => console.error('[Shop] Old text:', err));
  }
  return { posted, warning };
}

/** /scripts in Discord: sends it fresh, with everything as it was saved in the admin panel. The one before it is removed. */
export async function sendShop(channelId: string, post: PostKey = 'scripts'): Promise<string> {
  const config = await freshConfig();
  const old = postOf(config, post);
  const { warning } = await publishShop(post, channelId, config.edits, old.note ?? DEFAULT_NOTES[post], config.tickets, true);
  // The first time, these leave the scripts message
  if (post !== 'scripts' && !old.messageId) await syncShop().catch(err => console.error('[Shop] Other messages:', err));
  return `✅ The ${post === 'scripts' ? 'scripts' : post === 'mlos' ? 'MLOs' : 'free scripts'} are in <#${channelId}>.${old.messageId ? ` The old message${old.channelId !== channelId ? ` in <#${old.channelId}>` : ''} was removed, so there is only one to keep up to date.` : ''}${warning ? `\n⚠️ ${warning}` : ''}`;
}

export async function removeShop(post: PostKey): Promise<void> {
  const config = await freshConfig();
  const old = postOf(config, post);
  await drop(old.channelId, old.messageId);
  await drop(old.channelId, old.noteId);
  await save(withPost(config, post, { messageId: undefined, drawn: undefined, noteId: undefined }));
}

let running: Promise<boolean> | null = null;
/** Compares the messages with the store right now, and only touches Discord and storage when something changed. */
export const syncShop = (): Promise<boolean> => (running ??= updateIfChanged().finally(() => { running = null; }));

let nextLook = 0;
/** For busy places like page visits: looks at most once a minute, and waits ten minutes after a problem. */
export async function syncShopSoon(): Promise<void> {
  // Test (preview) deployments must not act on the real Discord server
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') return;
  if (Date.now() < nextLook) return;
  nextLook = Date.now() + 60_000;
  await syncShop().catch(err => { nextLook = Date.now() + 600_000; console.error('[Shop]', err); });
}

async function updateIfChanged(): Promise<boolean> {
  const seen = await shopConfig();
  const posted = POSTS.map(p => p.key).filter(p => postOf(seen, p).channelId && postOf(seen, p).messageId);
  if (posted.length === 0) return false;
  const stock = await readStock(seen.edits, true);
  // MLOs and free scripts first, so something that moves is never missing from both messages
  const changed = posted.filter(p => shopFrom(stock, seen, p).print !== postOf(seen, p).drawn).reverse();
  let updated = false;
  let problem: unknown;
  for (const post of changed) {
    // On its own, so a problem in one channel never stops the others
    try { updated = (await updatePost(post)) || updated; } catch (err) { problem = err; }
  }
  if (problem) throw problem;
  return updated;
}

async function updatePost(post: PostKey): Promise<boolean> {
  const config = await freshConfig();
  const { channelId, messageId, drawn } = postOf(config, post);
  if (!channelId || !messageId) return false;
  const shop = shopFrom(await readStock(config.edits, true), config, post);
  if (shop.print === drawn || shop.sections.length === 0) return false;
  try {
    await discord('PATCH', `/channels/${channelId}/messages/${messageId}`, await withPictures(shop, config.emojis));
  } catch (err) {
    if (!gone(err)) throw err;
    await save(withPost(config, post, { messageId: undefined, drawn: undefined })); // deleted by hand: don't bring it back
    return false;
  }
  await save(withPost(config, post, { drawn: shop.print, updatedAt: new Date().toISOString() }));
  return true;
}

// ── The private card ──────────────────────────────────────────────────────────

const YOUTUBE = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^"'\s<]*?(?:&|&amp;))?v=|shorts\/|embed\/))([\w-]{11})/i;
export const videoOf = (pkg: TebexPackage) => {
  const id = [...(pkg.media ?? []).filter(m => m.type !== 'image').map(m => m.url), pkg.description ?? ''].map(s => s.match(YOUTUBE)?.[1]).find(Boolean);
  return id ? `https://www.youtube.com/watch?v=${id}` : null;
};

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const safe = (s: string) => s.replace(/([\\*_~`|<>[\]])/g, '\\$1');
const cut = (s: string, max: number) => (s.length <= max ? s : `${s.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[,;:.\s]+$/, '')}…`);

/** HTML or markdown as separate lines, with only **bold** and bullets left. */
const plainLines = (body: string) => body
    .replace(/<\/?(strong|b)>/gi, '**').replace(/<li\b[^>]*>/gi, '\n• ').replace(/<br\s*\/?>|<\/(p|div|li|ul|ol|h[1-6])>|<hr\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(Number(n), 0x10ffff))).replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, n) => ENTITIES[n])
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').split('\n').map(l => l.replace(/\s+/g, ' ').trim());

/** Shorter, ending where a part of the sentence ends when that is possible. */
function clip(s: string, max: number): string {
  if (s.length <= max) return s;
  const at = Math.max(...[/;/g, /\.(?= )/g, /, (?=(?:then|and|but|so|or|which|with|while) )/g].flatMap(re => [...s.slice(0, max).matchAll(re)].map(m => m.index)));
  return at >= max * 0.35 ? s.slice(0, at).trim() : cut(s, max);
}

/** The main things of a product's description, short enough to be read in Discord. Only uses what the description says. */
export function shortText(raw: string): string {
  const { intro, features } = summary(raw, true, 5);
  return [intro, features.map(f => `- ${f}`).join('\n')].filter(Boolean).join('\n\n');
}

/** Only the first sentences, for a post with one script. */
export const introText = (raw: string) => summary(raw, true, 0).intro;

/** One sentence, for a post with more than one script. */
export function miniText(raw: string): string {
  const { intro } = summary(raw, true, 0);
  return intro.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? intro;
}

/** A few words for the banner: the names of its first features. */
export function bannerLine(raw: string, max: number): string {
  let out = '';
  for (const f of summary(raw, true, 5).features) {
    const name = f.match(/^\*\*(.+?):\*\*/)?.[1].replace(/\\/g, '');
    const next = name && (out ? `${out}, ${name}` : name);
    if (next && next.length <= max) out = next;
  }
  return out;
}

/** The first sentences and three features of the product's own description. Nothing is made up when it has none. */
export function summary(raw: string, post = false, most = 3): { intro: string; features: string[]; needs: string[] } {
  const { boxes, text: body } = readBoxes(raw ?? '');
  const lines = plainLines(body);
  let intro = '', skip = false;
  const features: string[] = [];
  for (const line of lines) {
    const bullet = /^[•*-]\s+/.test(line);
    const plain = line.replace(/^[•*-]\s+/, '').replace(/\*\*|__|`|^#+\s*/g, '').trim();
    if (!plain || /https?:|youtu/i.test(plain) || /^preview\b/i.test(plain)) continue;
    if (!bullet) {
      if (plain.length < 50) { skip = /compat|depend|require|framework|optional|install/i.test(plain); continue; }
      // "A complete drug system for serious servers." says little, so a post starts with the sentence after it
      const start = post ? plain.replace(/^(?:an?|the|our)\s+(?:complete|advanced|full|fully|realistic|custom|premium|unique|immersive)\b[^.!?]*[.!?]\s+(?=\S.{40})/i, '') : plain;
      if (!intro && !skip) intro = cut((start.match(/^.*?[.!?](?:\s+.*?[.!?])?(?=\s|$)/)?.[0] ?? start), 280);
      continue;
    }
    // A post is for getting people interested: logs, checks and settings can wait for the store page
    if (post && /^[^:]*\b(admin|logs?|server-side|custom ui|config\w*|webhooks?|optimi[sz]\w*|commands?|locales?|translat\w*|discord role)\b/i.test(plain)) continue;
    if (!skip && features.length < most) {
      const [, title, rest] = plain.match(/^([^:]{2,40}):\s+(.+)$/) ?? [];
      const fit = post ? clip : cut;
      features.push(title ? `**${safe(title)}:** ${safe(fit(rest, 110))}` : safe(fit(plain, 130)));
    }
  }
  return { intro: safe(intro), features, needs: (boxes.find(b => b.title === 'Dependencies')?.items ?? []).slice(0, 8).map(n => safe(cut(n.replace(/https?:\/\/\S+/g, '').trim(), 60))) };
}

/** What someone sees after picking a script. Only they can see it. */
export async function shopCard(id: number, next = false) {
  const config = await shopConfig();
  const { edits, emojis = {} } = config;
  let post = 'scripts' as PostKey;
  // Everything in the same message as this one
  const list = async (fresh: boolean) => {
    const { items } = await shopItems(edits, fresh);
    const own = items.find(i => i.id === id);
    if (own) post = placeNow(config, own);
    return sections(items.filter(i => placeNow(config, i) === post), post).flatMap(s => s.items);
  };
  let shown = await list(false);
  if (!shown.some(i => i.id === id)) shown = await list(true); // just added
  const at = shown.findIndex(i => i.id === id);
  const item = at < 0 ? undefined : shown[next ? (at + 1) % shown.length : at];
  if (!item) {
    return { flags: V2 | PRIVATE, components: [text(`That isn't in the store anymore. See everything at ${SITE_URL}/scripts`)] };
  }
  const { intro, features, needs } = summary(item.pkg.description);
  const video = videoOf(item.pkg);
  const price = money(item.amount, item.currency);
  const image = item.pkg.image;
  return {
    flags: V2 | PRIVATE,
    allowed_mentions: { parse: [] },
    components: [{
      type: 17,
      accent_color: BLUE,
      components: [
        ...(image && /^https:\/\//.test(image) ? [{ type: 12, items: [{ media: { url: image }, description: item.fullName }] }] : []),
        text(`## ${safe(item.fullName)}\n### ${item.amount < item.before ? `~~${money(item.before, item.currency)}~~ ` : ''}${price}`),
        ...(intro || features.length ? [text([intro, features.map(f => `- ${f}`).join('\n')].filter(Boolean).join('\n\n'))] : []),
        ...(needs.length ? [text(`-# Needs ${needs.join(', ')}`)] : []),
        row(
          linkButton(item.amount <= 0 ? 'Get it free' : `Buy for ${price}`, `${SITE_URL}/product/${item.id}`, emojis.shop_buy),
          ...(video ? [linkButton('Watch the video', video, emojis.shop_watch)] : []),
          { type: 2, style: 2, label: post === 'mlos' ? 'Next MLO' : 'Next script', custom_id: `shop_next:${item.id}`, ...(emojis.shop_next && { emoji: emojis.shop_next }) },
        ),
      ],
    }],
  };
}
