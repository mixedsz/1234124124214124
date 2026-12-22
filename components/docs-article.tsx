'use client';

import { Fragment, ReactNode, useMemo } from 'react';
import Link from 'next/link';
import { marked, Token, Tokens } from 'marked';
import { ChevronRight, AlertTriangle, Info, Check } from 'lucide-react';
import { CodeBlock } from '@/components/docs-code-block';
import type { DocContent } from '@/lib/docs/types';

// Same building blocks and styling as the hand-built pages in app/docs.
// Section text is Markdown, plus:
//   > [!INFO] Title      callout (INFO, WARNING, SUCCESS or DANGER)
//   ```lua config.lua    code block with a file name and copy button
//   ```tree              file tree

function Inline({ children }: { children: ReactNode }) {
  return (
    <code className="bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 rounded text-xs text-blue-300 font-mono break-words">
      {children}
    </code>
  );
}

const CALLOUTS = {
  info:    { border: 'border-l-blue-500',   bg: 'bg-blue-500/5',   icon: <Info className="w-4 h-4 text-blue-400 flex-shrink-0" />,            text: 'text-blue-400' },
  warning: { border: 'border-l-yellow-500', bg: 'bg-yellow-500/5', icon: <AlertTriangle className="w-4 h-4 text-yellow-400 flex-shrink-0" />, text: 'text-yellow-400' },
  success: { border: 'border-l-green-500',  bg: 'bg-green-500/5',  icon: <Check className="w-4 h-4 text-green-400 flex-shrink-0" />,          text: 'text-green-400' },
  danger:  { border: 'border-l-red-500',    bg: 'bg-red-500/5',    icon: <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />,    text: 'text-red-400' },
};

function Callout({ type, title, children }: { type: keyof typeof CALLOUTS; title?: string; children: ReactNode }) {
  const s = CALLOUTS[type];
  return (
    <div className={`flex gap-3 border-l-[3px] ${s.border} ${s.bg} rounded-r-xl px-4 py-3 my-4`}>
      <div className="mt-0.5">{s.icon}</div>
      <div className="min-w-0 flex-1 [&_p:last-child]:mb-0">
        {title && <p className={`font-semibold text-sm ${s.text} mb-1`}>{title}</p>}
        {children}
      </div>
    </div>
  );
}

function FileTree({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-neutral-700/60 bg-neutral-800/50 px-4 py-4 my-4 overflow-x-auto">
      <pre className="text-sm font-mono leading-6">
        {text.split('\n').map((line, i) => {
          const m = line.match(/^([\s│├└─|`+-]*)(\S+)(.*)$/);
          if (!m) return <Fragment key={i}>{line}{'\n'}</Fragment>;
          return (
            <Fragment key={i}>
              <span className="text-neutral-600">{m[1]}</span>
              <span className={m[2].endsWith('/') ? 'text-blue-400 font-medium' : 'text-neutral-300'}>{m[2]}</span>
              <span className="text-neutral-600">{m[3]}{'\n'}</span>
            </Fragment>
          );
        })}
      </pre>
    </div>
  );
}

const safeHref = (href: string) => (/^(https?:\/\/|mailto:|\/(?!\/)|#)/i.test(href) ? href : undefined);

function inline(tokens: Token[] | undefined): ReactNode {
  return tokens?.map((t, i) => {
    switch (t.type) {
      case 'strong':   return <strong key={i} className="text-white">{inline(t.tokens)}</strong>;
      case 'em':       return <em key={i}>{inline(t.tokens)}</em>;
      case 'del':      return <del key={i}>{inline(t.tokens)}</del>;
      case 'codespan': return <Inline key={i}>{t.text}</Inline>;
      case 'br':       return <br key={i} />;
      case 'link': {
        const href = safeHref(t.href);
        if (!href) return <Fragment key={i}>{inline(t.tokens)}</Fragment>;
        const external = /^https?:/i.test(href);
        return (
          <a key={i} href={href} {...(external && { target: '_blank', rel: 'noopener noreferrer' })} className="text-blue-400 hover:text-blue-300 underline transition">
            {inline(t.tokens)}
          </a>
        );
      }
      case 'image':    return <Fragment key={i}>{t.text}</Fragment>;
      // Raw HTML is shown as plain text, never run
      default:         return 'tokens' in t && t.tokens ? <Fragment key={i}>{inline(t.tokens)}</Fragment> : <Fragment key={i}>{'text' in t ? t.text : t.raw}</Fragment>;
    }
  });
}

function blocks(tokens: Token[]): ReactNode {
  return tokens.map((t, i) => {
    switch (t.type) {
      case 'space': return null;
      case 'heading':
        return <h3 key={i} className="text-base font-semibold text-white mt-8 mb-3">{inline(t.tokens)}</h3>;
      case 'paragraph':
        return <p key={i} className="text-neutral-400 text-sm leading-relaxed mb-3">{inline(t.tokens)}</p>;
      case 'text':
        return <Fragment key={i}>{t.tokens ? inline(t.tokens) : t.text}</Fragment>;
      case 'list': {
        const List = t.ordered ? 'ol' : 'ul';
        return (
          <List key={i} className={`${t.ordered ? 'list-decimal' : 'list-disc'} space-y-2 text-sm text-neutral-400 mb-4 pl-5`}>
            {(t as Tokens.List).items.map((item, j) => <li key={j}>{blocks(item.tokens)}</li>)}
          </List>
        );
      }
      case 'code': {
        const info = String(t.lang ?? '').trim();
        const [lang, ...rest] = info.split(/\s+/);
        if (lang === 'tree') return <FileTree key={i} text={t.text} />;
        return <CodeBlock key={i} code={t.text} filename={rest.join(' ') || lang || 'code'} whitespace py="py-4" my="my-4" />;
      }
      case 'table': {
        const table = t as Tokens.Table;
        return (
          <div key={i} className="rounded-xl border border-neutral-700/60 overflow-x-auto my-4">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-neutral-800/80 text-left">
                  {table.header.map((h, j) => <th key={j} className="px-4 py-2.5 text-xs uppercase tracking-wider text-neutral-400 font-semibold">{inline(h.tokens)}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {table.rows.map((row, j) => (
                  <tr key={j} className="hover:bg-neutral-800/30 transition">
                    {row.map((cell, k) => <td key={k} className="px-4 py-2.5 text-neutral-300 align-top">{inline(cell.tokens)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      case 'blockquote': {
        const m = String(t.text).match(/^\[!(\w+)\][ \t]*([^\n]*)\n?([\s\S]*)$/);
        const kind = m?.[1].toLowerCase() ?? 'info';
        const type = kind in CALLOUTS ? (kind as keyof typeof CALLOUTS) : 'info';
        return <Callout key={i} type={type} title={m?.[2]}>{blocks(marked.lexer(m ? m[3] : t.text))}</Callout>;
      }
      case 'hr': return <hr key={i} className="border-neutral-800 my-10" />;
      default:   return <p key={i} className="text-neutral-400 text-sm leading-relaxed mb-3">{t.raw}</p>;
    }
  });
}

function Markdown({ text }: { text: string }) {
  const content = useMemo(() => blocks(marked.lexer(text)), [text]);
  return <>{content}</>;
}

const BADGE_COLORS: [RegExp, string][] = [
  [/fivem|esx/i,                          'bg-blue-500/10 text-blue-400 border-blue-500/20'],
  [/qb/i,                                 'bg-red-500/10 text-red-400 border-red-500/20'],
  [/ox/i,                                 'bg-purple-500/10 text-purple-400 border-purple-500/20'],
  [/sql|video|audio|standalone/i,         'bg-green-500/10 text-green-400 border-green-500/20'],
];
const badgeColor = (label: string) =>
  BADGE_COLORS.find(([re]) => re.test(label))?.[1] ?? 'bg-neutral-700/60 text-neutral-300 border-neutral-600';

export function DocsArticle({ doc }: { doc: DocContent }) {
  return (
    <div className="max-w-3xl mx-auto px-6 lg:px-10 py-10">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-xs text-neutral-600 mb-8 flex-wrap">
        <Link href="/" className="hover:text-neutral-400 transition">Home</Link>
        <ChevronRight className="w-3 h-3" />
        <Link href="/docs" className="hover:text-neutral-400 transition">Documentation</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-neutral-400">{doc.title}</span>
      </div>

      {/* Hero */}
      <div className="relative rounded-2xl border border-blue-700/30 bg-blue-500/5 px-7 py-6 mb-10 overflow-hidden">
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-blue-700 flex items-center justify-center flex-shrink-0 text-xl">{doc.emoji}</div>
          <h1 className="text-3xl font-bold text-white">{doc.title}</h1>
        </div>
        <p className="text-neutral-400 text-sm leading-relaxed mb-4 max-w-xl">{doc.tagline}</p>
        <div className="flex flex-wrap gap-2">
          {doc.badges.map(b => (
            <span key={b} className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${badgeColor(b)}`}>{b}</span>
          ))}
        </div>
      </div>

      {/* Purchase link card */}
      {doc.productId && (
        <Link
          href={`/product/${doc.productId}`}
          className="flex items-center gap-3 mb-10 px-4 py-3 rounded-xl border border-neutral-700/60 bg-neutral-800/40 hover:border-blue-500/50 hover:bg-neutral-800/80 transition group"
        >
          <span className="flex-shrink-0 w-8 h-8 rounded-lg bg-neutral-700/60 flex items-center justify-center text-neutral-400 group-hover:text-blue-400 transition">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>
          </span>
          <div className="flex-1 min-w-0">
            <div className="text-white text-sm font-medium group-hover:text-blue-400 transition">Purchase Script</div>
            <div className="text-neutral-500 text-xs mt-0.5">flakedev.com</div>
          </div>
          <span className="flex-shrink-0 text-neutral-600 group-hover:text-blue-400 transition">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          </span>
        </Link>
      )}

      {doc.sections.map(s => (
        <section key={s.id}>
          <h2 id={s.id} className="text-2xl font-bold text-white mt-12 mb-4 pb-3 border-b border-neutral-800 scroll-mt-20">{s.title}</h2>
          <Markdown text={s.body} />
        </section>
      ))}

      <div className="mt-12 pt-6 border-t border-neutral-800 text-xs text-neutral-600">
        Developed by <strong className="text-neutral-500">Flake Development</strong>. For support, open a ticket in our Discord.
      </div>
    </div>
  );
}
