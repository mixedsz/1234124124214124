import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { autoSettings, saveAutoSettings } from '@/lib/auto-launch';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const ID = /^\d{17,20}$/;

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try { return NextResponse.json(await autoSettings()); }
  catch (err) { console.error('[Auto launch]', err); return NextResponse.json({ error: 'Could not load this. Refresh the page in a minute.' }, { status: 502 }); }
}

// Body: { on, channelId }
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const b = await req.json().catch(() => ({}));
  if (typeof b.on !== 'boolean' || (b.on && !ID.test(b.channelId))) return NextResponse.json({ error: 'Pick a channel first.' }, { status: 400 });
  try { await saveAutoSettings(b.on, ID.test(b.channelId) ? b.channelId : ''); return NextResponse.json({ ok: true }); }
  catch (err) { console.error('[Auto launch]', err); return NextResponse.json({ error: 'Not saved. Try again.' }, { status: 502 }); }
}
