import { createHash, timingSafeEqual } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { botConfig, sendGuide } from '@/lib/discord';
import { OWNER_DISCORD_ID } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

// For the optional always-on helper (discord-bot/). It proves itself with a hash of the bot token.
function allowed(req: NextRequest): boolean {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) return false;
  const expected = createHash('sha256').update(`helper:${token}`).digest();
  const given = Buffer.from(req.headers.get('x-helper-key') ?? '', 'hex');
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(req: NextRequest) {
  if (!allowed(req)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const config = await botConfig();
  return NextResponse.json({ channelId: config?.channelId ?? null, ownerId: OWNER_DISCORD_ID });
}

export async function POST(req: NextRequest) {
  if (!allowed(req)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const { userId, username } = await req.json().catch(() => ({}));
  const config = await botConfig();
  if (!config || !/^\d{17,20}$/.test(String(userId))) return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  return NextResponse.json({ messageId: await sendGuide(config.channelId, { id: String(userId), username: String(username ?? 'there').slice(0, 40) }) });
}
