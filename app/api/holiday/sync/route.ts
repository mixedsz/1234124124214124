import { NextResponse } from 'next/server';
import { HOLIDAY_FILES, syncHoliday } from '@/lib/holiday-sync';
import { tidyStore } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Run once a day by Vercel (see vercel.json). It only carries out what the owner switched on,
// and never does anything twice, so calling it by hand has no effect.
let lastRun = 0;

export async function GET() {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') return NextResponse.json({ ok: true, skipped: true });
  if (Date.now() - lastRun < 600_000) return NextResponse.json({ ok: true, skipped: true });
  lastRun = Date.now();
  try {
    await syncHoliday();
    await tidyStore([...HOLIDAY_FILES, 'reviews.json', 'showcase-video.json', 'config/discord-bot.json', 'config/docs-pages.json', 'config/featured-servers.json', 'config/products.json', 'config/site.json']);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Holiday]', err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
