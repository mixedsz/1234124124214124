import type { Metadata } from 'next';
import Link from 'next/link';
import { ICON } from '../frame';
import { GROUPS } from './content';

const title = 'Venym Documentation', description = 'How to set up and use Venym, the Discord bot for FiveM servers: tickets, applications, city status, moderation, giveaways and every command.';
export const metadata: Metadata = {
  title: { absolute: `${title} | Discord Bot for FiveM` }, description, alternates: { canonical: '/venym/docs' },
  openGraph: { type: 'website', siteName: 'Venym', title, description, url: '/venym/docs', images: [ICON] }, twitter: { card: 'summary', title, description, images: [ICON.url] },
};

export default function DocsHome() {
  return (
    <main className="g-page g-home">
      <h1>Documentation</h1>
      <p className="g-about">Everything Venym can do, and how to set it up. New here? <Link href="/venym/docs/quick-start">Start with the quick start</Link>. Something not working? See <Link href="/venym/docs/troubleshooting">Troubleshooting</Link>.</p>
      {GROUPS.map(g => <section key={g.name}><h2>{g.name}</h2><ul>{g.docs.map(d => <li key={d.slug}><Link href={`/venym/docs/${d.slug}`}><b>{d.title}</b><span>{d.about}</span></Link></li>)}</ul></section>)}
    </main>
  );
}
