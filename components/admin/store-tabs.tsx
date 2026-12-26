'use client';

import { useMemo, useState } from 'react';
import { Check, X } from 'lucide-react';
import { Card, inputClass, Loading, money, Notice, useLoad, when } from './ui';

interface Payment {
  id: number; amount: string; date: string; status?: string; email?: string;
  currency?: { iso_4217?: string };
  player?: { name?: string };
  packages?: { id: number; name: string; quantity?: number }[];
}
export interface Coupon {
  id: number; code: string; note?: string;
  discount?: { type?: string; percentage?: number; value?: number };
  expire?: { redeem_unlimited?: string | boolean; expire_never?: string | boolean; limit?: number; date?: string };
}
interface Result<T> { data?: T[]; error?: string }
export interface OverviewData {
  payments: Result<Payment>;
  coupons: Result<Coupon>;
  products: {
    id: number; name: string; image?: string; category?: string; price: number; base: number; discount: number; currency: string;
    tebexImage?: string; tebexDescription?: string; edit: { description?: string; images?: string[] } | null;
  }[];
  setup: { name: string; what: string; ok: boolean }[];
}

const DAY = 86_400_000;
const cur = (p: Payment) => p.currency?.iso_4217 ?? 'USD';
const paid = (p: Payment) => (p.status ?? 'Complete').toLowerCase() === 'complete';

// Different currencies are never added together
function total(list: Payment[]): string {
  const sums = new Map<string, number>();
  for (const p of list) sums.set(cur(p), (sums.get(cur(p)) ?? 0) + Number(p.amount || 0));
  if (sums.size === 0) return money(0, 'USD');
  return [...sums].sort((a, b) => b[1] - a[1]).map(([c, n]) => money(n, c)).join(' + ');
}

function Status({ payment }: { payment: Payment }) {
  const ok = paid(payment);
  return <span className={`text-xs font-medium px-2 py-1 rounded-md ${ok ? 'bg-green-500/10 text-green-300' : 'bg-yellow-500/10 text-yellow-300'}`}>{payment.status ?? 'Complete'}</span>;
}

function OrdersTable({ payments }: { payments: Payment[] }) {
  if (payments.length === 0) return <p className="text-sm text-neutral-500">No orders found.</p>;
  return (
    <div className="overflow-x-auto -mx-5 px-5">
      <table className="w-full text-sm min-w-[640px]">
        <thead><tr className="text-left text-neutral-500">
          {['Date', 'Customer', 'Items', 'Status'].map(h => <th key={h} className="font-medium pb-2 pr-4">{h}</th>)}
          <th className="font-medium pb-2 text-right">Amount</th>
        </tr></thead>
        <tbody className="divide-y divide-neutral-800">
          {payments.map(p => (
            <tr key={p.id}>
              <td className="py-3 pr-4 text-neutral-400 whitespace-nowrap">{when(p.date)}</td>
              <td className="py-3 pr-4"><span className="text-white">{p.player?.name ?? 'Unknown'}</span>{p.email && <span className="block text-xs text-neutral-500">{p.email}</span>}</td>
              <td className="py-3 pr-4">{p.packages?.map(x => x.name).join(', ') || '-'}</td>
              <td className="py-3 pr-4"><Status payment={p} /></td>
              <td className="py-3 text-right text-white tabular-nums whitespace-nowrap">{money(Number(p.amount || 0), cur(p))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function SalesChart({ payments }: { payments: Payment[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const main = useMemo(() => {
    const count = new Map<string, number>();
    payments.forEach(p => count.set(cur(p), (count.get(cur(p)) ?? 0) + 1));
    return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'USD';
  }, [payments]);
  const days = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    return Array.from({ length: 30 }, (_, i) => {
      const start = new Date(today); start.setDate(start.getDate() - (29 - i));
      const end = new Date(start); end.setDate(end.getDate() + 1);
      const list = payments.filter(p => { const t = new Date(p.date).getTime(); return cur(p) === main && t >= start.getTime() && t < end.getTime(); });
      return { label: start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), sum: list.reduce((s, p) => s + Number(p.amount || 0), 0), orders: list.length };
    });
  }, [payments, main]);
  const max = Math.max(1, ...days.map(d => d.sum));
  const shown = hover === null ? null : days[hover];
  return (
    <div>
      <p className="text-sm text-neutral-400 mb-3 h-5" aria-live="polite">
        {shown ? <><span className="text-white font-medium">{shown.label}</span>: {money(shown.sum, main)} from {shown.orders} order{shown.orders === 1 ? '' : 's'}</> : `Sales per day in ${main}. Highest day: ${money(max === 1 && !days.some(d => d.sum) ? 0 : max, main)}`}
      </p>
      <div className="flex items-end h-40 border-b border-neutral-700" onMouseLeave={() => setHover(null)}>
        {days.map((d, i) => (
          <button key={i} type="button" aria-label={`${d.label}: ${money(d.sum, main)}`} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
            className="flex-1 h-full flex items-end justify-center px-px focus:outline-none focus-visible:bg-neutral-800">
            <span className={`w-full max-w-5 rounded-t ${hover === i ? 'bg-blue-400' : 'bg-blue-500'}`} style={{ height: d.sum ? `${Math.max(2, (d.sum / max) * 100)}%` : 0 }} />
          </button>
        ))}
      </div>
      <div className="flex justify-between text-xs text-neutral-500 mt-2"><span>{days[0].label}</span><span>{days[15].label}</span><span>Today</span></div>
    </div>
  );
}

interface Views { on: boolean; problem?: string; views: { id: number; name: string; image?: string; views: number; visitors: number }[] }

function MostViewed() {
  const { data, error } = useLoad<Views>('/api/admin/overview?part=views');
  const [all, setAll] = useState(false);
  const max = data?.views[0]?.views ?? 1;
  const shown = all ? data?.views : data?.views.slice(0, 8);
  return (
    <Card title="Most viewed products, last 7 days">
      {error || data?.problem ? <Notice kind="info">{error || data?.problem}</Notice>
        : !data || !shown ? <Loading />
        : !data.on ? (
          <div className="text-sm text-neutral-400 leading-relaxed">
            <p className="mb-3">Your site can count visits through Vercel. Connect it once:</p>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>In your Vercel project, open <strong className="text-white">Analytics</strong> and turn it on.</li>
              <li>Make a token at <a href="https://vercel.com/account/settings/tokens" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">vercel.com/account/settings/tokens</a>, with the Full Account scope.</li>
              <li>Add it under Settings, Environment Variables as <code className="text-blue-300 text-xs">ANALYTICS_TOKEN</code>, then redeploy.</li>
            </ol>
          </div>
        ) : shown.length === 0 ? <p className="text-sm text-neutral-500">No product visits counted yet. Counting starts when Analytics is turned on, so check back tomorrow.</p> : (
          <>
            <ol className="space-y-3">
              {shown.map((p, i) => (
                <li key={p.id} className="flex items-center gap-3 text-sm">
                  <span className="w-5 text-right text-neutral-500 tabular-nums">{i + 1}</span>
                  {p.image ? <img src={p.image} alt="" className="w-12 h-8 rounded object-cover bg-neutral-800 flex-shrink-0" /> : <span className="w-12 h-8 rounded bg-neutral-800 flex-shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-3">
                      <a href={`/product/${p.id}`} target="_blank" rel="noopener noreferrer" className="text-white truncate hover:underline">{p.name}</a>
                      <span className="text-neutral-400 tabular-nums whitespace-nowrap"><span className="text-white font-medium">{p.views.toLocaleString()}</span> view{p.views === 1 ? '' : 's'}, {p.visitors.toLocaleString()} visitor{p.visitors === 1 ? '' : 's'}</span>
                    </div>
                    <div className="h-1.5 mt-1.5 rounded-full bg-neutral-800"><div className="h-full rounded-full bg-blue-500" style={{ width: `${Math.max(2, (p.views / max) * 100)}%` }} /></div>
                  </div>
                </li>
              ))}
            </ol>
            {data.views.length > 8 && <button type="button" onClick={() => setAll(a => !a)} className="mt-4 text-sm text-blue-400 hover:text-blue-300">{all ? 'Show less' : `Show all ${data.views.length}`}</button>}
          </>
        )}
    </Card>
  );
}

export function Overview() {
  const { data, error } = useLoad<Pick<OverviewData, 'payments' | 'setup'>>('/api/admin/overview?part=payments');
  if (error) return <Notice kind="error">{error}</Notice>;
  if (!data) return <Loading />;

  const all = data.payments.data ?? [];
  const good = all.filter(paid);
  const midnight = new Date(); midnight.setHours(0, 0, 0, 0);
  const since = (t: number) => good.filter(p => new Date(p.date).getTime() >= t);
  const oldest = Math.min(...all.map(p => new Date(p.date).getTime()));
  // Tebex only hands over the latest 100 payments, so say so when that cuts a period short
  const cut = (t: number) => all.length >= 100 && oldest > t;
  const periods = [
    { label: 'Today', from: midnight.getTime() },
    { label: 'Last 7 days', from: Date.now() - 7 * DAY },
    { label: 'Last 30 days', from: Date.now() - 30 * DAY },
  ];
  const top = [...since(Date.now() - 30 * DAY).flatMap(p => p.packages ?? []).reduce((m, x) => m.set(x.name, (m.get(x.name) ?? 0) + (x.quantity || 1)), new Map<string, number>())]
    .sort((a, b) => b[1] - a[1]).slice(0, 6);
  const missing = data.setup.filter(s => !s.ok);

  return (
    <div className="space-y-6">
      {missing.length > 0 && (
        <Card title="Finish setting up">
          <p className="text-sm text-neutral-400 mb-3">Add these in Vercel under Settings, Environment Variables, then redeploy.</p>
          <ul className="space-y-2 text-sm">
            {data.setup.map(s => (
              <li key={s.name} className="flex items-center gap-2 flex-wrap">
                {s.ok ? <Check className="w-4 h-4 text-green-400" aria-label="Done" /> : <X className="w-4 h-4 text-red-400" aria-label="Missing" />}
                <code className="text-blue-300 text-xs">{s.name}</code><span className="text-neutral-400">{s.what}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {data.payments.error ? <Notice kind="info">{data.payments.error}</Notice> : (
        <>
          <div className="grid sm:grid-cols-3 gap-4">
            {periods.map(({ label, from }) => (
              <Card key={label}>
                <p className="text-sm text-neutral-400">{label}</p>
                <p className="text-2xl font-bold text-white mt-1">{total(since(from))}{cut(from) && '+'}</p>
                <p className="text-sm text-neutral-500 mt-1">{since(from).length}{cut(from) && '+'} orders</p>
              </Card>
            ))}
          </div>
          {cut(Date.now() - 30 * DAY) && <p className="text-xs text-neutral-500">This panel counts your latest 100 payments. A + means the real number is higher.</p>}
          <div className="grid xl:grid-cols-3 gap-6">
            <Card title="Sales, last 30 days" className="xl:col-span-2"><SalesChart payments={good} /></Card>
            <Card title="Top sellers, last 30 days">
              {top.length === 0 ? <p className="text-sm text-neutral-500">No sales yet.</p> : (
                <ol className="space-y-3 text-sm">{top.map(([name, n]) => <li key={name} className="flex justify-between gap-3"><span className="text-white truncate">{name}</span><span className="text-neutral-400 tabular-nums">{n} sold</span></li>)}</ol>
              )}
            </Card>
          </div>
          <MostViewed />
          <Card title="Latest orders" action={<a href="#orders" className="text-sm text-blue-400 hover:text-blue-300">See all</a>}><OrdersTable payments={all.slice(0, 5)} /></Card>
        </>
      )}
    </div>
  );
}

export function Orders() {
  const { data, error } = useLoad<Pick<OverviewData, 'payments' | 'setup'>>('/api/admin/overview?part=payments');
  const [query, setQuery] = useState('');
  if (error) return <Notice kind="error">{error}</Notice>;
  if (!data) return <Loading />;
  if (data.payments.error) return <Notice kind="info">{data.payments.error}</Notice>;
  const q = query.trim().toLowerCase();
  const list = (data.payments.data ?? []).filter(p => !q || [p.player?.name, p.email, String(p.id), p.status, ...(p.packages ?? []).map(x => x.name)].some(v => v?.toLowerCase().includes(q)));
  return (
    <Card>
      <input aria-label="Search orders" className={`${inputClass} max-w-md mb-5`} placeholder="Search by customer, email or script" value={query} onChange={e => setQuery(e.target.value)} />
      <OrdersTable payments={list} />
      <p className="text-xs text-neutral-500 mt-5">Shows your latest 100 payments. For older ones and refunds, use your <a className="text-blue-400 hover:underline" href="https://creator.tebex.io" target="_blank" rel="noopener noreferrer">Tebex dashboard</a>.</p>
    </Card>
  );
}
