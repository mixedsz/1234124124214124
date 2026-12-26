import Link from 'next/link';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, Info } from 'lucide-react';

// The building blocks of every documentation page. Change something here and all pages follow.

export function Inline({ children }: { children: React.ReactNode }) {
  return <code className="rounded bg-neutral-800 px-1.5 py-0.5 font-mono text-[13px] text-neutral-100 break-words">{children}</code>;
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded border border-neutral-600 bg-neutral-800 px-1.5 py-0.5 font-mono text-xs text-neutral-100 whitespace-nowrap">{children}</kbd>;
}

const CALLOUTS = {
  info: { icon: Info, color: 'text-neutral-300' },
  warning: { icon: AlertTriangle, color: 'text-amber-400' },
  success: { icon: Check, color: 'text-green-400' },
  danger: { icon: AlertTriangle, color: 'text-red-400' },
};
export type CalloutType = keyof typeof CALLOUTS;

export function Callout({ type = 'info', title, children }: { type?: CalloutType; title?: string; children: React.ReactNode }) {
  const { icon: Icon, color } = CALLOUTS[type];
  return (
    <div className="my-5 flex gap-3 rounded-lg bg-neutral-800/60 px-4 py-3.5">
      <Icon className={`mt-1 h-4 w-4 flex-shrink-0 ${color}`} />
      <div className="min-w-0 flex-1 text-[15px] leading-7 text-neutral-300 [&_p:last-child]:mb-0">
        {title && <p className="font-semibold text-white">{title}</p>}
        {children}
      </div>
    </div>
  );
}

export function SectionH2({ id, children }: { id: string; children: React.ReactNode }) {
  return <h2 id={id} className="mt-16 mb-4 scroll-mt-20 max-lg:scroll-mt-32 text-[26px] font-bold leading-tight text-white">{children}</h2>;
}

export function SectionH3({ children }: { children: React.ReactNode }) {
  return <h3 className="mt-9 mb-3 text-lg font-semibold text-white">{children}</h3>;
}

export function DocTable({ headers, rows }: { headers: React.ReactNode[]; rows: React.ReactNode[][] }) {
  return (
    <div className="my-5 overflow-x-auto rounded-lg border border-neutral-800">
      <table className="w-full text-sm leading-6">
        <thead><tr className="border-b border-neutral-800 text-left">{headers.map((h, i) => <th key={i} className="px-4 py-3 font-semibold text-white">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-neutral-800">
          {rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j} className="px-4 py-3 align-top text-neutral-300">{cell}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

/** Name, picture and what it is. Without a picture (or in the admin preview) the text stands on its own. */
export function DocHead({ title, text, works, product, image }: { title: string; text: string; works?: string[]; product?: number | string | null; image?: string | null }) {
  return (
    <header>
      <h1 className="text-4xl font-bold leading-tight text-white text-balance">{title}</h1>
      <p className="mt-4 text-[17px] leading-8 text-neutral-300">{text}</p>
      {image && <img src={image} alt="" width={1672} height={941} className="mt-7 aspect-video w-full rounded-xl object-cover" />}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        {works && works.length > 0 && <p className="text-sm text-neutral-400">{works.join(', ')}</p>}
        {product && <Link href={`/product/${product}`} className="inline-flex h-10 items-center rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-500">Get this script</Link>}
      </div>
    </header>
  );
}

export function DocFoot({ before, next }: { before?: { href: string; name: string }; next?: { href: string; name: string } }) {
  const card = 'flex flex-1 min-w-52 items-center gap-3 rounded-lg border border-neutral-800 px-4 py-3.5 text-sm transition hover:border-neutral-600 hover:bg-neutral-800/40';
  return (
    <footer className="mt-20">
      <nav aria-label="Other pages" className="flex flex-wrap gap-3">
        {before && <Link href={before.href} className={card}><ArrowLeft className="h-4 w-4 text-neutral-500" /><span><span className="block text-neutral-500">Previous</span><span className="font-semibold text-white">{before.name}</span></span></Link>}
        {next && <Link href={next.href} className={`${card} justify-end text-right`}><span><span className="block text-neutral-500">Next</span><span className="font-semibold text-white">{next.name}</span></span><ArrowRight className="h-4 w-4 text-neutral-500" /></Link>}
      </nav>
      <p className="mt-8 text-sm text-neutral-400">Still stuck? <a href="/discord" target="_blank" rel="noopener noreferrer" className="text-white underline underline-offset-4 hover:text-blue-400 transition">Open a ticket in our Discord</a>.</p>
    </footer>
  );
}
