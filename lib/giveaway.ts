import 'server-only';
import { createHmac, timingSafeEqual } from 'crypto';
import { dmOwner } from '@/lib/auto-launch';
import { discord, DiscordError, findGuild, type Overwrite } from '@/lib/discord';
import { giveawayPhoto, launchItems, type LaunchItem } from '@/lib/launch';
import { SITE_URL } from '@/lib/seo';
import { letBotPost, money, safe } from '@/lib/shop';
import { drawGiveaway } from '@/lib/shop-pictures';
import { cachedJson, readJson, writeJson } from '@/lib/store';
import { createPrize, deleteCoupon, PRIZE } from '@/lib/tebex-admin';

// A giveaway every Friday at 7 PM New York time: a script one week, an MLO the next. Each runs until the next Friday.
//
// Who entered is NOT kept in Blob, because that allows too few saves. The bot writes it in a hidden Discord channel, one
// line per change: "#12 + id id" or "#12 - id". Reading those lines in order always gives the same answer, also when two
// servers write at the same time.
//
// A start pings the Giveaways role, never everyone. People give themselves that role with the button under the message
// that always comes last in the channel. It's a button and not a reaction, because Discord only tells this bot about buttons.

const FILE = 'config/giveaways.json';
const V2 = 1 << 15, EPHEMERAL = 1 << 6;
const HOUR = 3_600_000, DAY = 24 * HOUR;
const CLAIM_TIME = 2 * DAY;
const LATE = 3 * HOUR;       // a start that was missed by more than this waits for the next Friday
const MOST_WINNERS = 4;      // after this many people didn't claim, the prize is not given away
const BLUE = 0x1f5cff, GRAY = 0x4e5058;

export type Kind = 'script' | 'mlo';
interface Prize { n: number; kind: Kind; id: number; name: string; price: string; channelId: string; messageId: string; ends: string; role?: string }
interface Past extends Prize { entered: number; winners: string[]; winMessageId?: string; claimBy?: string; claimed?: boolean; closed?: boolean }
interface State {
  on: boolean; channelId: string; logId: string;
  n: number;                        // number of the last giveaway
  next: Kind; nextAt: string; skip: number;
  scriptMin: number; scriptMax: number; mloMax: number;
  used: Record<Kind, number[]>;     // nothing comes back before everything had a turn
  current: Prize | null; past: Past[];
  role: string;                     // who gets pinged
  bell: { channelId: string; messageId: string } | null; // the message where people get that role
}
const START: State = { on: false, channelId: '', logId: '', n: 0, next: 'script', nextAt: '', skip: 0, scriptMin: 18, scriptMax: 22, mloMax: 30, used: { script: [], mlo: [] }, current: null, past: [], role: '', bell: null };

const live = () => !process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production';
const sleep = (ms: number) => new Promise(done => setTimeout(done, ms));
const load = async (): Promise<State> => ({ ...START, ...(await readJson<State>(FILE)) });
const shown = async (): Promise<State> => ({ ...START, ...(await cachedJson<State>(FILE)) });
const save = (s: State) => writeJson(FILE, { ...s, past: s.past.slice(-6) } satisfies State);

/** Secret and always the same for the same text, so two servers doing the same work choose the same thing. */
function mac(text: string): string {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.DISCORD_CLIENT_SECRET || process.env.DISCORD_BOT_TOKEN;
  if (!secret) throw new Error('No secret for the giveaways.');
  return createHmac('sha256', secret).update(`giveaway:${text}`).digest('hex');
}

const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: '2-digit', hourCycle: 'h23' });
/** The first Friday 7 PM in New York after this moment. */
export function nextFriday(after: number): number {
  for (let t = Math.floor(after / HOUR) * HOUR + HOUR; ; t += HOUR) {
    const p = Object.fromEntries(clock.formatToParts(t).map(x => [x.type, x.value]));
    if (p.weekday === 'Fri' && Number(p.hour) === 19) return t;
  }
}

let told = 0;
/** At most one message an hour, because a problem comes back with every check. */
async function tellOwner(content: string) {
  if (Date.now() - told < HOUR) return;
  told = Date.now();
  await dmOwner({ content });
}

// ── The prize ─────────────────────────────────────────────────────────────────

function fits(s: State, kind: Kind, i: LaunchItem): boolean {
  if (!i.show || i.amount <= 0) return false;
  if (kind === 'mlo') return i.post === 'mlos' && i.amount <= s.mloMax;
  return i.post === 'scripts' && !i.mlo && i.group !== 'bundles' && i.icon !== 'package' && i.amount >= s.scriptMin && i.amount <= s.scriptMax;
}

/** What is given away next. When nothing of this kind fits, it is the other kind. */
function choose(s: State, items: LaunchItem[]): { kind: Kind; item: LaunchItem } | null {
  for (const kind of [s.next, s.next === 'script' ? 'mlo' : 'script'] as Kind[]) {
    const all = items.filter(i => fits(s, kind, i));
    const fresh = all.filter(i => !s.used[kind].includes(i.id));
    // Everything had a turn: start over, but not with the one from last time
    const last = s.used[kind].at(-1);
    const from = fresh.length ? fresh : all.length > 1 ? all.filter(i => i.id !== last) : all;
    const order = from.map(i => ({ i, key: mac(`prize:${s.n + 1}:${i.id}`) })).sort((a, b) => (a.key < b.key ? -1 : 1));
    if (order.length) return { kind, item: order[s.skip % order.length].i };
  }
  return null;
}

const cleanName = (name: string) => name.replace(/\s*\([^)]*\)/g, '').trim();
const the = (p: Prize) => `${p.kind === 'mlo' || /^(the|a|an)\b/i.test(p.name) ? '' : 'the '}${safe(p.name)}`;
const word = (kind: Kind) => (kind === 'mlo' ? 'MLO' : 'script');
const people = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'person' : 'people'}`;
const when = (iso: string) => `<t:${Math.floor(new Date(iso).getTime() / 1000)}:R>`;
const pageOf = (p: Prize) => `${SITE_URL}/product/${p.id}`;

const pictureKey = (id: number, entered: number) => mac(`picture:${id}:${entered}`).slice(0, 24);
const pictureUrl = (p: Prize, entered?: number) =>
  `${SITE_URL}/api/giveaway-picture/${p.id}?v=2-${p.price.replace(/\W/g, '')}${entered === undefined ? '' : `&e=${entered}&k=${pictureKey(p.id, entered)}`}`;

/** The banner. `entered` is only used with its key, so nobody else can put a number on it. */
export async function giveawayPicture(id: number, entered: string | null, key: string | null): Promise<{ png: Buffer; done: boolean } | null> {
  const item = (await launchItems()).find(i => i.id === id);
  if (!item || item.amount <= 0) return null;
  let ended: number | undefined;
  if (entered !== null) {
    const good = Buffer.from(pictureKey(id, Number(entered))), given = Buffer.from(key ?? '');
    if (good.length !== given.length || !timingSafeEqual(good, given)) return null;
    ended = Number(entered);
  }
  const photo = await giveawayPhoto(item);
  const png = await drawGiveaway({
    top: ended === undefined ? 'Weekly giveaway' : 'Giveaway ended', name: item.name, icon: item.icon, photo, dim: ended !== undefined,
    line: ended === undefined ? `Free, normally ${money(item.amount, item.currency)}` : `${people(ended)} entered`,
  });
  return { png, done: !!photo };
}

// ── The messages ──────────────────────────────────────────────────────────────

const text = (content: string) => ({ type: 10, content });
const line = { type: 14, divider: true, spacing: 1 };
const button = (style: number, label: string, custom_id: string, emoji?: string) => ({ type: 2, style, label, custom_id, ...(emoji && { emoji: { name: emoji } }) });
const link = (p: Prize) => ({ type: 2, style: 5, label: `See the ${word(p.kind)}`, url: pageOf(p) });
const row = (...components: unknown[]) => ({ type: 1, components });
const box = (color: number, ...components: unknown[]) => ({ type: 17, accent_color: color, components });
const banner = (url: string, description: string) => ({ type: 12, items: [{ media: { url }, description }] });
const QUIET = { parse: [] as string[] };
const only = (...components: unknown[]) => ({ flags: V2 | EPHEMERAL, components: [box(BLUE, ...components)], allowed_mentions: QUIET });

const openMessage = (p: Prize, entered: number) => ({
  flags: V2,
  components: [
    ...(p.role === undefined ? [text('||@everyone||')] : p.role ? [text(`<@&${p.role}>`)] : []), // from before the role existed: everyone
    box(BLUE,
      banner(pictureUrl(p), `Weekly giveaway: ${p.name}`),
      text(`## Win ${the(p)}\nThis week's free ${word(p.kind)}. It's ${p.price} in the store.`),
      text(`**Ends** ${when(p.ends)}\n**Entered** ${people(entered)}\n**Winners** 1`),
      line,
      row(button(1, 'Enter giveaway', `gw_in:${p.n}`, '🎉'), link(p)),
      text('-# One entry per person. Press the button again to leave.')),
  ],
});
const endedMessage = (p: Past) => {
  const winner = p.winners.at(-1);
  return {
    flags: V2, allowed_mentions: QUIET,
    components: [box(GRAY,
      banner(pictureUrl(p, p.entered), `Giveaway ended: ${p.name}`),
      text(`## Giveaway ended\n${!winner ? 'Nobody entered this time.' : p.closed ? 'Nobody claimed the prize.' : `<@${winner}> won ${the(p)}.`}`),
      text(`**Entered** ${people(p.entered)}`), line, row(link(p)))],
  };
};
const winMessage = (p: Past) => {
  const winner = p.winners.at(-1)!;
  return {
    flags: V2,
    components: [box(BLUE,
      text(p.claimed ? `## 🏆 <@${winner}> won\n${the(p).replace(/^t/, 'T')} is claimed.` : `## 🏆 Congrats <@${winner}>\nYou won ${the(p)}. Press the button to get your code. Claim it before <t:${Math.floor(new Date(p.claimBy!).getTime() / 1000)}:f>, or a new winner is picked.`),
      row(button(3, p.claimed ? 'Open my code' : 'Claim prize', `gw_claim:${p.n}`, '🎁')))],
  };
};
const bellMessage = (s: State, count: number | null) => ({
  flags: V2, allowed_mentions: QUIET,
  components: [box(BLUE,
    text(`## Want to win the next giveaway?\nPress the button to get the <@&${s.role}> role, and you'll be pinged every time a new one starts.`),
    text(`**Next giveaway** <t:${Math.floor(new Date(s.nextAt).getTime() / 1000)}:F>${count === null ? '' : `\n**Getting pinged** ${people(count)}`}`),
    row(button(1, 'Ping me for giveaways', 'gw_bell', '🔔')))],
});
const edit = (channelId: string, messageId: string, body: object) =>
  discord('PATCH', `/channels/${channelId}/messages/${messageId}`, { allowed_mentions: QUIET, ...body }).catch(err => console.error('[Giveaway] Edit:', String(err)));

// ── Who entered ───────────────────────────────────────────────────────────────

interface Known { last: string; people: Set<string>; reading?: Promise<void> }
const known = new Map<string, Known>();

async function readNew(p: Prize, logId: string, k: Known): Promise<void> {
  for (;;) {
    const page = (await patient(() => discord<{ id: string; content?: string; author: { bot?: boolean } }[]>('GET', `/channels/${logId}/messages?limit=100&after=${k.last}`)))
      .sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1));
    for (const m of page) {
      k.last = m.id;
      if (!m.author.bot) continue;
      for (const [, n, sign, ids] of (m.content ?? '').matchAll(/^#(\d+) ([+-])((?: \d{17,20})+)$/gm)) {
        if (Number(n) !== p.n) continue;
        for (const id of ids.trim().split(' ')) { if (sign === '+') k.people.add(id); else k.people.delete(id); }
      }
    }
    if (page.length < 100) return;
  }
}
/** Everyone who is in. Only reads what was added since last time. */
async function entrants(p: Prize, logId: string): Promise<Set<string>> {
  const key = `${logId}:${p.messageId}`;
  let k = known.get(key);
  if (!k) { if (known.size > 4) known.clear(); known.set(key, k = { last: p.messageId, people: new Set() }); }
  const own = k;
  await (own.reading ??= readNew(p, logId, own).finally(() => { own.reading = undefined; }));
  return own.people;
}

/** Many people press at once right after the ping. Discord then asks to wait, so this keeps trying for a while. */
async function patient<T>(work: () => Promise<T>): Promise<T> {
  for (let i = 1; ; i++) {
    try { return await work(); }
    catch (err) {
      if (i >= 6 || !(err instanceof DiscordError) || (err.status && err.status !== 429 && err.status < 500)) throw err;
      await sleep(700 * i + Math.random() * 500);
    }
  }
}

interface Batch { n: number; who: Map<string, boolean>; done: Promise<void> }
let batch: Batch | null = null;
let busy: Promise<unknown> = Promise.resolve();
/** Writes down that somebody entered or left. Presses that come in while Discord is busy go together in one message. */
function record(n: number, logId: string, user: string, enter: boolean): Promise<void> {
  if (!batch || batch.n !== n || batch.who.size >= 60) {
    const own: Batch = { n, who: new Map(), done: Promise.resolve() };
    own.done = busy.then(async () => {
      if (batch === own) batch = null; // from here on a new one is filled
      const ids = (on: boolean) => [...own.who].filter(([, v]) => v === on).map(([id]) => id);
      const lines = [['+', ids(true)], ['-', ids(false)]].flatMap(([sign, list]) => (list.length ? [`#${n} ${sign} ${(list as string[]).join(' ')}`] : []));
      await patient(() => discord('POST', `/channels/${logId}/messages`, { content: lines.join('\n'), allowed_mentions: QUIET }));
    });
    busy = own.done.catch(() => {});
    batch = own;
  }
  batch.who.set(user, enter);
  return batch.done;
}

// ── Buttons ───────────────────────────────────────────────────────────────────

export interface Press { app: string; token: string; user: string }
const OVER = 'This giveaway is over. A new one starts every Friday at 7 PM New York time.';
const followUp = (i: Press, body: object) => discord('POST', `/webhooks/${i.app}/${i.token}`, body);
const original = (i: Press, body: object) => discord('PATCH', `/webhooks/${i.app}/${i.token}/messages/@original`, { allowed_mentions: QUIET, ...body });
const isOpen = (p: Prize | null, n: number): p is Prize => !!p?.messageId && p.n === n && Date.now() < new Date(p.ends).getTime();

/** Null when it's open. Otherwise what to say at once. */
export async function giveawayOver(n: number): Promise<string | null> {
  return isOpen((await shown()).current, n) ? null : OVER;
}

export async function enterGiveaway(i: Press, n: number): Promise<void> {
  const { current: p, logId } = await shown();
  if (!isOpen(p, n)) return void await followUp(i, only(text(OVER)));
  try {
    const all = await entrants(p, logId);
    if (all.has(i.user)) {
      await followUp(i, only(text(`You're already in, with ${people(all.size)} in total. The winner is picked ${when(p.ends)}.`), row(button(2, 'Leave giveaway', `gw_out:${n}`))));
      return;
    }
    await record(n, logId, i.user, true);
    all.add(i.user);
    await Promise.all([
      original(i, openMessage(p, all.size)).catch(err => console.error('[Giveaway] Count:', String(err))),
      followUp(i, only(text(`🎉 **You're in.** ${people(all.size)} ${all.size === 1 ? 'has' : 'have'} entered. The winner is picked ${when(p.ends)}.`))),
    ]);
  } catch (err) {
    console.error('[Giveaway] Enter:', err);
    await followUp(i, only(text('❌ That did not work, so you are not entered yet. Press the button again in a moment.')));
  }
}

export async function leaveGiveaway(i: Press, n: number): Promise<void> {
  const { current: p, logId } = await shown();
  if (!isOpen(p, n)) return void await original(i, only(text(OVER)));
  try {
    const all = await entrants(p, logId);
    if (all.has(i.user)) { await record(n, logId, i.user, false); all.delete(i.user); }
    await Promise.all([original(i, only(text('You left the giveaway. You can enter again until it ends.'))), edit(p.channelId, p.messageId, openMessage(p, all.size))]);
  } catch (err) {
    console.error('[Giveaway] Leave:', err);
    await original(i, only(text('❌ That did not work. Press Enter giveaway again to try once more.')));
  }
}

const codeOf = (p: Prize, winner: string) => `${PRIZE}${mac(`code:${p.n}:${p.messageId}:${winner}`).slice(0, 12).toUpperCase()}`;

/** Null when this person may open the prize. Otherwise what to say. */
export async function claimRefused(user: string, n: number): Promise<string | null> {
  const p = (await shown()).past.find(x => x.n === n);
  if (!p || p.closed) return 'This prize is not available anymore.';
  if (p.winners.at(-1) !== user) return 'Only the winner can open this.';
  return !p.claimed && Date.now() > new Date(p.claimBy!).getTime() ? 'You were too late, so a new winner is being picked.' : null;
}

/** The winner pressed the button. The code is made now, and is the same one every time they press. */
export async function claimPrize(i: Press, n: number): Promise<void> {
  const state = await load();
  const p = state.past.find(x => x.n === n);
  if (!p || p.winners.at(-1) !== i.user || p.closed) return void await original(i, only(text('This prize is not available anymore.')));
  const code = codeOf(p, i.user);
  try {
    await createPrize(code, p.id, `Giveaway ${p.n}: ${p.name}. Discord user ${i.user}`);
  } catch (err) {
    console.error('[Giveaway] Prize:', err);
    await tellOwner(`🎁 <@${i.user}> won **${p.name}**, but the prize code could not be made: ${(err as Error).message}\nGive them the prize yourself in Tebex if it keeps failing.`);
    return void await original(i, only(text('❌ Your code could not be made right now. Press the button again in a few minutes. If it keeps failing, open a ticket. You still have your prize.')));
  }
  await original(i, only(
    text(`## Your prize\nUse this code at checkout to get ${the(p)} for free. It works once, for 30 days. Don't share it.`),
    text(`\`\`\`\n${code}\n\`\`\``), row({ ...link(p), label: `Open the ${word(p.kind)}` })));
  if (p.claimed) return;
  p.claimed = true;
  await save(state);
  if (p.winMessageId) await edit(p.channelId, p.winMessageId, winMessage(p));
}

// ── The Giveaways role ────────────────────────────────────────────────────────

const ROLE_NAME = 'Giveaways';
// Anybody can give themselves this role, so it may never be one that can do something in the server
const POWERS = [1, 2, 3, 4, 5, 7, 13, 17, 22, 23, 24, 27, 28, 29, 30, 33, 34, 40].reduce((all, bit) => all | (1n << BigInt(bit)), 0n);
interface Role { id: string; name: string; permissions?: string; position?: number; managed?: boolean }

/** Finds the role, or makes it. */
async function ensureRole(guildId: string, known: string): Promise<Role> {
  const roles = await discord<Role[]>('GET', `/guilds/${guildId}/roles`);
  const harmless = (role: Role) => !(BigInt(role.permissions ?? '0') & POWERS);
  const mine = roles.find(x => x.id === known);
  if (mine && !harmless(mine)) throw fail(`The ${mine.name} role can manage things in your server, and anybody can get it with a button. Take those permissions off that role first.`);
  return mine ?? roles.find(x => x.name.toLowerCase() === ROLE_NAME.toLowerCase() && !x.managed && harmless(x))
    ?? await discord<Role>('POST', `/guilds/${guildId}/roles`, { name: ROLE_NAME, permissions: '0', mentionable: false }).catch(err => {
      if (err instanceof DiscordError && err.status === 403) throw fail('The bot needs the Manage Roles permission, to make the Giveaways role.');
      throw err;
    });
}
const roleCount = (guildId: string, role: string): Promise<number | null> =>
  discord<Record<string, number>>('GET', `/guilds/${guildId}/roles/member-counts`).then(all => all[role] ?? 0, () => null);

/** Puts the message with the button at the bottom of the channel. The old one goes, people keep the role. Changes `s`. */
async function sendBell(s: State, guildId: string): Promise<void> {
  const old = s.bell;
  const sent = await discord<{ id: string }>('POST', `/channels/${s.channelId}/messages`, bellMessage(s, await roleCount(guildId, s.role)));
  s.bell = { channelId: s.channelId, messageId: sent.id };
  await save(s);
  if (old) await discord('DELETE', `/channels/${old.channelId}/messages/${old.messageId}`).catch(err => { if (!(err instanceof DiscordError && err.status === 404)) console.error('[Giveaway] Old button:', String(err)); });
}
/** After a giveaway. A problem here never stops the giveaway itself. */
async function bellAgain(s: State): Promise<void> {
  if (!s.on || !s.role) return;
  try { const { guild } = await findGuild(); if (guild) await sendBell(s, guild.id); }
  catch (err) { console.error('[Giveaway] Button:', err); await tellOwner(`⚠️ The message where people get the Giveaways role could not be sent: ${(err as Error).message}`); }
}

/** The buttons: get the role, or stop. `roles` is what this person has right now. */
export async function bell(i: Press, guildId: string, roles: string[], on: boolean): Promise<void> {
  const s = await shown(), answer = on ? followUp : original;
  if (!s.role) return void await answer(i, only(text('This is not available right now.')));
  const stop = row(button(2, 'Stop pinging me', 'gw_bell_off'));
  if (on && roles.includes(s.role)) return void await followUp(i, only(text('You already get pinged when a giveaway starts.'), stop));
  try {
    await patient(() => discord(on ? 'PUT' : 'DELETE', `/guilds/${guildId}/members/${i.user}/roles/${s.role}`));
  } catch (err) {
    console.error('[Giveaway] Role:', err);
    await answer(i, only(text('❌ That did not work. Try again in a few minutes.')));
    if (err instanceof DiscordError && err.status === 403) await tellOwner('⚠️ I can\'t give people the Giveaways role. In Server Settings, Roles, turn on Manage Roles for the bot and drag its role above Giveaways.');
    if (err instanceof DiscordError && err.status === 404) await tellOwner('⚠️ The Giveaways role is gone. Press Save under Giveaways in the admin panel to make it again.');
    return;
  }
  await answer(i, only(...(on ? [text('🔔 **Done.** You\'ll be pinged when a giveaway starts.'), stop] : [text('You won\'t be pinged for giveaways anymore.')])));
  const count = await roleCount(guildId, s.role);
  if (s.bell && count !== null) await edit(s.bell.channelId, s.bell.messageId, bellMessage(s, count));
}

// ── Starting and ending ───────────────────────────────────────────────────────

/** A channel only admins and the bot can see. */
async function ensureLog(guildId: string, logId: string): Promise<string> {
  if (logId) {
    const there = await discord('GET', `/channels/${logId}`).then(() => true, err => { if (err instanceof DiscordError && err.status === 404) return false; throw err; });
    if (there) return logId;
  }
  const me = await discord<{ id: string }>('GET', '/users/@me');
  const see = String((1n << 10n) | (1n << 11n) | (1n << 16n));
  const permission_overwrites: Overwrite[] = [{ id: guildId, type: 0, allow: '0', deny: String(1n << 10n) }, { id: me.id, type: 1, allow: see, deny: '0' }];
  const made = await discord<{ id: string }>('POST', `/guilds/${guildId}/channels`, { name: 'giveaway-entries', type: 0, permission_overwrites, topic: "The bot keeps track of giveaway entries here. Don't delete this channel or its messages." });
  return made.id;
}

const MAY_PING = 'In Discord, open Server Settings, Roles, the bot\'s role, and turn on "Mention @everyone, @here, and All Roles".';
/** Changes `s`. Saved before posting: when something breaks in between, missing a post is better than pinging people twice. */
async function start(s: State, now: number): Promise<void> {
  const { guild } = await findGuild();
  const pick = choose(s, await launchItems(true));
  if (!guild || !pick) { await tellOwner('🎉 This week\'s giveaway did not start, because nothing in the store fits the prices you set. Change them in the admin panel under Giveaways.'); s.nextAt = new Date(nextFriday(now)).toISOString(); return save(s); }
  const before = structuredClone(s);
  const { kind, item } = pick;
  s.logId = await ensureLog(guild.id, s.logId);
  // Without the role the giveaway still starts, and nobody is pinged
  const role = await ensureRole(guild.id, s.role).then(x => x.id, async err => { await tellOwner(`⚠️ This week's giveaway started without a ping: ${(err as Error).message}`); return ''; });
  if (role) s.role = role;
  const p: Prize = { n: s.n + 1, kind, id: item.id, name: cleanName(item.fullName), price: money(item.amount, item.currency), channelId: s.channelId, messageId: '', ends: new Date(nextFriday(now + 2 * DAY)).toISOString(), role };
  const turn = s.used[kind].filter(id => id !== item.id);
  const everything = (await launchItems()).filter(i => fits(s, kind, i));
  Object.assign(s, { n: p.n, current: p, nextAt: p.ends, skip: 0, next: kind === 'script' ? 'mlo' : 'script', used: { ...s.used, [kind]: everything.every(i => i.id === item.id || turn.includes(i.id)) ? [item.id] : [...turn, item.id] } });
  await save(s);
  try {
    const sent = await discord<{ id: string; mention_roles?: string[] }>('POST', `/channels/${p.channelId}/messages`, { ...openMessage(p, 0), allowed_mentions: { roles: role ? [role] : [] }, nonce: `giveaway-${p.n}`, enforce_nonce: true });
    p.messageId = sent.id;
    await save(s);
    if (role && !sent.mention_roles?.includes(role)) await tellOwner(`⚠️ The giveaway started in <#${p.channelId}>, but nobody was pinged. ${MAY_PING}`);
  } catch (err) {
    console.error('[Giveaway] Start:', err);
    if (!(err instanceof DiscordError && err.status >= 400 && err.status < 500)) return; // not sure it arrived: the next check looks for it
    Object.assign(s, before, { logId: s.logId, role: s.role });
    await save(s);
    await tellOwner(`❌ The giveaway could not be posted in <#${p.channelId}>: ${err.message}. Give the bot View Channel, Send Messages and Embed Links there. I'll keep trying until 10 PM.`);
    throw err;
  }
}

/** Discord didn't confirm the post. Look if it is there after all. */
async function findLost(s: State): Promise<void> {
  const p = s.current!;
  const all = await discord<{ id: string; components?: unknown[] }[]>('GET', `/channels/${p.channelId}/messages?limit=50`);
  const found = all.find(m => JSON.stringify(m.components ?? []).includes(`"gw_in:${p.n}"`));
  if (found) p.messageId = found.id;
  else { s.current = null; s.next = p.kind; s.used[p.kind] = s.used[p.kind].filter(id => id !== p.id); s.nextAt = new Date(nextFriday(Date.now())).toISOString(); await tellOwner('❌ This week\'s giveaway did not reach Discord. You can start it yourself in the admin panel.'); }
  await save(s);
}

/** Somebody who is still in the server and didn't win this one before. */
async function pickWinner(p: Past, logId: string): Promise<string | null> {
  const { guild } = await findGuild();
  const all = [...await entrants(p, logId)].filter(id => !p.winners.includes(id));
  p.entered = Math.max(p.entered, all.length + p.winners.length);
  const order = all.map(id => ({ id, key: mac(`winner:${p.n}:${p.messageId}:${id}`) })).sort((a, b) => (a.key < b.key ? -1 : 1));
  for (const { id } of order) {
    const here = await patient(() => discord('GET', `/guilds/${guild!.id}/members/${id}`)).then(() => true, err => { if (err instanceof DiscordError && err.status === 404) return false; throw err; });
    if (here) return id;
  }
  return null;
}
async function announce(p: Past, winner: string): Promise<void> {
  p.winners.push(winner);
  p.claimBy = new Date(Date.now() + CLAIM_TIME).toISOString();
  const sent = await discord<{ id: string }>('POST', `/channels/${p.channelId}/messages`, { ...winMessage(p), allowed_mentions: { users: [winner] }, nonce: `winner-${p.n}-${p.winners.length}`, enforce_nonce: true });
  p.winMessageId = sent.id;
}

async function finish(s: State): Promise<void> {
  const p: Past = { ...s.current!, entered: 0, winners: [] };
  const winner = await pickWinner(p, s.logId);
  if (winner) await announce(p, winner); else p.closed = true;
  s.past.push(p);
  s.current = null;
  await save(s);
  await edit(p.channelId, p.messageId, endedMessage(p));
}

async function another(s: State, p: Past): Promise<void> {
  const old = p.winMessageId, loser = p.winners.at(-1);
  const winner = p.winners.length < MOST_WINNERS ? await pickWinner(p, s.logId) : null;
  if (winner) await announce(p, winner); else p.closed = true;
  await save(s);
  if (old) await edit(p.channelId, old, { flags: V2, components: [box(GRAY, text(`<@${loser}> didn't claim ${the(p)} in time.`))] });
  await edit(p.channelId, p.messageId, endedMessage(p));
}

let running: Promise<void> | null = null;
/** Runs with the regular checks, every 15 minutes. Does nothing when nothing has to happen. */
export const giveawayTick = (): Promise<void> => (running ??= tick().finally(() => { running = null; }));
let lastCount = '';
async function tick(): Promise<void> {
  if (!live()) return;
  const now = Date.now();
  const s0 = await shown();
  const over = s0.current && now >= new Date(s0.current.ends).getTime();
  const lost = s0.current && !s0.current.messageId;
  const due = s0.on && !!s0.nextAt && now >= new Date(s0.nextAt).getTime();
  const late = s0.past.some(p => !p.claimed && !p.closed && now > new Date(p.claimBy!).getTime());
  if (!over && !lost && !due && !late) {
    // Keeps the number right when somebody's press didn't make it into the message
    if (!s0.current) return;
    const count = (await entrants(s0.current, s0.logId)).size;
    if (lastCount !== `${s0.current.n}:${count}`) { await edit(s0.current.channelId, s0.current.messageId, openMessage(s0.current, count)); lastCount = `${s0.current.n}:${count}`; }
    return;
  }
  const s = await load();
  const before = s.current?.n;
  if (s.current && !s.current.messageId) await findLost(s);
  if (s.current && Date.now() >= new Date(s.current.ends).getTime()) {
    // Somebody may have pressed in the last second
    if (Date.now() - new Date(s.current.ends).getTime() < 60_000) await sleep(5000);
    await finish(s);
  }
  for (const p of s.past.filter(x => !x.claimed && !x.closed && Date.now() > new Date(x.claimBy!).getTime())) await another(s, p);
  if (s.on && !s.current && s.nextAt && Date.now() >= new Date(s.nextAt).getTime()) {
    if (Date.now() - new Date(s.nextAt).getTime() > LATE) { s.nextAt = new Date(nextFriday(Date.now())).toISOString(); await save(s); }
    else await start(s, Date.now());
  }
  if (s.current?.n !== before) await bellAgain(s);
}

// ── Admin panel ───────────────────────────────────────────────────────────────

export interface GiveawaySettings { on: boolean; channelId: string; scriptMin: number; scriptMax: number; mloMax: number }
const fail = (message: string) => new DiscordError(0, 0, message);
const onlyLive = () => { if (!live()) throw fail('This is a test version of the site. Do this on flakedev.com.'); };

export async function giveawayPanel() {
  const s = await shown();
  const items = await launchItems();
  const next = choose(s, items);
  const { guild } = await findGuild();
  const entered = s.current?.messageId ? await entrants(s.current, s.logId).then(a => a.size, () => null) : null;
  const url = (p: Prize) => `https://discord.com/channels/${guild?.id}/${p.channelId}/${p.messageId}`;
  const names = await Promise.all(s.past.slice(-4).map(async p => (p.winners.length ? discord<{ username: string }>('GET', `/users/${p.winners.at(-1)}`).then(u => u.username, () => 'someone') : '')));
  return {
    pinged: s.role && guild ? await roleCount(guild.id, s.role) : null,
    bell: s.bell && `https://discord.com/channels/${guild?.id}/${s.bell.channelId}/${s.bell.messageId}`,
    settings: { on: s.on, channelId: s.channelId, scriptMin: s.scriptMin, scriptMax: s.scriptMax, mloMax: s.mloMax } satisfies GiveawaySettings,
    scripts: items.filter(i => fits(s, 'script', i)).length, mlos: items.filter(i => fits(s, 'mlo', i)).length,
    current: s.current && { name: s.current.name, kind: word(s.current.kind), ends: s.current.ends, entered, link: url(s.current) },
    next: next && { id: next.item.id, name: cleanName(next.item.fullName), kind: word(next.kind), price: money(next.item.amount, next.item.currency), at: s.nextAt || new Date(nextFriday(Date.now())).toISOString() },
    past: s.past.slice(-4).map((p, i) => ({ n: p.n, name: p.name, entered: p.entered, winner: names[i], state: p.claimed ? 'claimed' : p.closed ? 'closed' : 'waiting', link: url(p) })).reverse(),
  };
}

export async function saveGiveaways(w: GiveawaySettings): Promise<string | undefined> {
  onlyLive();
  const s = await load();
  const turnedOn = w.on && !s.on;
  Object.assign(s, w);
  if (!w.on) {
    // Nobody should sign up for something that isn't coming
    if (s.bell) await discord('DELETE', `/channels/${s.bell.channelId}/messages/${s.bell.messageId}`).catch(err => console.error('[Giveaway] Button:', String(err)));
    s.bell = null;
    return void await save(s);
  }
  const { guild } = await findGuild();
  if (!guild) throw fail('The bot is not in your server.');
  const pick = choose(s, await launchItems());
  if (!pick) throw fail('Nothing in your store fits these prices.');
  const warnings: string[] = [];
  await letBotPost(w.channelId).catch(err => { console.error('[Giveaway] Access:', String(err)); warnings.push('The bot could not check its own permissions in that channel. Make sure it may send messages there.'); });
  s.logId = await ensureLog(guild.id, s.logId).catch(() => { throw fail('The bot needs the Manage Channels permission, to make a hidden channel where it keeps the entries.'); });
  const role = await ensureRole(guild.id, s.role);
  s.role = role.id;
  if (!s.current) { if (turnedOn || !s.nextAt) s.nextAt = new Date(nextFriday(Date.now())).toISOString(); } else s.nextAt = s.current.ends;
  await save(s);
  // The same message stays when it's still there
  const there = s.bell?.channelId === s.channelId && await discord('PATCH', `/channels/${s.bell.channelId}/messages/${s.bell.messageId}`, bellMessage(s, await roleCount(guild.id, s.role))).then(() => true, err => { if (err instanceof DiscordError && err.status === 404) return false; throw err; });
  if (!there) await sendBell(s, guild.id);
  const rights = BigInt((await discord<{ id: string; permissions?: string }[]>('GET', '/users/@me/guilds')).find(g => g.id === guild.id)?.permissions ?? '0');
  const boss = !!(rights & (1n << 3n));
  if (!boss && !(rights & (1n << 17n))) warnings.push(`The bot may not ping the Giveaways role yet. ${MAY_PING}`);
  if (!boss && !(rights & (1n << 28n))) warnings.push('The bot may not give people the Giveaways role yet. In Discord, open Server Settings, Roles, the bot\'s role, and turn on Manage Roles.');
  const [me, roles] = await Promise.all([discord<{ id: string }>('GET', '/users/@me'), discord<Role[]>('GET', `/guilds/${guild.id}/roles`)]);
  const mine = (await discord<{ roles?: string[] }>('GET', `/guilds/${guild.id}/members/${me.id}`)).roles ?? [];
  const at = (ids: string[]) => Math.max(0, ...roles.filter(x => ids.includes(x.id)).map(x => x.position ?? 0));
  if (at([s.role]) >= at(mine)) warnings.push('The bot can\'t give people the Giveaways role, because that role is above the bot. In Server Settings, Roles, drag the bot\'s role above Giveaways.');
  // A real prize code is made and removed again, so a problem shows up now and not when somebody won
  if (turnedOn) await createPrize(`${PRIZE}TEST-${Date.now().toString(36).toUpperCase()}`, pick.item.id, 'Test of the giveaways').then(id => deleteCoupon(id)).catch(err => { warnings.push(`The test prize code did not work: ${(err as Error).message}`); });
  return warnings.join(' ') || undefined;
}

export async function giveawayAction(action: 'start' | 'end' | 'skip' | 'reroll', n = 0): Promise<void> {
  onlyLive();
  const s = await load();
  if (action === 'start') {
    if (!s.on) throw fail('Turn the giveaways on first.');
    if (s.current) throw fail('There is one running already.');
    await start(s, Date.now());
    return bellAgain(s);
  }
  if (action === 'end') {
    if (!s.current?.messageId) throw fail('There is no giveaway running.');
    await finish(s);
    return bellAgain(s);
  }
  if (action === 'skip') { s.skip += 1; return save(s); }
  const p = s.past.find(x => x.n === n);
  if (!p || p.claimed || p.closed) throw fail('This one is already claimed or closed.');
  return another(s, p);
}
