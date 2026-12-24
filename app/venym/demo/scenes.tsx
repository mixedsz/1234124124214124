'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Discord, PEOPLE, Ping, clock, newId, useLater, useMessages, type Group, type Message, type Who } from './discord';

const PINK = '#b23a7f', RED = '#ed4245', BANNER = '/venym/demo/banner.webp', LOGO = '/venym/demo/logo.webp', STAFF = '#3ba55d';
const STAFF_ON: { name: string; people: Who[] }[] = [{ name: 'Management', people: ['marcus'] }, { name: 'Support Team', people: ['nina'] }, { name: 'Bots', people: ['venym'] }, { name: 'Online', people: ['you', 'tony', 'dre', 'kayla', 'mike'] }];
const msg = (who: Who, at: string, m: Partial<Message>): Message => ({ id: newId(), who, at, ...m });
const At = ({ who }: { who: Who }) => <Ping>@{PEOPLE[who].name}</Ping>;
/** Under the channel: what to do, and things that happen outside Discord. */
const Bar = ({ children, again }: { children: ReactNode; again?: () => void }) => <div className="v-bar"><p>{children}</p>{again && <button type="button" onClick={again}>Start over</button>}</div>;

// ---- tickets
const KINDS = [['Support', '🎫', 'blue', 'support'], ['Donations', '💎', 'green', 'donations'], ['Report a player', '🚨', 'red', 'report-a-player']] as const;
const HELP: Record<string, string> = { support: 'Hey! What can I help you with?', donations: 'Hey! Send me your Tebex transaction ID and I will check it for you.', 'report-a-player': 'Hey, sorry that happened. Do you have a clip, and the name or ID of the player?' };
export function Tickets() {
  const { later, stop } = useLater(), [room, setRoom] = useState('open-a-ticket'), [ticket, setTicket] = useState<(typeof KINDS)[number] | null>(null), [typing, setTyping] = useState<Who | null>(null), [done, setDone] = useState(false), [logged, setLogged] = useState(false), [claimed, setClaimed] = useState(false);
  const lobby = useMessages([]), chat = useMessages([]), logs = useMessages([msg('venym', '6:12 PM', { embed: { title: 'Ticket #142 closed', color: PINK, text: <><b>Opened by</b> <Ping>@rico</Ping></>, fields: [['Type', 'Support'], ['Claimed by', <Ping key="n">@Nina Cole</Ping>], ['Messages', '23 (2 pictures)']] }, file: ['ticket-0142.html', 'Transcript, opens in any browser'] })]);
  const name = ticket && `${ticket[3]}-0143`;
  function open(kind: (typeof KINDS)[number]) {
    if (ticket) { lobby.add({ who: 'venym', onlyYou: true, text: <>You already have an open ticket: <Ping>#{name}</Ping></> }); return; }
    setTicket(kind); setDone(false); setClaimed(false);
    lobby.add({ who: 'venym', onlyYou: true, text: <>Your ticket is open: <Ping>#{kind[3]}-0143</Ping></> });
    chat.reset([{ id: 'open', who: 'venym', at: clock(), ping: true, text: <><At who="you" /> <Ping role={STAFF}>@Support Team</Ping></>, embed: { title: `${kind[1]} ${kind[0]}`, color: PINK, text: <>Thanks for reaching out, <At who="you" />! Tell us what is going on and staff will be with you soon.</> } }]);
    later(() => setRoom(`${kind[3]}-0143`), 900);
    later(() => { setClaimed(true); chat.add({ who: 'venym', text: <>🙋 <At who="nina" /> is your main contact for this ticket. Other staff can still read and help.</> }); }, 3000);
    later(() => setTyping('nina'), 3600);
    later(() => { setTyping(null); chat.add({ who: 'nina', text: HELP[kind[3]] }); }, 5600);
  }
  function close() {
    stop(); setTyping(null); const n = name!, k = ticket!;
    chat.add({ who: 'venym', onlyYou: true, text: 'Saving the transcript and closing...' });
    later(() => { logs.add({ who: 'venym', embed: { title: 'Ticket #143 closed', color: PINK, text: <><b>Opened by</b> <Ping>@You</Ping></>, fields: [['Type', k[0]], ['Claimed by', <Ping key="n">@Nina Cole</Ping>], ['Closed by', 'You'], ['Messages', `${chat.list.filter(m => !m.onlyYou).length} (0 pictures)`], ['Copy sent to member', 'Yes']] }, file: [`${n.replace(k[3], 'ticket')}.html`, 'Transcript, opens in any browser'] }); setTicket(null); setDone(true); setLogged(true); setRoom('ticket-logs'); }, 1600);
  }
  const ask = () => chat.add({ who: 'venym', onlyYou: true, text: 'Close this ticket? The channel is deleted and a transcript is saved.', buttons: [{ label: 'Close', look: 'red', press: close }, { label: 'Close with a reason', press: close }] });
  const panel = msg('venym', '2:04 PM', { id: 'panel', embed: { title: 'Need help?', color: PINK, text: <>Press the button that fits and a private channel opens for you and our staff.<br /><br />Please explain your problem right away so we can help you faster.</>, image: BANNER }, buttons: KINDS.map(k => ({ label: k[0], emoji: k[1], look: k[2], press: () => open(k) })) });
  const inTicket = chat.list.map(m => (m.id === 'open' ? { ...m, buttons: [{ label: claimed ? 'Claimed by Nina Cole' : 'Claim', emoji: '🙋', look: (claimed ? 'green' : 'grey') as 'green' | 'grey', press: () => { chat.add({ who: 'venym', onlyYou: true, text: 'Only staff can claim tickets.' }); } }, { label: 'Close', emoji: '🔒', press: ask }] } : m));
  const groups: Group[] = [{ name: 'Support', channels: [{ name: 'open-a-ticket' }] }, ...(name ? [{ name: 'Tickets', channels: [{ name, unread: room !== name }] }] : []), { name: 'Staff', channels: [{ name: 'ticket-logs', unread: logged && room !== 'ticket-logs', locked: true }] }];
  const again = () => { stop(); setTicket(null); setTyping(null); setDone(false); setLogged(false); setRoom('open-a-ticket'); lobby.reset([]); logs.reset(logs.list.slice(0, 1)); };
  const here = room === 'open-a-ticket' ? [panel, ...lobby.list] : room === 'ticket-logs' ? logs.list : inTicket;
  return <>
    <Discord groups={groups} room={room} onRoom={setRoom} members={STAFF_ON} messages={here} typing={room === name ? typing : null} onDismiss={id => { lobby.remove(id); chat.remove(id); }}
      topic={room === 'open-a-ticket' ? 'Please do not DM staff. Open a ticket here.' : room === 'ticket-logs' ? 'Transcripts of closed tickets' : `Ticket #143, ${ticket?.[0]}, from you`}
      onSend={room === name ? t => { chat.add({ who: 'you', text: t }); } : undefined} />
    <Bar again={ticket || done ? again : undefined}>{done ? 'The ticket channel is gone. Staff keep a transcript here, and the member gets the same file in a DM.' : !ticket ? 'Press one of the three buttons to open a ticket.' : 'Only you and the staff see this channel. Write something, then press Close.'}</Bar>
  </>;
}

// ---- applications
const ANSWERS: [string, string][] = [['How old are you?', '23'], ['What is your timezone?', 'EST'], ['How many hours have you spent on the server?', 'Around 340 hours, mostly on my civ.'], ['What previous experience do you have as PD?', 'A year and a half as a patrol officer in another city, the last four months as a sergeant doing ride-alongs.'], ['Why should we choose you over other people?', 'I know the penal code, I write proper reports and I would rather talk a scene down than win it.']];
export function Applications() {
  const [state, setState] = useState<'waiting' | 'accepted' | 'denied'>('waiting'), [ask, setAsk] = useState<boolean | null>(null), [reason, setReason] = useState(''), [room, setRoom] = useState('applications'), [seen, setSeen] = useState(true), mine = useMessages([]), results = useMessages([msg('venym', '4:31 PM', { embed: { title: 'Application Accepted: Staff Application', color: PINK, text: <>Applicant: <Ping>@Kayla</Ping></>, fields: [['Reason', 'Great answers. Your training is on Saturday.', true]], footer: 'Decision by: Marcus Hill' } })]);
  const word = state === 'accepted' ? 'Accepted' : 'Denied';
  function decide(e: React.FormEvent) {
    e.preventDefault(); const yes = ask!, why = reason.trim(); setAsk(null); setState(yes ? 'accepted' : 'denied'); setSeen(false);
    results.add({ who: 'venym', embed: { title: `Application ${yes ? 'Accepted' : 'Denied'}: Police Application`, color: yes ? PINK : RED, text: <>Applicant: <At who="tony" /></>, fields: [['Reason', why, true]], footer: 'Decision by: You' } });
  }
  const view = { label: 'View Application Response', press: () => mine.add({ who: 'venym', onlyYou: true, embed: { title: 'Application: Police Application', color: PINK, text: <>From <At who="tony" /></>, fields: ANSWERS.map(([q, a]) => [q, a, true]) } }) };
  const post = msg('venym', '7:48 PM', { id: 'post', embed: { title: 'New application: Police Application', color: PINK, text: <>From <At who="tony" /> (tony)</>, thumb: PEOPLE.tony.img, fields: ANSWERS.slice(0, 4).map(([q, a]) => [q, a, true]) }, buttons: state === 'waiting' ? [view, { label: 'Accept', look: 'green', press: () => { setReason('Good answers. Report to the station for your ride-along.'); setAsk(true); } }, { label: 'Deny', look: 'red', press: () => { setReason('Not enough hours in the city yet. Try again in a month.'); setAsk(false); } }] : [view, { label: `You ${word}`, look: state === 'accepted' ? 'green' : 'red', off: true }] });
  const popup = ask !== null && <div className="d-modal" onClick={e => { if (e.target === e.currentTarget) setAsk(null); }} onKeyDown={e => { if (e.key === 'Escape') setAsk(null); }}><form role="dialog" aria-label={`${ask ? 'Accept' : 'Deny'} Application`} onSubmit={decide}><h4>{ask ? 'Accept' : 'Deny'} Application</h4><label>Reason<textarea autoFocus required rows={4} maxLength={300} value={reason} onChange={e => setReason(e.target.value)} /></label><div><button type="button" className="d-btn d-grey" onClick={() => setAsk(null)}>Cancel</button><button type="submit" className="d-btn d-blue">Submit</button></div></form></div>;
  const again = () => { setState('waiting'); setRoom('applications'); setSeen(true); mine.reset([]); results.reset(results.list.slice(0, 1)); };
  return <>
    <Discord groups={[{ name: 'Support', channels: [{ name: 'application-results', unread: !seen }] }, { name: 'Staff', channels: [{ name: 'applications', locked: true }] }]} room={room} onRoom={r => { setRoom(r); if (r === 'application-results') setSeen(true); }} members={STAFF_ON} popup={popup || undefined}
      topic={room === 'applications' ? 'New applications. Staff only.' : 'Who got in'} messages={room === 'applications' ? [post, ...mine.list] : results.list} onDismiss={mine.remove} onSend={room === 'applications' ? t => { mine.add({ who: 'you', text: t }); } : undefined} />
    <Bar again={state !== 'waiting' ? again : undefined}>{state === 'waiting' ? 'You are staff here. Accept or deny Tony.' : state === 'accepted' ? <>Tony now has the Police role and got your reason in a DM. The result is also in <button type="button" className="v-in" onClick={() => { setRoom('application-results'); setSeen(true); }}>#application-results</button>.</> : <>Tony got your reason in a DM. The result is also in <button type="button" className="v-in" onClick={() => { setRoom('application-results'); setSeen(true); }}>#application-results</button>.</>}</Bar>
  </>;
}

// ---- city status
export function City() {
  const { later, stop } = useLater(), [online, setOnline] = useState(true), [count, setCount] = useState(47), [busy, setBusy] = useState(false), [room, setRoom] = useState('server-status'), [seen, setSeen] = useState(true), [refreshed, setRefreshed] = useState(4), alerts = useMessages([msg('venym', '6:00 AM', { text: <Ping role="#99aab5">@Restart Pings</Ping>, embed: { title: '🔄 Server Restarted', color: PINK, text: 'The server has been restarted and is now online!' }, buttons: [{ label: 'Connect', link: true }] })]);
  useEffect(() => { const t = setInterval(() => setRefreshed(s => { if (s < 20) return s + 1; if (online) setCount(c => Math.min(64, Math.max(38, c + Math.round(Math.random() * 4 - 1.8)))); return 1; }), 1000); return () => clearInterval(t); }, [online]);
  function restart() {
    setBusy(true); setOnline(false); setCount(0); setRefreshed(1); setRoom('server-status');
    later(() => { setOnline(true); setCount(3); setRefreshed(1); setSeen(false); alerts.add({ who: 'venym', ping: true, text: <Ping role="#99aab5">@Restart Pings</Ping>, embed: { title: '🔄 Server Restarted', color: PINK, text: 'The server has been restarted and is now online!' }, buttons: [{ label: 'Connect', link: true }] }); }, 4200);
    later(() => { setRoom('restarts'); setSeen(true); }, 5400);
    [12, 26, 39].forEach((n, i) => later(() => { setCount(n); setRefreshed(1); }, 7000 + i * 2500));
    later(() => setBusy(false), 12500);
  }
  useEffect(() => stop, [stop]);
  const status = msg('venym', '9:15 AM', { id: 'status', embed: { title: '📊 Server Statistics', color: online ? PINK : RED, fields: [['Server Status', online ? '🟢 Online' : '🔴 Offline'], ['FiveM Status', online ? '🟢 Operational' : '🔴 Down'], ['Player Count', `[${count}/64]`], ['Refreshed', `${refreshed} second${refreshed === 1 ? '' : 's'} ago`]], image: BANNER, footer: 'Marlowe City RP' }, buttons: [{ label: 'Connect', link: true }] });
  return <>
    <Discord groups={[{ name: 'City', channels: [{ name: 'server-status' }, { name: 'restarts', unread: !seen }] }]} room={room} onRoom={r => { setRoom(r); if (r === 'restarts') setSeen(true); }} members={STAFF_ON}
      topic={room === 'server-status' ? 'Who is in the city right now' : 'You get a ping here when the city is back'} messages={room === 'server-status' ? [status] : alerts.list} />
    <div className="v-bar"><p>{busy && !online ? 'The city went down. The bot noticed by itself.' : busy ? 'It is back up, and everyone with the role got a ping.' : 'One message that keeps itself up to date. See what happens when your server restarts.'}</p><button type="button" disabled={busy} onClick={restart}>Restart the city</button></div>
  </>;
}

// ---- giveaways
export function Giveaways() {
  const [inside, setInside] = useState(false), [ended, setEnded] = useState<Who | null>(null), said = useMessages([]);
  const press = () => { setInside(!inside); said.add({ who: 'venym', onlyYou: true, text: inside ? 'You left the giveaway.' : 'You are in. Good luck! 🍀 Press again to leave.' }); };
  function end() {
    const pool: Who[] = [...(inside ? ['you'] as Who[] : []), 'tony', 'kayla', 'mike', 'dre'], won = pool[Math.floor(Math.random() * pool.length)];
    setEnded(won); said.add({ who: 'venym', ping: won === 'you', text: <>🎉 Congratulations <At who={won} />! You won <b>Gang Starter Pack</b>.</> });
  }
  const post = msg('venym', '5:30 PM', { id: 'gw', embed: { title: 'Gang Starter Pack', color: PINK, image: BANNER, text: <>A block of your own, three cars and a stash house.<br /><br />{ended ? 'Ended: a few seconds ago' : 'Ends: in 22 hours'}<br />Hosted by: <At who="marcus" /><br />Entries: <b>{86 + (inside ? 1 : 0)}</b><br />{ended ? <>Winners: <At who={ended} /></> : <>Winners: <b>1</b></>}</> }, buttons: [{ label: ended ? 'Ended' : 'Enter', emoji: '🎉', look: ended ? 'grey' : 'blue', off: Boolean(ended), press }] });
  return <>
    <Discord groups={[{ name: 'Community', channels: [{ name: 'giveaways' }] }]} room="giveaways" onRoom={() => {}} members={STAFF_ON} topic="Good luck!" messages={[post, ...said.list]} onDismiss={said.remove} />
    <div className="v-bar"><p>{ended ? 'The bot draws the winner. Not happy with it? Draw another one in the panel.' : 'Enter the giveaway, then end it to see who wins.'}</p><button type="button" onClick={() => { if (!ended) return end(); setEnded(null); setInside(false); said.reset([]); }}>{ended ? 'Start over' : 'End it now'}</button></div>
  </>;
}

// ---- link filter
// The same rules as the bot: full links, invites, and well-known endings without https://
const LINK = /https?:\/\/[^\s<>()[\]|`"]+|(?:discord\s*)?\.\s*gg\s*\/\s*[\w-]{2,}|(?<![\w@./-])(?:[a-z0-9-]+\.)+(?:com|net|org|io|xyz|ru|cc|biz)(?![\w-])(?:\/[^\s<>()[\]|`"]*)?/i;
const ALLOWED = /(^|\/\/|\.|\s)(youtube\.com|youtu\.be|tenor\.com|giphy\.com|twitch\.tv|medal\.tv|streamable\.com|cfx\.re|marlowecity\.tebex\.io|discord\.gg\/marlowecity)([/?\s]|$)/i;
const STEPS = [['you got a warning', 'a timeout of 10 minutes', 'Warned'], ['you are timed out for 10 minutes', 'a timeout of 1 hour', 'Timed out for 10 minutes']];
export function Links() {
  const start = [msg('mike', '8:39 PM', { text: 'anyone down for a car meet later?' }), msg('kayla', '8:40 PM', { text: 'yes!! docks again?' })];
  const { later, stop } = useLater(), [n, setN] = useState(0), [room, setRoom] = useState('general'), [seen, setSeen] = useState(true), chat = useMessages(start), logs = useMessages([]);
  function send(text: string) {
    const link = LINK.exec(text)?.[0], id = chat.add({ who: 'you', text });
    if (!link || ALLOWED.test(link)) return;
    const s = STEPS[Math.min(n, 1)], count = n + 1; setN(count);
    const host = /gg\s*\//i.test(link) ? 'discord.gg' : link.replace(/^https?:\/\//i, '').replace(/^www\./i, '').split(/[/?#]/)[0].toLowerCase().slice(0, 60);
    later(() => {
      chat.remove(id);
      const why = () => chat.add({ who: 'venym', onlyYou: true, embed: { title: 'Link removed', color: PINK, text: <>Your link to <b>{host}</b> in Marlowe City RP was removed.<br /><b>What happened:</b> {s[0]}.<br /><b>Next time:</b> {s[1]}.</> } });
      const note = chat.add({ who: 'venym', ping: true, text: <><At who="you" />, links are not allowed here.</>, buttons: [{ label: 'See your punishment', press: why }] });
      later(() => chat.remove(note), 20000);
      logs.add({ who: 'venym', embed: { author: 'you', color: '#ffbe4d', text: <><b>Link removed in <Ping>#general</Ping></b> from <At who="you" /><br /><code>{link.slice(0, 80)}</code><br /><b>Result:</b> {s[2]}<br /><b>Links so far:</b> {count}</> } }); setSeen(false);
    }, 450);
  }
  const again = () => { stop(); setN(0); setRoom('general'); setSeen(true); chat.reset(start); logs.reset([]); };
  return <>
    <Discord groups={[{ name: 'Community', channels: [{ name: 'general' }] }, { name: 'Staff', channels: [{ name: 'mod-logs', unread: !seen, locked: true }] }]} room={room} onRoom={r => { setRoom(r); if (r === 'mod-logs') setSeen(true); }} members={STAFF_ON}
      topic={room === 'general' ? 'Talk about the city' : 'What the bot removed, and why'} messages={room === 'general' ? chat.list : logs.list.length ? logs.list : [msg('marcus', '8:12 PM', { id: 'quiet', text: 'quiet night so far' })]} onDismiss={chat.remove}
      onSend={room === 'general' ? send : undefined} tries={room === 'general' ? ['join my city discord.gg/othercity', 'my clip: youtube.com/watch?v=abc'] : undefined} blocked={room === 'general' && n >= 2 ? 'You are timed out for 10 minutes' : undefined} />
    <Bar again={n ? again : undefined}>{n === 0 ? 'Send a link to general, or press one of the two examples. YouTube is allowed here, other cities are not.' : n === 1 ? 'Gone before anyone could click it. Press See your punishment, or try a second link.' : 'The second link is a timeout. You choose the steps yourself, and staff see all of it in #mod-logs.'}</Bar>
  </>;
}
