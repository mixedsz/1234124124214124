'use client';

import { useEffect, useState } from 'react';
import { saveHolidayPreview } from '@/components/holiday-layer';
import { HOLIDAYS, HolidayChoice, HolidayRecords, HolidaySettings, nextOccurrence, todayInNewYork } from '@/lib/holidays';
import { BotData, channelOptions } from './discord-tab';
import { Select } from './select';
import { api, Button, Card, Field, inputClass, Loading, Notice, useLoad } from './ui';

interface Data { settings: HolidaySettings; records: HolidayRecords; problem?: string | null }
const pretty = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

function Check({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex gap-3 text-sm cursor-pointer">
      <input type="checkbox" className="mt-0.5 w-4 h-4 accent-blue-600" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span><span className="text-white font-medium">{label}</span><span className="block text-neutral-500 mt-0.5">{hint}</span></span>
    </label>
  );
}

export function Holidays() {
  const { data, error, setData } = useLoad<Data>('/api/admin/holidays');
  const bot = useLoad<BotData>('/api/admin/bot');
  const [s, setS] = useState<HolidaySettings | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  useEffect(() => { if (data) setS(data.settings); }, [data]);
  if (error) return <Notice kind="error">{error}</Notice>;
  if (!data || !s) return <Loading />;

  const channels = channelOptions(bot.data?.groups ?? []);
  const today = todayInNewYork();
  const list = HOLIDAYS.map(h => ({ h, o: nextOccurrence(h, today) })).sort((a, b) => a.o.start.localeCompare(b.o.start));
  const now = list.find(x => x.o.start <= today);
  const dirty = JSON.stringify(s) !== JSON.stringify(data.settings);
  const set = (patch: Partial<HolidaySettings>) => setS({ ...s, ...patch });
  const setHoliday = (id: string, patch: Partial<HolidayChoice>) => set({ holidays: { ...s.holidays, [id]: { ...s.holidays[id], ...patch } } });

  const save = async () => {
    const c = now && s.mode !== 'off' && s.holidays[now.h.id].enabled ? s.holidays[now.h.id] : null;
    const record = now && data.records[now.o.key];
    if (c && c.giftCount > 0 && c.giftAmount > 0 && s.channelId && !record?.giftsMade
      && !window.confirm(`${now!.h.name} is on now, so saving creates ${c.giftCount} gift card${c.giftCount === 1 ? '' : 's'} worth ${c.giftAmount} each and posts the codes in Discord right away. Continue?`)) return;
    setBusy(true); setMessage(null);
    try {
      const r = await api<Data>('/api/admin/holidays', s);
      setData(r);
      setMessage(r.problem ? { kind: 'error', text: `Saved, but something needs attention. ${r.problem}` } : { kind: 'ok', text: 'Saved. The website updates within about a minute.' });
    } catch (e) { setMessage({ kind: 'error', text: (e as Error).message }); }
    setBusy(false);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <Notice kind="info">{s.mode === 'off' ? 'Holidays are switched off.' : now ? `${now.h.name} is on now, through ${pretty(now.o.end)}.` : `Nothing on today. Next is ${list[0].h.name} on ${pretty(list[0].o.start)}.`}</Notice>
      <Card title="On your website">
        <div className="space-y-5">
          <Field label="Show">
            <Select label="Show" value={s.mode} onChange={mode => set({ mode })} groups={[
              { options: [{ value: 'auto', label: 'Each holiday automatically', hint: 'Follows the calendar' }, { value: 'off', label: 'Nothing', hint: 'Switches holidays off' }] },
              { label: 'Always show one look', options: HOLIDAYS.map(h => ({ value: h.id, label: h.name })) },
            ]} />
          </Field>
          <Check label="Decorations" hint="A garland under the menu, a 3D set and a hat for the character on the homepage, and pieces falling down the sides" checked={s.decorations} onChange={v => set({ decorations: v })} />
          <Check label="Discount popup" hint="Shows the holiday's code to visitors until they close it" checked={s.popup} onChange={v => set({ popup: v })} />
          <Field label="Also post codes and gift cards in Discord" hint={bot.error ? `Channels could not be loaded: ${bot.error}` : 'Posted once, when the holiday starts'}>
            <Select label="Discord channel" value={s.channelId || 'off'} onChange={v => set({ channelId: v === 'off' ? '' : v })} groups={[
              { options: [{ value: 'off', label: "Don't post" }, ...(s.channelId && !channels.some(g => g.options.some(c => c.value === s.channelId)) ? [{ value: s.channelId, label: 'Chosen channel' }] : [])] },
              ...channels,
            ]} />
          </Field>
        </div>
      </Card>
      <Card title="Each holiday">
        <p className="text-sm text-neutral-400 mb-2">Set a discount and the code is created in Tebex when the holiday starts, then stops working when it ends. Gift cards are real money: they&apos;re made once per holiday and need a Discord channel above.</p>
        <ul className="divide-y divide-neutral-800">
          {list.map(({ h, o }) => {
            const c = s.holidays[h.id];
            const r = data.records[o.key];
            return (
              <li key={h.id} className="py-5">
                <div className="flex items-center gap-3 flex-wrap mb-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input type="checkbox" className="w-4 h-4 accent-blue-600" checked={c.enabled} onChange={e => setHoliday(h.id, { enabled: e.target.checked })} />
                    <span className="text-white font-semibold">{h.name}</span>
                  </label>
                  <span className="text-sm text-neutral-500">{pretty(o.start)} to {pretty(o.end)}</span>
                  {o.start <= today && <span className="text-xs px-2 py-1 rounded-md bg-green-500/10 text-green-300">On now</span>}
                  <a href={`/?holiday=${h.id}`} target="_blank" rel="noopener noreferrer" onClick={() => saveHolidayPreview({ id: h.id, message: c.message, percent: c.discount, code: o.code })} className="text-sm text-blue-400 hover:text-blue-300 ml-auto">Preview with popup</a>
                </div>
                {c.enabled && (
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 items-start">
                    <div className="col-span-2 sm:col-span-3"><Field label="Message"><input className={inputClass} maxLength={120} value={c.message} onChange={e => setHoliday(h.id, { message: e.target.value })} /></Field></div>
                    <Field label="% off"><input type="number" min="0" max="90" className={inputClass} value={c.discount || ''} placeholder="None" onChange={e => setHoliday(h.id, { discount: Number(e.target.value) })} /></Field>
                    <Field label="Gift cards"><input type="number" min="0" max="10" className={inputClass} value={c.giftCount || ''} placeholder="None" onChange={e => setHoliday(h.id, { giftCount: Number(e.target.value) })} /></Field>
                    <Field label="Worth each"><input type="number" min="0" max="100" className={inputClass} value={c.giftAmount || ''} placeholder="0" onChange={e => setHoliday(h.id, { giftAmount: Number(e.target.value) })} /></Field>
                  </div>
                )}
                {c.enabled && c.discount > 0 && !r?.code && <p className="text-xs text-neutral-500 mt-2">The code will be {o.code}.</p>}
                {r?.code && <p className="text-sm text-green-300 mt-3">{r.code} is live for {r.percent}% off{r.codePosted && ', and posted in Discord'}.</p>}
                {!!r?.giftCodes?.length && <p className="text-sm text-neutral-300 mt-2">Gift cards made: <span className="font-mono">{r.giftCodes.join(', ')}</span></p>}
                {r?.problem && <div className="mt-3"><Notice kind="error">{r.problem}</Notice></div>}
              </li>
            );
          })}
        </ul>
      </Card>
      <div className="sticky bottom-0 bg-neutral-950 py-4 space-y-3">
        {message && <Notice kind={message.kind}>{message.text}</Notice>}
        <Button kind="primary" busy={busy} disabled={!dirty} onClick={save}>Save holidays</Button>
      </div>
    </div>
  );
}
