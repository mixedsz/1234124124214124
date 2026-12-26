'use client';

import { Fragment, ReactNode, useMemo } from 'react';
import { marked, Token, Tokens } from 'marked';
import { CodeBlock } from '@/components/docs-code-block';
import { Callout, DocHead, DocTable, Inline, SectionH2, SectionH3, type CalloutType } from '@/components/docs-kit';
import type { DocContent } from '@/lib/docs/types';

// Same building blocks (components/docs-kit.tsx) as the hand-built pages in app/docs.
// Section text is Markdown, plus:
//   > [!INFO] Title      callout (INFO, WARNING, SUCCESS or DANGER)
//   ```lua config.lua    code block with a file name and copy button
//   ```tree              file tree

function FileTree({ text }: { text: string }) {
  return (
    <div className="rounded-lg border border-neutral-800 bg-[#131316] px-4 py-4 my-5 overflow-x-auto">
      <pre className="text-sm font-mono leading-6">
        {text.split('\n').map((line, i) => {
          const m = line.match(/^([\s│├└─|`+-]*)(\S+)(.*)$/);
          if (!m) return <Fragment key={i}>{line}{'\n'}</Fragment>;
          return (
            <Fragment key={i}>
              <span className="text-neutral-500">{m[1]}</span>
              <span className={m[2].endsWith('/') ? 'text-white' : 'text-neutral-300'}>{m[2]}</span>
              <span className="text-neutral-500">{m[3]}{'\n'}</span>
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
        return <SectionH3 key={i}>{inline(t.tokens)}</SectionH3>;
      case 'paragraph':
        return <p key={i} className="text-neutral-300 text-[15px] leading-7 mb-3">{inline(t.tokens)}</p>;
      case 'text':
        return <Fragment key={i}>{t.tokens ? inline(t.tokens) : t.text}</Fragment>;
      case 'list': {
        const List = t.ordered ? 'ol' : 'ul';
        return (
          <List key={i} className={`${t.ordered ? 'list-decimal' : 'list-disc'} space-y-2 text-[15px] leading-7 text-neutral-300 marker:text-neutral-500 mb-4 pl-5`}>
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
        return <DocTable key={i} headers={table.header.map((h, j) => <Fragment key={j}>{inline(h.tokens)}</Fragment>)} rows={table.rows.map(row => row.map((cell, k) => <Fragment key={k}>{inline(cell.tokens)}</Fragment>))} />;
      }
      case 'blockquote': {
        const m = String(t.text).match(/^\[!(\w+)\][ \t]*([^\n]*)\n?([\s\S]*)$/);
        const kind = m?.[1].toLowerCase() ?? 'info';
        const type = (['info', 'warning', 'success', 'danger'].includes(kind) ? kind : 'info') as CalloutType;
        return <Callout key={i} type={type} title={m?.[2]}>{blocks(marked.lexer(m ? m[3] : t.text))}</Callout>;
      }
      case 'hr': return <hr key={i} className="border-neutral-800 my-10" />;
      default:   return <p key={i} className="text-neutral-300 text-[15px] leading-7 mb-3">{t.raw}</p>;
    }
  });
}

function Markdown({ text }: { text: string }) {
  const content = useMemo(() => blocks(marked.lexer(text)), [text]);
  return <>{content}</>;
}

/** `image` and `foot` come from the live page; the admin preview goes without them. */
export function DocsArticle({ doc, image, foot }: { doc: DocContent; image?: string | null; foot?: ReactNode }) {
  return (
    <div className="max-w-3xl mx-auto px-6 lg:px-10 py-12">
      <DocHead title={doc.title} text={doc.tagline} works={doc.badges} product={doc.productId} image={image} />
      {doc.sections.map(s => (
        <section key={s.id}>
          <SectionH2 id={s.id}>{s.title}</SectionH2>
          <Markdown text={s.body} />
        </section>
      ))}
      {foot}
    </div>
  );
}
