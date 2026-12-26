import Link from 'next/link';
import { SiteMenu } from '@/components/site-menu';
import { TebexLegalFooter } from '@/components/tebex-legal-footer';

// Where the bot's own panel runs. Until it does, the pages can be looked at but not found or used.
export const PANEL = (process.env.NEXT_PUBLIC_VENYM_URL ?? '').trim().replace(/\/+$/, '');
/** The see-through V. Small and square, so Discord shows it beside the text instead of as a big picture. */
export const ICON = { url: '/venym/v-192.png', width: 192, height: 192, alt: 'Venym' };

/** `wide` is the documentation, which gets a menu with both home pages instead of the store button. */
export const Top = ({ wide }: { wide?: boolean }) => (
  <header className="v-head">
    <div className={`v-wrap v-top${wide ? ' v-wide' : ''}`}>
      <div className="v-left">
        {wide ? <SiteMenu /> : <Link href="/" className="v-store" aria-label="Back to the Flake Development store"><span aria-hidden="true">←</span><img src="/flake-f.png" alt="" width={27} height={20} /><span className="v-long">Flake store</span></Link>}
        <Link href="/venym" className="v-brand"><img src={ICON.url} alt="" width={36} height={36} /> Venym</Link>
      </div>
      <nav aria-label="Venym"><Link href="/venym/pricing">Pricing</Link><Link href="/venym/docs" aria-label="Documentation"><span className="v-long">Documentation</span><span className="v-short">Docs</span></Link>{PANEL && <a href={`${PANEL}/login`} className="v-login">Log in</a>}{PANEL && <a href={`${PANEL}/add`} className="v-free-top">Try it free</a>}</nav>
    </div>
  </header>
);
export const Foot = ({ wide }: { wide?: boolean }) => (<>
  <footer className={`v-wrap v-foot${wide ? ' v-wide' : ''}`}>
    <p>Made by <Link href="/">Flake Development</Link>. Venym is not made by or connected to Discord, Cfx.re or Rockstar Games.</p>
    <nav aria-label="Footer"><Link href="/venym/pricing">Pricing</Link><Link href="/venym/guide">Choosing a bot</Link><Link href="/venym/docs">Documentation</Link><Link href="/support">Support</Link><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link></nav>
  </footer>
  {/* Needed on every page of a store that uses the Tebex checkout */}
  <TebexLegalFooter />
</>);
