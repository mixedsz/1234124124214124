import { NextResponse } from 'next/server';
import { publicHoliday } from '@/lib/holiday-sync';

export const dynamic = 'force-dynamic';

export async function GET() {
  const holiday = await publicHoliday().catch(() => null);
  return NextResponse.json(holiday, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' } });
}
