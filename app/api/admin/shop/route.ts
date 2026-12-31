import { after, NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { discord, DiscordError } from '@/lib/discord';
import { money, postOf, publishShop, readShops, removeShop, shopConfig, shopPicture, syncShop } from '@/lib/shop';
import { cleanEdits, DEFAULT_NOTES, isPost, NOTE_MAX, POSTS } from '@/lib/shop-list';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Test (preview) deployments must not act on the real Discord server by themselves
const live = () => !process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production';

// ?post=mlos&picture=0 is a message's banner, 1 and up are the groups
export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const config = await shopConfig();
    const wanted = req.nextUrl.searchParams.get('picture');
    if (wanted !== null) {
      const post = req.nextUrl.searchParams.get('post');
      const png = await shopPicture(config, isPost(post) ? post : 'scripts', Number(wanted));
      return png ? new NextResponse(new Uint8Array(png), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'private, max-age=600' } }) : new NextResponse(null, { status: 404 });
    }
    const { items, shops } = await readShops(config, true);
    return NextResponse.json({
      posts: Object.fromEntries(POSTS.map(({ key }) => {
        const saved = postOf(config, key);
        const shop = shops[key];
        return [key, {
          channelId: saved.channelId ?? '', posted: !!saved.messageId, behind: !!saved.messageId && saved.drawn !== shop.print && shop.sections.length > 0, updatedAt: saved.updatedAt ?? null,
          note: saved.note ?? DEFAULT_NOTES[key], print: shop.print, offer: shop.offer, pictures: shop.sections.length + 1,
        }];
      })),
      edits: config.edits, tickets: config.tickets ?? '',
      items: items.map(i => ({ id: i.id, fullName: i.fullName, price: money(i.amount, i.currency), auto: { name: i.auto.name, group: i.auto.group, show: i.auto.show, post: i.auto.post } })),
    });
  } catch (err) {
    console.error('[Shop]', err);
    return NextResponse.json({ error: 'Could not load the scripts channel. Try again.' }, { status: 502 });
  }
}

// Body: { action: 'publish', post, channelId, edits, note, tickets } or { action: 'remove', post } or { action: 'sync' }
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const others = () => { if (live()) after(() => syncShop().catch(err => console.error('[Shop] Other messages:', err))); };
  try {
    if (body.action !== 'sync' && !isPost(body.post)) return NextResponse.json({ error: 'Refresh this page and try again.' }, { status: 400 });
    if (body.action === 'remove') {
      await removeShop(body.post);
      if (body.post !== 'scripts') others(); // back to the scripts message
      return NextResponse.json({ ok: true });
    }
    if (body.action === 'sync') {
      if (!live()) return NextResponse.json({ ok: true });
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
    const result = await publishShop(body.post, body.channelId, cleanEdits(body.edits), note, tickets);
    others();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error('[Shop]', err);
    if (err instanceof DiscordError) return NextResponse.json({ error: err.status ? `Discord said: ${err.message}` : err.message }, { status: 502 });
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 502 });
  }
}
