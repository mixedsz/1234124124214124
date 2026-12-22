import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { connectBot, discord, DiscordError, GUILD_ID, readBotConfig, setupReviews, sweepChannel } from '@/lib/discord';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const [app, channels, config] = await Promise.all([
      discord<{ name: string; interactions_endpoint_url: string | null }>('GET', '/applications/@me'),
      discord<{ id: string; name: string; type: number; position: number }[]>('GET', `/guilds/${GUILD_ID}/channels`),
      readBotConfig(),
    ]);
    return NextResponse.json({
      name: app.name,
      connected: app.interactions_endpoint_url === `${req.nextUrl.origin}/api/discord/interactions`,
      channels: channels.filter(c => c.type === 0).sort((a, b) => a.position - b.position).map(c => ({ id: c.id, name: c.name })),
      config,
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof DiscordError ? err.message : 'Could not load the bot settings. Try again.' }, { status: 502 });
  }
}

// Body: { action: 'setup', channelId, resultsChannelId, lock } or { action: 'sweep' }
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  try {
    if (body.action === 'sweep') return NextResponse.json(await sweepChannel());
    const id = /^\d{17,20}$/;
    if (body.action !== 'setup' || !id.test(body.channelId) || !id.test(body.resultsChannelId)) {
      return NextResponse.json({ error: 'Pick a channel first.' }, { status: 400 });
    }
    await connectBot(req.nextUrl.origin);
    const warning = await setupReviews(body.channelId, body.resultsChannelId, body.lock === true);
    return NextResponse.json({ ok: true, warning });
  } catch (err) {
    console.error('[Bot setup]', err);
    if (err instanceof DiscordError) return NextResponse.json({ error: `Discord said: ${err.message}` }, { status: 502 });
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 502 });
  }
}
