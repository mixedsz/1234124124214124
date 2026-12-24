import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { LoginProblem } from './login-problem';
import { Top, Foot, PANEL, ICON } from './frame';
import { Demo } from './demo/demo';
import './demo/demo.css';

const TITLE = 'Venym | Discord Bot for FiveM Servers';
const ABOUT = 'A Discord bot made for FiveM servers: tickets, applications, live player count, giveaways, moderation and a link filter, all set up from one panel.';
const SHORT = 'Tickets, applications, live city status, giveaways and moderation for your FiveM Discord. Set up everything from one panel.';

export const metadata: Metadata = {
  title: { absolute: TITLE }, description: ABOUT, alternates: { canonical: '/venym' },
  openGraph: { type: 'website', siteName: 'Venym', title: 'The Discord bot for FiveM servers', description: SHORT, url: '/venym', images: [ICON] },
  twitter: { card: 'summary', title: 'Venym, the Discord bot for FiveM servers', description: SHORT, images: [ICON.url] },
};
export const viewport: Viewport = { themeColor: '#2ea80f' };

const MAIN = [
  ['applications', 'Applications', 'Staff, police, EMS and more. Read every answer and accept or deny in one click. The role and the DM go out by themselves.'],
  ['tickets', 'Tickets', 'Your own buttons, categories and staff. Everyone gets a transcript with the pictures in it.'],
  ['city-status', 'City status', 'Player count and names from your FiveM server, and a ping when it comes back after a restart.'],
  ['link-filter', 'Link filter', 'Removes links you did not allow and handles repeat senders the way you decide.'],
  ['moderation', 'Moderation', 'Warn, time out, ban, and clear everything someone ever wrote.'],
  ['messages', 'Messages and embeds', 'Write them in the panel, see how they look, then send now or on a schedule.'],
];
const MORE = [['giveaways', 'Giveaways'], ['welcome', 'Welcome messages'], ['verification', 'Verification'], ['automatic-roles', 'Automatic roles'], ['verification', 'Reaction roles'], ['gangs', 'Gangs'], ['tebex', 'Tebex purchases'], ['sticky-messages', 'Sticky messages'], ['auto-replies', 'Auto replies'], ['polls-and-suggestions', 'Polls'], ['polls-and-suggestions', 'Suggestions'], ['staff-ratings', 'Staff ratings'], ['server-logs', 'Server logs'], ['boosts-and-vanity', 'Boost messages'], ['boosts-and-vanity', 'Vanity roles'], ['status-filter', 'Status filter']];
const STEPS = [
  ['Get a key', 'Ask for one in our Discord. One key covers one server.'],
  ['Add the bot', 'Log in with Discord and pick the server you run.'],
  ['Paste the key', 'The bot switches on, and you set up the rest in the panel.'],
];

export default function VenymPage() {
  return (
    <>
      <Top />
      <main>
        <section className="v-hero">
          <div className="v-wrap v-first">
            <div className="v-words">
              <LoginProblem />
              <h1>The #1 Discord bot for FiveM</h1>
              <p>Tickets, applications, giveaways, moderation and live server status, all from one panel. You click, the bot does it. No commands to learn.</p>
              <div className="v-go">
                {PANEL ? <><a className="v-button v-main" href={`${PANEL}/login`}>Log in with Discord</a><a className="v-button v-second" href={`${PANEL}/add`}>Add to Discord</a></> : <span className="v-button v-soon">Opening soon</span>}
              </div>
              <p className="v-small">You need a license key and Administrator on your server.{PANEL && <> <a href="/discord">Get a key in our Discord</a></>}</p>
            </div>
            <img className="v-mark" src="/venym/v.webp" alt="" width={720} height={737} />
          </div>
        </section>

        <section className="v-wrap v-try">
          <h2>See what it does</h2>
          <p className="v-lead">This is an example server. Press the buttons: the bot answers here the way it does in yours.</p>
          <Demo />
        </section>

        <section className="v-wrap v-section">
          <h2>What you get</h2>
          <div className="v-list">{MAIN.map(([doc, name, text]) => <div key={name}><h3><Link href={`/venym/docs/${doc}`}>{name}</Link></h3><p>{text}</p></div>)}</div>
          <h3 className="v-also">Also in the panel</h3>
          <ul className="v-more">{MORE.map(([doc, name]) => <li key={name}><Link href={`/venym/docs/${doc}`}>{name}</Link></li>)}</ul>
        </section>

        <section className="v-wrap v-section">
          <h2>Start in three steps</h2>
          <ol className="v-steps">{STEPS.map(([name, text], i) => <li key={name}><span aria-hidden="true">{i + 1}</span><div><h3>{name}</h3><p>{text}</p></div></li>)}</ol>
          <p className="v-lead v-after"><Link href="/venym/docs/quick-start">Read the full setup guide</Link></p>
        </section>

        <section className="v-wrap v-end">
          <img src="/venym/banner.webp" alt="Venym, the #1 FiveM Discord bot" width={2720} height={960} loading="lazy" />
          <div className="v-go"><a className="v-button v-main" href="/discord">{PANEL ? 'Get a key' : 'Join our Discord'}</a>{PANEL && <a className="v-button v-second" href={`${PANEL}/login`}>Log in with Discord</a>}</div>
        </section>
      </main>
      <Foot />
    </>
  );
}
