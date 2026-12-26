import { NextRequest, NextResponse } from 'next/server';
import { launchPicture, readArt } from '@/lib/launch';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// The picture on top of a launch post. Public, because Discord has to load it, and it only shows what is in the store
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const look = req.nextUrl.searchParams.get('look') ?? '0';
  if (!/^\d{1,12}(-\d{1,12}){0,2}$/.test(id) || !/^[0-3]$/.test(look)) return new NextResponse(null, { status: 404 });
  try {
    const made = await launchPicture(id.split('-').map(Number), Number(look), req.nextUrl.searchParams.get('video') === '1', readArt(id, req.nextUrl.searchParams.get('a'), req.nextUrl.searchParams.get('k')));
    return made
      ? new NextResponse(new Uint8Array(made.png), { headers: { 'Content-Type': 'image/png', 'Cache-Control': made.done ? 'public, max-age=86400, s-maxage=604800' : 'public, max-age=60, s-maxage=60' } })
      : new NextResponse(null, { status: 404 });
  } catch (err) {
    console.error('[Launch picture]', err);
    return new NextResponse(null, { status: 503 });
  }
}
