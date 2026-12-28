import { NextResponse } from 'next/server';
import { autoLaunch } from '@/lib/auto-launch';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Called by Vercel every day at 7 PM New York time (see vercel.json). Before that hour, or when today's post is out, it does nothing
let lastRun = 0;
export async function GET() {
  if (Date.now() - lastRun < 20_000) return NextResponse.json({ ok: true });
  lastRun = Date.now();
  try {
    console.log('[Auto launch]', await autoLaunch());
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Auto launch]', err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
