import 'server-only';
import { OWNER_DISCORD_ID } from '@/lib/admin-auth';
import { botIcons } from '@/lib/bot-emojis';
import { discord, DiscordError, findGuild } from '@/lib/discord';
import { MOST_SCRIPTS } from '@/lib/drop';
import { launchDraft, launchItems, NO_PING, sendVideo, type LaunchItem } from '@/lib/launch';
import { boxed } from '@/lib/launch-command';
import { toDiscord, V2 } from '@/lib/message';
import { videoOf } from '@/lib/shop';
import { cachedJson, readJson, writeJson } from '@/lib/store';
import { fitsTitle, uploads, videoFor, type Upload } from '@/lib/youtube';

// Every evening at 7 PM New York time: is there a new video on the channel that isn't posted yet? Then the owner gets the
// finished post in a DM and decides with a button. Never more than one a day: several videos on one day share a post, and
// the same product doesn't come up twice in a week.

export const AUTO_FILE = 'config/auto-launch.json';
const WEEK = 7 * 86_400_000;
const PATIENCE = 3 * 86_400_000; // how long a video waits for its product to show up in the store
const HOUR = 19;

interface State {
  off?: boolean;
  channelId?: string;               // empty = the channel called announcements
  seen: string[];                   // videos that are dealt with
  waiting: Record<string, number>;  // video -> when it was first found without a product
  posted: Record<string, number>;   // product -> when it last came up
  day?: string;                     // the last day the owner was asked
  asked?: string[];                 // questions without an answer, as products:videos
}

const newYork = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
};
const live = () => !process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production';

interface Channel { id: string; name: string; type: number }
/** The chosen channel, or else the one called announcements. */
async function findChannel(wanted?: string): Promise<Channel | null> {
  const { guild } = await findGuild();
  if (!guild) return null;
  const all = (await discord<Channel[]>('GET', `/guilds/${guild.id}/channels`)).filter(c => c.type === 0 || c.type === 5);
  if (wanted) return all.find(c => c.id === wanted) ?? null;
  const plain = (c: Channel) => c.name.toLowerCase().replace(/[^a-z]/g, '');
  const exact = all.filter(c => /^announcements?$/.test(plain(c)));
  const close = all.filter(c => /announcement/.test(plain(c)));
  // Two that fit equally well: better ask than post in the wrong one
  return exact.length === 1 ? exact[0] : !exact.length && close.length === 1 ? close[0] : null;
}

const tellOwner = (content: string) => dmOwner({ content });
export async function dmOwner(message: object): Promise<boolean> {
  return discord<{ id: string }>('POST', '/users/@me/channels', { recipient_id: OWNER_DISCORD_ID })
    .then(dm => discord('POST', `/channels/${dm.id}/messages`, { ...message, allowed_mentions: { parse: [] } }))
    .then(() => true, err => { console.error('[Auto launch] DM:', err); return false; });
}

/** Which product a video is about. Null when that isn't certain, because this post notifies everyone. */
export function productOf(video: Upload, items: LaunchItem[]): LaunchItem | null {
  const linked = items.find(i => videoOf(i.pkg)?.endsWith(video.id));
  if (linked) return linked;
  return items.filter(i => videoFor(i.name, [video]) && (i.isNew || fitsTitle(i.name, video.title)))
    .sort((a, b) => b.name.length - a.name.length || Number(b.isNew) - Number(a.isNew))[0] ?? null;
}

interface Message { id: string; type: number; content?: string; embeds?: unknown[]; attachments?: unknown[]; components?: unknown[]; author: { id: string; bot?: boolean } }
interface Recent { video: (id: string) => boolean; product: (id: number) => boolean; named: (item: LaunchItem) => string | undefined; unreadable?: string }
const DAY = 86_400_000;

/** What the channel says already. A video or product link means it is posted for certain. Only a name could also be a teaser. */
async function readChannel(channel: Channel, me: string): Promise<Recent> {
  const age = (m: Message) => Date.now() - Number((BigInt(m.id) >> 22n) + 1420070400000n);
  const all = (await discord<Message[]>('GET', `/channels/${channel.id}/messages?limit=100`)).map(m => ({ m, text: JSON.stringify([m.content, m.embeds, m.components]) }));
  const week = all.filter(x => age(x.m) < WEEK);
  const letters = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  return {
    video: id => all.some(x => x.text.includes(id)),
    product: id => week.some(x => new RegExp(`/(?:product|package)s?/${id}(?!\\d)`).test(x.text)),
    named: item => letters(item.name).length > 3 ? week.find(x => letters(x.text).includes(letters(item.name)))?.m.id : undefined,
    // Discord can hide what other people write from bots
    unreadable: all.find(({ m }) => age(m) < DAY && m.author.id !== me && (m.type === 0 || m.type === 19) && !m.content && ![m.embeds, m.attachments, m.components].some(x => x?.length))?.m.id,
  };
}
const inChannel = async (channel: Channel) => readChannel(channel, (await discord<{ id: string }>('GET', '/users/@me')).id);

/** Remembers what is on the channel now, so only later videos count as new. Runs with the regular checks, right after this goes live. */
export async function startAutoLaunch(): Promise<void> {
  if (!live() || await cachedJson<State>(AUTO_FILE)) return;
  if (await readJson<State>(AUTO_FILE)) return;
  const videos = await uploads();
  if (videos.length) await writeJson(AUTO_FILE, { seen: videos.map(v => v.id), waiting: {}, posted: {} } satisfies State);
}

let running: Promise<string> | null = null;
export const autoLaunch = (): Promise<string> => (running ??= run().finally(() => { running = null; }));

async function run(): Promise<string> {
  const { day, hour } = newYork();
  // The address is public, so opening it by hand at another time does nothing
  if (!live() || hour < HOUR) return 'not now';
  const state = await readJson<State>(AUTO_FILE);
  if (!state) { await startAutoLaunch(); return 'started'; }
  if (state.off || state.day === day) return 'done';
  const videos = (await uploads()).filter(v => !state.seen.includes(v.id));
  if (!videos.length) return 'nothing new';

  const channel = await findChannel(state.channelId);
  if (!channel) {
    await tellOwner(`🎬 There is a new video, but I don't know where to post it. Open the admin panel on flakedev.com, go to Embeds and choose the channel under "New videos". I'll try again tomorrow at 7 PM.\n<https://www.youtube.com/watch?v=${videos[0].id}>`);
    return 'no channel';
  }
  const recent = await inChannel(channel);
  const items = await launchItems(true);

  const next: State = { ...state, seen: [...state.seen], waiting: { ...state.waiting }, posted: { ...state.posted } };
  const done = (v: Upload) => { next.seen.push(v.id); delete next.waiting[v.id]; };
  const picks: { item: LaunchItem; video: Upload }[] = [];
  const unknown: Upload[] = [];
  for (const v of [...videos].reverse()) { // the oldest first
    if (v.short || recent.video(v.id)) { done(v); continue; }
    const item = productOf(v, items);
    if (!item) {
      if (!next.waiting[v.id]) { next.waiting[v.id] = Date.now(); unknown.push(v); } else if (Date.now() - next.waiting[v.id] > PATIENCE) done(v);
      continue;
    }
    // Already posted there by hand or with /launch
    if (recent.product(item.id) || Date.now() - (next.posted[item.id] ?? 0) < WEEK || picks.some(p => p.item.id === item.id)) { done(v); continue; }
    if (picks.length === MOST_SCRIPTS) continue; // tomorrow
    picks.push({ item, video: v });
    done(v);
  }

  const key = `${picks.map(p => p.item.id).join('-')}:${picks.map(p => p.video.id).join(',')}`;
  const question = picks.length ? await ask(key, channel, items, recent) : null;
  if (question) { next.day = day; next.asked = [...(next.asked ?? []), key].slice(-10); for (const p of picks) next.posted[p.item.id] = Date.now(); }
  for (const id of Object.keys(next.posted)) if (Date.now() - next.posted[id] > WEEK) delete next.posted[id];
  next.seen = next.seen.slice(-200);
  await writeJson(AUTO_FILE, next);

  for (const v of unknown) await tellOwner(`🎬 New video: **${v.title.replace(/[*_~`|\\]/g, '')}**\nI couldn't tell which product it belongs to, so there is no post for it yet. Put the product's name in the video title, or add the video to its Tebex page, and I'll ask you again at 7 PM. You can also post it now with \`/launch\`. I keep looking for 3 days.\n<https://www.youtube.com/watch?v=${v.id}>`);
  if (!question) return 'nothing to ask';
  if (await dmOwner({ ...question, nonce: `ask-${picks[0].video.id}`, enforce_nonce: true })) return 'asked';
  // The question didn't arrive, so nothing happened yet and tomorrow can try again
  await writeJson(AUTO_FILE, { ...next, day: state.day, asked: state.asked, posted: state.posted, seen: next.seen.filter(id => !picks.some(p => p.video.id === id)) });
  return 'the DM did not arrive';
}

// ── The question ──────────────────────────────────────────────────────────────

const split = (key: string) => { const [ids, videos] = key.split(':'); return { ids: ids.split('-').map(Number), videos: videos.split(',') }; };
async function draftOf(key: string, items: LaunchItem[]) {
  const { ids, videos } = split(key);
  const first = items.find(i => i.id === ids[0]);
  // "Out now" is also true for something that has been in the store for a while
  return launchDraft(ids, { video: videos.map(v => `https://youtu.be/${v}`).join(','), look: first && !first.isNew ? 1 : undefined });
}

/** The finished post with two buttons under it, for the owner's DMs. */
async function ask(key: string, channel: Channel, items: LaunchItem[], recent: Recent, problem = '') {
  const made = await draftOf(key, items);
  if (!made) return null;
  const { ids } = split(key);
  const link = async (id: string) => `https://discord.com/channels/${(await findGuild()).guild?.id}/${channel.id}/${id}`;
  const named = items.filter(i => ids.includes(i.id)).flatMap(i => recent.named(i) ?? [])[0];
  const lines = [
    problem || `### ${ids.length > 1 ? 'New videos' : 'New video'}: should I post this?`,
    `It goes to <#${channel.id}> and notifies everyone.${made.draft.under ? ` The video is sent right under it: <${made.draft.video}>` : ''}`,
    named ? `⚠️ You may have posted this already: ${await link(named)}` : recent.unreadable && `⚠️ There is a message from today that I can't read, so check that it isn't about this: ${await link(recent.unreadable)}`,
  ];
  const post = toDiscord({ ...made.draft, content: '', ping: false }, await botIcons());
  return {
    flags: V2,
    components: [
      { type: 10, content: lines.filter(Boolean).join('\n') }, ...(post.components as object[]),
      { type: 1, components: [{ type: 2, style: 3, label: 'Send it', custom_id: `auto_send:${key}` }, { type: 2, style: 4, label: "Don't send", custom_id: `auto_skip:${key}` }] },
    ],
  };
}

const KEY = /^\d{1,12}(-\d{1,12}){0,2}:[\w-]{11}(,[\w-]{11}){0,2}$/;
/** The owner pressed a button under the question. Returns what the DM shows from then on. */
export async function answerAutoLaunch(send: boolean, key: string): Promise<{ flags: number; components: unknown[] }> {
  const state = KEY.test(key) ? await readJson<State>(AUTO_FILE) : null;
  if (!state?.asked?.includes(key)) return boxed('This one is already answered.');
  const { ids, videos } = split(key);
  const next: State = { ...state, asked: state.asked.filter(k => k !== key), posted: { ...state.posted } };
  if (!send) {
    for (const id of ids) delete next.posted[id];
    await writeJson(AUTO_FILE, next);
    return boxed('👍 Not sent. You can still post it yourself with `/launch`.');
  }
  const channel = await findChannel(state.channelId);
  if (!channel) throw new Error('No channel');
  // It may have been posted between the question and the answer
  const recent = await inChannel(channel);
  if (videos.some(recent.video) || ids.some(recent.product)) {
    await writeJson(AUTO_FILE, next);
    return boxed(`👍 Not sent, because it is already in <#${channel.id}>.`);
  }
  const items = await launchItems(true);
  const made = await draftOf(key, items);
  if (!made) return boxed("❌ Not sent, because this isn't in the store anymore.");
  // Saved before posting: when something goes wrong in between, it is better to miss a post than to notify everyone twice
  await writeJson(AUTO_FILE, next);
  try {
    // Discord drops a second message with the same nonce
    const sent = await discord<{ mention_everyone?: boolean }>('POST', `/channels/${channel.id}/messages`, { ...toDiscord(made.draft, await botIcons()), nonce: `video-${videos[0]}`, enforce_nonce: true });
    const video = !made.draft.under || await sendVideo(channel.id, made.draft.video, made.draft.videoText, `under-${videos[0]}`);
    return boxed([`✅ Posted ${made.name} in <#${channel.id}>.`, !sent.mention_everyone && `⚠️ ${NO_PING}`, !video && '⚠️ The video could not be sent under it.'].filter(Boolean).join('\n'));
  } catch (err) {
    console.error('[Auto launch]', err);
    if (!(err instanceof DiscordError && err.status >= 400 && err.status < 500)) return boxed(`❌ Discord didn't confirm the post in <#${channel.id}>. Check the channel, and use \`/launch\` if it isn't there.`);
    // Refused for certain, so the same buttons can be used again
    await writeJson(AUTO_FILE, state);
    return await ask(key, channel, items, recent, `### ❌ Not posted yet\nI may not write in <#${channel.id}>. Give the bot View Channel, Send Messages and Embed Links there, then press **Send it** again.`) ?? boxed('❌ Not posted.');
  }
}

// ── Admin panel ───────────────────────────────────────────────────────────────

export async function autoSettings() {
  const state = await cachedJson<State>(AUTO_FILE);
  const channel = await findChannel(state?.channelId);
  return { on: !state?.off, channelId: channel?.id ?? '' };
}
export async function saveAutoSettings(on: boolean, channelId: string): Promise<void> {
  const state = await readJson<State>(AUTO_FILE) ?? { seen: (await uploads()).map(v => v.id), waiting: {}, posted: {} };
  // Turned on again: what was uploaded in the meantime is old news
  if (on && state.off) state.seen = [...new Set([...state.seen, ...(await uploads()).map(v => v.id)])].slice(-200);
  await writeJson(AUTO_FILE, { ...state, off: !on, channelId: channelId || undefined } satisfies State);
}
