import 'server-only';
import { getBasket } from '@/lib/tebex';
import { tebexAdmin } from '@/lib/tebex-admin';
import { getVenymPackages, isVenym } from '@/lib/products';
import { licenseDays } from '@/lib/venym-length';
import { venym, venymReady, type VenymState } from '@/lib/venym';

interface Payment { id: number; status: string; email?: string; player?: { name?: string }; packages?: { id: number; name: string; quantity?: number }[] }
export interface OrderKey { key: string; days: number; used: boolean; ended: boolean }
export type Claim = { keys: OrderKey[]; order: string } | { wait: true } | { error: string; status: number };

// Tebex also has short numbers for payments, which are easy to guess. Only the long order number is accepted.
const ORDER = /tbx-[a-z0-9]+(?:-[a-z0-9]+)*/i;
export const orderNumber = (text: unknown) => (typeof text === 'string' ? text.slice(0, 5000).match(ORDER)?.[0] ?? null : null);

const HELP = 'Your order is safe. Send us your order number in Discord and we sort it out.';

async function findPayment(order: string): Promise<Payment | null> {
  try {
    const p = await tebexAdmin<Payment>('GET', `/payments/${encodeURIComponent(order)}`);
    return p && Number.isInteger(p.id) ? p : null;
  } catch (err) {
    if (/HTTP 404/.test((err as Error).message)) return null;
    throw err;
  }
}

/** Checks with Tebex what was paid for, and lets the bot make the keys. The same order always gives the same keys. */
export async function claimOrder(order: string): Promise<Claim> {
  try {
    const p = await findPayment(order);
    if (!p) return { error: 'We can’t find that order. Copy the whole order number from the email Tebex sent you. It starts with tbx-.', status: 404 };
    if (/refund|chargeback|cancel|declin/i.test(p.status)) return { error: 'This order was refunded or not paid, so it has no key.', status: 409 };
    if (p.status !== 'Complete') return { wait: true };

    const current = await getVenymPackages();
    const bought = (p.packages ?? []).flatMap(x => {
      const now = current.find(c => c.id === x.id);
      return now || isVenym(x.name) ? [{ days: licenseDays(x.name) ?? licenseDays(now?.name), count: Math.max(1, Number(x.quantity) || 1), name: x.name }] : [];
    });
    if (!bought.length) return { error: 'There is no Venym license in this order. Scripts are in your Cfx.re account.', status: 404 };
    const unclear = bought.find(b => b.days === null);
    if (unclear) {
      console.error(`[Venym] The package "${unclear.name}" has no length in its name, so no key could be made for ${order}`);
      return { error: HELP, status: 502 };
    }
    if (!venymReady()) return { error: HELP, status: 502 };
    const keys = await venym<OrderKey[]>('order', { order: String(p.id), ref: order, buyer: p.player?.name ?? '', items: bought.map(({ days, count }) => ({ days, count })) });
    if (keys.every(k => k.ended)) return { error: 'The key of this order was ended. Ask us in Discord if that is a mistake.', status: 409 };
    return { keys, order };
  } catch (err) {
    console.error('[Venym] Could not make the key:', err);
    return { error: `The bot that makes your key is not answering right now. Try again in a few minutes. ${HELP}`, status: 502 };
  }
}

/** The order number of a paid basket. Null while the payment is not finished. */
export async function orderOfBasket(ident: string): Promise<string | null> {
  const basket = await getBasket(ident);
  return basket?.complete ? orderNumber(JSON.stringify(basket.links ?? {})) ?? orderNumber(JSON.stringify(basket)) : null;
}

/** Once a day: keys of payments that were refunded or charged back stop working. */
export async function endRefunded(): Promise<number> {
  if (!venymReady() || !process.env.TEBEX_SECRET_KEY) return 0;
  const { licenses } = await venym<VenymState>('state');
  const recent = Date.now() - 180 * 864e5; // banks accept chargebacks for months
  const orders = new Map((licenses ?? []).filter(l => l.order && l.ref && l.state !== 'ended' && l.at > recent).map(l => [l.order!, l.ref!]));
  let ended = 0;
  for (const [id, ref] of [...orders].slice(0, 300)) {
    const p = await findPayment(ref);
    if (p && String(p.id) === id && /refund|chargeback/i.test(p.status)) ended += await venym<number>('refund', { order: id });
  }
  return ended;
}
