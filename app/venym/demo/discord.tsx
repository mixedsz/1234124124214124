'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

/** The people and channels of the example server. Nothing here talks to Discord. */
export const PEOPLE = {
  venym: { name: 'Venym', img: '/venym/icon.png', color: '#43ee12', app: true, note: '/help' },
  you: { name: 'You', img: '/venym/demo/you.svg', color: '#7bd88f', note: '' },
  nina: { name: 'Nina Cole', img: '/venym/demo/nina.svg', color: '#3ba55d', note: 'Support Team' },
  marcus: { name: 'Marcus Hill', img: '/venym/demo/marcus.svg', color: '#ff8a3d', note: 'Management' },
  tony: { name: 'Tony Vega', img: '/venym/demo/tony.svg', color: '#7bd88f', note: 'Playing FiveM' },
  kayla: { name: 'Kayla', img: '/venym/demo/kayla.svg', color: '#7bd88f', note: '' },
  dre: { name: 'Dre', img: '/venym/demo/dre.svg', color: '#b07cff', note: 'Playing FiveM' },
  rico: { name: 'Rico', img: '/venym/demo/rico.svg', color: '#8a63d2', note: '' },
  mike: { name: 'Big Mike', img: '/venym/demo/mike.svg', color: '#1abc9c', note: 'Playing FiveM' },
} as const;
export type Who = keyof typeof PEOPLE;
const person = (who: Who) => PEOPLE[who] as { name: string; img: string; color: string; app?: boolean; note: string };

export type Button = { label: string; emoji?: string; look?: 'blue' | 'green' | 'red' | 'grey'; off?: boolean; link?: boolean; press?: () => void };
export type Embed = { title?: string; text?: ReactNode; color?: string; fields?: [string, ReactNode, boolean?][]; image?: string; thumb?: string; footer?: string; author?: Who };
export type Message = { id: string; who: Who; at: string; text?: ReactNode; embed?: Embed; buttons?: Button[]; file?: [string, string]; onlyYou?: boolean; used?: string; ping?: boolean };
export type Group = { name: string; channels: { name: string; unread?: boolean; locked?: boolean }[] };

export const Ping = ({ children, role }: { children: ReactNode; role?: string }) => <span className="d-ping" style={role ? { color: role, background: `${role}26` } : undefined}>{children}</span>;
export const clock = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

let made = 0;
export const newId = () => `m${++made}`;

/** A list of messages you can add to, change and remove from. */
export function useMessages(start: Message[]) {
  const [list, setList] = useState(start);
  const add = useCallback((m: Omit<Message, 'id' | 'at'> & { id?: string }) => { const id = m.id ?? newId(); setList(l => [...l, { ...m, id, at: clock() }]); return id; }, []);
  const change = useCallback((id: string, to: Partial<Message>) => setList(l => l.map(m => (m.id === id ? { ...m, ...to } : m))), []);
  const remove = useCallback((id: string) => setList(l => l.filter(m => m.id !== id)), []);
  return { list, add, change, remove, reset: useCallback((l: Message[]) => setList(l), []) };
}
/** Timers that stop when the demo is closed or started over. */
export function useLater() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = useCallback(() => { timers.current.forEach(clearTimeout); timers.current = []; }, []);
  useEffect(() => stop, [stop]);
  return { later: useCallback((fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); }, []), stop };
}

function Line({ m, onDismiss }: { m: Message; onDismiss?: (id: string) => void }) {
  const p = person(m.who), e = m.embed;
  return (
    <li className={`d-msg${m.onlyYou ? ' d-only' : ''}${m.ping ? ' d-pinged' : ''}`}>
      {m.used && <div className="d-used"><img src={PEOPLE.you.img} alt="" width={16} height={16} />You used <b>{m.used}</b></div>}
      <img className="d-face" src={p.img} alt="" width={40} height={40} />
      <div className="d-body">
        <div className="d-who"><b style={{ color: p.color }}>{p.name}</b>{p.app && <span className="d-app">APP</span>}<time>{m.at}</time></div>
        {m.text && <div className="d-text">{m.text}</div>}
        {e && <div className="d-embed" style={{ borderLeftColor: e.color ?? '#b23a7f' }}>
          <div className="d-in">
            <div className="d-main">
              {e.author && <div className="d-author"><img src={person(e.author).img} alt="" width={24} height={24} />{e.author}</div>}
              {e.title && <div className="d-title">{e.title}</div>}
              {e.text && <div className="d-text">{e.text}</div>}
              {e.fields && <div className="d-fields">{e.fields.map(([k, v, wide]) => <div key={k} className={wide ? 'd-wide' : ''}><b>{k}</b><span>{v}</span></div>)}</div>}
            </div>
            {e.thumb && <img className="d-thumb" src={e.thumb} alt="" width={80} height={80} />}
          </div>
          {e.image && <img className="d-pic" src={e.image} alt="" width={1000} height={340} />}
          {e.footer && <div className="d-footer">{e.footer}</div>}
        </div>}
        {m.file && <div className="d-file"><span aria-hidden="true">📄</span><div><b>{m.file[0]}</b><small>{m.file[1]}</small></div></div>}
        {m.buttons && <div className="d-buttons">{m.buttons.map(b => <button key={b.label} type="button" className={`d-btn d-${b.look ?? 'grey'}`} disabled={b.off} onClick={b.press}>{b.emoji && <span aria-hidden="true">{b.emoji}</span>}{b.label}{b.link && <span className="d-out" aria-hidden="true">↗</span>}</button>)}</div>}
        {m.onlyYou && <div className="d-foot"><span aria-hidden="true">👁</span> Only you can see this{onDismiss && <> · <button type="button" onClick={() => onDismiss(m.id)}>Dismiss message</button></>}</div>}
      </div>
    </li>
  );
}

export function Discord({ groups, room, onRoom, topic, messages, onDismiss, typing, members, input, onSend, blocked, tries, popup }: {
  groups: Group[]; room: string; onRoom: (name: string) => void; topic: string; messages: Message[]; onDismiss?: (id: string) => void; typing?: Who | null; members: { name: string; people: Who[] }[];
  input?: string; onSend?: (text: string) => void; blocked?: string; tries?: string[]; popup?: ReactNode;
}) {
  const feed = useRef<HTMLDivElement>(null), [text, setText] = useState('');
  // Follows new messages inside the channel, without moving the page
  useEffect(() => { const f = feed.current; if (f) f.scrollTop = f.scrollHeight; }, [messages.length, typing, room]);
  const send = (t: string) => { if (!t.trim() || blocked) return; setText(''); onSend?.(t.trim()); };
  return (
    <div className="d">
      <nav className="d-side" aria-label="Channels of the example server">
        <div className="d-server"><img src="/venym/demo/logo.webp" alt="" width={24} height={24} />Marlowe City RP</div>
        <div className="d-rooms">{groups.map(g => <div key={g.name} className="d-group"><h4>{g.name}</h4>{g.channels.map(c => <button key={c.name} type="button" className={`${c.unread ? 'd-new' : ''}`} aria-current={c.name === room || undefined} onClick={() => onRoom(c.name)}><span aria-hidden="true">{c.locked ? '🔒' : '#'}</span>{c.name}</button>)}</div>)}</div>
        <div className="d-me"><img src={PEOPLE.you.img} alt="" width={32} height={32} /><div><b>You</b><small>Online</small></div></div>
      </nav>
      <section className="d-chat" aria-label={`Channel ${room}`}>
        <header><span aria-hidden="true">#</span><b>{room}</b><p>{topic}</p></header>
        <div className="d-feed" ref={feed} tabIndex={0} role="log" aria-label="Messages"><ul>{messages.map(m => <Line key={m.id} m={m} onDismiss={onDismiss} />)}</ul></div>
        <div className="d-under">
          {tries && !blocked && <div className="d-tries">{tries.map(t => <button key={t} type="button" onClick={() => send(t)}>{t}</button>)}</div>}
          {onSend ? <form onSubmit={e => { e.preventDefault(); send(text); }}><input value={text} disabled={Boolean(blocked)} onChange={e => setText(e.target.value)} placeholder={blocked ?? input ?? `Message #${room}`} aria-label={`Message #${room}`} maxLength={200} autoComplete="off" /></form>
            : <div className="d-nosend">You do not have permission to send messages in this channel.</div>}
          <div className="d-typing" aria-live="polite">{typing && <><i /><i /><i /> <b>{person(typing).name}</b> is typing...</>}</div>
        </div>
      </section>
      <aside className="d-members" aria-label="Members">{members.map(g => <div key={g.name}><h4>{g.name} — {g.people.length}</h4>{g.people.map(w => { const p = person(w); return <div key={w} className="d-member"><span className="d-on"><img src={p.img} alt="" width={32} height={32} /></span><div><b style={{ color: p.color }}>{p.name}{p.app && <span className="d-app">APP</span>}</b>{p.note && <small>{p.note}</small>}</div></div>; })}</div>)}</aside>
      {popup}
    </div>
  );
}
