import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { discord, DiscordError } from '@/lib/discord';
import { money, publishShop, readShop, removeShop, shopConfig, shopItems, shopPicture, syncShop } from '@/lib/shop';
import { cleanEdits, DEFAULT_NOTE, NOTE_MAX, placeOf } from '@/lib/shop-list';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// ?picture=0 is the banner, 1 and up are the groups
export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const config = await shopConfig();
    const wanted = req.nextUrl.searchParams.get('picture');
    if (wanted !== null) {
      const png = await shopPicture(config.edits, Number(wanted));
      return png ? new NextResponse(new Uint8Array(png), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=600' } }) : new NextResponse(null, { status: 404 });
    }
    const [{ items }, shop] = await Promise.all([shopItems(config.edits, true), readShop(config.edits, true)]);
    return NextResponse.json({
      channelId: config.channelId ?? '', posted: !!config.messageId, behind: !!config.messageId && config.drawn !== shop.print, updatedAt: config.updatedAt ?? null, edits: config.edits,
      note: config.note ?? DEFAULT_NOTE, tickets: config.tickets ?? '',
      print: shop.print, offer: shop.offer, pictures: shop.sections.length + 1,
      items: items.map(i => {
        const auto = placeOf({ id: i.id, name: i.pkg.name, price: i.before, category: i.pkg.category?.name ?? '' });
        return { id: i.id, fullName: i.fullName, price: money(i.amount, i.currency), auto: { name: auto.name, group: auto.group, show: auto.show } };
      }),
    });
  } catch (err) {
    console.error('[Shop]', err);
    return NextResponse.json({ error: 'Could not load the scripts channel. Try again.' }, { status: 502 });
  }
}

// Body: { action: 'publish', channelId, edits, note, tickets } or { action: 'remove' } or { action: 'sync' }
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  try {
    if (body.action === 'remove') {
      await removeShop();
      return NextResponse.json({ ok: true });
    }
    if (body.action === 'sync') {
      if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== 'production') return NextResponse.json({ ok: true });
      return NextResponse.json({ ok: true, updated: await syncShop() });
    }
    if (body.action !== 'publish' || !/^\d{17,20}$/.test(body.channelId)) return NextResponse.json({ error: 'Pick a channel first.' }, { status: 400 });
    const note = typeof body.note === 'string' ? body.note.replace(/\r\n?/g, '\n').trim().slice(0, NOTE_MAX) : undefined;
    const tickets = /^\d{17,20}$/.test(body.tickets) ? String(body.tickets) : undefined;
    // The menus only work when Discord sends clicks to this version of the website
    const app = await discord<{ interactions_endpoint_url: string | null }>('GET', '/applications/@me');
    if (app.interactions_endpoint_url !== `${req.nextUrl.origin}/api/discord/interactions`) {
      return NextResponse.json({ error: 'The bot isn\'t connected to this address, so the menus would not work. Open the admin panel on flakedev.com, and turn the bot on under Reviews channel first.' }, { status: 409 });
    }
    return NextResponse.json({ ok: true, ...(await publishShop(body.channelId, cleanEdits(body.edits), note, tickets)) });
  } catch (err) {
    console.error('[Shop]', err);
    if (err instanceof DiscordError) return NextResponse.json({ error: err.status ? `Discord said: ${err.message}` : err.message }, { status: 502 });
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 502 });
  }
}
