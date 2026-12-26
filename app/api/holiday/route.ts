import { after, NextResponse } from 'next/server';
import { publicHoliday } from '@/lib/holiday-sync';
import { syncShopSoon } from '@/lib/shop';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET() {
  // Every page visit asks this, so it's also where the Discord scripts message is kept the same as the store
  after(syncShopSoon);
  const holiday = await publicHoliday().catch(() => null);
  return NextResponse.json(holiday, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' } });
}
