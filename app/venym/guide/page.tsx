import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd } from '@/components/json-ld';
import { breadcrumbs, SITE_URL } from '@/lib/seo';
import { Foot, ICON, PANEL, Top } from '../frame';
import './guide.css';

const TITLE = 'How to Choose a Discord Bot for Your FiveM Server';
const ABOUT = 'What a FiveM Discord needs from a bot: tickets, whitelist applications, live player count and moderation. When txAdmin or free bots are enough, and when they are not.';
const DATE = '2026-12-24';

export const metadata: Metadata = {
  title: { absolute: TITLE }, description: ABOUT, alternates: { canonical: '/venym/guide' },
  openGraph: { type: 'article', siteName: 'Venym', title: TITLE, description: ABOUT, url: '/venym/guide', images: [ICON] },
  twitter: { card: 'summary', title: TITLE, description: ABOUT, images: [ICON.url] },
};

const Doc = ({ to, children }: { to: string; children: React.ReactNode }) => <Link href={`/venym/docs/${to}`}>{children}</Link>;

const NEEDS: [need: string, why: React.ReactNode][] = [
  ['Tickets', <>Players want to report someone, appeal a ban or ask about a purchase without doing it in public. Look for separate buttons per topic, staff roles and a saved transcript. <Doc to="tickets">How tickets work in Venym</Doc></>],
  ['Whitelist and job applications', <>Police, EMS and staff applications should give the role by themselves when you accept, and tell the person either way. <Doc to="applications">How applications work</Doc></>],
  ['Live player count', <>“Is the city up?” is asked all day. One message that updates itself, plus a ping after a restart, answers it. <Doc to="city-status">How city status works</Doc></>],
  ['A filter for invite links', <>Growing servers get spammed with links to other cities. The bot has to remove them before people click. <Doc to="link-filter">How the link filter works</Doc></>],
  ['Moderation and logs', <>Warnings, timeouts and bans with a reason, and a record of who did what. <Doc to="moderation">How moderation works</Doc></>],
  ['Purchase lookup', <>If you sell on Tebex, staff should be able to check a transaction ID before they hand something over. <Doc to="tebex">How Tebex lookup works</Doc></>],
];

export default function Guide() {
  return (
    <>
      <JsonLd data={[
        { '@context': 'https://schema.org', '@type': 'Article', headline: TITLE, description: ABOUT, url: `${SITE_URL}/venym/guide`, image: `${SITE_URL}/venym/banner.webp`, datePublished: DATE, dateModified: DATE, author: { '@id': `${SITE_URL}/#organization` }, publisher: { '@id': `${SITE_URL}/#organization` } },
        breadcrumbs([['Venym', '/venym'], ['Choosing a bot', '/venym/guide']]),
      ]} />
      <Top />
      <main className="v-wrap v-guide">
        <h1>{TITLE}</h1>
        <p className="v-lead">Most FiveM communities need the same six things from a Discord bot. This page helps you decide between the bot in txAdmin, a few free bots, and one bot made for FiveM. We make Venym, so we also say when you don’t need it.</p>

        <h2>What a FiveM Discord needs</h2>
        <dl>{NEEDS.map(([need, why]) => <div key={need}><dt>{need}</dt><dd>{why}</dd></div>)}</dl>

        <h2>Which kind of bot fits you</h2>
        <div className="v-kinds">
          <div><h3>The bot in txAdmin</h3><p>Comes with your server and is free. It posts a status message and can let players in by Discord role.</p><p><b>Enough when</b> you only want the server status and a role whitelist.</p></div>
          <div><h3>Several free bots</h3><p>One for tickets, one for giveaways, one for welcome messages, and so on. Each has its own website, its own permissions and its own limits.</p><p><b>Enough when</b> your server is small and you don’t mind setting up each one.</p></div>
          <div><h3>One bot for FiveM</h3><p>Everything is in one panel and knows about your city, such as the player count and Tebex purchases.</p><p><b>Worth it when</b> several staff members work in your Discord every day.</p></div>
        </div>

        <h2>Use Discord roles as your whitelist</h2>
        <p>A Discord bot like Venym does not decide who can join your city. It works together with something that does:</p>
        <ol>
          <li>Someone fills in your whitelist application in Discord. Venym has a ready-made one.</li>
          <li>Your staff press Accept, and the bot gives the whitelisted role.</li>
          <li>txAdmin, or your whitelist script, checks for that role when the player connects.</li>
        </ol>
        <p>Venym can also give the role for a limited time. See <Doc to="automatic-roles">Automatic roles</Doc>.</p>

        <h2>Check this before you add any bot</h2>
        <ul>
          <li><b>Permissions.</b> A bot that asks for Administrator can do anything in your server. Ask why it needs it. <Doc to="permissions">What Venym asks for</Doc></li>
          <li><b>Hosting.</b> Some bots are files that you run yourself, day and night. Others are hosted, so you only invite them.</li>
          <li><b>Who can change settings.</b> Not every admin has to be able to. <Doc to="panel-access">How panel access works</Doc></li>
          <li><b>What happens when you stop paying.</b> Your settings should not be deleted right away.</li>
          <li><b>A trial.</b> Set it up in a test server first and let your staff use it.</li>
        </ul>

        <div className="v-guide-end">
          <h2>Try Venym in your own server</h2>
          <p>All 24 features, free for 3 days. No payment, nothing to install on your FiveM server.</p>
          <div className="v-go">{PANEL ? <a className="v-button v-main" href={`${PANEL}/add`}>Start your free 3 day trial</a> : <span className="v-button v-soon">Opening soon</span>}<Link className="v-button v-second" href="/venym/pricing">See pricing</Link></div>
        </div>
      </main>
      <Foot />
    </>
  );
}
