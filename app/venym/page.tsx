import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/json-ld';
import { LoginProblem } from './login-problem';
import { Top, Foot, PANEL, ICON } from './frame';
import { Demo } from './demo/demo';
import { Trailer } from './trailer';
import { Shop, type Plan } from './shop';
import { getVenymPackages } from '@/lib/products';
import { licenseDays } from '@/lib/venym-length';
import './demo/demo.css';
import './home.css';

const TITLE = 'Venym | Discord Bot for FiveM Servers, Free 3 Day Trial';
const ABOUT = 'A Discord bot made for FiveM servers: tickets, applications, live player count, giveaways, moderation and a link filter in one panel. Try it free for 3 days.';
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
const ALL: [emoji: string, name: string, doc: string][] = [
  ['🎫', 'Tickets', 'tickets'], ['📋', 'Applications', 'applications'], ['🏙️', 'City status', 'city-status'], ['🔄', 'Restart alerts', 'city-status'], ['🧹', 'Link filter', 'link-filter'], ['🔨', 'Moderation', 'moderation'],
  ['🛒', 'Tebex purchases', 'tebex'], ['🐍', 'Gangs', 'gangs'], ['🎉', 'Giveaways', 'giveaways'], ['👋', 'Welcome', 'welcome'], ['✅', 'Verification', 'verification'], ['🎭', 'Reaction roles', 'verification'],
  ['✏️', 'Embeds', 'messages'], ['⏰', 'Scheduled messages', 'scheduled-messages'], ['📌', 'Sticky messages', 'sticky-messages'], ['💬', 'Auto replies', 'auto-replies'], ['📊', 'Polls', 'polls-and-suggestions'], ['💡', 'Suggestions', 'polls-and-suggestions'],
  ['🏷️', 'Automatic roles', 'automatic-roles'], ['🚀', 'Boost messages', 'boosts-and-vanity'], ['🔗', 'Vanity role', 'boosts-and-vanity'], ['👀', 'Status filter', 'status-filter'], ['📜', 'Server logs', 'server-logs'], ['⭐', 'Staff ratings', 'staff-ratings'],
];
const STEPS = [
  ['Add the bot', 'Pick your Discord server. Venym sends you a DM with your free trial.'],
  ['Press Activate Trial', 'Everything switches on right away. No payment, no key.'],
  ['Set it up in the panel', 'Click it together and see a preview of every message before you post it.'],
];
const FAQ: [question: string, answer: string][] = [
  ['What happens when the trial ends?', 'Venym pauses in your server. Nothing is deleted: your tickets, applications, messages and settings are saved. Add a license and it carries on where it stopped.'],
  ['Can I get a second trial?', 'No. There is one free trial per server and per person. Removing the bot and adding it again does not start a new one.'],
  ['Do I have to install anything on my FiveM server?', 'No. Venym only works in Discord and reads the public player count of your server, so it works with QBCore, Qbox, ESX and any other framework.'],
  ['Can every admin change my settings?', 'Only if you want that. As the owner of the Discord server you choose which admin roles, or which people, can open the panel.'],
  ['Does the bot need Administrator?', 'No. It asks only for the permissions its features use, and the documentation says what each one is for.'],
  ['Can I use one license for two servers?', 'Each server needs its own license. If you move to a new Discord server, ask us and we move your license with the time it has left.'],
];
const Add = ({ children = 'Start your free 3 day trial' }: { children?: string }) => PANEL ? <a className="v-button v-main" href={`${PANEL}/add`}>{children}</a> : <span className="v-button v-soon">Opening soon</span>;

// Prices come from the Venym category in Tebex. Without one, people are sent to the Discord server.
async function getPlans(): Promise<Plan[]> {
  const packages = await getVenymPackages().catch(() => []);
  // Without a clear length the bot would not know which key to make
  return packages.filter(p => licenseDays(p.name) !== null).map(p => {
    // Worked out the same way as on the product cards
    const before = p.discount > 0 ? p.base_price : null;
    const price = before === null ? p.total_price : Math.max(0, p.base_price - p.discount);
    return { id: p.id, name: p.name.replace(/^venym\s*[-–—:|]?\s*/i, '').trim() || p.name, image: p.image ?? null, price, before, currency: p.currency };
  }).sort((a, b) => (a.before ?? a.price) - (b.before ?? b.price));
}

export default async function VenymPage() {
  const plans = await getPlans();
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([name, text]) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } })) }} />
      <Top />
      <main>
        <section className="v-hero">
          <div className="v-wrap v-first">
            <div className="v-words">
              <LoginProblem />
              <h1>The #1 Discord bot for FiveM</h1>
              <p>Tickets, applications, live city status, moderation and 20 more features in one panel. Your staff can finally sleep.</p>
              <div className="v-go"><Add /><Trailer /></div>
              <p className="v-small">No payment and no key needed. Add the bot, press Activate, done.</p>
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
          <p className="v-lead">No more ticket bot, giveaway bot, welcome bot and status bot next to each other, each with its own website.</p>
          <ul className="v-all">{ALL.map(([emoji, name, doc]) => <li key={name}><Link href={`/venym/docs/${doc}`}><span aria-hidden="true">{emoji}</span>{name}</Link></li>)}</ul>
        </section>

        <section className="v-wrap v-section">
          <h2>Running in three steps</h2>
          <ol className="v-steps">{STEPS.map(([name, text], i) => <li key={name}><span aria-hidden="true">{i + 1}</span><div><h3>{name}</h3><p>{text}</p></div></li>)}</ol>
        </section>

        <section className="v-wrap v-section" id="license">
          <h2>Start free. Stay if you like it.</h2>
          <div className={plans.length ? 'v-plans v-wide' : 'v-plans'}>
            <div className="v-plan v-free">
              <h3>Free trial</h3><p className="v-big">3 days</p>
              <ul><li>All 24 features</li><li>No payment and no key</li><li>What you set up is kept</li><li>One per server and per person</li></ul>
              <Add>Start my free trial</Add>
            </div>
            {plans.length === 0 && <div className="v-plan">
              <h3>License</h3><p className="v-big">Keep it running</p>
              <ul><li>All 24 features, with every update</li><li>Goes on from your trial, nothing to set up again</li><li>New days are added after the ones you have left</li><li>Help from the people who made it</li></ul>
              <a className="v-button v-second" href="/discord">Get a license in our Discord</a>
              {PANEL && <p className="v-small">Already have a key? <a href={`${PANEL}/panel#license`}>Enter it in the panel</a></p>}
            </div>}
          </div>
          {plans.length > 0 && <>
            <h3 className="v-choose">Pick how long you want it</h3>
            <p className="v-lead">Every license has all 24 features and works on one Discord server. The time starts when you enter the key, and new days are added after the ones you have left.</p>
            <Shop plans={plans} />
            <p className="v-small v-after">You get your key on this website right after paying. {PANEL && <>Got one already? <a href={`${PANEL}/panel#license`}>Enter it in the panel</a>. </>}<Link href="/venym/key">Lost your key?</Link> Questions first? <a href="/discord">Ask us in Discord</a>.</p>
          </>}
        </section>

        <section className="v-wrap v-section v-faq">
          <h2>Questions</h2>
          <div>{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </section>

        <section className="v-wrap v-end">
          <img src="/venym/banner.webp" alt="Venym, the #1 FiveM Discord bot" width={2720} height={960} loading="lazy" />
          <div className="v-go"><Add /><Link className="v-button v-second" href="/venym/docs/quick-start">Read the setup guide</Link></div>
        </section>
      </main>
      <Foot />
    </>
  );
}
