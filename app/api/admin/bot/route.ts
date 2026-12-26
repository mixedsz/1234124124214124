import { after, NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { addNewCommands, connectBot, discord, DiscordError, findGuild, inviteLink, botConfig, setupReviews, sweepChannel, updateEmbed } from '@/lib/discord';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const [app, { guild, guilds }, config] = await Promise.all([
      discord<{ id: string; name: string; interactions_endpoint_url: string | null }>('GET', '/applications/@me'),
      findGuild(req.nextUrl.searchParams.get('guild')),
      botConfig(),
    ]);
    const channels = guild ? await discord<{ id: string; name: string; type: number; position: number; parent_id?: string | null }[]>('GET', `/guilds/${guild.id}/channels`) : [];
    // Same order as Discord's own channel list: loose channels first, then each category
    const order = (a: { position: number; id: string }, b: { position: number; id: string }) => a.position - b.position || (BigInt(a.id) < BigInt(b.id) ? -1 : 1);
    const text = channels.filter(c => c.type === 0 || c.type === 5).sort(order);
    const inside = (parent: string | null) => text.filter(c => (c.parent_id ?? null) === parent).map(c => ({ id: c.id, name: c.name, news: c.type === 5 }));
    const groups = [{ name: '', channels: inside(null) }, ...channels.filter(c => c.type === 4).sort(order).map(c => ({ name: c.name, channels: inside(c.id) }))];
    const connected = app.interactions_endpoint_url === `${req.nextUrl.origin}/api/discord/interactions`;
    if (connected && guild) after(() => addNewCommands(app.id, guild.id).catch(err => console.error('[Bot commands]', err)));
    return NextResponse.json({
      name: app.name,
      invite: inviteLink(app.id),
      guild: guild && { id: guild.id, name: guild.name },
      guilds,
      connected,
      groups: groups.filter(g => g.channels.length > 0),
      config,
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof DiscordError ? err.message : 'Could not load the bot settings. Try again.' }, { status: 502 });
  }
}

// Body: { action: 'setup', channelId, resultsChannelId ('' = website only), lock, embed },
//       { action: 'embed', embed } or { action: 'sweep' }
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  try {
    if (body.action === 'sweep') return NextResponse.json(await sweepChannel());
    if (body.action === 'embed') {
      await updateEmbed(body.embed);
      return NextResponse.json({ ok: true });
    }
    const id = /^\d{17,20}$/;
    if (body.action !== 'setup' || !id.test(body.channelId) || (body.resultsChannelId !== '' && !id.test(body.resultsChannelId))) {
      return NextResponse.json({ error: 'Pick a channel first.' }, { status: 400 });
    }
    const { guild_id } = await discord<{ guild_id: string }>('GET', `/channels/${body.channelId}`);
    await connectBot(req.nextUrl.origin, guild_id);
    const warning = await setupReviews(body.channelId, body.resultsChannelId, body.lock === true, body.embed);
    return NextResponse.json({ ok: true, warning });
  } catch (err) {
    console.error('[Bot setup]', err);
    if (err instanceof DiscordError) return NextResponse.json({ error: `Discord said: ${err.message}` }, { status: 502 });
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 502 });
  }
}
