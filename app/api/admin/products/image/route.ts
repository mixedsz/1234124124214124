import { put } from '@vercel/blob';
import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

// The browser shrinks pictures to WebP first (see products-tab.tsx)
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const data = Buffer.from(await req.arrayBuffer());
  if (data.length > 4_000_000) return NextResponse.json({ error: 'That picture is too big.' }, { status: 413 });
  if (data.subarray(0, 4).toString() !== 'RIFF' || data.subarray(8, 12).toString() !== 'WEBP') {
    return NextResponse.json({ error: 'That file is not a picture I can use.' }, { status: 400 });
  }
  try {
    const { url } = await put('products/picture.webp', data, { access: 'public', addRandomSuffix: true, contentType: 'image/webp' });
    return NextResponse.json({ url });
  } catch {
    return NextResponse.json({ error: 'The picture could not be uploaded. Try again.' }, { status: 502 });
  }
}
