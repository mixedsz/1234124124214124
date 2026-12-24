'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Applications, City, Giveaways, Links, Tickets } from './scenes';
import { Bar } from './bar';
import { SPOTS } from './spots';

/** The real panel, in pictures: the menu works, the rest is for looking. */
function Panel() {
  const [page, setPage] = useState('overview'), name = SPOTS.find(s => s[0] === page)![1];
  // The next picture is fetched when the mouse gets near its link, so it opens at once
  const fetched = useRef(new Set<string>()), get = (p: string) => { if (!fetched.current.has(p)) { fetched.current.add(p); new Image().src = `/venym/panel/${p}.webp`; } };
  return <>
    <Bar>These are pictures of the real panel. Pick a page from its menu.</Bar>
    <label className="v-pick">Page<select value={page} onChange={e => setPage(e.target.value)}>{SPOTS.map(s => <option key={s[0]} value={s[0]}>{s[1]}</option>)}</select></label>
    <div className="v-panel">
      <img src={`/venym/panel/${page}.webp`} alt={`The ${name} page of the Venym panel, for an example server`} width={1920} height={1290} />
      <nav aria-label="Pages of the panel">{SPOTS.map(([id, label, left, top, width, height]) => <button key={id} type="button" aria-label={label} aria-current={id === page || undefined} onPointerEnter={() => get(id)} onFocus={() => get(id)} onClick={() => setPage(id)} style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }} />)}</nav>
    </div>
  </>;
}

const TABS = [
  ['tickets', 'Tickets', Tickets, 'tickets'], ['applications', 'Applications', Applications, 'applications'], ['status', 'City status', City, 'city-status'],
  ['giveaways', 'Giveaways', Giveaways, 'giveaways'], ['links', 'Link filter', Links, 'link-filter'], ['panel', 'The panel', Panel, 'quick-start'],
] as const;

export function Demo() {
  const [at, setAt] = useState(0), [ready, setReady] = useState(false), list = useRef<HTMLDivElement>(null), [id, name, Scene, doc] = TABS[at];
  useEffect(() => setReady(true), []);
  const go = (n: number) => { const i = (n + TABS.length) % TABS.length; setAt(i); (list.current?.children[i] as HTMLElement)?.focus(); };
  return (
    <div className="v-demo" data-ready={ready || undefined}>
      <div className="v-tabs" role="tablist" aria-label="Previews" ref={list} onKeyDown={e => { if (e.key === 'ArrowRight') go(at + 1); if (e.key === 'ArrowLeft') go(at - 1); }}>
        {TABS.map(([key, label], i) => <button key={key} type="button" role="tab" id={`tab-${key}`} aria-controls="preview" aria-selected={i === at} tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)}>{label}</button>)}
      </div>
      <div role="tabpanel" id="preview" aria-labelledby={`tab-${id}`}><Scene key={id} /></div>
      <p className="v-doc"><Link href={`/venym/docs/${doc}`}>{id === 'panel' ? 'How to set it up' : `How to set up ${id === 'links' ? 'the link filter' : name.toLowerCase()}`}</Link></p>
    </div>
  );
}
