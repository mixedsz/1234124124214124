'use client';

import { useState } from 'react';
import { api, Button, Card, Field, inputClass, Loading, money, Notice, useLoad } from './ui';
import { Select } from './select';
import type { Coupon, OverviewData } from './store-tabs';

interface GiftCard { id: number; code: string; note?: string; void?: boolean; balance?: { starting: string; remaining: string; currency: string } }
type Message = { kind: 'ok' | 'error'; text: string } | null;
const yes = (v: unknown) => v === true || v === 'true';
const EMPTY = { code: '', type: 'percentage', value: '', expires: '', uses: '', perCustomer: '1', subscriptions: false };

export function Discounts() {
  return <div className="grid xl:grid-cols-2 gap-6 items-start"><Coupons /><div className="grid gap-6"><GiftCards /><Newsletter /></div></div>;
}

function Coupons() {
  const { data, error, reload } = useLoad<Pick<OverviewData, 'coupons'>>('/api/admin/overview?part=coupons');
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<Message>(null);
  const set = (patch: Partial<typeof EMPTY>) => setForm(f => ({ ...f, ...patch }));

  const create = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy('create'); setMessage(null);
    try {
      // The code works through the end of the chosen day, in your time zone
      const expires = form.expires ? new Date(`${form.expires}T23:59:59`).toISOString() : '';
      await api('/api/admin/coupons', { ...form, expires });
      setMessage({ kind: 'ok', text: `${form.code.toUpperCase()} is in your Tebex store, checked just now.` });
      setForm(EMPTY); await reload();
    } catch (err) { setMessage({ kind: 'error', text: (err as Error).message }); }
    setBusy('');
  };
  const remove = async (c: Coupon) => {
    if (!window.confirm(`Delete the code ${c.code}? Customers won't be able to use it anymore.`)) return;
    setBusy(String(c.id)); setMessage(null);
    try { await api(`/api/admin/coupons?id=${c.id}`, undefined, 'DELETE'); await reload(); } catch (err) { setMessage({ kind: 'error', text: (err as Error).message }); }
    setBusy('');
  };

  return (
    <Card title="Discount codes">
      <form onSubmit={create} className="space-y-4">
        <Field label="Code"><input required className={`${inputClass} uppercase font-mono`} value={form.code} onChange={e => set({ code: e.target.value })} placeholder="SAVE20" /></Field>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Discount"><div className="flex gap-2">
            <input required type="number" min="0.01" step="any" className={inputClass} value={form.value} onChange={e => set({ value: e.target.value })} placeholder="20" />
            <div className="w-32 flex-shrink-0"><Select label="Discount type" value={form.type} onChange={type => set({ type })} groups={[{ options: [{ value: 'percentage', label: '% off' }, { value: 'amount', label: 'Amount' }] }]} /></div>
          </div></Field>
          <Field label="Last day (optional)"><input type="date" className={`${inputClass} [color-scheme:dark]`} value={form.expires} onChange={e => set({ expires: e.target.value })} /></Field>
          <Field label="Total uses" hint="Empty for no limit"><input type="number" min="1" className={inputClass} value={form.uses} onChange={e => set({ uses: e.target.value })} /></Field>
          <Field label="Uses per customer" hint="Empty for no limit"><input type="number" min="1" className={inputClass} value={form.perCustomer} onChange={e => set({ perCustomer: e.target.value })} /></Field>
        </div>
        <label className="flex gap-3 text-sm cursor-pointer"><input type="checkbox" className="mt-0.5 w-4 h-4 accent-blue-600" checked={form.subscriptions} onChange={e => set({ subscriptions: e.target.checked })} /> Also works on subscriptions</label>
        {message && <Notice kind={message.kind}>{message.text}</Notice>}
        <Button kind="primary" type="submit" busy={busy === 'create'} disabled={!!busy}>Create code</Button>
      </form>
      <div className="mt-6 pt-5 border-t border-neutral-800">
        {error ? <Notice kind="error">{error}</Notice> : !data ? <Loading /> : data.coupons.error ? <Notice kind="info">{data.coupons.error}</Notice> : !data.coupons.data?.length ? <p className="text-sm text-neutral-500">No codes yet.</p> : (
          <ul className="divide-y divide-neutral-800">
            {data.coupons.data.map(c => (
              <li key={c.id} className="flex items-center gap-3 py-3 text-sm">
                <div className="flex-1 min-w-0"><code className="text-white">{c.code}</code>
                  <span className="block text-xs text-neutral-500 mt-0.5">{c.discount?.type === 'percentage' ? `${c.discount.percentage}% off` : `${c.discount?.value ?? 0} off`}, {yes(c.expire?.redeem_unlimited) ? 'unlimited uses' : `up to ${c.expire?.limit ?? 0} uses`}{!yes(c.expire?.expire_never) && c.expire?.date && `, ends ${new Date(c.expire.date).toLocaleDateString()}`}</span></div>
                <button disabled={!!busy} onClick={() => remove(c)} className="text-neutral-500 hover:text-red-400 transition disabled:opacity-40">Delete</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

function GiftCards() {
  const { data, error, reload } = useLoad<{ cards: GiftCard[] }>('/api/admin/gift-cards');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<Message>(null);

  const create = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy('create'); setMessage(null);
    try {
      const { card } = await api<{ card: GiftCard }>('/api/admin/gift-cards', { amount, note });
      setMessage({ kind: 'ok', text: `Gift card created and confirmed in Tebex: ${card.code}` });
      setAmount(''); setNote(''); await reload();
    } catch (err) { setMessage({ kind: 'error', text: (err as Error).message }); }
    setBusy('');
  };
  const cancel = async (c: GiftCard) => {
    if (!window.confirm(`Cancel gift card ${c.code}? Whoever has it can't use it anymore. This can't be undone.`)) return;
    setBusy(String(c.id)); setMessage(null);
    try { await api(`/api/admin/gift-cards?id=${c.id}`, undefined, 'DELETE'); await reload(); } catch (err) { setMessage({ kind: 'error', text: (err as Error).message }); }
    setBusy('');
  };

  return (
    <Card title="Gift cards">
      <form onSubmit={create} className="space-y-4">
        <Field label="Amount" hint="In your store's currency. Anyone with the code can spend it."><input required type="number" min="1" max="500" step="any" className={inputClass} value={amount} onChange={e => setAmount(e.target.value)} placeholder="25" /></Field>
        <Field label="Note for yourself (optional)"><input className={inputClass} value={note} onChange={e => setNote(e.target.value)} placeholder="Giveaway winner" /></Field>
        {message && <Notice kind={message.kind}>{message.text}</Notice>}
        <Button kind="primary" type="submit" busy={busy === 'create'} disabled={!!busy}>Create gift card</Button>
      </form>
      <div className="mt-6 pt-5 border-t border-neutral-800">
        {error ? <Notice kind="info">{error}</Notice> : !data ? <Loading /> : data.cards.length === 0 ? <p className="text-sm text-neutral-500">No gift cards yet.</p> : (
          <ul className="divide-y divide-neutral-800">
            {data.cards.map(c => (
              <li key={c.id} className="flex items-center gap-3 py-3 text-sm">
                <div className="flex-1 min-w-0"><code className={c.void ? 'text-neutral-500 line-through' : 'text-white'}>{c.code}</code>
                  <span className="block text-xs text-neutral-500 mt-0.5">{c.void ? 'Cancelled' : c.balance && `${money(Number(c.balance.remaining), c.balance.currency)} left of ${money(Number(c.balance.starting), c.balance.currency)}`}{c.note && `, ${c.note}`}</span></div>
                {!c.void && <button disabled={!!busy} onClick={() => cancel(c)} className="text-neutral-500 hover:text-red-400 transition disabled:opacity-40">Cancel</button>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

interface Signups { signups: { email: string; at: string }[]; unreadable: number; code: string; emails: boolean }
function Newsletter() {
  const { data, error, reload } = useLoad<Signups>('/api/admin/newsletter');
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');

  const download = () => {
    const url = URL.createObjectURL(new Blob([['email,signed_up', ...data!.signups.map(s => `${/^[=+\-@]/.test(s.email) ? "'" : ''}${s.email},${s.at}`)].join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'flake-newsletter.csv'; a.click(); URL.revokeObjectURL(url);
  };
  const remove = async (email: string) => {
    if (!window.confirm(`Take ${email} off the newsletter list?`)) return;
    setBusy(email); setProblem('');
    try { await api('/api/admin/newsletter', { email }, 'DELETE'); await reload(); } catch (err) { setProblem((err as Error).message); }
    setBusy('');
  };

  return (
    <Card title="Newsletter" action={!!data?.signups.length && <Button onClick={download}>Download list</Button>}>
      {error ? <Notice kind="error">{error}</Notice> : !data ? <Loading /> : <>
        <p className="text-sm text-neutral-400">{data.signups.length} {data.signups.length === 1 ? 'person' : 'people'} signed up. {data.emails ? <>The code <code className="text-white">{data.code}</code> is sent by email.</> : <>They see the code <code className="text-white">{data.code}</code> on the website right after signing up. To send it by email instead, add RESEND_API_KEY in Vercel.</>}</p>
        {data.unreadable > 0 && <div className="mt-3"><Notice kind="info">{data.unreadable} older {data.unreadable === 1 ? 'signup' : 'signups'} can&apos;t be read, because the secret they were locked with has changed.</Notice></div>}
        {problem && <div className="mt-3"><Notice kind="error">{problem}</Notice></div>}
        <ul className="mt-4 divide-y divide-neutral-800 max-h-80 overflow-y-auto">
          {data.signups.map(s => (
            <li key={s.email} className="flex items-center gap-3 py-2.5 text-sm">
              <span className="flex-1 min-w-0 truncate text-white">{s.email}</span>
              <span className="text-xs text-neutral-500">{new Date(s.at).toLocaleDateString()}</span>
              <button disabled={!!busy} onClick={() => remove(s.email)} className="text-neutral-500 hover:text-red-400 transition disabled:opacity-40">Remove</button>
            </li>
          ))}
        </ul>
      </>}
    </Card>
  );
}
