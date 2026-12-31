'use client';

import { useEffect, useRef, useState } from 'react';
import { DEFAULT_NOTES, GROUPS, isPost, NAME_MAX, NOTE_MAX, postInfo, POSTS, type GroupKey, type PostKey, type ShopEdits } from '@/lib/shop-list';
import { OptionGroup, Select } from './select';
import { api, Button, Card, Field, inputClass, Loading, Notice, useLoad } from './ui';

interface Item { id: number; fullName: string; price: string; auto: { name: string; group: GroupKey; show: boolean; post: PostKey } }
interface Post { channelId: string; posted: boolean; behind: boolean; updatedAt: string | null; note: string; print: string; offer: { code: string; percent: number } | null; pictures: number }
interface ShopData { posts: Record<PostKey, Post>; edits: ShopEdits; tickets: string; items: Item[] }

const groupOptions = [
  { label: 'Its own message', options: POSTS.filter(p => p.key !== 'scripts').map(p => ({ value: p.key as string, label: p.title })) },
  { label: 'Scripts message', options: GROUPS.map(g => ({ value: g.key as string, label: g.title })) },
];

const ABOUT: Record<PostKey, string> = {
  scripts: 'Every script in one Discord message. People pick one from a menu and get its picture, price, video and buy button, and only they see it. New scripts, new prices and sales show up by themselves within a few minutes of someone visiting your website.',
  mlos: 'All your MLOs in a message of their own. As soon as you post it, they leave the scripts message. New products in your MLO category are added by themselves.',
  free: 'Everything that costs nothing, in a message of its own. As soon as you post it, they leave the scripts message. Anything you set to free on Tebex is added by itself.',
};

/** One Discord message for the scripts, one for the MLOs and one for what is free, instead of a channel for each product. */
export function ScriptsChannel({ channels, reviewsChannel }: { channels: OptionGroup[]; reviewsChannel: string }) {
  const { data, error, reload } = useLoad<ShopData>('/api/admin/shop');
  const [post, setPost] = useState<PostKey>('scripts');
  const [picked, setPicked] = useState<Partial<Record<PostKey, string>>>({});
  const [edits, setEdits] = useState<ShopEdits>({});
  const [notes, setNotes] = useState<Partial<Record<PostKey, string>>>({});
  const [tickets, setTickets] = useState('');
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<{ kind: 'ok' | 'error' | 'info'; text: string } | null>(null);
  useEffect(() => { if (data) { setEdits(data.edits); setTickets(data.tickets); } }, [data]);
  // Opening this page brings Discord up to date, and says so when that fails
  const tried = useRef(false);
  useEffect(() => {
    if (!data || tried.current || !POSTS.some(p => data.posts[p.key].behind)) return;
    tried.current = true;
    setMessage({ kind: 'info', text: 'Your store changed. Updating Discord...' });
    api<{ updated?: boolean }>('/api/admin/shop', { action: 'sync' })
      .then(r => setMessage(r.updated ? { kind: 'ok', text: 'Your store changed, so Discord was just updated.' } : null))
      .catch(e => setMessage({ kind: 'error', text: `Discord is out of date and could not be updated. ${(e as Error).message}` }));
  }, [data]);
  if (error) return <Card title="Store messages"><Notice kind="error">{error}</Notice></Card>;
  if (!data) return <Card title="Store messages"><Loading /></Card>;

  const now = data.posts[post];
  const own = postInfo(post);
  const channel = picked[post] ?? now.channelId;
  const setChannel = (id: string) => setPicked(all => ({ ...all, [post]: id }));
  const note = notes[post] ?? now.note;
  const setNote = (text: string) => setNotes(all => ({ ...all, [post]: text }));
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
    if (next.post === item.auto.post) delete next.post;
    const { [item.id]: _, ...rest } = all;
    return Object.keys(next).length ? { ...rest, [item.id]: next } : rest;
  });
  const shown = (i: Item) => edits[i.id]?.show ?? i.auto.show;
  const groupOf = (i: Item) => edits[i.id]?.group ?? i.auto.group;
  const postOf = (i: Item) => edits[i.id]?.post ?? i.auto.post;
  const mine = data.items.filter(i => postOf(i) === post);
  const move = (i: Item, to: string) => change(i, isPost(to) ? { post: to } : { post: 'scripts', group: to as GroupKey });
  const sections = post === 'scripts' ? GROUPS.map(g => ({ key: g.key as string, title: g.title as string, list: mine.filter(i => groupOf(i) === g.key) })) : [{ key: post as string, title: '', list: mine }];
  const changed = JSON.stringify(edits) !== JSON.stringify(data.edits);

  return (
    <Card title="Store messages">
      <div role="tablist" aria-label="Message" className="inline-flex max-w-full overflow-x-auto rounded-lg border border-neutral-800 p-1 mb-6">
        {POSTS.map(p => (
          <button key={p.key} type="button" role="tab" aria-selected={post === p.key} onClick={() => { setPost(p.key); setMessage(null); }}
            className={`px-4 py-2 rounded-md text-sm font-medium whitespace-nowrap transition ${post === p.key ? 'bg-blue-600 text-white' : 'text-neutral-400 hover:text-white'}`}>
            {p.title}{!data.posts[p.key].posted && <span className={post === p.key ? 'text-blue-200' : 'text-neutral-600'}> (not posted)</span>}
          </button>
        ))}
      </div>
      <div className="grid xl:grid-cols-2 gap-8 items-start">
        <div className="space-y-5 min-w-0">
          <p className="text-sm text-neutral-400 leading-relaxed">{ABOUT[post]}</p>
          <Field label="The message goes in"><Select label={`${own.title} channel`} value={channel} onChange={setChannel} placeholder="Choose a channel" groups={channels} /></Field>
          {channel && channel === reviewsChannel && <Notice kind="info">That is your reviews channel. This message would move up every time someone leaves a review, so a channel of its own works better.</Notice>}

          <details className="rounded-xl border border-neutral-800">
            <summary className="px-4 py-3 text-sm font-medium text-white cursor-pointer">Choose what is shown ({mine.filter(shown).length} of {mine.length})</summary>
            <div className="border-t border-neutral-800 max-h-[520px] overflow-y-auto">
              {mine.length === 0 && <p className="px-4 py-5 text-sm text-neutral-500">Nothing here yet. In the Scripts tab, open this list and set a product to {own.title}.</p>}
              {sections.map(({ key, title, list }) => {
                return list.length > 0 && (
                  <div key={key} className={title ? '' : 'py-2'}>
                    {title && <p className="px-4 pt-4 pb-1 text-xs font-semibold text-neutral-500">{title}</p>}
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
                        <div className="w-44 flex-shrink-0"><Select label={`Group of ${i.fullName}`} value={post === 'scripts' ? groupOf(i) : post} onChange={v => move(i, v)} groups={groupOptions} className="py-2" /></div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </details>

          <div className="space-y-4 rounded-xl border border-neutral-800 p-4">
            <Field label="Message under it" hint="A normal message, not an embed. Leave it empty to send none. {tickets} becomes a link to your ticket channel.">
              <textarea className={`${inputClass} h-64 leading-relaxed`} maxLength={NOTE_MAX} value={note} onChange={e => setNote(e.target.value)} />
            </Field>
            <Field label="Your ticket channel"><Select label="Ticket channel" value={tickets} onChange={setTickets} groups={[{ options: [{ value: '', label: "Don't link a channel" }] }, ...channels]} /></Field>
            {note !== DEFAULT_NOTES[post] && <button type="button" className="text-sm text-blue-400 hover:underline" onClick={() => setNote(DEFAULT_NOTES[post])}>Use the original text</button>}
          </div>

          {message && <Notice kind={message.kind}>{message.text}</Notice>}
          <div className="flex gap-3 flex-wrap">
            <Button kind="primary" busy={busy === 'publish'} disabled={!channel || !!busy} onClick={() => run('publish', { action: 'publish', post, channelId: channel, edits, note, tickets }, r => (r.posted ? 'Posted. Have a look in Discord.' : 'The message in Discord is updated.'))}>
              {now.posted && channel === now.channelId ? 'Save and update message' : now.posted ? 'Move message to this channel' : 'Post in Discord'}
            </Button>
            {now.posted && <Button kind="danger" busy={busy === 'remove'} disabled={!!busy} onClick={() => run('remove', { action: 'remove', post }, () => 'The message is taken down.')}>Take it down</Button>}
          </div>
          {now.posted && now.updatedAt && <p className="text-xs text-neutral-500">Last changed {new Date(now.updatedAt).toLocaleString()}</p>}
        </div>

        <div className="min-w-0">
          <p className="text-sm font-medium text-neutral-300 mb-1.5">Preview{changed && <span className="text-neutral-500 font-normal"> (your changes show here after you save)</span>}</p>
          <div className="rounded-xl bg-[#1a1a1e] p-4 max-h-[640px] overflow-y-auto">
            <div className="rounded-lg border border-[#2f3035] border-l-4 border-l-[#2f6bff] bg-[#242429] p-3 space-y-2 max-w-[560px]">
              {Array.from({ length: now.pictures }, (_, n) => (
                <div key={`${post}${n}`} className="space-y-2">
                  <img src={`/api/admin/shop?post=${post}&picture=${n}&v=${now.print}`} alt="" className="w-full rounded-lg" />
                  {n > 0 && <div className="rounded-lg border border-[#3a3b41] bg-[#1c1c20] px-3 py-2 text-sm text-neutral-400">{own.menu}</div>}
                </div>
              ))}
              {now.offer
                ? <p className="border-t border-[#3a3b41] pt-2 text-sm text-neutral-200"><strong>{now.offer.percent}% off</strong> with code <code className="rounded bg-[#1a1a1e] px-1.5 py-0.5">{now.offer.code}</code></p>
                : post !== 'free' && <p className="border-t border-[#3a3b41] pt-2 text-xs text-neutral-500">Your holiday discount code shows here while one is active.</p>}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
