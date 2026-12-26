import type { Metadata } from 'next';
import Link from 'next/link';
import { Callout, DocFoot, Inline, SectionH2 } from '@/components/docs-kit';
import { DocsOnThisPage } from '@/components/docs-on-this-page';
import { allScriptDocs } from '@/components/docs-page';

export const metadata: Metadata = {
  title: 'FiveM Script Documentation',
  description: 'Installation and configuration guides for every documented Flake Development FiveM script, plus fixes for Cfx.re escrow errors.',
  alternates: { canonical: '/docs' },
};

const out = 'text-white underline underline-offset-4 decoration-neutral-600 hover:text-blue-400 transition';
const B = ({ children }: { children: React.ReactNode }) => <strong className="font-semibold text-white">{children}</strong>;

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="mt-9">
      <h3 className="mb-2 text-lg font-semibold text-white">{n}. {title}</h3>
      <div className="space-y-3 text-[15px] leading-7 text-neutral-300">{children}</div>
    </li>
  );
}

export default async function DocsIntroPage() {
  const scripts = await allScriptDocs();
  return (
    <div className="flex flex-1 w-full">
      <main className="flex-1 min-w-0">
        <div className="mx-auto max-w-4xl px-6 py-12 lg:px-10">
          <h1 className="text-4xl font-bold leading-tight text-white">Flake docs</h1>
          <p className="mt-4 max-w-2xl text-[17px] leading-8 text-neutral-300">How to install, set up and fix our FiveM scripts. Pick the script you bought, or start with <a href="#getting-started" className={out}>installing a script</a> if this is your first one.</p>

          <SectionH2 id="browse">Scripts</SectionH2>
          <div className="mt-6 grid gap-x-3.5 gap-y-6 sm:gap-x-5 sm:gap-y-7 grid-cols-2 min-[1500px]:grid-cols-3">
            {scripts.map(s => (
              <Link key={s.href} href={s.href} className="group">
                <div className="flex aspect-video items-center justify-center overflow-hidden rounded-xl bg-neutral-800">
                  {!s.image ? <img src="/flake-f.png" alt="" width={43} height={32} className="h-10 w-auto opacity-40" /> : <img src={s.image} alt="" loading="lazy" width={1672} height={941} className="h-full w-full object-cover transition duration-300 group-hover:brightness-110" />}
                </div>
                <p className="mt-3 text-base font-semibold text-white group-hover:text-blue-400 transition">{s.name}</p>
              </Link>
            ))}
          </div>

          <section className="max-w-2xl">
            <SectionH2 id="getting-started">Installing a script</SectionH2>
            <p className="text-[15px] leading-7 text-neutral-300">These steps are the same for every script. The script&apos;s own page has the rest.</p>
            <ol>
              <Step n={1} title="Check your server artifact">
                <p>Our scripts need artifact <B>7290</B> or newer. We recommend the latest recommended one from the <a href="https://runtime.fivem.net/artifacts/fivem/build_server_windows/master/" target="_blank" rel="noopener noreferrer" className={out}>FiveM artifacts page</a>.</p>
              </Step>
              <Step n={2} title="Download the script">
                <p>Log in to the Cfx.re Portal and open <a href="https://portal.cfx.re/assets/granted-assets" target="_blank" rel="noopener noreferrer" className={out}>Assets, Granted Assets</a>. Search for <Inline>flake_</Inline> to find our scripts. A new purchase can take up to <B>5 minutes</B> to show up.</p>
              </Step>
              <Step n={3} title="Extract the zip">
                <p>Extract the <Inline>.pack.zip</Inline> you downloaded. Inside is a folder that ends in <Inline>-bundle</Inline>, like <Inline>flake_drugselling-bundle</Inline>.</p>
                <Callout type="warning">Don&apos;t drag the bundle folder into your server. Open it first. The folders inside it are what goes in your server&apos;s resources folder.</Callout>
              </Step>
              <Step n={4} title="Restart your server">
                <p>Do a full restart. Starting the script from the console or txAdmin while the server is running will likely give you a <Link href="/docs/escrow-errors" className={out}>Keymaster escrow error</Link>.</p>
              </Step>
              <Step n={5} title="Finish the setup">
                <p>Open your script&apos;s page here and follow its installation steps for items, database and config.</p>
              </Step>
            </ol>
          </section>

          <DocFoot next={{ href: '/docs/escrow-errors', name: 'Escrow errors' }} />
        </div>
      </main>
      <DocsOnThisPage items={[{ label: 'Scripts', href: '#browse' }, { label: 'Installing a script', href: '#getting-started' }]} />
    </div>
  );
}
