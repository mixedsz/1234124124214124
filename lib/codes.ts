import 'server-only';
import type { ActiveCode } from '@/lib/code-text';
import { activeOffer } from '@/lib/holiday-sync';
import { cachedJson, writeJson } from '@/lib/store';
import { listCoupons, PRIZE, type Coupon } from '@/lib/tebex-admin';

// The discount codes that work in the store right now, and which one goes under new launch posts.

/** '' = the holiday code when one is running, 'off' = never, or a code. */
export const LAUNCH_CODE_FILE = 'config/launch-code.json';
export const launchCodeChoice = async () => (await cachedJson<{ code?: string }>(LAUNCH_CODE_FILE).catch(() => null))?.code ?? '';
export const saveLaunchCode = (code: string) => writeJson(LAUNCH_CODE_FILE, { code });

interface Found extends ActiveCode { packages: number[]; categories: number[]; minimum: number }
const yes = (v: unknown) => v === true || v === 1 || v === 'true' || v === '1';
const numbers = (v: unknown) => (Array.isArray(v) ? v.map(Number).filter(Number.isFinite) : []);
const time = (v: unknown) => { const t = typeof v === 'string' && v ? new Date(v).getTime() : NaN; return Number.isFinite(t) ? t : 0; };

function readCoupon(c: Coupon, currency: string, now: number): Found | null {
  const d = c.discount ?? {}, x = c.expire ?? {};
  const percent = Number(d.percentage) || 0, amount = Number(d.value) || 0;
  const isPercent = d.type ? d.type === 'percentage' : percent > 0;
  if (!c.code || !(isPercent ? percent : amount) || c.username || c.code.toUpperCase().startsWith(PRIZE)) return null; // made for one customer: never for everyone
  const ends = yes(x.expire_never) ? 0 : time(x.date);
  const uses = x.redeem_unlimited === undefined || yes(x.redeem_unlimited) ? Infinity : Number(x.limit ?? Infinity);
  if ((ends && ends <= now) || uses <= 0 || time(c.start_date) > now) return null;
  const packages = numbers(c.effective?.packages), categories = numbers(c.effective?.categories), minimum = Number(c.minimum) || 0;
  const price = (n: number) => { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: n % 1 ? 2 : 0 }).format(n); } catch { return `${n} ${currency}`; } };
  return {
    code: c.code, off: isPercent ? `${percent}%` : price(amount), ...(ends && { ends: new Date(ends).toISOString() }), holiday: false, packages, categories, minimum,
    note: [
      ends ? `ends ${new Date(ends).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/New_York' })}` : 'no end date',
      Number.isFinite(uses) && `up to ${uses} uses`, (packages.length || categories.length) && 'only for some products', minimum > 0 && `from ${price(minimum)}`,
      c.basket_type === 'subscription' && 'only for subscriptions',
    ].filter(Boolean).join(', '),
  };
}

async function find(currency: string): Promise<Found[]> {
  const [coupons, offer] = await Promise.all([listCoupons(), activeOffer().catch(() => null)]);
  const now = Date.now();
  return coupons.flatMap(c => readCoupon(c, currency, now) ?? [])
    .map(c => (offer && c.code.toUpperCase() === offer.code.toUpperCase() ? { ...c, holiday: true, ends: offer.ends } : c))
    .sort((a, b) => Number(b.holiday) - Number(a.holiday));
}
const plain = ({ code, off, ends, note, holiday }: Found): ActiveCode => ({ code, off, ends, note, holiday });
export const activeCodes = async (currency: string) => (await find(currency)).map(plain);

/** The code for a launch post of these products, or null. Never breaks the post. */
export async function launchCode(items: { id: number; category?: number; price: number }[], currency: string): Promise<ActiveCode | null> {
  try {
    const choice = await launchCodeChoice();
    if (choice === 'off') return null;
    const c = (await find(currency)).find(x => (choice ? x.code === choice : x.holiday));
    if (!c || c.note.includes('only for subscriptions')) return null;
    const limited = c.packages.length > 0 || c.categories.length > 0;
    const fits = items.every(i => !limited || c.packages.includes(i.id) || (i.category !== undefined && c.categories.includes(i.category)));
    return fits && items.reduce((n, i) => n + i.price, 0) >= c.minimum ? plain(c) : null;
  } catch (err) { console.error('[Launch code]', err); return null; }
}
