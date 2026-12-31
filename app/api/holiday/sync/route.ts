import { NextResponse } from 'next/server';
import { HOLIDAY_FILES, syncHoliday } from '@/lib/holiday-sync';
import { SHOP_FILE, syncShop } from '@/lib/shop';
import { AUTO_FILE } from '@/lib/auto-launch';
import { LOCKS_FILE } from '@/lib/category-locks';
import { MLO_FILE } from '@/lib/mlo/store';
import { tidyStore } from '@/lib/store';
import { endRefunded } from '@/lib/venym-orders';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Run once a day by Vercel (see vercel.json). It only carries out what the owner switched on,
// and never does anything twice, so calling it by hand has no effect.
let lastRun = 0;

export async function GET() {
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') return NextResponse.json({ ok: true, skipped: true });
  if (Date.now() - lastRun < 600_000) return NextResponse.json({ ok: true, skipped: true });
  lastRun = Date.now();
  // On its own, so a problem with the bot never stops the holidays
  await endRefunded().catch(err => console.error('[Venym] Could not check refunds:', err));
  try {
    await syncHoliday();
    await syncShop().catch(err => console.error('[Discord shop]', err));
    await tidyStore([...HOLIDAY_FILES, 'reviews.json', 'showcase-video.json', 'config/discord-bot.json', SHOP_FILE, 'config/docs-pages.json', 'config/featured-servers.json', 'config/products.json', MLO_FILE, AUTO_FILE, LOCKS_FILE, 'config/site.json']);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[Holiday]', err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
