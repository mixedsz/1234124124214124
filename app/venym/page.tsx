import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/json-ld';
import { LoginProblem } from './login-problem';
import { Top, Foot, PANEL, ICON } from './frame';
import { Demo } from './demo/demo';
import { Trailer } from './trailer';
import { FEATURES, Features } from './features';
import { SITE_URL } from '@/lib/seo';
import { getPlans, money, Pricing } from './pricing';
import { FAQ, Questions } from './questions';
import './demo/demo.css';
import './home.css';

const TITLE = 'FiveM Discord Bot: Tickets, Applications, Status | Venym';
const ABOUT = 'All-in-one Discord bot for FiveM servers. Tickets, whitelist applications, live player count, giveaways and moderation in one web panel. Free 3 day trial.';
const SHORT = 'Tickets, applications, live city status, giveaways and moderation for your FiveM Discord. Try everything free for 3 days.';

export const metadata: Metadata = {
  title: { absolute: TITLE }, description: ABOUT, alternates: { canonical: '/venym' },
  openGraph: { type: 'website', siteName: 'Venym', title: 'The Discord bot for FiveM servers', description: SHORT, url: '/venym', images: [ICON] },
  twitter: { card: 'summary', title: 'Venym, the Discord bot for FiveM servers', description: SHORT, images: [ICON.url] },
};
export const viewport: Viewport = { themeColor: '#2ea80f' };

// What people write, and what the bot does about it
const NIGHT: [face: string, name: string, says: string, doc: string, answer: string][] = [
  ['rico', 'Rico', 'how do i get whitelisted??', 'applications', 'Sends him to the application. You accept, he gets the role and a DM.'],
  ['dre', 'Dre', 'he RDMd me twice. STAFF??', 'tickets', 'Opens a private ticket, pings the right staff and keeps a transcript.'],
  ['kayla', 'Kayla', 'is the city down again', 'city-status', 'Shows the live player count and pings everyone when it is back.'],
  ['anon', 'freecars_01', 'JOIN discord.gg/freecars', 'link-filter', 'Removes the link before anyone clicks it, and warns or times him out.'],
  ['mike', 'Big Mike', 'i paid 3 days ago where is my car', 'tebex', 'Shows staff his Tebex purchase from the transaction ID.'],
  ['tony', 'Tony Vega', 'whats the server ip', 'auto-replies', 'Answers by itself, day and night.'],
];

const Add = ({ children = 'Start your free 3 day trial' }: { children?: string }) => PANEL ? <a className="v-button v-main" href={`${PANEL}/add`}>{children}</a> : <span className="v-button v-soon">Opening soon</span>;

export default async function VenymPage() {
  const plans = await getPlans();
  const low = plans.length ? plans.reduce((a, b) => (b.price < a.price ? b : a)) : null;
  return (
    <>
      <JsonLd data={[
        {
          '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'Venym', description: ABOUT, url: `${SITE_URL}/venym`, image: `${SITE_URL}/venym/v-192.png`,
          applicationCategory: 'CommunicationApplication', operatingSystem: 'Discord', publisher: { '@id': `${SITE_URL}/#organization` },
          featureList: FEATURES, ...(plans.length > 0 && { offers: plans.map(p => ({ '@type': 'Offer', name: `Venym ${p.name}`, price: p.price.toFixed(2), priceCurrency: p.currency, url: `${SITE_URL}/venym/pricing`, availability: 'https://schema.org/InStock' })) }),
        },
        { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) },
      ]} />
      <Top />
      <main>
        <section className="v-hero">
          <div className="v-wrap v-first">
            <div className="v-words">
              <LoginProblem />
              <h1>The #1 Discord bot for FiveM</h1>
              <p>Tickets, applications, live city status, moderation and 20 more features in one panel. Your staff can finally sleep.</p>
              <div className="v-go"><Add /><Link className="v-button v-second" href="/venym/pricing">See pricing</Link></div>
              <p className="v-small">{low ? <>Free for 3 days, then from <b>{money(low.price, low.currency)}</b>.</> : 'Free for 3 days. No payment and no key needed.'} <Trailer /></p>
            </div>
            <div className="v-scene" aria-hidden="true">
              <img className="v-mark" src="/venym/v.webp" alt="" width={720} height={737} />
              <div className="v-float v-f1"><img src="/venym/demo/tony.svg" alt="" width={40} height={40} /><p><b>Tony Vega</b> applied for police</p><span>Accepted</span></div>
              <div className="v-float v-f2"><i /><p><b>Marlowe City RP</b> is back online</p><span>47/64</span></div>
              <div className="v-float v-f3"><img src="/venym/demo/nina.svg" alt="" width={40} height={40} /><p>Ticket #143 closed by <b>Nina</b></p><span>Saved</span></div>
            </div>
          </div>
        </section>

        <section className="v-wrap v-night">
          <h2>Your Discord at 2 AM</h2>
          <p className="v-lead">You know these messages. This is what happens with them when Venym is awake.</p>
          <ul>{NIGHT.map(([face, name, says, doc, answer]) => <li key={name}>
            <div className="v-says"><img src={`/venym/demo/${face}.svg`} alt="" width={44} height={44} loading="lazy" /><p><b>{name}</b>{says}</p></div>
            <Link href={`/venym/docs/${doc}`} className="v-does"><img src={ICON.url} alt="Venym" width={34} height={34} loading="lazy" /><p>{answer}</p></Link>
          </li>)}</ul>
        </section>

        <section className="v-wrap v-try">
          <h2>Try it right here</h2>
          <p className="v-lead">This is an example server. Press the buttons: the bot answers here the way it does in yours.</p>
          <Demo />
        </section>

        <section className="v-wrap v-section">
          <h2>24 features. One bot.</h2>
          <p className="v-lead">No more ticket bot, giveaway bot, welcome bot and status bot next to each other, each with its own website. <Link href="/venym/guide" className="v-in">How to choose a Discord bot for FiveM</Link></p>
          <Features />
        </section>

        <section className="v-wrap v-section" id="license">
          <h2>Pricing</h2>
          <p className="v-lead">Every license has all 24 features and works on one Discord server. The only difference is how long it lasts.</p>
          <Pricing plans={plans} />
        </section>

        <div className="v-wrap"><Questions list={FAQ} /></div>

        <section className="v-wrap v-end">
          <img src="/venym/banner.webp" alt="Venym, the #1 FiveM Discord bot" width={2720} height={960} loading="lazy" />
          <div className="v-go"><Add /><Link className="v-button v-second" href="/venym/pricing">See pricing</Link></div>
        </section>
      </main>
      <Foot />
    </>
  );
}
