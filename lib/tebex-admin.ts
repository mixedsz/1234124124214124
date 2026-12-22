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

export interface Coupon { id: number; code: string; discount?: { type?: string; percentage?: number | string; value?: number | string } }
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

/** Every coupon: Tebex hands them out 25 at a time. */
export async function listCoupons(): Promise<Coupon[]> {
  const all: Coupon[] = [];
  for (let page = 1; page <= 20; page++) {
    const batch = await tebexAdmin<Coupon[]>('GET', `/coupons?page=${page}`);
    const fresh = Array.isArray(batch) ? batch.filter(c => !all.some(x => x.id === c.id)) : [];
    all.push(...fresh);
    if (fresh.length < 25) break;
  }
  return all;
}

/** Creates a code, then looks it up in Tebex to be sure it exists with the right discount. */
export async function createCoupon(c: NewCoupon): Promise<Coupon> {
  if ((await listCoupons()).some(x => x.code?.toUpperCase() === c.code)) throw new Error(`Your Tebex store already has a code called ${c.code}.`);
  await postCoupon(c);
  const made = (await listCoupons()).find(x => x.code?.toUpperCase() === c.code);
  if (!made) throw new Error(`Tebex accepted ${c.code}, but it isn't in your coupon list. Check your Tebex dashboard before sharing it.`);
  const value = Number(c.type === 'percentage' ? made.discount?.percentage : made.discount?.value);
  if (Number.isFinite(value) && value !== c.value) {
    await deleteCoupon(made.id).catch(() => {});
    throw new Error(`Tebex saved ${c.code} with a different discount (${value}), so it was removed again. Create it in Tebex instead.`);
  }
  return made;
}

const postCoupon = (c: NewCoupon) =>
  tebexAdmin<unknown>('POST', '/coupons', {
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

/** Creates a gift card, then reads it back from Tebex to be sure it exists. */
export async function createGiftCard(amount: number, note: string): Promise<GiftCard> {
  const card = await tebexAdmin<GiftCard>('POST', '/gift-cards', { amount, note });
  const made = card?.id ? await tebexAdmin<GiftCard>('GET', `/gift-cards/${card.id}`).catch(() => null) : null;
  if (!made?.code) throw new Error('Tebex did not confirm the gift card. Check your Tebex dashboard before trying again, so you don\'t make two.');
  return made;
}

export const voidGiftCard = (id: number) => tebexAdmin<GiftCard>('DELETE', `/gift-cards/${id}`);
