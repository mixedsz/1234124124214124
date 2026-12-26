import Link from 'next/link';
import { getVenymPackages } from '@/lib/products';
import { licenseDays, licenseName } from '@/lib/venym-length';
import { PANEL } from './frame';
import { Shop, type Plan } from './shop';
import './pricing.css';

/** Prices come from the Venym category in Tebex, shortest license first. */
export async function getPlans(): Promise<Plan[]> {
  const packages = await getVenymPackages().catch(() => []);
  // Without a clear length the bot would not know which key to make
  return packages.flatMap(p => {
    const days = licenseDays(p.name);
    if (days === null) return [];
    // Worked out the same way as on the product cards
    const before = p.discount > 0 ? p.base_price : null;
    const price = before === null ? p.total_price : Math.max(0, p.base_price - p.discount);
    return [{ id: p.id, days, name: licenseName(days), image: p.image ?? null, price, before, currency: p.currency }];
  }).sort((a, b) => (a.days || Infinity) - (b.days || Infinity));
}

export const money = (n: number, currency: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency, ...(Number.isInteger(n) && { maximumFractionDigits: 0 }) }).format(n);

const HOW = [
  ['Pay with Tebex', 'Press Buy, log in with your FiveM account and pay in the Tebex checkout.'],
  ['Copy your key', 'It shows on your screen right after paying.'],
  ['Enter it in the panel', 'Pick your server, paste the key, and the bot is on.'],
];

export function Pricing({ plans }: { plans: Plan[] }) {
  const trial = PANEL ? <a className="v-button v-main" href={`${PANEL}/add`}>Start my free trial</a> : <span className="v-button v-soon">Opening soon</span>;
  return (
    <>
      {plans.length > 0 ? <Shop plans={plans} /> : <p className="v-none">Licenses are sold in our Discord right now. <a className="v-button v-second" href="/discord">Get a license in our Discord</a></p>}
      <div className="v-trial">
        <div><h3>Not sure yet? Try it free for 3 days.</h3><p>All 24 features, no payment and no key. What you set up is kept when you buy.</p></div>
        {trial}
      </div>
      {plans.length > 0 && <>
        <ol className="v-how" aria-label="How buying works">{HOW.map(([name, text], i) => <li key={name}><span aria-hidden="true">{i + 1}</span><div><h3>{name}</h3><p>{text}</p></div></li>)}</ol>
        <p className="v-after"><Link href="/venym/key">Lost your key?</Link>{PANEL && <a href={`${PANEL}/panel#license`}>Enter a key you already have</a>}<a href="/discord">Ask us in Discord</a></p>
      </>}
    </>
  );
}
