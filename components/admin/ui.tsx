'use client';

import { ReactNode, useCallback, useEffect, useState } from 'react';
import { ChevronDown, Loader2 } from 'lucide-react';

export async function api<T>(url: string, body?: unknown, method?: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method: method ?? (body === undefined ? 'GET' : 'POST'),
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      // Never spin forever. Writing docs with AI is the only slow job
      signal: AbortSignal.timeout(url.includes('/generate') ? 310_000 : 45_000),
    });
  } catch (e) {
    if ((e as Error).name === 'TimeoutError') throw new Error('No answer after 45 seconds. Refresh the page and try again.');
    throw new Error('Could not reach the website. Check your connection and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 404 && data.error === 'Not found') throw new Error('Your login has expired. Go to the website and open Admin Panel from your profile menu again.');
  if (!res.ok) throw new Error(data.error ?? (res.status === 413 ? 'That script is too big to send at once.' : res.status === 504 ? 'That took too long. Try again.' : `Something went wrong (HTTP ${res.status}).`));
  return data as T;
}

export function useLoad<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const reload = useCallback(async () => {
    setError('');
    try { setData(await api<T>(url)); } catch (e) { setError((e as Error).message); }
  }, [url]);
  useEffect(() => { reload(); }, [reload]);
  return { data, error, reload, setData };
}

export const inputClass =
  'w-full px-3 py-2.5 rounded-lg bg-neutral-800/60 border border-neutral-700 text-white text-sm placeholder-neutral-500 focus:outline-none focus:border-blue-500 transition';

const BUTTONS = {
  primary: 'bg-blue-600 hover:bg-blue-500 text-white',
  plain: 'bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200',
  danger: 'bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300',
};

export function Button({ kind = 'plain', busy, className = '', children, ...props }: {
  kind?: keyof typeof BUTTONS; busy?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || busy}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${BUTTONS[kind]} ${className}`}
    >
      {busy && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({ title, action, children, className = '' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-neutral-800 bg-neutral-900 p-5 ${className}`}>
      {title && (
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <h2 className="text-white font-bold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** A part of a long form that stays out of the way until it's needed. `now` says what is in it while it's closed. */
export function Fold({ title, now, children }: { title: string; now: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-2xl border border-neutral-800 bg-neutral-900">
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-3 px-5 py-4 text-left rounded-2xl hover:bg-neutral-800/50 transition">
        <span className="text-white font-bold">{title}</span>
        <span className="ml-auto text-sm text-neutral-400 truncate">{now}</span>
        <ChevronDown className={`w-4 h-4 flex-shrink-0 text-neutral-500 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-5 pb-5">{children}</div>}
    </section>
  );
}

export function Notice({ kind, children }: { kind: 'error' | 'ok' | 'info'; children: ReactNode }) {
  const style = {
    error: 'border-red-500/30 bg-red-500/10 text-red-200',
    ok: 'border-green-500/30 bg-green-500/10 text-green-200',
    info: 'border-blue-500/30 bg-blue-500/10 text-blue-100',
  }[kind];
  return <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${style}`}>{children}</div>;
}

export function Loading() {
  return <div className="flex items-center gap-2 text-neutral-500 text-sm py-10 justify-center"><Loader2 className="w-4 h-4 animate-spin" /> Loading…</div>;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-neutral-300 mb-1.5">{label}</span>
      {children}
      {hint && <span className="block text-xs text-neutral-500 mt-1.5">{hint}</span>}
    </label>
  );
}

export const when = (iso: string) => new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
export const money = (n: number, currency: string) => {
  try { return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(n); } catch { return `${n.toFixed(2)} ${currency}`; }
};
