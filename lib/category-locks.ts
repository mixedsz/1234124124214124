import 'server-only';
import { discord, DiscordError, inviteLink, lockChannel, pooled, unlockChannel, type LockContext, type Overwrite } from '@/lib/discord';
import { readJson, writeJson } from '@/lib/store';

// Locks whole Discord categories: hides them from everyone except admins, and moves them, with their channels, to the bottom of the list.
// What it was like before is saved first, so unlocking puts everything back.

export const LOCKS_FILE = 'config/discord-locks.json';
interface Saved { above: string[]; channels: Record<string, Overwrite[]>; hidden?: boolean } // above = the categories that were over it. hidden = locked since locking also hides
type Locks = Record<string, Saved>;
const readLocks = async (): Promise<Locks> => (await readJson<Locks>(LOCKS_FILE)) ?? {};

interface Channel { id: string; name: string; type: number; position: number; parent_id?: string | null; permission_overwrites?: Overwrite[] }
const CATEGORY = 4;
const VIEW = 1n << 10n, MANAGE_CHANNELS = 1n << 4n, MANAGE_ROLES = 1n << 28n, ADMIN = 1n << 3n;
const byPosition = (a: Channel, b: Channel) => a.position - b.position || (BigInt(a.id) < BigInt(b.id) ? -1 : 1);
const readChannels = (guildId: string) => discord<Channel[]>('GET', `/guilds/${guildId}/channels`);

/** The permissions the bot still needs, in Discord's own words. */
async function missing(guildId: string): Promise<string[]> {
  const guild = (await discord<{ id: string; permissions?: string }[]>('GET', '/users/@me/guilds')).find(g => g.id === guildId);
  if (!guild) throw new DiscordError(0, 0, 'The bot is not in that server.');
  const has = BigInt(guild.permissions ?? '0');
  if (has & ADMIN) return [];
  return [...(has & MANAGE_CHANNELS ? [] : ['Manage Channels']), ...(has & MANAGE_ROLES ? [] : ['Manage Roles'])];
}

export async function viewCategories(guildId: string) {
  const [channels, locks, needs] = await Promise.all([readChannels(guildId), readLocks(), missing(guildId)]);
  return {
    needs,
    categories: channels.filter(c => c.type === CATEGORY).sort(byPosition).map(c => ({
      id: c.id, name: c.name, locked: !!locks[c.id], hidden: (BigInt(c.permission_overwrites?.find(o => o.id === guildId)?.deny ?? 0) & VIEW) !== 0n,
      channels: channels.filter(x => x.parent_id === c.id).sort(byPosition).map(x => x.name),
    })),
  };
}

const stopAfter = 32_000; // the panel waits 45 seconds for an answer

/** Locks or unlocks the chosen categories. It is safe to run again: what is done already is skipped. */
export async function changeCategories(guildId: string, ids: string[], lock: boolean): Promise<{ done: string[]; warning?: string }> {
  const started = Date.now();
  const needs = await missing(guildId);
  if (needs.length) {
    const { id } = await discord<{ id: string }>('GET', '/applications/@me');
    throw new DiscordError(0, 0, `The bot needs the ${needs.join(' and ')} permission first. Open ${inviteLink(id)}&guild_id=${guildId} and press Authorize, then try again.`);
  }
  const [me, roles, channels, locks] = await Promise.all([
    discord<{ id: string }>('GET', '/users/@me'),
    discord<LockContext['roles']>('GET', `/guilds/${guildId}/roles`),
    readChannels(guildId), readLocks(),
  ]);
  const order = channels.filter(c => c.type === CATEGORY).sort(byPosition);
  const chosen = order.filter(c => ids.includes(c.id) && (lock || locks[c.id]));
  if (chosen.length === 0) throw new DiscordError(0, 0, lock ? 'That category does not exist anymore.' : 'That category is not locked by the bot.');
  const inside = (list: Channel[], id: string) => list.filter(c => c.parent_id === id);

  if (lock) {
    // Saved before anything changes. For what was locked already, the first saved permissions are the real ones
    for (const c of chosen) {
      const old = locks[c.id];
      const now = Object.fromEntries([c, ...inside(channels, c.id)].map(x => [x.id, x.permission_overwrites ?? []]));
      locks[c.id] = { above: old?.above ?? order.slice(0, order.indexOf(c)).map(x => x.id), channels: { ...now, ...old?.channels }, hidden: true };
    }
    await writeJson(LOCKS_FILE, locks);
  }

  const context: LockContext = { guildId, meId: me.id, roles, hide: true };
  const failed: string[] = [];
  let late = false;
  const each = (list: Channel[], category: string) => pooled(list, 4, async c => {
    if (Date.now() - started > stopAfter) { late = true; return; }
    try {
      if (lock) await lockChannel(c.id, context, c.permission_overwrites);
      // A channel made after locking gets what its category had
      else await unlockChannel(c.id, guildId, locks[category].channels[c.id] ?? locks[category].channels[category], c.permission_overwrites ?? [], locks[category].hidden ? 'hide' : 'voice');
    } catch (err) {
      if (!(err instanceof DiscordError)) throw err;
      if (err.status === 404) return;
      console.error(`[Lock] ${c.name}:`, err);
      failed.push(c.name);
    }
  });
  // The categories first: Discord gives channels that follow their category the same permissions by itself
  for (const c of chosen) await each([c], c.id);
  const after = await readChannels(guildId);
  for (const c of chosen) await each(lock ? inside(after, c.id) : after.filter(x => x.parent_id === c.id || (x.id !== c.id && locks[c.id].channels[x.id])), c.id); // also one that was dragged out since

  // The channels move along with their category
  const rest = order.filter(c => !chosen.includes(c)).map(c => c.id);
  if (lock) rest.push(...chosen.map(c => c.id));
  else for (const c of chosen) {
    // Under the closest category that was over it before
    const over = [...locks[c.id].above].reverse().find(id => rest.includes(id));
    rest.splice(over ? rest.indexOf(over) + 1 : 0, 0, c.id);
  }
  let stuck = '';
  await discord('PATCH', `/guilds/${guildId}/channels`, rest.map((id, position) => ({ id, position })))
    .catch(err => { if (!(err instanceof DiscordError)) throw err; stuck = err.message; });

  const problem = [
    late && 'There are a lot of channels in there, so it is not finished yet. Do it once more and it continues.',
    failed.length > 0 && `Discord did not allow it in ${failed.slice(0, 8).map(n => `#${n}`).join(', ')}${failed.length > 8 ? ` and ${failed.length - 8} more` : ''}. In Server Settings, Roles, move the bot's role above your other roles and make sure it can see those channels. Then do it once more.`,
    stuck && `They could not be moved (${stuck}).`,
  ].filter(Boolean).join(' ');
  if (!lock && !late && !failed.length) {
    for (const c of chosen) delete locks[c.id];
    await writeJson(LOCKS_FILE, locks);
  }
  return { done: chosen.map(c => c.name), ...(problem && { warning: problem }) };
}

/** /lock and /unlock in Discord. */
export async function categoryCommand(guildId: string, id: string, lock: boolean): Promise<string> {
  const { done, warning } = await changeCategories(guildId, [id], lock);
  return `${warning ? '⚠️' : '✅'} **${done[0]}** ${lock ? 'is locked. Members can\'t see it anymore, and it is at the bottom of the channel list for you.' : 'is unlocked. Members see it again, and it is back where it was.'}${warning ? `\n${warning}` : ''}`;
}
