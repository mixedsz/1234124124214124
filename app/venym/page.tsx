import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Barlow } from 'next/font/google';
import { LoginProblem } from './login-problem';
import './venym.css';

const barlow = Barlow({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-venym', display: 'swap' });

// Where the bot's own panel runs. Until it does, the page can be looked at but not found or used.
const PANEL = (process.env.NEXT_PUBLIC_VENYM_URL ?? '').trim().replace(/\/+$/, '');
const TITLE = 'Venym | Discord Bot for FiveM Servers';
const ABOUT = 'Tickets, applications, giveaways, moderation and live server status for your FiveM Discord, all set up from one panel. No commands to learn.';

export const metadata: Metadata = {
  title: { absolute: TITLE }, description: ABOUT, applicationName: 'Venym', alternates: { canonical: '/venym' },
  ...(!PANEL && { robots: { index: false, follow: false } }),
  icons: { icon: '/venym/icon.png', apple: '/venym/icon.png' },
  openGraph: { type: 'website', siteName: 'Venym', title: 'Venym', description: 'The #1 Discord bot for FiveM. Run your whole server from one panel.', url: '/venym', images: [{ url: '/venym/icon.png', width: 192, height: 192, alt: 'Venym' }] },
  twitter: { card: 'summary', title: 'Venym', description: 'The #1 Discord bot for FiveM. Run your whole server from one panel.' },
};
export const viewport: Viewport = { themeColor: '#0a0a0b' };

const MAIN = [
  ['Applications', 'Staff, police, EMS and more. Read every answer and accept or deny in one click. The role and the DM go out by themselves.'],
  ['Tickets', 'Your own buttons, categories and staff. Everyone gets a transcript with the pictures in it.'],
  ['Live city status', 'Player count and names from your FiveM server, and a ping when it comes back after a restart.'],
  ['Link filter', 'Removes links you did not allow and handles repeat senders the way you decide.'],
  ['Moderation', 'Warn, time out, ban, and clear everything someone ever wrote.'],
  ['Messages and embeds', 'Write them in the panel, see how they look, then send now or on a schedule.'],
];
const MORE = ['Giveaways', 'Welcome messages', 'Verification', 'Automatic roles', 'Reaction roles', 'Gangs', 'Tebex purchases', 'Sticky messages', 'Auto replies', 'Polls', 'Suggestions', 'Staff ratings', 'Server logs', 'Boost messages', 'Vanity roles', 'Status filter'];
const STEPS = [
  ['Get a key', 'Ask for one in our Discord. One key covers one server.'],
  ['Add the bot', 'Log in with Discord and pick the server you run.'],
  ['Paste the key', 'The bot switches on, and you set up the rest in the panel.'],
];

export default function VenymPage() {
  return (
    <div className={`venym ${barlow.variable}`}>
      <header className="v-wrap v-top">
        <Link href="/venym" className="v-brand"><img src="/venym/icon.png" alt="" width={38} height={38} /> Venym</Link>
        {PANEL && <a href={`${PANEL}/login`} className="v-login">Log in</a>}
      </header>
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
          <figure className="v-wrap v-shot"><img src="/venym/panel.webp" alt="The Venym panel: a city skyline where every lit window is a player, with the list of players and all the pages of the bot beside it" width={1488} height={912} /><figcaption>The panel, shown with an example server. Every lit window is a player in the city.</figcaption></figure>
        </section>

        <section className="v-wrap v-section">
          <h2>What it does</h2>
          <div className="v-list">{MAIN.map(([name, text]) => <div key={name}><h3>{name}</h3><p>{text}</p></div>)}</div>
          <h3 className="v-also">Also in the panel</h3>
          <ul className="v-more">{MORE.map(m => <li key={m}>{m}</li>)}</ul>
        </section>

        <section className="v-wrap v-section">
          <h2>Start in three steps</h2>
          <ol className="v-steps">{STEPS.map(([name, text], i) => <li key={name}><span aria-hidden="true">{i + 1}</span><div><h3>{name}</h3><p>{text}</p></div></li>)}</ol>
        </section>

        <section className="v-wrap v-end">
          <img src="/venym/banner.webp" alt="Venym, the #1 FiveM Discord bot" width={2720} height={960} loading="lazy" />
          <div className="v-go"><a className="v-button v-main" href="/discord">{PANEL ? 'Get a key' : 'Join our Discord'}</a>{PANEL && <a className="v-button v-second" href={`${PANEL}/login`}>Log in with Discord</a>}</div>
        </section>
      </main>
      <footer className="v-wrap v-foot">
        <p>Made by <Link href="/">Flake Development</Link>. Venym is not made by or connected to Discord, Cfx.re or Rockstar Games.</p>
        <nav aria-label="Footer"><Link href="/support">Support</Link><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link></nav>
      </footer>
    </div>
  );
}
