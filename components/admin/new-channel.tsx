'use client';

import { useEffect, useState } from 'react';
import { Hash, Megaphone, Smile } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { channelName, channelSlug, DOTS } from '@/lib/channel-name';
import { Select } from './select';
import { api, Button, Card, Field, inputClass, Loading, Notice, useLoad } from './ui';

interface Form { dot: string; needs: string[]; invite: string; categories: { id: string; name: string }[] }
interface Group { name: string; emojis: string[][] }

// The same pictures Discord uses (Twemoji, CC-BY 4.0)
const picture = (emoji: string) => `https://cdn.jsdelivr.net/npm/@twemoji/svg@15.0.0/${[...emoji].map(c => c.codePointAt(0)!.toString(16)).join('-')}.svg`;

/** Makes a channel where members read and react, but can't write. */
export function NewChannel({ guild, onMade }: { guild: string; onMade: () => void }) {
  const { data, error, reload } = useLoad<Form>(`/api/admin/channels?guild=${guild}`);
  const [emoji, setEmoji] = useState('');
  const [dot, setDot] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [news, setNews] = useState(false);
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ kind: 'ok' | 'error' | 'info'; text: React.ReactNode } | null>(null);
  const title = 'Create a channel';
  if (error) return <Card title={title} className="max-w-3xl"><Notice kind="error">{error}</Notice></Card>;
  if (!data) return <Card title={title} className="max-w-3xl"><Loading /></Card>;
  const between = dot || data.dot;

  const make = async () => {
    setBusy(true); setNote(null);
    try {
      const r = await api<{ name: string; link: string; warning?: string }>('/api/admin/channels', { guild, emoji, dot: between, name, category, news, topic });
      setNote({ kind: r.warning ? 'info' : 'ok', text: <>{r.name} is made. <a href={r.link} target="_blank" rel="noopener noreferrer" className="underline">Open it in Discord</a>{r.warning && <span className="block mt-1.5">{r.warning}</span>}</> });
      setName(''); setEmoji(''); setTopic(''); onMade();
    } catch (e) { setNote({ kind: 'error', text: (e as Error).message }); }
    setBusy(false);
  };

  return (
    <Card title={title} className="max-w-3xl">
      <div className="space-y-5">
        <p className="text-sm text-neutral-400 leading-relaxed">Members can read it and react. They can&apos;t type, make threads, or get anything in with commands, polls, files or voice messages. Only server admins and the bot can post.</p>
        {data.needs.length > 0 && <Notice kind="info">The bot needs the {data.needs.join(' and ')} permission for this. <a href={data.invite} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Give it in Discord</a>, then <button type="button" className="font-semibold underline" onClick={reload}>check again</button>.</Notice>}
        <div className="grid sm:grid-cols-[auto_8.5rem_1fr] gap-4">
          <div><p className="text-sm font-medium text-neutral-300 mb-1.5">Emoji</p><ChannelEmoji value={emoji} onChange={setEmoji} /></div>
          <div><p className="text-sm font-medium text-neutral-300 mb-1.5">Dot</p><Select label="Dot" value={between} onChange={setDot} groups={[{ options: DOTS.map(d => ({ value: d, label: d, hint: d === data.dot ? 'Used in your server' : undefined })) }]} /></div>
          <Field label="Name"><input className={inputClass} maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder="announcements" /></Field>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div><p className="text-sm font-medium text-neutral-300 mb-1.5">Category</p>
            <Select label="Category" value={category} onChange={setCategory} groups={[{ options: [{ value: '', label: 'No category' }, ...data.categories.map(c => ({ value: c.id, label: c.name }))] }]} />
            <p className="text-xs text-neutral-500 mt-1.5">Everyone who sees the category sees the channel.</p></div>
          <div><p className="text-sm font-medium text-neutral-300 mb-1.5">Kind</p>
            <Select label="Kind of channel" value={news ? 'news' : 'text'} onChange={v => setNews(v === 'news')} groups={[{ options: [{ value: 'text', label: 'Text channel', icon: <Hash className="w-4 h-4" /> }, { value: 'news', label: 'Announcement channel', hint: 'Other servers can follow it', icon: <Megaphone className="w-4 h-4" /> }] }]} /></div>
        </div>
        <Field label="Topic (optional)"><input className={inputClass} maxLength={1024} value={topic} onChange={e => setTopic(e.target.value)} placeholder="Shown at the top of the channel" /></Field>
        <div>
          <p className="text-sm font-medium text-neutral-300 mb-1.5">How it will look</p>
          <div aria-label="Channel preview" className="inline-flex max-w-full items-center gap-2 rounded-lg bg-[#2b2d31] px-3 py-2 text-[#dbdee1] font-medium">
            {news ? <Megaphone className="w-5 h-5 text-[#80848e] flex-shrink-0" /> : <Hash className="w-5 h-5 text-[#80848e] flex-shrink-0" />}
            <span className="flex items-center min-w-0">{emoji && <img src={picture(emoji)} alt={emoji} className="w-5 h-5 flex-shrink-0" />}<span className="truncate">{channelName(emoji, between, name || 'announcements').slice(emoji.length)}</span></span>
          </div>
        </div>
        {note && <Notice kind={note.kind}>{note.text}</Notice>}
        <Button kind="primary" busy={busy} disabled={!channelSlug(name) || data.needs.length > 0} onClick={make}>Create channel</Button>
      </div>
    </Card>
  );
}

function ChannelEmoji({ value, onChange }: { value: string; onChange: (emoji: string) => void }) {
  const [open, setOpen] = useState(false);
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [find, setFind] = useState('');
  useEffect(() => { if (open && !groups) import('@/data/emojis.json').then(m => setGroups(m.default)); }, [open, groups]);
  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = (groups ?? []).map(g => ({ ...g, emojis: g.emojis.filter(([e, names]) => e === find.trim() || words.every(w => names.includes(w))) })).filter(g => g.emojis.length);
  return (
    <Popover open={open} onOpenChange={o => { setOpen(o); setFind(''); }}>
      <PopoverTrigger asChild>
        <button type="button" aria-label="Choose an emoji" className="h-[42px] w-16 grid place-items-center rounded-lg bg-neutral-800/60 border border-neutral-700 hover:border-neutral-600 text-neutral-400 transition">{value ? <img src={picture(value)} alt={value} className="w-6 h-6" /> : <Smile className="w-5 h-5" />}</button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(22rem,calc(100vw-2rem))] p-3 rounded-xl border-neutral-700 bg-neutral-900 shadow-2xl">
        <input aria-label="Search emojis" autoFocus className={`${inputClass} mb-3`} placeholder="Search, like news or gun" value={find} onChange={e => setFind(e.target.value)} />
        <div className="max-h-72 overflow-y-auto docs-scrollbar">
          {!groups ? <Loading /> : shown.length === 0 ? <p className="text-sm text-neutral-500 pb-1">No emoji like that. Newer ones are left out, because older phones show them as an empty box.</p> : shown.map(g => (
            <div key={g.name} className="[content-visibility:auto] [contain-intrinsic-size:auto_300px]">
              <p className="text-xs font-semibold text-neutral-500 pt-2 pb-1">{g.name}</p>
              <div className="grid grid-cols-8 gap-0.5">
                {g.emojis.map(([e, names]) => <button key={e} type="button" aria-label={names} title={names.split(' ').slice(0, 4).join(' ')} onClick={() => { onChange(e); setOpen(false); }} className="p-1.5 rounded-lg hover:bg-neutral-800 transition"><img src={picture(e)} alt={e} loading="lazy" className="w-6 h-6 mx-auto" /></button>)}
              </div>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between gap-3 mt-3"><p className="text-xs text-neutral-500">Only emojis that work on every phone.</p>{value && <button type="button" className="text-xs text-neutral-400 hover:text-white whitespace-nowrap" onClick={() => { onChange(''); setOpen(false); }}>No emoji</button>}</div>
      </PopoverContent>
    </Popover>
  );
}
