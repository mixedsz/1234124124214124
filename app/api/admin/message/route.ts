import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { discord, DiscordError, findGuild } from '@/lib/discord';
import { NO_PING, sendVideo } from '@/lib/launch';
import { cleanMessage, fromDiscord, messageProblems, toDiscord, type Emoji } from '@/lib/message';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const ID = /^\d{17,20}$/;
const LINK = /^https:\/\/(?:\w+\.)?discord(?:app)?\.com\/channels\/\d+\/(\d{17,20})\/(\d{17,20})\/?$/;

const explain = (err: unknown) => {
  if (!(err instanceof DiscordError)) { console.error('[Message]', err); return 'Something went wrong. Try again.'; }
  if (err.code === 50001) return 'The bot can\'t see that channel. In Discord, give the bot "View Channel" there.';
  if (err.code === 50013) return 'The bot isn\'t allowed to post there. In Discord, give the bot "Send Messages" and "Embed Links" in that channel.';
  if (err.code === 10008) return 'That message doesn\'t exist anymore.';
  return `Discord said: ${err.message}`;
};

const emojisOf = async (guildId: string): Promise<Emoji[]> =>
  (await discord<{ id: string; name: string; animated?: boolean; available?: boolean }[]>('GET', `/guilds/${guildId}/emojis`))
    .filter(e => e.available !== false && e.name).map(e => ({ id: e.id, name: e.name, animated: !!e.animated }));

// GET: the server's emojis and roles, for the picker and the preview
export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const { guild } = await findGuild(req.nextUrl.searchParams.get('guild'));
    if (!guild) return NextResponse.json({ emojis: [], roles: [], ai: false });
    const [emojis, roles] = await Promise.all([
      emojisOf(guild.id),
      discord<{ id: string; name: string; color: number; position: number }[]>('GET', `/guilds/${guild.id}/roles`),
    ]);
    return NextResponse.json({
      emojis, ai: !!process.env.ANTHROPIC_API_KEY,
      roles: roles.filter(r => r.id !== guild.id).sort((a, b) => b.position - a.position).map(({ id, name, color }) => ({ id, name, color })),
    });
  } catch (err) {
    return NextResponse.json({ error: explain(err) }, { status: 502 });
  }
}

// Body: { action: 'send', channelId, draft }, { action: 'edit', channelId, messageId, draft } or { action: 'open', link }
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const b = await req.json().catch(() => ({}));
  const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
  try {
    if (b.action === 'open') {
      const m = String(b.link ?? '').trim().match(LINK);
      if (!m) return bad('Paste a message link. In Discord, right-click the message and choose Copy Message Link.');
      const [message, me] = await Promise.all([
        discord<{ author: { id: string }; content: string; embeds: unknown[] }>('GET', `/channels/${m[1]}/messages/${m[2]}`),
        discord<{ id: string }>('GET', '/users/@me'),
      ]);
      const draft = fromDiscord(message);
      if (!draft.content && draft.embeds.length === 0) return bad('Discord doesn\'t let the bot read that message. Use a screenshot of it instead.');
      return NextResponse.json({ draft, channelId: m[1], messageId: m[2], mine: message.author.id === me.id });
    }

    if (b.action !== 'send' && b.action !== 'edit') return bad('Unknown action.');
    if (!ID.test(b.channelId)) return bad('Pick a channel first.');
    if (b.action === 'edit' && !ID.test(b.messageId)) return bad('That message can\'t be edited.');
    const draft = cleanMessage(b.draft);
    const { guild_id } = await discord<{ guild_id: string }>('GET', `/channels/${b.channelId}`);
    const emojis = await emojisOf(guild_id).catch(() => []);
    const problems = messageProblems(draft, emojis);
    if (problems.length) return bad(problems[0]);
    const body = toDiscord(draft, emojis);
    const sent = b.action === 'send'
      ? await discord<{ id: string; mention_everyone?: boolean }>('POST', `/channels/${b.channelId}/messages`, body)
      : await discord<{ id: string; mention_everyone?: boolean }>('PATCH', `/channels/${b.channelId}/messages/${b.messageId}`, body);
    // The message is up at this point, so anything below is only a note
    const wantsPing = b.action === 'send' && draft.ping && /@(everyone|here)\b/.test(draft.content);
    const notes = [
      wantsPing && !sent.mention_everyone && NO_PING,
      b.action === 'send' && draft.video && !(await sendVideo(b.channelId, draft.video)) && 'The video could not be sent under it.',
    ].filter(Boolean);
    return NextResponse.json({ warning: notes.join(' ') || undefined, messageId: sent.id, link: `https://discord.com/channels/${guild_id}/${b.channelId}/${sent.id}` });
  } catch (err) {
    return NextResponse.json({ error: explain(err) }, { status: 502 });
  }
}
