'use client';

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

type Menu = { name: string; docs: { slug: string; title: string; find: string; parts: { title: string; to: string }[] }[] }[];

export function DocsMenu({ menu }: { menu: Menu }) {
  const path = usePathname(), router = useRouter(), [q, setQ] = useState(''), [open, setOpen] = useState(false), box = useRef<HTMLInputElement>(null), side = useRef<HTMLDivElement>(null);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean), all = menu.flatMap(g => g.docs), here = all.find(d => path === `/venym/docs/${d.slug}`);
  // Pages with the words in their title come first
  const hits = words.length ? all.filter(d => words.every(w => d.find.includes(w))).sort((a, b) => Number(words.every(w => b.title.toLowerCase().includes(w))) - Number(words.every(w => a.title.toLowerCase().includes(w)))) : [];
  useEffect(() => {
    setOpen(false); setQ('');
    // Shows the current page in the menu when it is further down, without moving the page itself
    const now = side.current?.querySelector<HTMLElement>('[aria-current]'); if (now && side.current) side.current.scrollTop = Math.max(0, now.offsetTop - side.current.clientHeight / 2);
  }, [path]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === '/' && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement).tagName)) { e.preventDefault(); flushSync(() => setOpen(true)); box.current?.focus(); } };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, []);
  const item = (d: Menu[0]['docs'][0]) => <li key={d.slug}><Link href={`/venym/docs/${d.slug}`} aria-current={d === here ? 'page' : undefined}>{d.title}</Link></li>;
  return (
    <div className="g-side" ref={side} data-open={open || undefined}>
      <button type="button" className="g-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close menu' : here ? `Menu: ${here.title}` : 'Menu'}</button>
      <nav aria-label="Documentation">
        <input ref={box} type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search the docs" aria-label="Search the docs" onKeyDown={e => { if (e.key === 'Enter' && hits[0]) router.push(`/venym/docs/${hits[0].slug}`); if (e.key === 'Escape') setQ(''); }} />
        {words.length ? <><p className="g-found" role="status">{hits.length ? `${hits.length} ${hits.length === 1 ? 'page' : 'pages'}` : 'Nothing found. Try another word, or ask in our Discord.'}</p><ul>{hits.map(d => {
          const part = d.parts.find(p => words.some(w => p.title.toLowerCase().includes(w)));
          return <li key={d.slug}><Link href={`/venym/docs/${d.slug}`}>{d.title}</Link>{part && <Link className="g-sub" href={`/venym/docs/${d.slug}#${part.to}`}>{part.title}</Link>}</li>;
        })}</ul></>
          : menu.map(g => <div key={g.name}><h2>{g.name}</h2><ul>{g.docs.map(item)}</ul></div>)}
      </nav>
    </div>
  );
}

/** Links to the parts of the page, with the one you are reading marked. */
export function OnThisPage({ parts }: { parts: { title: string; to: string }[] }) {
  const [at, setAt] = useState(parts[0]?.to);
  useEffect(() => {
    const look = () => { let now = parts[0]?.to; for (const p of parts) { const el = document.getElementById(p.to); if (el && el.getBoundingClientRect().top < 140) now = p.to; } setAt(innerHeight + scrollY >= document.documentElement.scrollHeight - 4 ? parts[parts.length - 1]?.to : now); };
    look(); addEventListener('scroll', look, { passive: true }); return () => removeEventListener('scroll', look);
  }, [parts]);
  return <nav className="g-toc" aria-label="On this page"><h2>On this page</h2><ul>{parts.map(p => <li key={p.to}><a href={`#${p.to}`} aria-current={p.to === at || undefined}>{p.title}</a></li>)}</ul></nav>;
}
