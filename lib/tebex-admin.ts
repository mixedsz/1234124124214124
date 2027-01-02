import 'server-only';

// Tebex Plugin API: the only official way to manage a store from outside.
// https://docs.tebex.io/plugin/endpoints
export async function tebexAdmin<T>(method: string, path: string, body?: unknown): Promise<T> {
  const data = await request(method, path, body);
  return (data?.data ?? data) as T;
}

async function request(method: string, path: string, body?: unknown) {
  const secret = process.env.TEBEX_SECRET_KEY;
  if (!secret) throw new Error('Add TEBEX_SECRET_KEY in Vercel first.');
  const res = await fetch(`https://plugin.tebex.io${path}`, {
    method,
    headers: { 'X-Tebex-Secret': secret, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(12_000),
  }).catch(() => { throw new Error('Tebex took too long to answer. Try again in a minute.'); });
  if (res.status === 429) throw new Error('Tebex is limiting requests right now. Wait a minute and try again.');
  if (res.status === 204) return undefined;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 403) throw new Error('Tebex did not accept TEBEX_SECRET_KEY. It should be the secret key of your game server in Tebex.');
    // Show every problem Tebex reports, not just the first
    const all = data.errors && typeof data.errors === 'object' ? Object.values(data.errors).flat().filter(x => typeof x === 'string').join(' ') : '';
    throw new Error(all || data.error_message || data.message || (typeof data.error === 'string' && data.error) || `Tebex returned an error (HTTP ${res.status}).`);
  }
  return data;
}

export interface Coupon {
  id: number; code: string; discount?: { type?: string; percentage?: number | string; value?: number | string };
  expire?: { redeem_unlimited?: unknown; expire_never?: unknown; limit?: number | string; date?: string };
  effective?: { packages?: unknown; categories?: unknown }; start_date?: string; minimum?: number | string; username?: string; basket_type?: string;
}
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
  /** Only for this product. Empty = the whole basket */
  product?: number;
  note?: string;
}

const utc = (d: Date) => d.toISOString().slice(0, 19).replace('T', ' ');

/** Every coupon. Tebex hands them out 25 at a time, so the rest are fetched together. */
export async function listCoupons(): Promise<Coupon[]> {
  const first = await request('GET', '/coupons?page=1');
  const last = Math.min(10, Number(first?.pagination?.lastPage) || 1);
  const rest = await Promise.all(Array.from({ length: last - 1 }, (_, i) => request('GET', `/coupons?page=${i + 2}`)));
  const all = [first, ...rest].flatMap(p => (Array.isArray(p?.data) ? (p.data as Coupon[]) : []));
  return [...new Map(all.map(c => [c.id, c])).values()];
}

/** Creates a code, then looks it up in Tebex to be sure it exists with the right discount. */
export async function createCoupon(c: NewCoupon): Promise<Coupon> {
  const same = (x: Coupon) => x.code?.toUpperCase() === c.code;
  if ((await listCoupons()).some(same)) throw new Error(`Your Tebex store already has a code called ${c.code}.`);
  await postCoupon(c);
  const made = (await listCoupons()).find(same);
  if (!made) throw new Error(`Tebex accepted ${c.code}, but it isn't in your coupon list. Check your Tebex dashboard before sharing it.`);
  const value = Number(c.type === 'percentage' ? made.discount?.percentage : made.discount?.value);
  if (Number.isFinite(value) && value !== c.value) {
    await deleteCoupon(made.id).catch(() => {});
    throw new Error(`Tebex saved ${c.code} with a different discount (${value}), so it was removed again. Create it in Tebex instead.`);
  }
  return made;
}

// Tebex's docs mark most of these as optional, but the live API rejects a coupon when some
// are missing (even the discount type that isn't used), so every field is always sent.
const postCoupon = (c: NewCoupon) => {
  const today = new Date().toISOString().slice(0, 10);
  return tebexAdmin<unknown>('POST', '/coupons', {
    code: c.code,
    effective_on: c.product ? 'package' : 'basket',
    packages: c.product ? [c.product] : [],
    categories: [],
    discount_type: c.type,
    discount_amount: c.type === 'amount' ? c.value : 0,
    discount_percentage: c.type === 'percentage' ? c.value : 0,
    redeem_unlimited: c.uses ? 'false' : 'true',
    expire_limit: c.uses ?? 1,
    expire_never: c.expires ? 'false' : 'true',
    expire_date: c.expires ? utc(c.expires) : today,
    start_date: today,
    basket_type: c.subscriptions ? 'both' : 'single',
    minimum: 0,
    discount_application_method: 0,
    redeem_limit: c.perCustomer ?? 0,
    note: c.note ?? 'Created in the website admin panel',
  });
};

/** Every prize code starts with this, so they never end up in a post. */
export const PRIZE = 'WIN-';

/** A code that makes one product free, once. Making the same one again changes nothing. Returns its Tebex number. */
const making = new Map<string, Promise<number>>();
export function createPrize(code: string, productId: number, note: string): Promise<number> {
  const now = making.get(code) ?? makePrize(code, productId, note).finally(() => making.delete(code));
  making.set(code, now);
  return now;
}
async function makePrize(code: string, productId: number, note: string): Promise<number> {
  const find = async () => {
    // Two servers can make it at the same moment. The oldest stays, so it is never worth two products
    const [first, ...extra] = (await listCoupons()).filter(c => c.code?.toUpperCase() === code).sort((a, b) => a.id - b.id);
    for (const c of extra) await deleteCoupon(c.id);
    return first;
  };
  let made = await find();
  if (!made) {
    const error = await postCoupon({ code, type: 'percentage', value: 100, uses: 1, expires: new Date(Date.now() + 30 * 86_400_000), note, product: productId }).then(() => null, err => err as Error);
    made = await find(); // also when it failed: a second press can have made it first
    if (!made) throw error ?? new Error('Tebex accepted the code, but it is not in your coupon list.');
  }
  // A free code for the whole store would be a disaster, so the limits are read back
  const packages = Array.isArray(made.effective?.packages) ? made.effective.packages.map(Number) : [];
  const once = ![true, 1, '1', 'true'].includes(made.expire?.redeem_unlimited as never);
  if (Number(made.discount?.percentage) !== 100 || packages.length !== 1 || packages[0] !== productId || !once) {
    await deleteCoupon(made.id);
    throw new Error('Tebex did not limit the code to one product and one use, so it was removed again.');
  }
  return made.id;
}

export const deleteCoupon = (id: number) => tebexAdmin<void>('DELETE', `/coupons/${id}`);

/** Creates a gift card, then reads it back from Tebex to be sure it exists. */
export async function createGiftCard(amount: number, note: string): Promise<GiftCard> {
  const card = await tebexAdmin<GiftCard>('POST', '/gift-cards', { amount, note });
  const made = card?.id ? await tebexAdmin<GiftCard>('GET', `/gift-cards/${card.id}`).catch(() => null) : null;
  if (!made?.code) throw new Error('Tebex did not confirm the gift card. Check your Tebex dashboard before trying again, so you don\'t make two.');
  return made;
}

export const voidGiftCard = (id: number) => tebexAdmin<GiftCard>('DELETE', `/gift-cards/${id}`);
