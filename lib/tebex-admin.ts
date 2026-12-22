import 'server-only';

// Tebex Plugin API: the only official way to manage a store from outside.
// https://docs.tebex.io/plugin/endpoints
export async function tebexAdmin<T>(method: string, path: string, body?: unknown): Promise<T> {
  const secret = process.env.TEBEX_SECRET_KEY;
  if (!secret) throw new Error('Add TEBEX_SECRET_KEY in Vercel first.');
  const res = await fetch(`https://plugin.tebex.io${path}`, {
    method,
    headers: { 'X-Tebex-Secret': secret, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error_message ?? data.message ?? data.error ?? `Tebex returned an error (HTTP ${res.status}).`);
  return (data?.data ?? data) as T;
}

export interface Coupon { id: number; code: string }
export interface GiftCard { id: number; code: string; balance: { starting: string; remaining: string; currency: string }; note?: string; void?: boolean }

export interface NewCoupon {
  code: string;
  type: 'percentage' | 'amount';
  value: number;
  /** Last moment it works, UTC. Empty = never expires */
  expires?: Date;
  /** Total uses. Empty = unlimited */
  uses?: number;
  /** Uses per customer. Empty = unlimited */
  perCustomer?: number;
  subscriptions?: boolean;
  note?: string;
}

const utc = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');

export const createCoupon = (c: NewCoupon) =>
  tebexAdmin<Coupon>('POST', '/coupons', {
    code: c.code,
    effective_on: 'basket',
    discount_type: c.type,
    ...(c.type === 'percentage' ? { discount_percentage: c.value } : { discount_amount: c.value }),
    redeem_unlimited: c.uses ? 'false' : 'true',
    ...(c.uses && { expire_limit: c.uses }),
    expire_never: c.expires ? 'false' : 'true',
    ...(c.expires && { expire_date: utc(c.expires) }),
    basket_type: c.subscriptions ? 'both' : 'single',
    minimum: 0,
    redeem_limit: c.perCustomer ?? 0,
    note: c.note ?? 'Created in the website admin panel',
  });

export const deleteCoupon = (id: number) => tebexAdmin<void>('DELETE', `/coupons/${id}`);

export const createGiftCard = (amount: number, note: string, expires?: Date) =>
  tebexAdmin<GiftCard>('POST', '/gift-cards', { amount, note, ...(expires && { expires_at: utc(expires) }) });

export const voidGiftCard = (id: number) => tebexAdmin<GiftCard>('DELETE', `/gift-cards/${id}`);
