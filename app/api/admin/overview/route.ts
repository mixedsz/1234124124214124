import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { getPackages } from '@/lib/tebex';

export const dynamic = 'force-dynamic';

async function tebex(path: string) {
  const secret = process.env.TEBEX_SECRET_KEY;
  if (!secret) return { error: 'Add TEBEX_SECRET_KEY in Vercel to see this.' };
  try {
    const res = await fetch(`https://plugin.tebex.io${path}`, { headers: { 'X-Tebex-Secret': secret }, cache: 'no-store' });
    if (!res.ok) return { error: `Tebex returned an error (HTTP ${res.status}).` };
    const raw = await res.json();
    return { data: Array.isArray(raw) ? raw : raw.data ?? [] };
  } catch {
    return { error: 'Tebex could not be reached.' };
  }
}

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const [payments, coupons, products] = await Promise.all([tebex('/payments?limit=100'), tebex('/coupons'), getPackages()]);
  const set = (name: string) => !!process.env[name];
  return NextResponse.json({
    payments,
    coupons,
    products: products.map(p => ({ id: p.id, name: p.name, image: p.image, category: p.category?.name, price: p.total_price, base: p.base_price, discount: p.discount, currency: p.currency })),
    setup: [
      { name: 'BLOB_READ_WRITE_TOKEN', what: 'Saving docs, reviews and settings', ok: set('BLOB_READ_WRITE_TOKEN') },
      { name: 'TEBEX_SECRET_KEY', what: 'Sales, orders and coupons', ok: set('TEBEX_SECRET_KEY') },
      { name: 'DISCORD_BOT_TOKEN', what: 'The review bot', ok: set('DISCORD_BOT_TOKEN') },
      { name: 'ANTHROPIC_API_KEY', what: 'AI-written documentation', ok: set('ANTHROPIC_API_KEY') },
    ],
  });
}
