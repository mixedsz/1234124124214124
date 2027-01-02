import { NextRequest, NextResponse } from 'next/server';
import { giveawayPicture } from '@/lib/giveaway';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// The banner of a giveaway. Public, because Discord has to load it, and it only shows what is in the store
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const entered = req.nextUrl.searchParams.get('e');
  if (!/^\d{1,12}$/.test(id) || (entered !== null && !/^\d{1,7}$/.test(entered))) return new NextResponse(null, { status: 404 });
  try {
    const made = await giveawayPicture(Number(id), entered, req.nextUrl.searchParams.get('k'));
    return made
      ? new NextResponse(new Uint8Array(made.png), { headers: { 'Content-Type': 'image/png', 'Cache-Control': made.done ? 'public, max-age=86400, s-maxage=604800' : 'public, max-age=60, s-maxage=60' } })
      : new NextResponse(null, { status: 404 });
  } catch (err) {
    console.error('[Giveaway picture]', err);
    return new NextResponse(null, { status: 503 });
  }
}
