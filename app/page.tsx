import type { Metadata } from 'next';
import Link from 'next/link';
import { CloudDownload, Headphones, Heart, ShieldCheck } from 'lucide-react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { RecentPurchases } from '@/components/recent-purchases';
import { FeaturedServers } from '@/components/featured-servers';
import { AchievementsSection } from '@/components/achievements-section';
import { ReviewsPaginated } from '@/components/reviews-paginated';
import { HolidayHat, HolidayProps } from '@/components/holiday-layer';
import { LatestVideo } from '@/components/home/latest-video';
import { BestSellers, HospitalSet, LatestDrops, SubscribeCard, Subscription } from '@/components/home/shop';
import { getCategories } from '@/lib/products';
import { getWebstore } from '@/lib/tebex';
import { homeProducts } from '@/lib/home';
import { readReviews, STATIC_REVIEWS } from '@/lib/reviews';
import { getServerIds } from '@/lib/server-list';
import '@/components/home/home.css';

export const revalidate = 60;
export const metadata: Metadata = { alternates: { canonical: '/' } };

const PERKS = [
  [CloudDownload, 'Instant Delivery', 'Available within minutes in your Cfx.re Portal account.'],
  [Heart, 'Free Updates Forever', 'We promise to never charge you for an update, not even a v2.'],
  [ShieldCheck, 'Escrow Protection', 'All scripts are securely delivered via Cfx.re escrow.'],
  [Headphones, 'Dedicated Support', 'Get help quickly via our Discord support channels.'],
] as const;

export default async function HomePage() {
  const [webstore, categories, serverIds] = await Promise.all([getWebstore(), getCategories(), getServerIds()]);
  const { tabs, drops, hospital, plus } = await homeProducts(categories);
  const venym = !!process.env.NEXT_PUBLIC_VENYM_URL;

  const apiReviews = await readReviews();
  const source = apiReviews.length > 0 ? apiReviews : STATIC_REVIEWS;
  const seen = new Set<string>();
  const displayReviews = source
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .filter(r => {
      const key = `${r.discord_id}:${r.content.trim()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 50)
    .map(r => ({ text: r.content, author: r.username, avatar_url: (r as {avatar_url?: string}).avatar_url, discord_id: r.discord_id, created_at: r.created_at }));

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="home flex-1">
        <section className="hero">
          <div className="in">
            <div className="up">
              <h1>The most popular scripts for your FiveM server.</h1>
              <div className="row" style={{ flexWrap: 'wrap', gap: 12, marginTop: 28 }}>
                <Link href="/scripts" className="btn white" style={{ minHeight: 56, fontSize: 18 }}>Browse Scripts</Link>
                <Link href="/discord" target="_blank" className="btn ghost" style={{ minHeight: 56, fontSize: 18 }}>Join Our Discord</Link>
              </div>
              <SubscribeCard plus={plus} />
            </div>
            <div className="stage">
              <div className="guy"><img src="/home/character.webp" alt="The Flake character in a puffer jacket" width={852} height={720} fetchPriority="high" /><HolidayHat /></div>
              <div className="relative z-[2]"><HolidayProps /></div>
              <LatestVideo />
            </div>
          </div>
        </section>

        <div className="in">
          <div className="box perks">
            {PERKS.map(([Icon, title, text]) => <div key={title}><Icon className="w-8 h-8" strokeWidth={1.6} /><b style={{ fontSize: 18 }}>{title}</b><p className="mut" style={{ fontSize: 15, marginTop: 3 }}>{text}</p></div>)}
          </div>
        </div>

        <RecentPurchases />
        <LatestDrops items={drops} monthly={plus.plans.find(p => p.months === 1)?.price} />
        <Subscription plus={plus} />
        <BestSellers tabs={tabs} />
        <HospitalSet items={hospital} />

        <section className="band">
          <div className="in">
            <img className="who" src="/home/back.webp" alt="" width={434} height={544} loading="lazy" />
            <div className="say">
              <h2>Achievements</h2>
              <p style={{ fontSize: 18, marginTop: 12, color: '#e2eaff', maxWidth: '34em' }}>{"We've been around for over 3 years and are one of the fastest growing creators on the platform."}</p>
              <AchievementsSection />
            </div>
          </div>
        </section>

        <section className="part">
          <div className="in">
            <div className="row apart" style={{ flexWrap: 'wrap', gap: 18 }}>
              <div><h2>Reviews</h2><p className="mut" style={{ fontSize: 18, marginTop: 10 }}>{"We've received 400+ five star reviews from our customers."}</p></div>
              <a href="/discord" target="_blank" rel="noopener noreferrer" className="btn" style={{ background: '#5865f2' }}>
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" /></svg>
                Join Our Discord
              </a>
            </div>
            <ReviewsPaginated reviews={displayReviews} />
          </div>
        </section>

        <section className="part" style={{ paddingTop: 0 }}>
          <div className="in pair">
            {venym && (
              <Link href="/venym" className="box tile" style={{ background: '#080a0a', borderColor: '#1f3a19' }}>
                <div className="top"><img src="/venym/banner.webp" alt="Venym, Discord bot for FiveM servers" width={2720} height={960} loading="lazy" /></div>
                <div className="low">
                  <h2>Our Discord bot for FiveM servers</h2>
                  <p style={{ color: '#c5cede', margin: '12px 0 22px' }}>Tickets, applications, live player count and moderation in one panel.</p>
                  <span className="btn" style={{ background: '#43ee12', color: '#061003', marginTop: 'auto', minHeight: 52 }}>Try Venym free for 3 days</span>
                </div>
              </Link>
            )}
            <div className="box tile">
              <div className="top"><img src="/home/desk.webp" alt="" width={860} height={540} loading="lazy" style={{ objectPosition: '50% 30%' }} /></div>
              <div className="low">
                <h2>10% off your first purchase</h2>
                <p style={{ color: '#c5cede', marginTop: 12 }}>Subscribe to our newsletter to get product announcements, news, exclusive discounts, 10% off your first purchase and more right to your inbox.</p>
                <form className="mail"><input type="email" placeholder="handle@example.info" aria-label="Email address" /><button type="submit" className="btn white">Subscribe</button></form>
                <p className="mut" style={{ fontSize: 14, marginTop: 12 }}>By clicking subscribe you accept our <Link href="/privacy" className="underline">privacy statement</Link>. Discount code is for new subscribers only.</p>
              </div>
            </div>
          </div>
        </section>

        <FeaturedServers ids={serverIds} />
      </main>
      <Footer storeName={webstore?.name || 'Flake Development'} />
    </div>
  );
}
