import 'server-only';
import { createPublicKey, verify as edVerify } from 'crypto';
import { cachedJson, readJson, writeJson } from '@/lib/store';
import { Review, readReviewsForUpdate, writeReviews } from '@/lib/reviews';
import { OWNER_DISCORD_ID } from '@/lib/admin-auth';
import { BotEmbed, cleanEmbed } from '@/lib/bot-embed';
import { CHECK_IMAGE } from '@/lib/review-check';
import { POSTS } from '@/lib/shop-list';

const API = 'https://discord.com/api/v10';
const CONFIG_PATH = 'config/discord-bot.json';
const SITE = 'https://flakedev.com';
const LOGO_URL = `${SITE}/flake-icon-192.png`;
const USUAL_GUILDS = [process.env.DISCORD_GUILD_ID, '1056710846938361976'];

export interface BotConfig {
  guildId?: string;
  channelId: string;          // where the "Leave a Review" embed lives
  resultsChannelId: string;   // where submitted reviews are posted. Empty = website only
  promptMessageId: string;
  sinceId: string;            // only messages newer than this are ever cleaned up
  lock: boolean;
  guideIds?: string[];        // temporary "here's how to review" messages
  embed?: BotEmbed;
  checkEmoji?: string;        // name:id of the bot's own check emoji
  restore?: Overwrite[];      // channel permissions from before locking, put back when unlocking
}

export interface Overwrite { id: string; type: number; allow: string; deny: string }

export class DiscordError extends Error {
  constructor(public status: number, public code: number, message: string) { super(message); }
}

// Nearly everything starts with these two, and Discord allows them only about once a second. So the cards of the admin panel
// that load together share one answer, and when Discord still says no, the last answer is used for a few minutes
const SHARED = new Set(['/users/@me', '/users/@me/guilds']);
const shared = new Map<string, { at: number; value?: unknown; asking?: Promise<unknown> }>();
const FRESH = 3_000, USABLE = 300_000;

export async function discord<T = Record<string, unknown>>(method: string, path: string, body?: unknown): Promise<T> {
  if (method !== 'GET' || !SHARED.has(path)) return ask<T>(method, path, body, method === 'GET' ? 5 : 2);
  const known = shared.get(path) ?? { at: 0 };
  shared.set(path, known);
  if (Date.now() - known.at < FRESH) return known.value as T;
  known.asking ??= ask<T>(method, path, undefined, 5)
    .then(value => { known.at = Date.now(); known.value = value; return value; })
    .catch(err => { if (err instanceof DiscordError && err.status === 429 && Date.now() - known.at < USABLE) return known.value; throw err; })
    .finally(() => { known.asking = undefined; });
  return known.asking as Promise<T>;
}

async function ask<T>(method: string, path: string, body: unknown, tries: number): Promise<T> {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) throw new DiscordError(0, 0, 'DISCORD_BOT_TOKEN is not set in Vercel.');
  const files = body instanceof FormData;
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bot ${token}`, ...(!files && { 'Content-Type': 'application/json' }) },
    body: files ? body : body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(files ? 30_000 : 10_000),
  }).catch(() => { throw new DiscordError(0, 0, 'Discord took too long to answer. Try again.'); });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) throw new DiscordError(401, 0, 'Discord did not accept DISCORD_BOT_TOKEN. Copy it again from the Developer Portal (Bot, Reset Token), update it in Vercel and redeploy.');
  // Asked too often: Discord says how long to wait. The same request is safe to send again, because this one was refused
  if (res.status === 429 && tries > 0 && Number(data.retry_after) <= 4) {
    // Not all at the same moment again
    await new Promise(done => setTimeout(done, Number(data.retry_after) * 1000 + 150 + Math.random() * 600));
    return ask<T>(method, path, body, tries - 1);
  }
  if (!res.ok) throw new DiscordError(res.status, data.code ?? 0, data.message ?? `Discord returned HTTP ${res.status}`);
  return data as T;
}

const quiet = <T,>(p: Promise<T>) => p.catch(() => null);

/** Cached, so the regular channel check doesn't use up Blob's free allowance. */
export const botConfig = () => cachedJson<BotConfig>(CONFIG_PATH);
export const readBotConfig = () => readJson<BotConfig>(CONFIG_PATH);
export const writeBotConfig = (c: BotConfig) => writeJson(CONFIG_PATH, c);

// ── Which server ──────────────────────────────────────────────────────────────

export interface Guild { id: string; name: string }

/** Asks Discord which servers the bot is really in, instead of trusting a saved ID. */
export async function findGuild(wanted?: string | null): Promise<{ guild: Guild | null; guilds: Guild[] }> {
  const [guilds, config] = await Promise.all([discord<Guild[]>('GET', '/users/@me/guilds'), botConfig().catch(() => null)]);
  const guild = [wanted, config?.guildId, ...USUAL_GUILDS].flatMap(id => guilds.find(g => g.id === id) ?? [])[0] ?? guilds[0] ?? null;
  return { guild, guilds: guilds.map(({ id, name }) => ({ id, name })) };
}

/** Adds the bot with: view, send, embed, attach files, read history, add reactions, manage messages, manage roles, manage channels, mention everyone */
export const inviteLink = (appId: string) =>
  `https://discord.com/oauth2/authorize?client_id=${appId}&scope=bot+applications.commands&permissions=268692560`;

// ── Request signature ─────────────────────────────────────────────────────────

let cachedKey: string | null = null;
async function publicKey(): Promise<string> {
  if (process.env.DISCORD_PUBLIC_KEY) return process.env.DISCORD_PUBLIC_KEY;
  cachedKey ??= (await discord<{ verify_key: string }>('GET', '/applications/@me')).verify_key;
  return cachedKey;
}

export async function signatureIsValid(signature: string | null, timestamp: string | null, body: string): Promise<boolean> {
  if (!signature || !timestamp) return false;
  try {
    const raw = Buffer.from(await publicKey(), 'hex');
    const key = createPublicKey({
      key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), raw]),
      format: 'der',
      type: 'spki',
    });
    return edVerify(null, Buffer.from(timestamp + body), key, Buffer.from(signature, 'hex'));
  } catch {
    return false;
  }
}

// ── Messages ──────────────────────────────────────────────────────────────────

const reviewButton = {
  type: 1,
  components: [{ type: 2, style: 1, custom_id: 'leave_review', label: 'Leave a Review', emoji: { name: '⭐' } }],
};

function promptMessage(input?: BotEmbed) {
  const e = cleanEmbed(input);
  return {
    embeds: [{
      color: parseInt(e.color.slice(1), 16),
      title: e.title || undefined,
      description: e.description || undefined,
      ...(e.logo && { thumbnail: { url: LOGO_URL } }),
      ...(e.image && { image: { url: e.image } }),
      ...(e.footer && { footer: { text: e.footer } }),
    }],
    components: [{ type: 1, components: [{ ...reviewButton.components[0], label: e.button }] }],
  };
}

export const reviewModal = {
  type: 9,
  data: {
    custom_id: 'review_modal',
    title: 'Leave a Review',
    components: [
      {
        type: 18,
        label: 'Your rating',
        component: {
          type: 3,
          custom_id: 'rating',
          placeholder: 'Choose 1 to 5 stars',
          options: [5, 4, 3, 2, 1].map(n => ({ label: `${'⭐'.repeat(n)} ${n} star${n > 1 ? 's' : ''}`, value: String(n) })),
        },
      },
      {
        type: 18,
        label: 'Your review',
        component: { type: 4, custom_id: 'review', style: 2, min_length: 3, max_length: 1000, required: true, placeholder: 'Tell us what you think...' },
      },
    ],
  },
};

export interface DiscordUser { id: string; username: string; avatar?: string | null; bot?: boolean }

const avatarUrl = (u: DiscordUser) =>
  u.avatar
    ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=128`
    : `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(u.id) >> 22n) % 6n)}.png`;

// ── Reviews ───────────────────────────────────────────────────────────────────

/** 2026-12-24 02:36:41, New York time */
const stamp = (d: Date) => d.toLocaleString('sv-SE', { timeZone: 'America/New_York' });

/** What a new review looks like in Discord. */
function reviewMessage(user: DiscordUser, rating: number, content: string, number: number) {
  const now = new Date();
  return {
    allowed_mentions: { parse: [] },
    embeds: [{
      color: 0x3bb8ff,
      title: 'New review created!',
      url: SITE, // a link makes the title blue
      description: '⭐'.repeat(rating),
      thumbnail: { url: avatarUrl(user) },
      fields: [
        { name: 'Review:', value: content.slice(0, 1024) },
        { name: 'Review Nº:', value: String(number), inline: true },
        { name: 'Reviewed by:', value: `<@${user.id}>`, inline: true },
        { name: 'Reviewed at:', value: stamp(now), inline: true },
      ],
      footer: { text: 'Flake Development — All Rights Reserved', icon_url: LOGO_URL },
      timestamp: now.toISOString(),
    }],
  };
}

/** The bot's own green check. Uploaded the first time it is needed. */
async function checkEmoji(): Promise<string> {
  const app = await discord<{ id: string }>('GET', '/applications/@me');
  const { items } = await discord<{ items: { id: string; name: string }[] }>('GET', `/applications/${app.id}/emojis`);
  const e = items.find(x => x.name === 'review_check')
    ?? await discord<{ id: string; name: string }>('POST', `/applications/${app.id}/emojis`, { name: 'review_check', image: CHECK_IMAGE });
  return `${e.name}:${e.id}`;
}

/** Reacts to a review, with the normal check mark if the bot's own emoji doesn't work. Returns the emoji to remember. */
async function react(channelId: string, messageId: string, known?: string): Promise<string | undefined> {
  const put = (emoji: string) => discord('PUT', `/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(emoji)}/@me`);
  const own = known ?? (await quiet(checkEmoji())) ?? undefined;
  try {
    if (own) { await put(own); return own; }
  } catch (err) {
    console.error('[Discord] Could not react with the check emoji:', err);
  }
  await put('✅').catch(err => console.error('[Discord] Could not react. The bot needs Add Reactions in that channel:', err));
  return undefined;
}

export async function submitReview(user: DiscordUser, rating: number, content: string): Promise<string> {
  const config = await botConfig().catch(() => null);
  const reviews = await readReviewsForUpdate();
  const last = reviews.filter(r => r.discord_id === user.id).map(r => new Date(r.created_at).getTime());
  if (last.length && Date.now() - Math.max(...last) < 60_000) {
    return '⏳ You just left a review. Please wait a minute before leaving another one.';
  }

  // Counts on from the highest number, so deleting a review never gives two reviews the same one
  const number = Math.max(reviews.length, ...reviews.map(r => r.number ?? 0)) + 1;

  // Post to Discord first, so the review can use the message ID as its own ID
  let messageId: string | null = null;
  if (config?.resultsChannelId) {
    const msg = await discord<{ id: string }>('POST', `/channels/${config.resultsChannelId}/messages`, reviewMessage(user, rating, content, number))
      .catch(err => { console.error('[Discord] Could not post review:', err); return null; });
    messageId = msg?.id ?? null;
  }

  const review: Review = {
    id: messageId ?? Date.now().toString(36),
    number,
    discord_id: user.id,
    username: user.username,
    avatar_url: avatarUrl(user),
    rating,
    content,
    verified_purchase: false,
    created_at: new Date().toISOString(),
  };
  try {
    await writeReviews([...reviews, review]);
  } catch (err) {
    if (config && messageId) await quiet(discord('DELETE', `/channels/${config.resultsChannelId}/messages/${messageId}`));
    throw err;
  }

  if (config && messageId) {
    const emoji = await react(config.resultsChannelId, messageId, config.checkEmoji);
    if (emoji !== config.checkEmoji) {
      config.checkEmoji = emoji;
      await quiet(writeBotConfig(config));
    }
  }

  // Keep the "Leave a Review" embed at the bottom of the channel
  if (config && messageId && config.resultsChannelId === config.channelId) {
    const prompt = await quiet(discord<{ id: string }>('POST', `/channels/${config.channelId}/messages`, promptMessage(config.embed)));
    if (prompt) {
      await quiet(discord('DELETE', `/channels/${config.channelId}/messages/${config.promptMessageId}`));
      await writeBotConfig({ ...config, promptMessageId: prompt.id });
    }
  }
  return `✅ Thanks for your review! ${'⭐'.repeat(rating)}\nIt's now live on https://flakedev.com`;
}

export async function removeReviewMessage(id: string): Promise<void> {
  if (!/^\d{17,20}$/.test(id)) return;
  const config = await botConfig().catch(() => null);
  if (config?.resultsChannelId) await quiet(discord('DELETE', `/channels/${config.resultsChannelId}/messages/${id}`));
}

// ── Setup (from the admin panel or /setup) ────────────────────────────────────

const COMMANDS = [
  { name: 'review', description: 'Leave a review for Flake Development' },
  {
    name: 'lookup', description: '[Owner] See what a customer bought and spent', default_member_permissions: '8',
    options: [{ type: 3, name: 'customer', description: 'FiveM username or email', required: true, max_length: 100 }],
  },
  {
    name: 'scripts', description: '[Admin] Send the message with every script, MLO or free script', default_member_permissions: '8',
    options: [{ type: 3, name: 'list', description: 'What to send (default: scripts)', required: false, choices: POSTS.map(p => ({ name: p.title, value: p.key })) }, { type: 7, name: 'channel', description: 'Where to send it (default: this channel)', required: false, channel_types: [0, 5] }],
  },
  {
    name: 'launch', description: '[Admin] Announce a script or MLO. You see it first, then press Post', default_member_permissions: '8',
    options: [
      { type: 3, name: 'script', description: 'Start typing its name', required: true, autocomplete: true },
      { type: 7, name: 'channel', description: 'Where to post it (default: this channel)', required: false, channel_types: [0, 5] },
      { type: 3, name: 'script2', description: 'Dropping two? Pick the second one, it goes in the same post', required: false, autocomplete: true },
      { type: 3, name: 'script3', description: 'And a third one', required: false, autocomplete: true },
      { type: 3, name: 'video', description: 'YouTube link, if it is not found by itself', required: false, max_length: 200 },
      { type: 7, name: 'script_channel', description: 'The channel you made for this script or MLO', required: false, channel_types: [0, 5, 15] },
      { type: 5, name: 'ping', description: 'Notify everyone (default: yes)', required: false },
    ],
  },
  {
    name: 'lock', description: '[Admin] Hide a category from members and move it to the bottom', default_member_permissions: '8',
    options: [{ type: 7, name: 'category', description: 'Members still see it, but nobody can type in it', required: true, channel_types: [4] }],
  },
  {
    name: 'unlock', description: '[Admin] Show a locked category again and put it back', default_member_permissions: '8',
    options: [{ type: 7, name: 'category', description: 'A category that was locked with /lock', required: true, channel_types: [4] }],
  },
  {
    name: 'setup', description: '[Admin] Post the Leave a Review embed', default_member_permissions: '8',
    options: [
      { type: 7, name: 'review_channel', description: 'Channel for the Leave a Review embed', required: true, channel_types: [0] },
      { type: 7, name: 'results_channel', description: 'Channel where reviews are posted (default: same channel)', required: false, channel_types: [0] },
    ],
  },
  {
    name: 'deletereview', description: '[Admin] Delete a review by ID', default_member_permissions: '8',
    options: [{ type: 3, name: 'id', description: 'Review ID (the message ID)', required: true }],
  },
  {
    name: 'updatevideo', description: '[Admin] Set the showcase video on the website', default_member_permissions: '8',
    options: [{ type: 3, name: 'url', description: 'YouTube URL or video ID', required: true }],
  },
];

/** Points Discord at this website, so no separate bot has to run. */
export async function connectBot(origin: string, guildId: string): Promise<void> {
  const app = await discord<{ id: string }>('GET', '/applications/@me');
  await discord('PATCH', '/applications/@me', { interactions_endpoint_url: `${origin}/api/discord/interactions` });
  await discord('PUT', `/applications/${app.id}/guilds/${guildId}/commands`, COMMANDS);
}

/** After an update to the website, new commands are added the next time the admin panel is opened. */
export async function addNewCommands(appId: string, guildId: string): Promise<void> {
  const path = `/applications/${appId}/guilds/${guildId}/commands`;
  const have = await discord<{ name: string; options?: unknown[] }[]>('GET', path);
  if (COMMANDS.some(c => !have.some(h => h.name === c.name && (h.options?.length ?? 0) === (c.options?.length ?? 0)))) await discord('PUT', path, COMMANDS);
}

const REACT = 1n << 6n, VIEW = 1n << 10n, SEND = 1n << 11n, EMBED = 1n << 14n;
const PUBLIC_THREADS = 1n << 35n, PRIVATE_THREADS = 1n << 36n, SEND_IN_THREADS = 1n << 38n;
const TYPING = SEND | PUBLIC_THREADS | PRIVATE_THREADS | SEND_IN_THREADS;

const putOverwrite = (channelId: string, o: Overwrite, allow: bigint, deny: bigint) =>
  discord('PUT', `/channels/${channelId}/permissions/${o.id}`, { type: o.type, allow: String(allow), deny: String(deny) });

/** What locking needs to know about the server. Read once when many channels are locked. `hide`: only server admins still see the channels, and nobody can join voice. */
export interface LockContext { guildId: string; meId: string; roles: { id: string; managed?: boolean; tags?: { bot_id?: string } }[]; hide?: boolean }
const CONNECT = 1n << 20n;
/** What a lock takes away. 'voice' is how categories were locked before they were hidden too. */
export type LockKind = 'typing' | 'voice' | 'hide';
const STOP: Record<LockKind, bigint> = { typing: TYPING, voice: TYPING | CONNECT, hide: TYPING | CONNECT | VIEW };

/** Runs a job for every item, a few at a time. */
export async function pooled<T>(list: T[], size: number, work: (item: T) => Promise<void>): Promise<void> {
  const waiting = [...list];
  await Promise.all(Array.from({ length: size }, async () => { for (let x = waiting.shift(); x !== undefined; x = waiting.shift()) await work(x); }));
}

const lockContext = async (guildId: string): Promise<LockContext> => {
  const [me, roles] = await Promise.all([discord<{ id: string }>('GET', '/users/@me'), discord<LockContext['roles']>('GET', `/guilds/${guildId}/roles`)]);
  return { guildId, meId: me.id, roles };
};
const readOverwrites = async (channelId: string) => (await discord<{ permission_overwrites?: Overwrite[] }>('GET', `/channels/${channelId}`)).permission_overwrites ?? [];

/**
 * Locks the channel so nobody but server admins can type in it, including roles that had been
 * given permission. Returns what was changed, so unlocking can put it back exactly.
 */
export async function lockChannel(channelId: string, { guildId, meId, roles, hide }: LockContext, now?: Overwrite[]): Promise<Overwrite[]> {
  const stop = STOP[hide ? 'hide' : 'typing'];
  const all = now ?? await readOverwrites(channelId);
  const blank = (id: string, type: number): Overwrite => ({ id, type, allow: '0', deny: '0' });
  /** Only asks Discord when something is different. */
  const put = async (o: Overwrite, allow: bigint, deny: bigint) => { if (BigInt(o.allow) !== allow || BigInt(o.deny) !== deny) await putOverwrite(channelId, o, allow, deny); };

  // The bot keeps its own permission to post before everyone else loses theirs
  const mine = all.find(o => o.id === meId) ?? blank(meId, 1);
  await put(mine, BigInt(mine.allow) | VIEW | SEND | EMBED, BigInt(mine.deny) & ~(VIEW | SEND | EMBED | REACT));

  const everyone = all.find(o => o.id === guildId) ?? blank(guildId, 0);
  const changed = [everyone];
  await put(everyone, BigInt(everyone.allow) & ~stop, BigInt(everyone.deny) | stop);
  const botRoles = new Set(roles.filter(x => x.tags?.bot_id).map(x => x.id));
  for (const o of all) {
    if (o.id === meId || o.id === guildId || botRoles.has(o.id) || (BigInt(o.allow) & stop) === 0n) continue;
    await put(o, BigInt(o.allow) & ~stop, BigInt(o.deny));
    changed.push(o);
  }
  return changed;
}

export async function unlockChannel(channelId: string, guildId: string, restore: Overwrite[] = [], now?: Overwrite[], kind: LockKind = 'typing'): Promise<void> {
  const stop = STOP[kind];
  const all = now ?? await readOverwrites(channelId);
  const everyone: Overwrite = { id: guildId, type: 0, allow: '0', deny: '0' };
  const before = restore.some(o => o.id === guildId) ? restore : [...restore, everyone];
  for (const old of before) {
    const have = all.find(o => o.id === old.id) ?? { ...old, allow: '0', deny: '0' };
    const allow = (BigInt(have.allow) & ~stop) | (BigInt(old.allow) & stop);
    const deny = (BigInt(have.deny) & ~stop) | (BigInt(old.deny) & stop);
    if (allow !== BigInt(have.allow) || deny !== BigInt(have.deny)) await putOverwrite(channelId, old, allow, deny);
  }
}

/** Posts the embed and saves the setup. Returns a warning if the channel could not be locked. */
export async function setupReviews(channelId: string, resultsChannelId: string, lock: boolean, embedInput?: unknown): Promise<string | null> {
  const old = await readBotConfig();
  const same = old?.channelId === channelId;
  const embed = embedInput === undefined ? old?.embed : cleanEmbed(embedInput);
  const { guild_id: guildId } = await discord<{ guild_id: string }>('GET', `/channels/${channelId}`);
  const prompt = await discord<{ id: string }>('POST', `/channels/${channelId}/messages`, promptMessage(embed));
  if (old) await quiet(discord('DELETE', `/channels/${old.channelId}/messages/${old.promptMessageId}`));
  // Moving to another channel: leave the old one the way it was
  if (old?.lock && !same) await quiet(unlockChannel(old.channelId, old.guildId ?? guildId, old.restore));

  let warning: string | null = null;
  let locked = false;
  let restore = same ? old?.restore : undefined;
  try {
    if (lock) {
      const changed = await lockChannel(channelId, await lockContext(guildId));
      // When it was already locked, the first saved permissions are the real originals
      restore = [...(restore ?? []), ...changed.filter(c => !restore?.some(x => x.id === c.id))];
      locked = true;
    } else if (same && old?.lock) {
      await unlockChannel(channelId, guildId, old.restore);
      restore = undefined;
    }
  } catch (err) {
    if (!(err instanceof DiscordError)) throw err;
    locked = !lock && !!old?.lock;
    warning = `The embed is posted, but I couldn't fully change who can type in the channel (${err.message}). Give the bot the "Manage Roles" permission, move its role above your other roles, and save again.`;
  }
  await writeBotConfig({
    guildId,
    channelId,
    resultsChannelId,
    promptMessageId: prompt.id,
    // Messages from before the first setup are old customer reviews: never touch them
    sinceId: same ? old.sinceId : prompt.id,
    lock: locked,
    guideIds: same ? old.guideIds : [],
    embed,
    checkEmoji: old?.checkEmoji,
    restore,
  });
  return warning;
}

/** Changes the text of the embed that is already in the channel. */
export async function updateEmbed(input: unknown): Promise<void> {
  const config = await readBotConfig();
  if (!config) throw new DiscordError(0, 0, 'Turn the bot on first.');
  const embed = cleanEmbed(input);
  let promptMessageId = config.promptMessageId;
  try {
    await discord('PATCH', `/channels/${config.channelId}/messages/${promptMessageId}`, promptMessage(embed));
  } catch (err) {
    if (!(err instanceof DiscordError) || err.status !== 404) throw err;
    // Someone deleted it: post it again
    promptMessageId = (await discord<{ id: string }>('POST', `/channels/${config.channelId}/messages`, promptMessage(embed))).id;
  }
  await writeBotConfig({ ...config, embed, promptMessageId });
}

// ── Keeping the channel clean ─────────────────────────────────────────────────

interface Message { id: string; type: number; pinned: boolean; author: DiscordUser }

/** Tells someone how to leave a review: by DM, or in the channel when their DMs are closed (returns that message's ID). */
export async function sendGuide(channelId: string, user: { id: string; username: string }): Promise<string | null> {
  const guide =
    `your message in <#${channelId}> was removed because that channel is only for reviews left with the form. Here's how:\n` +
    '1. Press **Leave a Review** below\n2. Pick your stars and write your review\n3. Press **Submit** and it goes live on the website';
  try {
    const dm = await discord<{ id: string }>('POST', '/users/@me/channels', { recipient_id: user.id });
    await discord('POST', `/channels/${dm.id}/messages`, { content: `Hey ${user.username}, ${guide}`, components: [reviewButton] });
    return null;
  } catch {
    const msg = await quiet(discord<{ id: string }>('POST', `/channels/${channelId}/messages`, {
      content: `Hey <@${user.id}>, ${guide}`,
      allowed_mentions: { users: [user.id] },
      components: [reviewButton],
    }));
    return msg?.id ?? null;
  }
}

/** Deletes messages members typed in the reviews channel and shows them how to review properly. */
export async function sweepChannel(): Promise<{ deleted: number }> {
  const config = await botConfig();
  if (!config) return { deleted: 0 };
  const messages = await discord<Message[]>('GET', `/channels/${config.channelId}/messages?limit=100`);
  const typed = messages.filter(m =>
    BigInt(m.id) > BigInt(config.sinceId) &&
    (m.type === 0 || m.type === 19) && !m.pinned && !m.author.bot && m.author.id !== OWNER_DISCORD_ID,
  );

  const oldGuides = config.guideIds ?? [];
  for (const id of oldGuides) await quiet(discord('DELETE', `/channels/${config.channelId}/messages/${id}`));

  let deleted = 0;
  const people = new Map<string, DiscordUser>();
  for (const m of typed.slice(0, 25)) {
    try {
      await discord('DELETE', `/channels/${config.channelId}/messages/${m.id}`);
      deleted++;
      people.set(m.author.id, m.author);
    } catch (err) {
      console.error('[Discord] Could not delete message:', err);
    }
  }

  const guideIds: string[] = [];
  for (const user of people.values()) {
    const id = await sendGuide(config.channelId, user);
    if (id) guideIds.push(id);
  }
  if (oldGuides.length || guideIds.length) {
    const latest = (await readBotConfig()) ?? config;
    await writeBotConfig({ ...latest, guideIds });
  }
  return { deleted };
}
