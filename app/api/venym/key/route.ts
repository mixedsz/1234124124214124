import { NextRequest, NextResponse } from 'next/server';
import { claimOrder, orderNumber, orderOfBasket } from '@/lib/venym-orders';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const tries = new Map<string, { n: number; until: number }>();
function tooMany(ip: string) {
  const now = Date.now();
  if (tries.size > 5000) tries.clear();
  const t = tries.get(ip);
  if (!t || t.until < now) { tries.set(ip, { n: 1, until: now + 600_000 }); return false; }
  return ++t.n > 40;
}

// Body: { order: "tbx-..." } or { basket: the buyer's own basket }. Gives the license keys that were paid for.
export async function POST(req: NextRequest) {
  const answer = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  if (tooMany(req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown')) return answer({ error: 'That was a lot of tries. Wait 10 minutes.' }, 429);
  const b = await req.json().catch(() => ({}));
  let order = orderNumber(b?.order);
  if (!order) {
    if (typeof b?.basket !== 'string' || !/^[\w-]{8,80}$/.test(b.basket)) return answer({ error: 'Enter your order number. It starts with tbx-.' }, 400);
    order = await orderOfBasket(b.basket);
    if (!order) return answer({ wait: true });
  }
  const result = await claimOrder(order);
  return 'error' in result ? answer({ error: result.error }, result.status) : answer(result);
}
