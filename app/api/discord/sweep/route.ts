import { NextResponse } from 'next/server';
import { sweepChannel } from '@/lib/discord';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Called on a schedule by Vercel (see vercel.json). It takes no input and only ever
// tidies the configured reviews channel, so calling it by hand does no harm.
let lastRun = 0;

export async function GET() {
  // Test (preview) deployments must not act on the real Discord server
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') return NextResponse.json({ ok: true, skipped: true });
  if (Date.now() - lastRun < 20_000) return NextResponse.json({ ok: true, skipped: true });
  lastRun = Date.now();
  try {
    await sweepChannel();
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Discord sweep]', err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
