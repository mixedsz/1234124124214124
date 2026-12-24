'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, RotateCw } from 'lucide-react';
import { api, Button, Card, Field, inputClass, Loading, Notice, useLoad } from './ui';
import { Select } from './select';
import type { VenymLicense, VenymState } from '@/lib/venym';

type Data = { ready: false } | ({ ready: true; url: string; shop: { name: string; days: number | null }[] } & VenymState);

const LENGTHS = [['3', '3 days (trial)'], ['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['365', '1 year'], ['0', 'Never ends']];
const length = (days: number) => LENGTHS.find(([d]) => d === String(days))?.[1].replace(' (trial)', '') ?? `${days} days`;
const day = (t: number) => new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
const STATES: Record<VenymLicense['state'], [string, string]> = {
  unused: ['Not used', 'bg-blue-500/10 text-blue-300'], active: ['Active', 'bg-green-500/10 text-green-300'],
  expired: ['Ran out', 'bg-amber-500/10 text-amber-300'], ended: ['Ended', 'bg-neutral-800 text-neutral-400'],
};
const BOT = { online: ['Online', 'bg-green-400'], starting: ['Connecting to Discord', 'bg-amber-400'], restarting: ['Restarting', 'bg-amber-400'], stopping: ['Stopping', 'bg-amber-400'], stopped: ['Off', 'bg-neutral-500'], blocked: ['Needs your attention', 'bg-red-400'] } as const;

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button className="!px-3 !py-1.5" onClick={async () => { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); }}>
      {done ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} {done ? 'Copied' : label}
    </Button>
  );
}

function Setup() {
  return (
    <Card title="Connect your bot">
      <p className="text-sm text-neutral-400 mb-4">The bot runs on a VPS. When it is installed there, the installer shows you two values. Put them in Vercel and this page starts working.</p>
      <ol className="list-decimal pl-5 space-y-2 text-sm">
        <li>Follow <strong className="text-white">SETUP.md</strong> in venym.zip to put the bot on your VPS.</li>
        <li>In Vercel, open this project, then Settings and Environment Variables. Add <code className="text-white">NEXT_PUBLIC_VENYM_URL</code> as Config and <code className="text-white">VENYM_KEY</code> as Secret.</li>
        <li>Redeploy the website.</li>
      </ol>
    </Card>
  );
}

export function Venym() {
  const { data, error, reload } = useLoad<Data>('/api/admin/venym');
  const [form, setForm] = useState({ days: '30', count: '1', note: '' });
  const [made, setMade] = useState<string[]>([]);
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const [find, setFind] = useState('');
  const [open, setOpen] = useState<{ key: string; what: 'end' | 'reset' | 'move' } | null>(null);
  const [to, setTo] = useState('');
  const [done, setDone] = useState('');
  const state = data?.ready ? data.bot.state : null;

  // A bot that is starting is usually there within half a minute
  useEffect(() => {
    if (!state || !['starting', 'restarting', 'stopping'].includes(state)) return;
    const t = setInterval(reload, 5000);
    return () => clearInterval(t);
  }, [state, reload]);

  const run = async (name: string, body: Record<string, unknown>) => {
    setBusy(name); setProblem('');
    try { return await api<{ keys?: string[] }>('/api/admin/venym', body); }
    catch (e) { setProblem((e as Error).message); return null; }
    finally { setBusy(''); }
  };
  const make = async () => {
    const res = await run('create', { action: 'create', days: Number(form.days), count: Number(form.count), note: form.note });
    if (!res) return;
    setMade(res.keys ?? []); setForm(f => ({ ...f, note: '' })); reload();
  };
  const change = async (what: 'end' | 'reset' | 'move', key: string) => {
    if (!await run(what, { action: what, key, to: to.trim() })) return;
    if (what === 'end') setMade(m => m.filter(k => k !== key));
    setDone(what === 'reset' ? 'The key is new again. You can give it to someone else.' : what === 'move' ? 'The key was moved. Venym is on in the new server.' : 'The key was ended.');
    setOpen(null); setTo(''); reload();
  };
  const ask = (key: string, what: 'end' | 'reset' | 'move') => { setOpen({ key, what }); setTo(''); setDone(''); setProblem(''); };

  if (error) return <div className="space-y-4"><Notice kind="error">{error}</Notice><Button onClick={reload}>Try again</Button></div>;
  if (!data) return <Loading />;
  if (!data.ready) return <Setup />;

  const online = state === 'online';
  const q = find.trim().toLowerCase();
  const rows = (data.licenses ?? []).filter(r => !q || `${r.key} ${r.server} ${r.guildId ?? ''} ${r.note} ${r.ref ?? ''}`.toLowerCase().includes(q));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex items-center gap-2 text-sm font-semibold text-white mr-auto"><span className={`w-2.5 h-2.5 rounded-full ${BOT[data.bot.state][1]}`} /> {BOT[data.bot.state][0]}</span>
        <Button busy={busy === 'power'} onClick={async () => { await run('power', { action: state === 'stopped' || state === 'blocked' ? 'start' : 'restart' }); reload(); }}><RotateCw className="w-4 h-4" /> {state === 'stopped' || state === 'blocked' ? 'Start bot' : 'Restart bot'}</Button>
        <a href={`${data.url}/panel`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 transition">Open bot panel <ExternalLink className="w-4 h-4" /></a>
      </div>
      {data.bot.message && <Notice kind={state === 'blocked' ? 'error' : 'info'}>{data.bot.message}</Notice>}
      {problem && <Notice kind="error">{problem}</Notice>}
      {done && <Notice kind="ok">{done}</Notice>}

      <Card title="Sold on Tebex">
        {data.shop.length === 0 ? <p className="text-sm text-neutral-400">Nothing for sale yet. Make a Tebex category with “Venym” in its name and put a package in it, like “Venym - 1 Month”. It then shows on your Venym page.</p> : <>
          <ul className="flex flex-wrap gap-2 text-sm">{data.shop.map(s => <li key={s.name} className={`px-3 py-1.5 rounded-lg ${s.days === null ? 'bg-red-500/10 text-red-300' : 'bg-neutral-800 text-neutral-200'}`}>{s.name}: {s.days === null ? 'length not clear' : length(s.days).toLowerCase()}</li>)}</ul>
          {data.shop.some(s => s.days === null) && <p className="text-sm text-red-300 mt-3">Put the length in the package name, like “1 Week”, “3 Months” or “Lifetime”. Until then that package is not for sale on your Venym page.</p>}
          <p className="text-sm text-neutral-500 mt-3">Buyers get their key by themselves right after paying. You don’t have to make any for them.</p>
        </>}
        {online && !data.orders && <div className="mt-4"><Notice kind="error">Install the newest venym.zip on your VPS before you sell. The version that runs now cannot make keys for orders.</Notice></div>}
      </Card>

      <Card title="Make keys">
        <div className="grid sm:grid-cols-[1fr_7rem] lg:grid-cols-[14rem_7rem_1fr_auto] gap-4 lg:items-end">
          <div><span className="block text-sm font-medium text-neutral-300 mb-1.5">Works for</span><Select label="Works for" value={form.days} onChange={days => setForm({ ...form, days })} groups={[{ options: LENGTHS.map(([value, label]) => ({ value, label })) }]} /></div>
          <Field label="How many"><input type="number" min={1} max={50} className={inputClass} value={form.count} onChange={e => setForm({ ...form, count: e.target.value })} /></Field>
          <div className="sm:col-span-2 lg:col-span-1"><Field label="Note (only you see it)"><input className={inputClass} maxLength={200} placeholder="Marcus, paid Dec" value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></Field></div>
          <Button kind="primary" busy={busy === 'create'} disabled={!online} onClick={make}>{Number(form.count) > 1 ? 'Make keys' : 'Make key'}</Button>
        </div>
        {!online && <p className="text-sm text-neutral-500 mt-3">You can make keys when the bot is online.</p>}
        {made.length > 0 && (
          <div className="mt-5 rounded-xl border border-green-500/30 bg-green-500/10 p-4" role="status">
            <p className="text-sm text-green-200 mb-3">{made.length > 1 ? 'Your keys. Each one works on one Discord server.' : 'Send this to your customer. It works on one Discord server.'}</p>
            <div className="font-mono text-sm text-white space-y-1 mb-3 break-all">{made.map(k => <div key={k}>{k}</div>)}</div>
            <CopyButton text={made.join('\n')} label={made.length > 1 ? 'Copy all' : 'Copy key'} />
          </div>
        )}
      </Card>

      {online && !data.servers && <Notice kind="info">Moving and resetting keys needs the newest version of the bot. Install the latest venym.zip on your VPS.</Notice>}
      {data.licenses && (
        <Card title="All keys" action={<input type="search" aria-label="Find a key, server or note" placeholder="Find a key, server or note" className={`${inputClass} sm:!w-72`} value={find} onChange={e => setFind(e.target.value)} />}>
          {rows.length === 0 ? <p className="text-sm text-neutral-500">{q ? 'Nothing found.' : 'No keys yet. Make your first one above.'}</p> : (
            <ul className="divide-y divide-neutral-800">
              {rows.slice(0, 300).map(r => (
                <li key={r.key} className="py-3 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <div className="min-w-0 flex-1 basis-60">
                    <div className="font-mono text-sm text-white break-all">{r.key}{r.trial && <span className="font-sans ml-2 px-2 py-0.5 rounded-md text-xs font-semibold bg-purple-500/15 text-purple-300">Free trial</span>}</div>
                    {r.note && !r.trial && <div className="text-sm text-neutral-500 break-words">{r.note}{r.ref && `, order ${r.ref}`}</div>}
                  </div>
                  <div className="text-sm text-neutral-400 w-full sm:w-64">
                    <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-semibold mr-2 ${STATES[r.state][1]}`}>{STATES[r.state][0]}</span>
                    {r.endsAt ? `${r.state === 'active' ? 'until' : 'to'} ${day(r.endsAt)}` : length(r.days)}
                    {r.server && <div className="text-neutral-300 mt-1 break-words">{r.server}{r.here === false && <span className="text-amber-300"> (bot was removed)</span>}</div>}
                  </div>
                  <div className="flex flex-wrap gap-2 sm:w-60 sm:justify-end">
                    {r.state === 'unused' && <CopyButton text={r.key} />}
                    {open?.key !== r.key && data.servers && (r.state === 'unused' || r.state === 'active') && <Button className="!px-3 !py-1.5" disabled={!online} onClick={() => ask(r.key, 'move')}>{r.state === 'unused' ? 'Use on server' : 'Move'}</Button>}
                    {open?.key !== r.key && data.servers && r.state !== 'unused' && <Button className="!px-3 !py-1.5" disabled={!online} onClick={() => ask(r.key, 'reset')}>Reset</Button>}
                    {open?.key !== r.key && (r.state === 'unused' || r.state === 'active') && <Button kind="danger" className="!px-3 !py-1.5" disabled={!online} onClick={() => ask(r.key, 'end')}>End</Button>}
                  </div>
                  {open?.key === r.key && (
                    <div className="basis-full rounded-xl bg-neutral-800/60 p-4 flex flex-wrap items-end gap-3 text-sm">
                      <div className="flex-1 basis-72">
                        {open.what === 'end' && (r.state === 'active' ? `The bot stops working in ${r.server} right away, unless they have another key. Their settings are kept.` : 'Nobody will be able to use this key.')}
                        {open.what === 'reset' && <>{r.state === 'active' && `The key is taken off ${r.server}, and the bot stops there unless they have another key. `}The key becomes new again and gives all of its {r.days === 0 ? 'time' : `${r.days} days`} to whoever uses it next.{r.trial && ' That server does not get a second free trial.'}</>}
                        {open.what === 'move' && <>
                          <p className="mb-3">{r.state === 'active' ? `The key leaves ${r.server} and keeps the time it has left.` : 'The key starts on that server right away.'}</p>
                          <Select label="Server" value={data.servers?.some(x => x.id === to) ? to : ''} onChange={setTo} groups={[{ options: [{ value: '', label: 'Choose a server' }, ...(data.servers ?? []).filter(x => x.id !== r.guildId).map(x => ({ value: x.id, label: `${x.name} (${x.members.toLocaleString()} members)` }))] }]} />
                          <div className="mt-3"><Field label="Or paste a server ID"><input className={inputClass} inputMode="numeric" maxLength={20} placeholder="123456789012345678" value={to} onChange={e => setTo(e.target.value.replace(/\D/g, ''))} /></Field></div>
                        </>}
                      </div>
                      <Button className="!py-1.5" onClick={() => setOpen(null)}>Cancel</Button>
                      <Button kind={open.what === 'end' ? 'danger' : 'primary'} className="!py-1.5" busy={busy === open.what} disabled={open.what === 'move' && !to} onClick={() => change(open.what, r.key)}>{open.what === 'end' ? 'End key' : open.what === 'reset' ? 'Reset key' : 'Move key'}</Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}
