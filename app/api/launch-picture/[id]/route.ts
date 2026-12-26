import { NextRequest, NextResponse } from 'next/server';
import { launchPicture } from '@/lib/launch';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

// The picture on top of a launch post. Public, because Discord has to load it, and it only shows what is in the store
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const look = req.nextUrl.searchParams.get('look') ?? '0';
  if (!/^\d{1,12}(-\d{1,12}){0,2}$/.test(id) || !/^[0-3]$/.test(look)) return new NextResponse(null, { status: 404 });
  try {
    const png = await launchPicture(id.split('-').map(Number), Number(look), req.nextUrl.searchParams.get('video') === '1');
    return png
      ? new NextResponse(new Uint8Array(png), { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400, s-maxage=604800' } })
      : new NextResponse(null, { status: 404 });
  } catch (err) {
    console.error('[Launch picture]', err);
    return new NextResponse(null, { status: 503 });
  }
}
