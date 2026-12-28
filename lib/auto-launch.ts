import 'server-only';
import { OWNER_DISCORD_ID } from '@/lib/admin-auth';
import { botIcons } from '@/lib/bot-emojis';
import { discord, DiscordError, findGuild } from '@/lib/discord';
import { MOST_SCRIPTS } from '@/lib/drop';
import { launchDraft, launchItems, NO_PING, sendVideo, type LaunchItem } from '@/lib/launch';
import { toDiscord } from '@/lib/message';
import { videoOf } from '@/lib/shop';
import { cachedJson, readJson, writeJson } from '@/lib/store';
import { fitsTitle, uploads, videoFor, type Upload } from '@/lib/youtube';

// Every evening at 7 PM New York time: is there a new video on the channel? Then the script or MLO in it is posted.
// Never more than one post a day. Several videos on one day share a post, and the same product isn't posted twice in a week.

export const AUTO_FILE = 'config/auto-launch.json';
const WEEK = 7 * 86_400_000;
const PATIENCE = 3 * 86_400_000; // how long a video waits for its product to show up in the store
const HOUR = 19;

interface State {
  off?: boolean;
  channelId?: string;               // empty = the channel called announcements
  seen: string[];                   // videos that are dealt with
  waiting: Record<string, number>;  // video -> when it was first found without a product
  posted: Record<string, number>;   // product -> when it was last posted
  day?: string;                     // the last day something was posted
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

async function tellOwner(content: string): Promise<void> {
  await discord<{ id: string }>('POST', '/users/@me/channels', { recipient_id: OWNER_DISCORD_ID })
    .then(dm => discord('POST', `/channels/${dm.id}/messages`, { content, allowed_mentions: { parse: [] } }))
    .catch(err => console.error('[Auto launch] DM:', err));
}

/** Which product a video is about. Null when that isn't certain, because this post notifies everyone. */
export function productOf(video: Upload, items: LaunchItem[]): LaunchItem | null {
  const linked = items.find(i => videoOf(i.pkg)?.endsWith(video.id));
  if (linked) return linked;
  return items.filter(i => videoFor(i.name, [video]) && (i.isNew || fitsTitle(i.name, video.title)))
    .sort((a, b) => b.name.length - a.name.length || Number(b.isNew) - Number(a.isNew))[0] ?? null;
}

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
  // Already posted there by hand or with /launch
  const recent = JSON.stringify(await discord<unknown[]>('GET', `/channels/${channel.id}/messages?limit=100`));
  const items = await launchItems(true);

  const next: State = { ...state, seen: [...state.seen], waiting: { ...state.waiting }, posted: { ...state.posted } };
  const done = (v: Upload) => { next.seen.push(v.id); delete next.waiting[v.id]; };
  const picks: { item: LaunchItem; video: Upload }[] = [];
  const unknown: Upload[] = [];
  for (const v of [...videos].reverse()) { // the oldest first
    if (v.short || recent.includes(v.id)) { done(v); continue; }
    const item = productOf(v, items);
    if (!item) {
      if (!next.waiting[v.id]) { next.waiting[v.id] = Date.now(); unknown.push(v); } else if (Date.now() - next.waiting[v.id] > PATIENCE) done(v);
      continue;
    }
    if (Date.now() - (next.posted[item.id] ?? 0) < WEEK || picks.some(p => p.item.id === item.id)) { done(v); continue; }
    if (picks.length === MOST_SCRIPTS) continue; // tomorrow
    picks.push({ item, video: v });
    done(v);
  }

  const made = picks.length ? await launchDraft(picks.map(p => p.item.id), {
    video: picks.map(p => `https://youtu.be/${p.video.id}`).join(','),
    look: picks[0].item.isNew ? undefined : 1, // "Out now" is also true for something that has been in the store for a while
  }) : null;
  if (made) { next.day = day; for (const p of picks) next.posted[p.item.id] = Date.now(); }
  for (const id of Object.keys(next.posted)) if (Date.now() - next.posted[id] > WEEK) delete next.posted[id];
  next.seen = next.seen.slice(-200);
  // Saved before posting: when something goes wrong in between, it is better to miss a post than to notify everyone twice
  await writeJson(AUTO_FILE, next);

  for (const v of unknown) await tellOwner(`🎬 New video: **${v.title.replace(/[*_~`|\\]/g, '')}**\nI couldn't tell which product it belongs to, so I didn't post it. Put the product's name in the video title, or add the video to its Tebex page, and it goes out at 7 PM. You can also post it now with \`/launch\`. I keep looking for 3 days.\n<https://www.youtube.com/watch?v=${v.id}>`);
  if (!made) return 'nothing to post';

  try {
    // Discord drops a second message with the same nonce, in case this runs twice at once
    const sent = await discord<{ mention_everyone?: boolean }>('POST', `/channels/${channel.id}/messages`, { ...toDiscord(made.draft, await botIcons()), nonce: `video-${picks[0].video.id}`, enforce_nonce: true });
    if (made.draft.under) await sendVideo(channel.id, made.draft.video, made.draft.videoText, `under-${picks[0].video.id}`);
    if (!sent.mention_everyone) await tellOwner(`⚠️ I posted ${made.name} in <#${channel.id}>. ${NO_PING}`);
    return 'posted';
  } catch (err) {
    console.error('[Auto launch]', err);
    const refused = err instanceof DiscordError && err.status >= 400 && err.status < 500;
    // Refused for certain, so nothing is in the channel and tomorrow can try again
    if (refused) await writeJson(AUTO_FILE, { ...next, day: state.day, posted: state.posted, seen: next.seen.filter(id => !picks.some(p => p.video.id === id)) });
    await tellOwner(refused
      ? `❌ I couldn't post ${made.name} in <#${channel.id}>. Give the bot View Channel, Send Messages and Embed Links there. I'll try again tomorrow at 7 PM, or post it now with \`/launch\`.`
      : `❌ Discord didn't confirm the post of ${made.name} in <#${channel.id}>. Check the channel, and use \`/launch\` if it isn't there.`);
    return 'failed';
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
