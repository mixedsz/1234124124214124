import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { DiscordError } from '@/lib/discord';
import { channelForm, makeChannel } from '@/lib/new-channel';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const ID = /^\d{1,20}$/;
const problem = (err: unknown) => {
  console.error('[Channels]', err);
  return NextResponse.json({ error: err instanceof DiscordError ? (err.status ? `Discord said: ${err.message}` : err.message) : 'Something went wrong. Try again.' }, { status: 502 });
};

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const guild = req.nextUrl.searchParams.get('guild') ?? '';
  if (!ID.test(guild)) return NextResponse.json({ error: 'Pick a server first.' }, { status: 400 });
  try { return NextResponse.json(await channelForm(guild)); } catch (err) { return problem(err); }
}

// Body: { guild, emoji, dot, name, category, news, topic }
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const b = await req.json().catch(() => ({}));
  const text = (v: unknown) => (typeof v === 'string' ? v : '');
  if (!ID.test(text(b.guild)) || (b.category && !ID.test(text(b.category)))) return NextResponse.json({ error: 'Pick a server first.' }, { status: 400 });
  try {
    return NextResponse.json(await makeChannel(b.guild, { emoji: text(b.emoji), dot: text(b.dot), name: text(b.name), category: text(b.category), news: b.news === true, topic: text(b.topic) }));
  } catch (err) { return problem(err); }
}
