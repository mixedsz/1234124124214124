import { del } from '@vercel/blob';
import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { readProductEdits, writeProductEdits } from '@/lib/products';

export const dynamic = 'force-dynamic';

const uploaded = (url: string) => /^https:\/\/[^/]+\.blob\.vercel-storage\.com\/products\//.test(url);

// Body: { id, description: string | null, images: string[] }. null / empty = use what Tebex has
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const b = await req.json().catch(() => ({}));
  const id = String(b.id ?? '');
  if (!/^\d{1,12}$/.test(id)) return NextResponse.json({ error: 'Product not found.' }, { status: 400 });
  const description = typeof b.description === 'string' ? b.description.slice(0, 60_000) : undefined;
  const images = (Array.isArray(b.images) ? b.images : []).map(String).filter((u: string) => /^https:\/\//.test(u)).slice(0, 12);
  try {
    const edits = await readProductEdits();
    const before = edits[id]?.images ?? [];
    if (description === undefined && images.length === 0) delete edits[id];
    else edits[id] = { ...(description !== undefined && { description }), ...(images.length > 0 && { images }) };
    await writeProductEdits(edits);
    const gone = before.filter(u => uploaded(u) && !images.includes(u));
    if (gone.length) await del(gone).catch(() => {});
    return NextResponse.json({ edit: edits[id] ?? null });
  } catch (err) {
    console.error('[Products]', err);
    return NextResponse.json({ error: 'Could not reach storage, so nothing was saved. Try again.' }, { status: 502 });
  }
}
