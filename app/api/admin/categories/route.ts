import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { changeCategories, viewCategories } from '@/lib/category-locks';
import { discord, DiscordError, inviteLink } from '@/lib/discord';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const ID = /^\d{1,20}$/;
const problem = (err: unknown) => {
  console.error('[Categories]', err);
  const text = err instanceof DiscordError ? (err.status ? `Discord said: ${err.message}` : err.message) : 'Something went wrong. Try again.';
  return NextResponse.json({ error: text }, { status: 502 });
};

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const guild = req.nextUrl.searchParams.get('guild') ?? '';
  if (!ID.test(guild)) return NextResponse.json({ error: 'Pick a server first.' }, { status: 400 });
  try {
    const [view, app] = await Promise.all([viewCategories(guild), discord<{ id: string }>('GET', '/applications/@me')]);
    return NextResponse.json({ ...view, invite: `${inviteLink(app.id)}&guild_id=${guild}` });
  } catch (err) { return problem(err); }
}

// Body: { action: 'lock' | 'unlock', guild, ids }
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const ids = Array.isArray(body.ids) ? body.ids.filter((x: unknown) => typeof x === 'string' && ID.test(x)).slice(0, 50) : [];
  if (!['lock', 'unlock'].includes(body.action) || !ID.test(body.guild) || ids.length === 0) return NextResponse.json({ error: 'Tick a category first.' }, { status: 400 });
  try {
    return NextResponse.json({ ok: true, ...(await changeCategories(body.guild, ids, body.action === 'lock')) });
  } catch (err) { return problem(err); }
}
