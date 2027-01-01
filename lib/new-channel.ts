import 'server-only';
import emojis from '@/data/emojis.json';
import { channelName, channelSlug, DOTS, usualDot } from '@/lib/channel-name';
import { discord, DiscordError, inviteLink, type Overwrite } from '@/lib/discord';

// Makes channels where people read and react, but can't write in any way.

interface Channel { id: string; name: string; type: number; position: number; parent_id?: string | null; permission_overwrites?: Overwrite[] }
interface Role { id: string; permissions: string; managed?: boolean; tags?: { bot_id?: string } }
const bit = (n: number) => 1n << BigInt(n);
const ADMIN = bit(3);
const MAY = bit(6) | bit(16); // add reactions, read older messages
// Every way to get words or files into a channel
const WRITE: [bigint, string][] = [
  [bit(11), 'Send Messages'], [bit(35), 'Create Public Threads'], [bit(36), 'Create Private Threads'], [bit(38), 'Send Messages in Threads'],
  [bit(31), 'Use Application Commands'], [bit(50), 'Use External Apps'], [bit(46), 'Send Voice Messages'], [bit(49), 'Create Polls'],
  [bit(39), 'Use Activities'], [bit(12), 'Send Text-to-Speech Messages'], [bit(15), 'Attach Files'], [bit(14), 'Embed Links'],
];
const NO = WRITE.reduce((n, [b]) => n | b, 0n);
const BOT = bit(10) | bit(11) | bit(14) | bit(15) | MAY;

const read = (guildId: string) => Promise.all([
  discord<Channel[]>('GET', `/guilds/${guildId}/channels`),
  discord<{ id: string; permissions?: string }[]>('GET', '/users/@me/guilds').then(all => all.find(g => g.id === guildId)),
]);
const rightsOf = (guild?: { permissions?: string }) => { const p = BigInt(guild?.permissions ?? '0'); return p & ADMIN ? ~0n : p; };
const lacking = (rights: bigint) => [[bit(4), 'Manage Channels'] as const, [bit(28), 'Manage Roles'] as const].filter(([b]) => !(rights & b)).map(([, name]) => name);

export async function channelForm(guildId: string) {
  const [channels, guild] = await read(guildId);
  const app = await discord<{ id: string }>('GET', '/applications/@me');
  return {
    dot: usualDot(channels.map(c => c.name)), needs: lacking(rightsOf(guild)), invite: `${inviteLink(app.id)}&guild_id=${guildId}`,
    categories: channels.filter(c => c.type === 4).sort((a, b) => a.position - b.position).map(c => ({ id: c.id, name: c.name })),
  };
}

const known = new Set(emojis.flatMap(g => g.emojis.map(e => e[0])));
export interface NewChannel { emoji: string; dot: string; name: string; category: string; news: boolean; topic: string }

export async function makeChannel(guildId: string, c: NewChannel): Promise<{ id: string; name: string; link: string; warning?: string }> {
  const fail = (text: string) => new DiscordError(0, 0, text);
  if (!channelSlug(c.name)) throw fail('Write a name with letters or numbers.');
  if (c.emoji && !known.has(c.emoji)) throw fail('Pick the emoji from the list, so it shows right on every phone.');
  if (!DOTS.includes(c.dot)) throw fail('Choose what goes between the emoji and the name.');
  const [[channels, guild], roles, me] = await Promise.all([read(guildId), discord<Role[]>('GET', `/guilds/${guildId}/roles`), discord<{ id: string }>('GET', '/users/@me')]);
  const rights = rightsOf(guild), needs = lacking(rights);
  if (needs.length) throw fail(`The bot needs the ${needs.join(' and ')} permission first.`);
  const parent = c.category ? channels.find(x => x.id === c.category && x.type === 4) : undefined;
  if (c.category && !parent) throw fail('That category does not exist anymore.');
  const name = channelName(c.emoji, c.dot, c.name);
  if (channels.some(x => x.name === name && (x.parent_id ?? '') === c.category)) throw fail(`There already is a channel called ${name} there.`);

  // Who sees the channel follows its category. Everyone who sees it can react, and nobody can write
  const bots = new Set(roles.filter(r => r.tags?.bot_id).map(r => r.id));
  const list = new Map((parent?.permission_overwrites ?? []).map(o => [o.id, { ...o }]));
  for (const o of list.values()) if (o.id !== me.id && !bots.has(o.id)) { o.allow = String(BigInt(o.allow) & ~NO); o.deny = String(BigInt(o.deny) & ~MAY); }
  const everyone = list.get(guildId) ?? { id: guildId, type: 0, allow: '0', deny: '0' };
  // Discord only lets a bot give or take what it has itself
  list.set(guildId, { ...everyone, allow: String(BigInt(everyone.allow) | (MAY & rights)), deny: String(BigInt(everyone.deny) | (NO & rights)) });
  const own = list.get(me.id) ?? { id: me.id, type: 1, allow: '0', deny: '0' };
  list.set(me.id, { ...own, allow: String(BigInt(own.allow) | (BOT & rights)), deny: String(BigInt(own.deny) & ~BOT) });

  const body = { name, type: c.news ? 5 : 0, parent_id: parent?.id ?? null, permission_overwrites: [...list.values()], ...(c.topic.trim() && { topic: c.topic.trim().slice(0, 1024) }) };
  const made = await discord<{ id: string; name: string }>('POST', `/guilds/${guildId}/channels`, body).catch(err => {
    if (err instanceof DiscordError && c.news && err.status === 400) throw fail('Discord did not accept an announcement channel. Your server needs Community turned on for those (Server Settings, Enable Community). Or make a text channel.');
    if (err instanceof DiscordError && err.code === 30013) throw fail('Your server has the most channels Discord allows (500). Delete one first.');
    if (err instanceof DiscordError && err.code === 50013) throw fail('Discord did not allow it. In Server Settings, Roles, move the bot\'s role above your other roles, then try again.');
    throw err;
  });
  // Something the bot doesn't have can't be taken away here. That only matters when another role has it
  const open = WRITE.filter(([b]) => !(rights & b) && roles.some(r => !r.tags?.bot_id && !(BigInt(r.permissions ?? 0) & ADMIN) && (BigInt(r.permissions ?? 0) & b))).map(([, n]) => n);
  return {
    id: made.id, name: made.name, link: `https://discord.com/channels/${guildId}/${made.id}`,
    ...(open.length && { warning: `One thing is left open: some roles still have ${open.join(', ')} there. The bot can only block what it may do itself, so turn that on for the bot's role in Server Settings, Roles, and make the channel again.` }),
  };
}
