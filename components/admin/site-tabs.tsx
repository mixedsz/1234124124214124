'use client';

import { useState } from 'react';
import { Star, Trash2 } from 'lucide-react';
import { api, Button, Card, Field, inputClass, Loading, Notice, useLoad, when } from './ui';

interface Review { id: string; username: string; rating: number; content: string; product_name?: string; created_at: string }
type Message = { kind: 'ok' | 'error' | 'info'; text: string } | null;

export function Reviews() {
  const { data, error, setData } = useLoad<{ reviews: Review[] }>('/api/admin/reviews');
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState('');
  if (error) return <Notice kind="error">{error}</Notice>;
  if (!data) return <Loading />;
  const { reviews } = data;

  const remove = async (r: Review) => {
    if (!window.confirm(`Delete ${r.username}'s review from the website and Discord? This can't be undone.`)) return;
    setBusy(r.id); setProblem('');
    try {
      await api(`/api/admin/reviews?id=${encodeURIComponent(r.id)}`, undefined, 'DELETE');
      setData({ reviews: reviews.filter(x => x.id !== r.id) });
    } catch (e) { setProblem((e as Error).message); }
    setBusy('');
  };

  const average = reviews.length ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  return (
    <Card>
      <p className="text-sm text-neutral-400 mb-4">{reviews.length} reviews, {average.toFixed(1)} stars on average</p>
      {problem && <div className="mb-4"><Notice kind="error">{problem}</Notice></div>}
      <ul className="divide-y divide-neutral-800">
        {reviews.map(r => (
          <li key={r.id} className="py-4 flex gap-4 items-start">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap text-sm">
                <span className="text-white font-semibold">{r.username}</span>
                <span className="flex" role="img" aria-label={`${r.rating} out of 5 stars`}>{[1, 2, 3, 4, 5].map(n => <Star key={n} className={`w-3.5 h-3.5 ${n <= r.rating ? 'text-yellow-400 fill-yellow-400' : 'text-neutral-700'}`} />)}</span>
                <span className="text-neutral-500 text-xs">{when(r.created_at)}{r.product_name && `, ${r.product_name}`}</span>
              </div>
              <p className="text-sm text-neutral-300 mt-1.5 break-words">{r.content}</p>
            </div>
            <button aria-label={`Delete review from ${r.username}`} disabled={busy === r.id} onClick={() => remove(r)} className="p-2 text-neutral-500 hover:text-red-400 transition disabled:opacity-40"><Trash2 className="w-4 h-4" /></button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function Website() {
  return <div className="space-y-6"><SystemCheck /><DiscordInvite /><div className="grid lg:grid-cols-2 gap-6 items-start"><ShowcaseVideo /><FeaturedServers /></div></div>;
}

interface CheckResult { group: 'Flake' | 'Venym'; name: string; status: 'ok' | 'fail' | 'off'; detail: string }
const CHECK_LOOK = {
  ok: ['Works', 'bg-green-500/10 text-green-300'],
  fail: ['Problem', 'bg-red-500/10 text-red-300'],
  off: ['Not set up', 'bg-neutral-800 text-neutral-400'],
};

function SystemCheck() {
  const [checks, setChecks] = useState<CheckResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const run = async () => {
    setBusy(true); setProblem(''); setChecks(null);
    try { setChecks((await api<{ checks: CheckResult[] }>('/api/admin/check', {})).checks); } catch (e) { setProblem((e as Error).message); }
    setBusy(false);
  };
  return (
    <Card title="Is everything working?" action={<Button kind="primary" busy={busy} onClick={run}>{busy ? 'Checking' : 'Check everything'}</Button>}>
      <p className="text-sm text-neutral-400">Checks Flake and Venym: the pages, Tebex, both Discord bots and your VPS. It saves a test file, and creates and deletes a 1% test discount code in Tebex. It&apos;s never shown on your website.</p>
      {problem && <div className="mt-4"><Notice kind="error">{problem}</Notice></div>}
      {checks && (['Flake', 'Venym'] as const).map(group => {
        const list = checks.filter(c => c.group === group), bad = list.filter(c => c.status === 'fail').length;
        return (
          <section key={group} className="mt-6">
            <h3 className="text-white font-semibold">{group === 'Flake' ? 'Flake Development' : 'Venym'} <span className={`ml-2 text-sm font-medium ${bad ? 'text-red-300' : 'text-green-300'}`}>{bad ? `${bad} problem${bad > 1 ? 's' : ''}` : 'All good'}</span></h3>
            <ul className="divide-y divide-neutral-800 mt-1">{list.map(c => (
              <li key={c.name} className="flex items-start gap-4 py-3 text-sm">
                <span className={`w-24 flex-shrink-0 text-center text-xs font-medium px-2 py-1 rounded-md ${CHECK_LOOK[c.status][1]}`}>{CHECK_LOOK[c.status][0]}</span>
                <div className="min-w-0"><p className="text-white font-medium">{c.name}</p><p className="text-neutral-400 mt-0.5 break-words">{c.detail}</p></div>
              </li>
            ))}</ul>
          </section>
        );
      })}
    </Card>
  );
}

interface Invite { code: string; valid: boolean; server?: string; members?: number; expires?: string | null }

function DiscordInvite() {
  const { data, error, setData } = useLoad<Invite>('/api/admin/invite');
  const [invite, setInvite] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);
  const save = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMessage(null);
    try { setData(await api<Invite>('/api/admin/invite', { invite })); setInvite(''); setMessage({ kind: 'ok', text: 'Saved. Every Join Discord button on your website uses it now.' }); }
    catch (err) { setMessage({ kind: 'error', text: (err as Error).message }); }
    setBusy(false);
  };
  return (
    <Card title="Discord invite">
      <div className="mb-4">
        {error ? <Notice kind="error">{error}</Notice> : !data ? <p className="text-sm text-neutral-500">Checking your invite…</p> : !data.valid
          ? <Notice kind="error">discord.gg/{data.code} doesn&apos;t work, so customers can&apos;t join your server from the website. Paste a new invite below.</Notice>
          : <p className="text-sm text-neutral-300">discord.gg/{data.code} works and opens {data.server}{data.members ? `, ${data.members.toLocaleString()} members` : ''}. {data.expires ? <span className="text-yellow-300">It expires on {when(data.expires)}. Make one that never expires.</span> : 'It never expires.'}</p>}
      </div>
      <form onSubmit={save} className="flex gap-3 items-end flex-wrap">
        <div className="flex-1 min-w-56"><Field label="New invite link"><input className={inputClass} value={invite} onChange={e => setInvite(e.target.value)} placeholder="discord.gg/abc123" /></Field></div>
        <Button kind="primary" type="submit" busy={busy} disabled={!invite.trim()}>Save invite</Button>
      </form>
      {message && <div className="mt-4"><Notice kind={message.kind}>{message.text}</Notice></div>}
    </Card>
  );
}

function ShowcaseVideo() {
  const { data, error, reload } = useLoad<{ videoId: string; title?: string; source: 'picked' | 'newest' } | null>('/api/latest-video');
  const [url, setUrl] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<Message>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const save = async (videoUrl: string | null) => {
    setBusy(videoUrl === null ? 'reset' : 'save'); setMessage(null);
    try {
      const r = await api<{ videoId: string | null }>('/api/showcase-video', { videoUrl });
      setFresh(r.videoId); setUrl('');
      setMessage({ kind: 'ok', text: videoUrl === null ? 'The homepage goes back to your newest YouTube video within a minute.' : 'Saved. The homepage shows this video within a minute.' });
      if (videoUrl === null) setTimeout(reload, 1000);
    } catch (err) { setMessage({ kind: 'error', text: (err as Error).message }); }
    setBusy('');
  };
  const id = fresh ?? data?.videoId;
  const picked = !!fresh || data?.source === 'picked';
  return (
    <Card title="Homepage video">
      {id ? (
        <a href={`https://youtu.be/${id}`} target="_blank" rel="noopener noreferrer" className="block mb-4 group">
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" className="w-full aspect-video object-cover rounded-xl bg-neutral-800" />
          {!fresh && data?.title && <span className="block text-sm text-white mt-3 group-hover:text-blue-400">{data.title}</span>}
          <span className="block text-xs text-neutral-500 mt-1">{picked ? 'On your homepage now, picked by you' : 'On your homepage now, your newest YouTube video'}</span>
        </a>
      ) : <p className="text-sm text-neutral-500 mb-4">{error || (data === null ? 'YouTube could not be reached, so no video is showing. Pick one below.' : 'Loading…')}</p>}
      <form onSubmit={e => { e.preventDefault(); save(url); }} className="space-y-4">
        <Field label="Show a different video"><input className={inputClass} value={url} onChange={e => setUrl(e.target.value)} placeholder="https://youtu.be/..." /></Field>
        {message && <Notice kind={message.kind}>{message.text}</Notice>}
        <div className="flex gap-3 flex-wrap">
          <Button kind="primary" type="submit" busy={busy === 'save'} disabled={!url.trim() || !!busy}>Change video</Button>
          {picked && <Button busy={busy === 'reset'} disabled={!!busy} onClick={() => save(null)}>Always show my newest video</Button>}
        </div>
      </form>
    </Card>
  );
}

function FeaturedServers() {
  const { data, error, setData } = useLoad<{ ids: string[] }>('/api/admin/servers');
  const [id, setId] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const change = async (serverId: string, action: 'add' | 'remove') => {
    setBusy(true); setProblem('');
    try { setData(await api<{ ids: string[] }>('/api/admin/servers', { id: serverId, action })); setId(''); } catch (e) { setProblem((e as Error).message); }
    setBusy(false);
  };
  return (
    <Card title="Featured servers">
      {error && <Notice kind="error">{error}</Notice>}
      <ul className="divide-y divide-neutral-800 mb-4">
        {data?.ids.map(s => (
          <li key={s} className="flex items-center justify-between py-2.5 text-sm">
            <a href={`https://cfx.re/join/${s}`} target="_blank" rel="noopener noreferrer" className="text-white hover:text-blue-400 font-mono">{s}</a>
            <button disabled={busy} onClick={() => change(s, 'remove')} className="text-neutral-500 hover:text-red-400 transition">Remove</button>
          </li>
        ))}
      </ul>
      <form onSubmit={e => { e.preventDefault(); change(id.trim().replace(/^.*\/join\//, ''), 'add'); }} className="space-y-4">
        <Field label="Add a server" hint="The code at the end of its cfx.re/join link"><input className={inputClass} value={id} onChange={e => setId(e.target.value)} placeholder="cfx.re/join/abc123" /></Field>
        {problem && <Notice kind="error">{problem}</Notice>}
        <Button kind="primary" type="submit" busy={busy} disabled={!id.trim()}>Add server</Button>
      </form>
    </Card>
  );
}
