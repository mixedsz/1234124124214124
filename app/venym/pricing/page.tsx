import type { Metadata } from 'next';
import { Foot, ICON, Top } from '../frame';
import { getPlans, money, Pricing } from '../pricing';
import { BUYING, Questions } from '../questions';

export async function generateMetadata(): Promise<Metadata> {
  const plans = await getPlans(), low = plans.length ? plans.reduce((a, b) => (b.price < a.price ? b : a)) : null;
  const title = 'Pricing | Venym, Discord Bot for FiveM Servers';
  const description = `Venym licenses${low ? ` from ${money(low.price, low.currency)}` : ''}. Every license has all 24 features and works on one Discord server. Try it free for 3 days first.`;
  return {
    title: { absolute: title }, description, alternates: { canonical: '/venym/pricing' },
    openGraph: { type: 'website', siteName: 'Venym', title: 'Venym pricing', description, url: '/venym/pricing', images: [ICON] },
    twitter: { card: 'summary', title: 'Venym pricing', description, images: [ICON.url] },
  };
}

export default async function PricingPage() {
  return (
    <>
      <Top />
      <main className="v-wrap v-pricing">
        <h1>Pricing</h1>
        <p className="v-lead">Every license has all 24 features and works on one Discord server. The only difference is how long it lasts.</p>
        <Pricing plans={await getPlans()} />
        <Questions list={BUYING} />
      </main>
      <Foot />
    </>
  );
}
