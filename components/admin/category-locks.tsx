'use client';

import { useState } from 'react';
import { Lock } from 'lucide-react';
import { api, Button, Card, Loading, Notice, useLoad } from './ui';

interface Category { id: string; name: string; locked: boolean; channels: string[] }
interface View { categories: Category[]; needs: string[]; invite: string }

/** Locks Discord categories and moves them to the bottom of the server, with the channels in them. */
export function CategoryLocks({ guild }: { guild: string }) {
  const { data, error, reload } = useLoad<View>(`/api/admin/categories?guild=${guild}`);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<{ kind: 'ok' | 'error' | 'info'; text: string } | null>(null);
  if (error) return <Card title="Lock categories" className="max-w-3xl"><Notice kind="error">{error}</Notice></Card>;
  if (!data) return <Card title="Lock categories" className="max-w-3xl"><Loading /></Card>;

  const chosen = data.categories.filter(c => picked.includes(c.id));
  const run = async (action: 'lock' | 'unlock') => {
    setBusy(action); setMessage(null);
    try {
      const ids = (action === 'lock' ? chosen : chosen.filter(c => c.locked)).map(c => c.id);
      const r = await api<{ done: string[]; warning?: string }>('/api/admin/categories', { action, guild, ids });
      if (!r.warning) setPicked([]);
      setMessage(r.warning ? { kind: 'info', text: r.warning } : { kind: 'ok', text: `${r.done.join(', ')} ${r.done.length === 1 ? 'is' : 'are'} ${action === 'lock' ? 'locked and at the bottom of your server' : `unlocked and back where ${r.done.length === 1 ? 'it was' : 'they were'}`}.` });
    } catch (e) { setMessage({ kind: 'error', text: (e as Error).message }); }
    await reload();
    setBusy('');
  };

  return (
    <Card title="Lock categories" className="max-w-3xl">
      <div className="space-y-5">
        <p className="text-sm text-neutral-400 leading-relaxed">Tick the categories you want out of the way. They move to the very bottom of your server with all their channels. Members can still see and read them, but only server admins can type or join voice there. Unlocking gives every role its old permissions back and puts the category back where it was.</p>
        {data.needs.length > 0 && (
          <Notice kind="info">The bot needs the {data.needs.join(' and ')} permission for this. <a href={data.invite} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Give it in Discord</a>, then <button type="button" className="font-semibold underline" onClick={reload}>check again</button>. Everything else keeps working without it.</Notice>
        )}
        <div className="rounded-xl border border-neutral-800 divide-y divide-neutral-800 max-h-[480px] overflow-y-auto">
          {data.categories.map(c => (
            <label key={c.id} className="flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-neutral-800/40 transition">
              <input type="checkbox" aria-label={c.name} className="mt-0.5 w-4 h-4 accent-blue-600 flex-shrink-0" checked={picked.includes(c.id)} onChange={e => setPicked(all => (e.target.checked ? [...all, c.id] : all.filter(x => x !== c.id)))} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-white break-words">{c.name}</span>
                <span className="block text-xs text-neutral-500 mt-0.5 truncate">{c.channels.length ? `${c.channels.length} channel${c.channels.length === 1 ? '' : 's'}: ${c.channels.join(', ')}` : 'No channels'}</span>
              </span>
              {c.locked && <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-300 flex-shrink-0 mt-0.5"><Lock className="w-3.5 h-3.5" /> Locked</span>}
            </label>
          ))}
          {data.categories.length === 0 && <p className="px-4 py-5 text-sm text-neutral-500">This server has no categories.</p>}
        </div>
        {message && <Notice kind={message.kind}>{message.text}</Notice>}
        <div className="flex gap-3 flex-wrap">
          <Button kind="primary" busy={busy === 'lock'} disabled={!chosen.length || data.needs.length > 0 || !!busy} onClick={() => run('lock')}>Lock and move to the bottom</Button>
          <Button busy={busy === 'unlock'} disabled={!chosen.some(c => c.locked) || data.needs.length > 0 || !!busy} onClick={() => run('unlock')}>Unlock and move back</Button>
        </div>
        <p className="text-xs text-neutral-500">Also works in Discord: /lock and /unlock.</p>
      </div>
    </Card>
  );
}
