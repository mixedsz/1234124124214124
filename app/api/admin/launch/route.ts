import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { activeOffer } from '@/lib/holiday-sync';
import { launchDraft, launchItems, launchVideos, LOOKS } from '@/lib/launch';
import { LINE_MAX } from '@/lib/drop';
import { bannerLine, introText, miniText, money, shopConfig } from '@/lib/shop';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// No parameters: the scripts to choose from. ?id=&look=&update=1: the finished post for one of them
export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const q = req.nextUrl.searchParams;
  try {
    if (!q.has('id')) {
      const [items, offer, config] = await Promise.all([launchItems(true), activeOffer(), shopConfig()]);
      const videos = await launchVideos(items);
      return NextResponse.json({ look: items.length % LOOKS.length, items: items.map(i => ({ video: videos[i.id], short: introText(i.pkg.description), mini: miniText(i.pkg.description), line: bannerLine(i.pkg.description, LINE_MAX), id: i.id, name: i.fullName, mlo: i.mlo ? { spots: i.mlo.spots } : null, price: money(i.amount, i.currency) })), offer, tickets: config.tickets ?? '' });
    }
    const channel = q.get('channel') ?? '';
    const look = q.get('look') ?? '';
    const made = await launchDraft((q.get('id') ?? '').split('-').map(Number), {
      look: /^[0-2]$/.test(look) ? Number(look) : undefined, video: q.get('video') ?? '', lines: q.getAll('line'), update: q.get('update') === '1',
      channel: /^\d{17,20}$/.test(channel) ? channel : undefined,
    });
    return made ? NextResponse.json(made) : NextResponse.json({ error: 'That isn\'t in the store anymore.' }, { status: 404 });
  } catch (err) {
    console.error('[Launch]', err);
    return NextResponse.json({ error: 'Could not read the store. Try again in a minute.' }, { status: 502 });
  }
}
