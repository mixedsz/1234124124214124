import 'server-only';
import { createPublicKey, verify as edVerify } from 'crypto';
import { cachedJson, readJson, writeJson } from '@/lib/store';
import { Review, readReviewsForUpdate, writeReviews } from '@/lib/reviews';
import { OWNER_DISCORD_ID } from '@/lib/admin-auth';

const API = 'https://discord.com/api/v10';
const CONFIG_PATH = 'config/discord-bot.json';
const LOGO_URL = 'https://flakedev.com/flake-icon-192.png';
const BLUE = 0x3b82f6;
const USUAL_GUILDS = [process.env.DISCORD_GUILD_ID, '1056710846938361976'];

export interface BotConfig {
  guildId?: string;
  channelId: string;          // where the "Leave a Review" embed lives
  resultsChannelId: string;   // where submitted reviews are posted
  promptMessageId: string;
  sinceId: string;            // only messages newer than this are ever cleaned up
  lock: boolean;
  guideIds?: string[];        // temporary "here's how to review" messages
}

export class DiscordError extends Error {
  constructor(public status: number, public code: number, message: string) { super(message); }
}

export async function discord<T = Record<string, unknown>>(method: string, path: string, body?: unknown): Promise<T> {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) throw new DiscordError(0, 0, 'DISCORD_BOT_TOKEN is not set in Vercel.');
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Bot ${token}`, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  }).catch(() => { throw new DiscordError(0, 0, 'Discord took too long to answer. Try again.'); });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) throw new DiscordError(401, 0, 'Discord did not accept DISCORD_BOT_TOKEN. Copy it again from the Developer Portal (Bot, Reset Token), update it in Vercel and redeploy.');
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

/** Adds the bot with: view, send, embed, read history, manage messages, manage roles */
export const inviteLink = (appId: string) =>
  `https://discord.com/oauth2/authorize?client_id=${appId}&scope=bot+applications.commands&permissions=268528640`;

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

const promptMessage = {
  embeds: [{
    color: BLUE,
    title: '⭐ Leave a Review!',
    description:
      "We hugely appreciate any reviews, good or bad! If you're having a problem, please open a ticket first and let us try to solve it for you. 💙\n\n" +
      '**How it works**\n1. Press **Leave a Review** below\n2. Pick 1 to 5 stars and write your review\n3. Press **Submit** and it goes live on [flakedev.com](https://flakedev.com)',
    thumbnail: { url: LOGO_URL },
  }],
  components: [reviewButton],
};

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
        label: 'Which script or service?',
        component: { type: 4, custom_id: 'product', style: 1, max_length: 100, required: false, placeholder: 'e.g. Flake Shops' },
      },
      {
        type: 18,
        label: 'Your review',
        component: { type: 4, custom_id: 'review', style: 2, min_length: 3, max_length: 1000, required: true, placeholder: 'Tell us what you think...' },
      },
    ],
  },
};

const STAR_COLORS: Record<number, number> = { 5: 0xffd700, 4: 0x22c55e, 3: 0xeab308, 2: 0xf97316, 1: 0xef4444 };

export interface DiscordUser { id: string; username: string; avatar?: string | null; bot?: boolean }

const avatarUrl = (u: DiscordUser) =>
  u.avatar
    ? `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=128`
    : `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(u.id) >> 22n) % 6n)}.png`;

// ── Reviews ───────────────────────────────────────────────────────────────────

export async function submitReview(user: DiscordUser, rating: number, product: string, content: string): Promise<string> {
  const config = await botConfig().catch(() => null);
  const reviews = await readReviewsForUpdate();
  const last = reviews.filter(r => r.discord_id === user.id).map(r => new Date(r.created_at).getTime());
  if (last.length && Date.now() - Math.max(...last) < 60_000) {
    return '⏳ You just left a review. Please wait a minute before leaving another one.';
  }

  // Post to Discord first, so the review can use the message ID as its own ID
  let messageId: string | null = null;
  if (config) {
    const msg = await discord<{ id: string }>('POST', `/channels/${config.resultsChannelId}/messages`, {
      allowed_mentions: { parse: [] },
      embeds: [{
        color: STAR_COLORS[rating],
        author: { name: user.username, icon_url: avatarUrl(user) },
        title: '⭐'.repeat(rating),
        description: content,
        fields: product ? [{ name: 'Product', value: product, inline: true }] : [],
        timestamp: new Date().toISOString(),
      }],
    }).catch(err => { console.error('[Discord] Could not post review:', err); return null; });
    messageId = msg?.id ?? null;
  }

  const review: Review = {
    id: messageId ?? Date.now().toString(36),
    discord_id: user.id,
    username: user.username,
    avatar_url: avatarUrl(user),
    rating,
    content,
    product_name: product || undefined,
    verified_purchase: false,
    created_at: new Date().toISOString(),
  };
  try {
    await writeReviews([...reviews, review]);
  } catch (err) {
    if (config && messageId) await quiet(discord('DELETE', `/channels/${config.resultsChannelId}/messages/${messageId}`));
    throw err;
  }

  // Keep the "Leave a Review" embed at the bottom of the channel
  if (config && messageId && config.resultsChannelId === config.channelId) {
    const prompt = await quiet(discord<{ id: string }>('POST', `/channels/${config.channelId}/messages`, promptMessage));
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
  if (config) await quiet(discord('DELETE', `/channels/${config.resultsChannelId}/messages/${id}`));
}

// ── Setup (from the admin panel or /setup) ────────────────────────────────────

const COMMANDS = [
  { name: 'review', description: 'Leave a review for Flake Development' },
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

const VIEW = 1n << 10n, SEND = 1n << 11n, EMBED = 1n << 14n;
const PUBLIC_THREADS = 1n << 35n, PRIVATE_THREADS = 1n << 36n, SEND_IN_THREADS = 1n << 38n;
const TYPING = SEND | PUBLIC_THREADS | PRIVATE_THREADS | SEND_IN_THREADS;

async function setLock(channelId: string, guildId: string, lock: boolean): Promise<void> {
  type Overwrite = { id: string; type: number; allow: string; deny: string };
  const [me, channel] = await Promise.all([
    discord<{ id: string }>('GET', '/users/@me'),
    discord<{ permission_overwrites?: Overwrite[] }>('GET', `/channels/${channelId}`),
  ]);
  const current = (id: string) => channel.permission_overwrites?.find(o => o.id === id);
  if (lock) {
    // The bot keeps its own permission to post before everyone else loses theirs
    const mine = current(me.id);
    await discord('PUT', `/channels/${channelId}/permissions/${me.id}`, {
      type: 1,
      allow: String(BigInt(mine?.allow ?? 0) | VIEW | SEND | EMBED),
      deny: String(BigInt(mine?.deny ?? 0) & ~(VIEW | SEND | EMBED)),
    });
  }
  const everyone = current(guildId);
  const allow = BigInt(everyone?.allow ?? 0), deny = BigInt(everyone?.deny ?? 0);
  await discord('PUT', `/channels/${channelId}/permissions/${guildId}`, {
    type: 0,
    allow: String(lock ? allow & ~TYPING : allow),
    deny: String(lock ? deny | TYPING : deny & ~TYPING),
  });
}

/** Posts the embed and saves the setup. Returns a warning if the channel could not be locked. */
export async function setupReviews(channelId: string, resultsChannelId: string, lock: boolean): Promise<string | null> {
  const old = await readBotConfig();
  const { guild_id: guildId } = await discord<{ guild_id: string }>('GET', `/channels/${channelId}`);
  const prompt = await discord<{ id: string }>('POST', `/channels/${channelId}/messages`, promptMessage);
  if (old) await quiet(discord('DELETE', `/channels/${old.channelId}/messages/${old.promptMessageId}`));

  let warning: string | null = null;
  let locked = false;
  if (lock || old?.lock) {
    try {
      await setLock(channelId, guildId, lock);
      locked = lock;
    } catch (err) {
      if (!(err instanceof DiscordError)) throw err;
      locked = !lock && !!old?.lock;
      warning = `The embed is posted, but I couldn't change who can type in the channel (${err.message}). Give the bot the "Manage Roles" permission and try again.`;
    }
  }
  await writeBotConfig({
    guildId,
    channelId,
    resultsChannelId,
    promptMessageId: prompt.id,
    // Messages from before the first setup are old customer reviews: never touch them
    sinceId: old?.channelId === channelId ? old.sinceId : prompt.id,
    lock: locked,
    guideIds: old?.channelId === channelId ? old.guideIds : [],
  });
  return warning;
}

// ── Keeping the channel clean ─────────────────────────────────────────────────

interface Message { id: string; type: number; pinned: boolean; author: DiscordUser }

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
  const guide =
    `your message in <#${config.channelId}> was removed because that channel is only for reviews left with the form. Here's how:\n` +
    '1. Press **Leave a Review** below\n2. Pick your stars and write your review\n3. Press **Submit** and it goes live on the website';
  for (const user of people.values()) {
    try {
      const dm = await discord<{ id: string }>('POST', '/users/@me/channels', { recipient_id: user.id });
      await discord('POST', `/channels/${dm.id}/messages`, { content: `Hey ${user.username}, ${guide}`, components: [reviewButton] });
    } catch {
      // DMs closed: explain in the channel instead, and tidy that up on the next pass
      const msg = await quiet(discord<{ id: string }>('POST', `/channels/${config.channelId}/messages`, {
        content: `Hey <@${user.id}>, ${guide}`,
        allowed_mentions: { users: [user.id] },
        components: [reviewButton],
      }));
      if (msg) guideIds.push(msg.id);
    }
  }
  if (oldGuides.length || guideIds.length) {
    const latest = (await readBotConfig()) ?? config;
    await writeBotConfig({ ...latest, guideIds });
  }
  return { deleted };
}
