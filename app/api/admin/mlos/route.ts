import { del } from '@vercel/blob';
import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { cleanMlo, readMlos, writeMlos } from '@/lib/mlo/store';
import { getPackages } from '@/lib/products';

export const dynamic = 'force-dynamic';

const LIMIT = 300;
const failed = () => NextResponse.json({ error: 'Could not reach storage, so nothing was saved. Try again.' }, { status: 502 });
const uploaded = (url?: string): url is string => /^https:\/\/[^/]+\.blob\.vercel-storage\.com\/products\//.test(url ?? '');

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const [mlos, packages] = await Promise.all([readMlos(), getPackages().catch(() => [])]);
    return NextResponse.json({ mlos, products: packages.map(p => ({ id: p.id, name: p.name, image: p.image ?? null, category: p.category?.name ?? '' })) });
  } catch {
    return NextResponse.json({ error: 'Could not load the MLOs. Try again.' }, { status: 502 });
  }
}

// Body: { mlos: [...] }. One with an id replaces that MLO, one without is new. One save for all of them
export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const sent: Record<string, unknown>[] = (Array.isArray(body.mlos) ? body.mlos : []).filter((m: unknown) => m && typeof m === 'object').slice(0, 50);
  if (!sent.length) return NextResponse.json({ error: 'Nothing to save.' }, { status: 400 });
  try {
    const mlos = await readMlos();
    const gone: string[] = [];
    const saved = [];
    for (const raw of sent) {
      const at = raw.id ? mlos.findIndex(m => m.id === raw.id) : -1;
      if (raw.id && at < 0) return NextResponse.json({ error: 'That MLO was deleted. Refresh the page.' }, { status: 404 });
      const mlo = cleanMlo(raw, mlos[at]);
      if (!mlo) return NextResponse.json({ error: 'An MLO needs a name and at least one location.' }, { status: 400 });
      if (at >= 0) { if (uploaded(mlos[at].image) && mlos[at].image !== mlo.image) gone.push(mlos[at].image!); mlos[at] = mlo; } else mlos.unshift(mlo);
      saved.push(mlo);
    }
    if (mlos.length > LIMIT) return NextResponse.json({ error: `The map holds up to ${LIMIT} MLOs.` }, { status: 400 });
    await writeMlos(mlos);
    if (gone.length) await del(gone).catch(() => {});
    return NextResponse.json({ mlos, saved });
  } catch (err) {
    console.error('[MLOs]', err);
    return failed();
  }
}

export async function DELETE(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const id = req.nextUrl.searchParams.get('id');
  try {
    const mlos = await readMlos();
    const mlo = mlos.find(m => m.id === id);
    if (!mlo) return NextResponse.json({ error: 'That MLO is already gone.' }, { status: 404 });
    const left = mlos.filter(m => m !== mlo);
    await writeMlos(left);
    if (uploaded(mlo.image)) await del(mlo.image).catch(() => {});
    return NextResponse.json({ mlos: left });
  } catch (err) {
    console.error('[MLOs]', err);
    return failed();
  }
}
