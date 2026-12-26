'use client';

import { useEffect, useRef, useState } from 'react';
import { DEFAULT_NOTE, GROUPS, MENU_TEXT, NAME_MAX, NOTE_MAX, type GroupKey, type ShopEdits } from '@/lib/shop-list';
import { OptionGroup, Select } from './select';
import { api, Button, Card, Field, inputClass, Loading, Notice, useLoad } from './ui';

interface Item { id: number; fullName: string; price: string; auto: { name: string; group: GroupKey; show: boolean } }
interface ShopData { channelId: string; posted: boolean; behind: boolean; updatedAt: string | null; edits: ShopEdits; note: string; tickets: string; print: string; offer: { code: string; percent: number } | null; pictures: number; items: Item[] }

const groupOptions = [{ options: GROUPS.map(g => ({ value: g.key, label: g.title })) }];

/** One Discord message with every script, instead of a channel for each. */
export function ScriptsChannel({ channels, reviewsChannel }: { channels: OptionGroup[]; reviewsChannel: string }) {
  const { data, error, reload } = useLoad<ShopData>('/api/admin/shop');
  const [channel, setChannel] = useState('');
  const [edits, setEdits] = useState<ShopEdits>({});
  const [note, setNote] = useState(DEFAULT_NOTE);
  const [tickets, setTickets] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<{ kind: 'ok' | 'error' | 'info'; text: string } | null>(null);
  useEffect(() => { if (data) { setChannel(data.channelId); setEdits(data.edits); setNote(data.note); setTickets(data.tickets); } }, [data]);
  // Opening this page brings Discord up to date, and says so when that fails
  const tried = useRef(false);
  useEffect(() => {
    if (!data?.behind || tried.current) return;
    tried.current = true;
    setMessage({ kind: 'info', text: 'Your store changed. Updating the message in Discord...' });
    api<{ updated?: boolean }>('/api/admin/shop', { action: 'sync' })
      .then(r => setMessage(r.updated ? { kind: 'ok', text: 'Your store changed, so the message in Discord was just updated.' } : null))
      .catch(e => setMessage({ kind: 'error', text: `The message in Discord is out of date and could not be updated. ${(e as Error).message}` }));
  }, [data]);
  if (error) return <Card title="Scripts channel"><Notice kind="error">{error}</Notice></Card>;
  if (!data) return <Card title="Scripts channel"><Loading /></Card>;

  const run = async (name: string, body: Record<string, unknown>, done: (r: { posted?: boolean }) => string) => {
    setBusy(name); setMessage(null);
    try { const r = await api<{ posted?: boolean; warning?: string }>('/api/admin/shop', body); await reload(); setMessage(r.warning ? { kind: 'info', text: r.warning } : { kind: 'ok', text: done(r) }); } catch (e) { setMessage({ kind: 'error', text: (e as Error).message }); }
    setBusy('');
  };
  /** Only what differs from the automatic choice is kept, so nothing gets stuck on an old name. */
  const change = (item: Item, patch: ShopEdits[string]) => setEdits(all => {
    const next = { ...all[item.id], ...patch };
    if (!next.name?.trim() || next.name === item.auto.name) delete next.name;
    if (next.group === item.auto.group) delete next.group;
    if (next.show === item.auto.show) delete next.show;
    const { [item.id]: _, ...rest } = all;
    return Object.keys(next).length ? { ...rest, [item.id]: next } : rest;
  });
  const shown = (i: Item) => edits[i.id]?.show ?? i.auto.show;
  const groupOf = (i: Item) => edits[i.id]?.group ?? i.auto.group;
  const changed = JSON.stringify(edits) !== JSON.stringify(data.edits);

  return (
    <Card title="Scripts channel">
      <div className="grid xl:grid-cols-2 gap-8 items-start">
        <div className="space-y-5 min-w-0">
          <p className="text-sm text-neutral-400 leading-relaxed">Every script in one Discord message. People pick one from a menu and get its picture, price, video and buy button, and only they see it. New scripts, new prices and sales show up by themselves within a few minutes of someone visiting your website.</p>
          <Field label="The message goes in"><Select label="Scripts channel" value={channel} onChange={setChannel} placeholder="Choose a channel" groups={channels} /></Field>
          {channel && channel === reviewsChannel && <Notice kind="info">That is your reviews channel. The scripts message would move up every time someone leaves a review, so a channel of its own works better.</Notice>}

          <details className="rounded-xl border border-neutral-800">
            <summary className="px-4 py-3 text-sm font-medium text-white cursor-pointer">Choose what is shown ({data.items.filter(shown).length} of {data.items.length})</summary>
            <div className="border-t border-neutral-800 max-h-[520px] overflow-y-auto">
              {GROUPS.map(g => {
                const list = data.items.filter(i => groupOf(i) === g.key);
                return list.length > 0 && (
                  <div key={g.key}>
                    <p className="px-4 pt-4 pb-1 text-xs font-semibold text-neutral-500">{g.title}</p>
                    {list.map(i => (
                      <div key={i.id} className="px-4 py-2 flex items-center gap-3 flex-wrap sm:flex-nowrap">
                        <input type="checkbox" aria-label={`Show ${i.fullName}`} className="w-4 h-4 accent-blue-600 flex-shrink-0" checked={shown(i)} onChange={e => change(i, { show: e.target.checked })} />
                        <div className="flex-1 min-w-40">
                          <input aria-label={`Name of ${i.fullName}`} title={i.fullName} className={`${inputClass} py-2 ${shown(i) ? '' : 'opacity-50'}`} maxLength={NAME_MAX} placeholder={i.auto.name}
                            value={edits[i.id]?.name ?? i.auto.name}
                            onChange={e => setEdits(all => ({ ...all, [i.id]: { ...all[i.id], name: e.target.value } }))}
                            onBlur={e => change(i, { name: e.target.value })} />
                        </div>
                        <span className="text-sm text-neutral-400 w-14 text-right flex-shrink-0">{i.price}</span>
                        <div className="w-44 flex-shrink-0"><Select label={`Group of ${i.fullName}`} value={groupOf(i)} onChange={v => change(i, { group: v as GroupKey })} groups={groupOptions} className="py-2" /></div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </details>

          <div className="space-y-4 rounded-xl border border-neutral-800 p-4">
            <Field label="Message under the scripts" hint="A normal message, not an embed. Leave it empty to send none. {tickets} becomes a link to your ticket channel.">
              <textarea className={`${inputClass} h-64 leading-relaxed`} maxLength={NOTE_MAX} value={note} onChange={e => setNote(e.target.value)} />
            </Field>
            <Field label="Your ticket channel"><Select label="Ticket channel" value={tickets} onChange={setTickets} groups={[{ options: [{ value: '', label: "Don't link a channel" }] }, ...channels]} /></Field>
            {note !== DEFAULT_NOTE && <button type="button" className="text-sm text-blue-400 hover:underline" onClick={() => setNote(DEFAULT_NOTE)}>Use the original text</button>}
          </div>

          {message && <Notice kind={message.kind}>{message.text}</Notice>}
          <div className="flex gap-3 flex-wrap">
            <Button kind="primary" busy={busy === 'publish'} disabled={!channel || !!busy} onClick={() => run('publish', { action: 'publish', channelId: channel, edits, note, tickets }, r => (r.posted ? 'Posted. Have a look in Discord.' : 'The message in Discord is updated.'))}>
              {data.posted && channel === data.channelId ? 'Save and update message' : data.posted ? 'Move message to this channel' : 'Post in Discord'}
            </Button>
            {data.posted && <Button kind="danger" busy={busy === 'remove'} disabled={!!busy} onClick={() => run('remove', { action: 'remove' }, () => 'The message is taken down.')}>Take it down</Button>}
          </div>
          {data.posted && data.updatedAt && <p className="text-xs text-neutral-500">Last changed {new Date(data.updatedAt).toLocaleString()}</p>}
        </div>

        <div className="min-w-0">
          <p className="text-sm font-medium text-neutral-300 mb-1.5">Preview{changed && <span className="text-neutral-500 font-normal"> (your changes show here after you save)</span>}</p>
          <div className="rounded-xl bg-[#1a1a1e] p-4 max-h-[640px] overflow-y-auto">
            <div className="rounded-lg border border-[#2f3035] border-l-4 border-l-[#2f6bff] bg-[#242429] p-3 space-y-2 max-w-[560px]">
              {Array.from({ length: data.pictures }, (_, n) => (
                <div key={n} className="space-y-2">
                  <img src={`/api/admin/shop?picture=${n}&v=${data.print}`} alt="" className="w-full rounded-lg" />
                  {n > 0 && <div className="rounded-lg border border-[#3a3b41] bg-[#1c1c20] px-3 py-2 text-sm text-neutral-400">{MENU_TEXT}</div>}
                </div>
              ))}
              {data.offer
                ? <p className="border-t border-[#3a3b41] pt-2 text-sm text-neutral-200"><strong>{data.offer.percent}% off</strong> with code <code className="rounded bg-[#1a1a1e] px-1.5 py-0.5">{data.offer.code}</code></p>
                : <p className="border-t border-[#3a3b41] pt-2 text-xs text-neutral-500">Your holiday discount code shows here while one is active.</p>}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
