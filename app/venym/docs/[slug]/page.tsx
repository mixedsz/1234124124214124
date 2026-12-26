import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/json-ld';
import { ICON } from '../../frame';
import { DOCS, anchor } from '../content';
import { OnThisPage } from '../menu';

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => DOCS.map(d => ({ slug: d.slug }));

// Pages about Venym itself. The others are about something people search for
const OWN = new Set([DOCS[0].group, DOCS[DOCS.length - 1].group]);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params, d = DOCS.find(x => x.slug === slug);
  if (!d) return {};
  const url = `/venym/docs/${slug}`, title = OWN.has(d.group) ? `${d.title} | Venym Docs` : `${d.title} for FiveM Discord Servers | Venym Docs`;
  return { title: { absolute: title }, description: d.about, alternates: { canonical: url }, openGraph: { type: 'article', siteName: 'Venym Docs', title: d.title, description: d.about, url, images: [ICON] }, twitter: { card: 'summary', title: d.title, description: d.about, images: [ICON.url] } };
}

export default async function DocPage({ params }: Props) {
  const { slug } = await params, at = DOCS.findIndex(d => d.slug === slug), d = DOCS[at], before = DOCS[at - 1], after = DOCS[at + 1];
  if (!d) notFound();
  const crumbs = [['Venym', '/venym'], ['Documentation', '/venym/docs'], [d.title, `/venym/docs/${slug}`]];
  return <>
    <JsonLd data={{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `https://flakedev.com${path}` })) }} />
    <main className="g-page">
      <p className="g-crumb"><Link href="/venym/docs">Documentation</Link> / {d.group}</p>
      <h1>{d.title}</h1>
      {d.intro}
      {d.sections.map(([title, body]) => <section key={title} aria-labelledby={anchor(title)}><h2 id={anchor(title)}><a href={`#${anchor(title)}`}>{title}</a></h2>{body}</section>)}
      <nav className="g-next" aria-label="More pages">{before ? <Link href={`/venym/docs/${before.slug}`}><small>Previous</small>{before.title}</Link> : <span />}{after && <Link href={`/venym/docs/${after.slug}`}><small>Next</small>{after.title}</Link>}</nav>
    </main>
    <OnThisPage parts={d.sections.map(([title]) => ({ title, to: anchor(title) }))} />
  </>;
}
