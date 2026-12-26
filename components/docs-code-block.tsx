'use client';

import { useEffect, useState } from 'react';
import { Copy, Check, ChevronDown } from 'lucide-react';

function CopyButton({ code, className = '' }: { code: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button type="button" onClick={copy} aria-label={copied ? 'Copied' : 'Copy'} className={`rounded p-1.5 text-neutral-500 hover:bg-neutral-800 hover:text-white transition ${className}`}>
      {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
    </button>
  );
}

/** Lua and SQL comments are dimmed, everything else stays plain. */
function Lines({ code }: { code: string }) {
  return code.split('\n').map((line, i) => {
    const at = line.search(/(^|\s)--(\s|\[|$)/);
    return <span key={i}>{i > 0 && '\n'}{at < 0 ? line : <>{line.slice(0, at)}<span className="text-neutral-500">{line.slice(at)}</span></>}</span>;
  });
}

export function CodeBlock({ code, filename, whitespace = false, py = 'py-3', my = 'my-3' }: { code: string; filename?: string; whitespace?: boolean; py?: string; my?: string }) {
  return (
    <div className={`relative overflow-hidden rounded-lg border border-neutral-800 bg-[#131316] ${my}`}>
      {filename && <div className="flex items-center justify-between border-b border-neutral-800 py-1.5 pl-4 pr-2"><span className="font-mono text-[13px] text-neutral-400">{filename}</span><CopyButton code={code} /></div>}
      {!filename && <CopyButton code={code} className="absolute right-2 top-2 bg-[#131316]" />}
      <pre className={`px-4 ${py} overflow-x-auto text-sm leading-6`}><code className={`font-mono text-neutral-200${whitespace ? ' whitespace-pre' : ''}`}><Lines code={code} /></code></pre>
    </div>
  );
}

export function LogBlock({ code }: { code: string }) {
  return (
    <div className="relative my-3 overflow-hidden rounded-lg border border-neutral-800 bg-[#131316]">
      <CopyButton code={code} className="absolute right-2 top-2 bg-[#131316]" />
      <pre className="overflow-x-auto py-3 pl-4 pr-12 text-[13px] leading-6"><code className="font-mono text-red-300">{code}</code></pre>
    </div>
  );
}

/** Opens by itself when someone follows a link to its id. */
export function AccordionItem({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const check = () => { if (id && location.hash === `#${id}`) { setOpen(true); document.getElementById(id)?.scrollIntoView(); } };
    check();
    addEventListener('hashchange', check);
    return () => removeEventListener('hashchange', check);
  }, [id]);
  return (
    <div id={id} className="mb-3 scroll-mt-20 max-lg:scroll-mt-32 overflow-hidden rounded-lg border border-neutral-800">
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-neutral-800/40 transition">
        <span className="text-[15px] font-semibold text-white">{title}</span>
        <ChevronDown className={`h-4 w-4 flex-shrink-0 text-neutral-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="space-y-5 px-5 pb-6 pt-1">{children}</div>}
    </div>
  );
}
