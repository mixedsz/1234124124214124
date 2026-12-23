import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { getPackages } from '@/lib/tebex';
import { listCoupons, tebexAdmin } from '@/lib/tebex-admin';
import { productEdits } from '@/lib/products';
import { productViews, ViewsProblem } from '@/lib/product-views';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const attempt = async (work: Promise<unknown>) => {
  try {
    const data = await work;
    return { data: Array.isArray(data) ? data : [] };
  } catch (err) {
    return { error: (err as Error).message };
  }
};

// Each tab asks only for its own part (?part=payments, coupons, products or views), so a slow answer
// from Tebex for one thing can never freeze the others.
export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const part = req.nextUrl.searchParams.get('part');

  if (part === 'coupons') return NextResponse.json({ coupons: await attempt(listCoupons()) });

  if (part === 'products') {
    const [products, edits] = await Promise.all([getPackages(), productEdits()]);
    return NextResponse.json({
      products: products.map(p => ({
        id: p.id, name: p.name, category: p.category?.name, price: p.total_price, base: p.base_price, discount: p.discount, currency: p.currency,
        image: edits[p.id]?.images?.[0] ?? p.image, tebexImage: p.image, tebexDescription: p.description, edit: edits[p.id] ?? null,
      })),
    });
  }

  if (part === 'views') {
    try {
      const views = await productViews();
      const names = views?.length ? new Map((await getPackages()).map(p => [p.id, p])) : null;
      return NextResponse.json({ on: !!views, views: (views ?? []).map(v => ({ ...v, name: names?.get(v.id)?.name ?? `Product ${v.id}`, image: names?.get(v.id)?.image })) });
    } catch (err) {
      if (!(err instanceof ViewsProblem)) console.error('[Product views]', err);
      return NextResponse.json({ on: true, views: [], problem: err instanceof ViewsProblem ? err.message : 'The visit counts could not be loaded. Refresh to try again.' });
    }
  }

  const set = (name: string) => !!process.env[name];
  return NextResponse.json({
    payments: await attempt(tebexAdmin('GET', '/payments?limit=100')),
    setup: [
      { name: 'BLOB_READ_WRITE_TOKEN', what: 'Saving docs, reviews and settings', ok: set('BLOB_READ_WRITE_TOKEN') },
      { name: 'TEBEX_SECRET_KEY', what: 'Sales, orders and coupons', ok: set('TEBEX_SECRET_KEY') },
      { name: 'DISCORD_BOT_TOKEN', what: 'The review bot', ok: set('DISCORD_BOT_TOKEN') },
    ],
  });
}
