import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { JsonLd } from '@/components/json-ld';
import { breadcrumbs, SITE_URL } from '@/lib/seo';

// Facts here change. When you update the text, update this date too.
const CHECKED = '2026-12-22';
const TITLE = 'Does FiveM Work With GTA 6?';
const DESCRIPTION = 'No, FiveM runs on GTA 5 for PC only. What is known about GTA 6 roleplay, GTA 5 Legacy and Enhanced servers, and which scripts work where.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/guides/gta-6-fivem' },
};

const H2 = ({ children }: { children: ReactNode }) => <h2 className="text-2xl font-bold text-white mt-12 mb-4">{children}</h2>;
const Out = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-blue-300 underline">{children}</a>;

const VERSIONS = [
  ['Game needed', 'GTA V Legacy on PC', 'GTA V Enhanced on PC'],
  ['Status', 'The established version', 'Early access since 21 July 2026'],
  ['Server software', 'FXServer', 'Cfx Server'],
  ['Lua version', '5.4', '5.5'],
  ['Paid (escrowed) scripts', 'Supported', 'Added in December 2026. Each script needs an Enhanced version'],
];

export default function Gta6Guide() {
  return (
    <div className="min-h-screen bg-neutral-900 flex flex-col">
      <JsonLd data={[
        {
          '@context': 'https://schema.org', '@type': 'Article', headline: TITLE, description: DESCRIPTION,
          url: `${SITE_URL}/guides/gta-6-fivem`, datePublished: '2026-12-22', dateModified: CHECKED,
          author: { '@id': `${SITE_URL}/#organization` }, publisher: { '@id': `${SITE_URL}/#organization` },
        },
        breadcrumbs([['Home', '/'], [TITLE, '/guides/gta-6-fivem']]),
      ]} />
      <Header />
      <main className="flex-1 py-16">
        <article className="mx-auto max-w-3xl px-4 sm:px-6 text-neutral-300 leading-relaxed">
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4">{TITLE}</h1>
          <p className="text-sm text-neutral-500 mb-8">Last checked <time dateTime={CHECKED}>22 December 2026</time></p>

          <p className="text-lg text-white">
            No. FiveM runs on GTA 5 for PC. There is no FiveM for GTA 6, and neither Rockstar nor Cfx.re has announced one.
          </p>

          <H2>Is GTA 6 on PC?</H2>
          <p>
            Not yet. GTA 6 came out on 19 November 2026 for PlayStation 5 and Xbox Series X|S. Rockstar has not announced a PC version. FiveM is a PC program, so a GTA 6 version could not exist until the game is on PC.
          </p>

          <H2>Can you play GTA 6 roleplay?</H2>
          <p>
            There are no custom GTA 6 roleplay servers like the ones on FiveM. Rockstar has owned Cfx.re, the team behind FiveM, <Out href="https://forum.cfx.re/t/cfx-re-officially-joins-rockstar-games/5158920">since 2023</Out>, but it has not said what that means for GTA 6.
          </p>
          <p className="mt-4">
            Be careful with any site offering a &ldquo;FiveM for GTA 6&rdquo; download or &ldquo;GTA 6 scripts&rdquo;. The only official FiveM download is on <Out href="https://fivem.net/">fivem.net</Out>.
          </p>

          <H2>What you can run today</H2>
          <p className="mb-5">FiveM has two versions, one for each PC edition of GTA 5. They use separate game clients and separate server software.</p>
          <div className="overflow-x-auto rounded-xl border border-neutral-800">
            <table className="w-full text-sm text-left">
              <thead className="bg-neutral-800/60 text-white">
                <tr><th className="px-4 py-3 font-semibold"><span className="sr-only">Feature</span></th><th className="px-4 py-3 font-semibold">FiveM Legacy</th><th className="px-4 py-3 font-semibold">FiveM Enhanced</th></tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {VERSIONS.map(([label, legacy, enhanced]) => (
                  <tr key={label}><th scope="row" className="px-4 py-3 font-medium text-white align-top">{label}</th><td className="px-4 py-3 align-top">{legacy}</td><td className="px-4 py-3 align-top">{enhanced}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-5">
            Cfx.re says Enhanced <Out href="https://forum.cfx.re/t/fivem-for-gtav-enhanced-is-available-now-in-early-access/5412858">still has bugs and missing features</Out>, and it keeps a list of <Out href="https://docs.fivem.net/docs/developers/legacy-vs-enhanced/">what changed from Legacy</Out>. Test on a separate server before you move a live one.
          </p>

          <H2>Will GTA 5 scripts work on GTA 6?</H2>
          <p>
            Nobody can promise that. FiveM scripts are written for GTA 5 and for frameworks such as QBCore, Qbox and ESX, and no scripting platform for GTA 6 has been announced. Buy scripts for the server you run now.
          </p>

          <H2>Starting a server now</H2>
          <ul className="list-disc pl-5 space-y-2">
            <li>Choose the GTA 5 edition your players own, because Legacy and Enhanced are separate.</li>
            <li>Pick one framework (QBCore, Qbox or ESX) before you buy scripts, and check that each script lists it.</li>
            <li>For an Enhanced server, <Link href="/support" className="text-blue-400 hover:text-blue-300 underline">ask us</Link> whether a script has an Enhanced version before you buy.</li>
          </ul>

          <div className="mt-12 flex flex-wrap gap-4">
            <Link href="/scripts" className="px-6 py-3 rounded-xl bg-white text-black font-semibold hover:bg-neutral-200 transition">Browse FiveM scripts</Link>
            <Link href="/docs" className="px-6 py-3 rounded-xl border border-neutral-700 text-white font-semibold hover:bg-neutral-800 transition">Read the docs</Link>
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
