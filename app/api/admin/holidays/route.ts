import { after, NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { readHolidayRecords, syncHoliday, viewHolidays, writeHolidaySettings } from '@/lib/holiday-sync';
import { syncShop } from '@/lib/shop';
import { cleanSettings } from '@/lib/holidays';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const { settings, records } = await viewHolidays();
    return NextResponse.json({ settings, records });
  } catch {
    return NextResponse.json({ error: 'Could not load the holiday settings. Try again.' }, { status: 502 });
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const settings = cleanSettings(await req.json().catch(() => null));
  try {
    await writeHolidaySettings(settings);
    const record = await syncHoliday();
    // Shows the new code in the scripts channel right away. The 15 minute check does it otherwise
    if (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production') after(() => syncShop().catch(err => console.error('[Shop after holiday]', err)));
    return NextResponse.json({ settings, records: await readHolidayRecords(), problem: record?.problem ?? null });
  } catch (err) {
    console.error('[Holiday settings]', err);
    return NextResponse.json({ error: 'Could not save. Try again.' }, { status: 502 });
  }
}
