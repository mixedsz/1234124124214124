'use client';

import { useEffect, useState } from 'react';
import { OptionGroup, Select } from './select';
import { api, Button, Card, Field, inputClass, Loading, Notice, useLoad, when } from './ui';

interface Settings { on: boolean; channelId: string; scriptMin: number; scriptMax: number; mloMax: number }
interface Data {
  pinged: number | null; bell: string | null; settings: Settings; scripts: number; mlos: number;
  current: { name: string; kind: string; ends: string; entered: number | null; link: string } | null;
  next: { id: number; name: string; kind: string; price: string; at: string } | null;
  past: { n: number; name: string; entered: number; winner: string; state: 'claimed' | 'closed' | 'waiting'; link: string }[];
}

/** A script one week, an MLO the next. Starts and ends by itself. */
export function Giveaways({ channels }: { channels: OptionGroup[] }) {
  const { data, error, reload } = useLoad<Data>('/api/admin/giveaway');
  const [form, setForm] = useState<Settings | null>(null);
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState<{ kind: 'ok' | 'error' | 'info'; text: string } | null>(null);
  useEffect(() => { if (data) setForm(data.settings); }, [data]);
  const title = 'Giveaways';
  if (error) return <Card title={title} className="max-w-3xl"><Notice kind="error">{error}</Notice></Card>;
  if (!data || !form) return <Card title={title} className="max-w-3xl"><Loading /></Card>;

  const set = (patch: Partial<Settings>) => setForm({ ...form, ...patch });
  const run = async (name: string, body: Record<string, unknown>, done: string, sure?: string) => {
    if (sure && !window.confirm(sure)) return;
    setBusy(name); setNote(null);
    try {
      const r = await api<{ warning?: string }>('/api/admin/giveaway', { action: name, ...body });
      await reload();
      setNote(r.warning ? { kind: 'info', text: `${done} ${r.warning}` } : { kind: 'ok', text: done });
    } catch (e) { setNote({ kind: 'error', text: (e as Error).message }); }
    setBusy('');
  };
  const price = (label: string, key: 'scriptMin' | 'scriptMax' | 'mloMax') => (
    <Field label={label}><input type="number" min={1} max={1000} className={inputClass} value={form[key] || ''} onChange={e => set({ [key]: Number(e.target.value) })} /></Field>
  );
  const { current, next, past } = data;

  return (
    <Card title={title} className="max-w-3xl">
      <div className="space-y-5">
        <p className="text-sm text-neutral-400 leading-relaxed">Every Friday at 7 PM New York time the bot picks a winner and starts the next giveaway: a script one week, an MLO the next. It pings the Giveaways role when one starts, never everyone. People get that role with a button under a message that always stays last in the channel. Winners get a code that works once, and have 48 hours to claim it.</p>

        {current && (
          <div className="rounded-lg border border-neutral-800 bg-neutral-900/60 p-4 flex items-center justify-between gap-4 flex-wrap">
            <div>
              <p className="text-white font-medium">Running now: {current.name}</p>
              <p className="text-sm text-neutral-400 mt-1">{current.entered === null ? 'Entries could not be read' : `${current.entered} entered`}, ends {when(current.ends)}. <a href={current.link} target="_blank" rel="noopener noreferrer" className="underline">Open in Discord</a></p>
            </div>
            <Button busy={busy === 'end'} disabled={!!busy} onClick={() => run('end', {}, 'Ended, and a winner is picked.', 'End this giveaway now and pick a winner?')}>End it now</Button>
          </div>
        )}

        <label className="flex gap-3 text-sm cursor-pointer">
          <input type="checkbox" className="mt-0.5 w-4 h-4 accent-blue-600" checked={form.on} onChange={e => set({ on: e.target.checked })} />
          <span><span className="text-white font-medium">Weekly giveaways on</span><span className="block text-neutral-500 mt-1">When you turn this off, a running giveaway still ends normally and no new one starts.</span></span>
        </label>
        <Field label="Post them in"><Select label="Giveaway channel" value={form.channelId} onChange={v => set({ channelId: v })} placeholder="Choose a channel" groups={channels} /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">{price('Scripts from ($)', 'scriptMin')}{price('Scripts up to ($)', 'scriptMax')}{price('MLOs up to ($)', 'mloMax')}</div>
        <p className="text-sm text-neutral-500">{data.scripts} scripts and {data.mlos} MLOs fit the saved prices. None comes back before they all had a turn.</p>
        {data.bell && <p className="text-sm text-neutral-500">{data.pinged !== null && `${data.pinged} ${data.pinged === 1 ? 'person has' : 'people have'} the Giveaways role. `}<a href={data.bell} target="_blank" rel="noopener noreferrer" className="underline">See the button in Discord</a></p>}
        {data.settings.on && !data.bell && <Notice kind="info">The message where people get the Giveaways role isn&apos;t in Discord yet. Press Save to send it.</Notice>}
        {note && <Notice kind={note.kind}>{note.text}</Notice>}
        <div className="flex gap-3 flex-wrap">
          <Button kind="primary" busy={busy === 'save'} disabled={!!busy || (form.on && !form.channelId)} onClick={() => run('save', { ...form }, 'Saved.')}>Save</Button>
          {data.settings.on && !current && <Button busy={busy === 'start'} disabled={!!busy} onClick={() => run('start', {}, 'The giveaway is posted.', `Start the giveaway for ${next?.name} now? This pings everybody with the Giveaways role.`)}>Start one now</Button>}
        </div>

        {next && (
          <div className="pt-5 border-t border-neutral-800">
            <div className="flex items-center justify-between gap-4 mb-3 flex-wrap">
              <p className="text-sm text-neutral-400"><span className="text-white font-medium">Next {next.kind}: {next.name}</span> ({next.price}){data.settings.on && `, ${when(next.at)}`}</p>
              <Button busy={busy === 'skip'} disabled={!!busy} onClick={() => run('skip', {}, 'Picked another one.')}>Pick another</Button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/giveaway-picture/${next.id}?v=2`} alt={`Giveaway banner for ${next.name}`} width={1200} height={480} className="w-full h-auto rounded-lg bg-neutral-900" />
          </div>
        )}

        {past.length > 0 && (
          <div className="pt-5 border-t border-neutral-800">
            <p className="text-sm font-medium text-white mb-2">Earlier winners</p>
            <ul className="divide-y divide-neutral-800">
              {past.map(p => (
                <li key={p.n} className="py-3 flex items-center justify-between gap-4 text-sm">
                  <div className="min-w-0"><a href={p.link} target="_blank" rel="noopener noreferrer" className="text-white hover:underline">{p.name}</a>
                    <p className="text-neutral-500 mt-0.5">{p.winner ? `${p.winner}, ${p.state === 'claimed' ? 'claimed' : p.state === 'closed' ? 'not claimed' : 'not claimed yet'}` : 'No winner'}, {p.entered} entered</p></div>
                  {p.state === 'waiting' && <Button busy={busy === 'reroll'} disabled={!!busy} onClick={() => run('reroll', { n: p.n }, 'A new winner is picked.', `Take the prize from ${p.winner} and pick a new winner?`)}>New winner</Button>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Card>
  );
}
