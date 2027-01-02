'use client';

import { ReactNode, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Check, ChevronDown, Copy, ImagePlus, LayoutTemplate, Link2, Loader2, Plus, ScanText, Send, Smile, Trash2, Upload, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  cleanMessage, copyPrompt, hidesVideo, LIMITS, messageLength, messageProblems, newEmbed, newMessage, readCopy,
  type EmbedDraft, type Emoji, type MessageDraft,
} from '@/lib/message';
import { dropText, LINE_MAX, MOST_SCRIPTS, whereLine, type Place } from '@/lib/drop';
import { codeIn, withCode, type ActiveCode } from '@/lib/code-text';
import { TEMPLATES, type TemplateInfo } from '@/lib/templates';
import { channelOptions, type BotData } from './discord-tab';
import { emojiUrl, MessagePreview, type Names, type Role } from './discord-message';
import { pictureData, uploadPicture } from './picture';
import { Select } from './select';
import { api, Button, Card, Fold, inputClass, Loading, Notice, useLoad } from './ui';

const SAVED = 'flake-embed-draft';
type Note = { kind: 'ok' | 'error' | 'info'; text: ReactNode } | null;
interface Extras { emojis: Emoji[]; roles: Role[]; ai: boolean }
interface Codes { codes: ActiveCode[]; choice: string }
const codeOptions = (codes: ActiveCode[]) => codes.map(c => ({ value: c.code, label: `${c.code}, ${c.off} off`, hint: c.holiday ? `Holiday code, ${c.note}` : c.note }));
interface Editing { channelId: string; messageId: string }

export function EmbedSender() {
  const [server, setServer] = useState('');
  const query = server ? `?guild=${server}` : '';
  const { data: bot, error } = useLoad<BotData>(`/api/admin/bot${query}`);
  const { data: extras, error: extrasError } = useLoad<Extras>(`/api/admin/message${query}`);
  const codes = useLoad<Codes>('/api/admin/coupons');
  const [channel, setChannel] = useState('');
  const [draft, setDraft] = useState<MessageDraft>(newMessage);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const [tool, setTool] = useState<'' | 'template' | 'copy' | 'open'>('');

  // A half-written message survives closing the tab
  useEffect(() => {
    try { const old = localStorage.getItem(SAVED); if (old) setDraft(cleanMessage(JSON.parse(old))); } catch { /* start empty */ }
    setLoaded(true);
  }, []);
  useEffect(() => { if (loaded) try { localStorage.setItem(SAVED, JSON.stringify(draft)); } catch { /* not important */ } }, [draft, loaded]);

  const emojis = extras?.emojis ?? [];
  const names: Names = useMemo(() => ({ emojis: extras?.emojis, roles: extras?.roles, channels: bot?.groups.flatMap(g => g.channels) }), [extras, bot]);
  if (error) return <Notice kind="error">{error}</Notice>;
  if (!bot) return <Loading />;
  if (!bot.guild) return <Notice kind="info">Add the bot to your Discord server first. The button for that is under Review message.</Notice>;

  const change = (next: MessageDraft) => { setDraft(next); setAsking(false); setNote(null); };
  const set = (patch: Partial<MessageDraft>) => change({ ...draft, ...patch });
  const setEmbed = (i: number, patch: Partial<EmbedDraft>) => set({ embeds: draft.embeds.map((e, k) => (k === i ? { ...e, ...patch } : e)) });
  const move = (i: number, by: number) => { const embeds = [...draft.embeds]; [embeds[i], embeds[i + by]] = [embeds[i + by], embeds[i]]; set({ embeds }); };
  const fill = (next: MessageDraft, text: ReactNode, target: Editing | null = null) => {
    change(next); setEditing(target); if (target) setChannel(target.channelId);
    setTool(''); setNote({ kind: 'ok', text });
  };

  const problems = messageProblems(draft, emojis);
  const channelName = names.channels?.find(c => c.id === channel)?.name ?? 'the channel';
  const send = async () => {
    setBusy(true); setNote(null);
    try {
      const r = await api<{ messageId: string; link: string; warning?: string }>('/api/admin/message', editing ? { action: 'edit', ...editing, draft } : { action: 'send', channelId: channel, draft });
      setEditing({ channelId: channel, messageId: r.messageId });
      setNote({ kind: r.warning ? 'info' : 'ok', text: <>{editing ? 'Updated' : 'Sent'} in #{channelName}. <a href={r.link} target="_blank" rel="noopener noreferrer" className="underline">Open it in Discord</a>{r.warning && <span className="block mt-1.5">{r.warning}</span>}</> });
    } catch (e) { setNote({ kind: 'error', text: (e as Error).message }); }
    setBusy(false); setAsking(false);
  };

  return (
    <div className="grid xl:grid-cols-2 gap-6 items-start">
      <div className="space-y-6 min-w-0">
        <Card>
          <div className="flex flex-wrap gap-3">
            <Button kind="primary" aria-expanded={tool === 'template'} onClick={() => setTool(t => (t === 'template' ? '' : 'template'))}><LayoutTemplate className="w-4 h-4" /> Start from a template</Button>
            <Button aria-expanded={tool === 'copy'} onClick={() => setTool(t => (t === 'copy' ? '' : 'copy'))}><ScanText className="w-4 h-4" /> Copy from a screenshot</Button>
            <Button aria-expanded={tool === 'open'} onClick={() => setTool(t => (t === 'open' ? '' : 'open'))}><Link2 className="w-4 h-4" /> Open a sent message</Button>
            <Button onClick={() => { change(newMessage()); setEditing(null); }}>Start over</Button>
          </div>
          {tool === 'template' && <Templates codes={codes.data?.codes ?? []} channels={names.channels ?? []} channelGroups={channelOptions(bot.groups)} onDone={(d, name) => fill(d, `${name} is filled in. ${JSON.stringify(d).includes('{{') ? 'Replace the parts in {{ }}, then send it.' : 'Check the preview, then pick a channel and send it.'}`)} />}
          {tool === 'copy' && (extras ? <CopyScreenshot ai={extras.ai} emojis={emojis} onDone={(d, pictures) => fill(d, `Copied from your screenshot. Check it against the original${pictures.length ? `, and add the pictures yourself: ${pictures.join(', ')}` : ''}.`)} /> : <Loading />)}
          {tool === 'open' && <OpenMessage onDone={(d, target) => fill(d, target ? 'Opened. Sending now changes that message.' : 'Copied from that message. Sending posts a new one from your bot.', target)} />}
        </Card>
        {extrasError && <Notice kind="info">Your server&apos;s emojis could not be loaded right now. Everything else works. Refresh the page in a minute to get them back.</Notice>}

        <Fold title="Text above the embed" now={draft.content.trim() || 'None'}>
          <TextBox label="Message text" hideLabel lines={3} max={LIMITS.content} value={draft.content} onChange={content => set({ content })} emojis={emojis} placeholder="Optional" />
          <label className="flex gap-3 text-sm cursor-pointer mt-4">
            <input type="checkbox" className="mt-0.5 w-4 h-4 accent-blue-600" checked={draft.ping} onChange={e => set({ ping: e.target.checked })} />
            <span><span className="text-white font-medium">Notify the people and roles mentioned here</span><span className="block text-neutral-500 mt-0.5">When this is off, @everyone and roles show up but nobody gets a notification.</span></span>
          </label>
        </Fold>

        {draft.embeds.map((e, i) => (
          <EmbedEditor key={i} embed={e} number={i + 1} count={draft.embeds.length} emojis={emojis} onChange={patch => setEmbed(i, patch)} onMove={by => move(i, by)}
            onCopy={draft.embeds.length < LIMITS.embeds ? () => set({ embeds: [...draft.embeds.slice(0, i + 1), { ...e, fields: e.fields.map(f => ({ ...f })) }, ...draft.embeds.slice(i + 1)] }) : undefined}
            onRemove={() => set({ embeds: draft.embeds.filter((_, k) => k !== i) })} />
        ))}
        <div className="flex items-center gap-4 flex-wrap">
          <Button disabled={draft.embeds.length >= LIMITS.embeds} onClick={() => set({ embeds: [...draft.embeds, newEmbed()] })}><Plus className="w-4 h-4" /> Add embed</Button>
          <span className="text-xs text-neutral-500">{draft.embeds.length} of {LIMITS.embeds} embeds, {messageLength(draft).toLocaleString()} of {LIMITS.total.toLocaleString()} characters</span>
        </div>

        <Fold title={hidesVideo(draft) ? 'Videos behind the button' : 'Video under the message'} now={draft.video ? 'Added' : 'None'}>
          <input aria-label="YouTube link" className={inputClass} placeholder="YouTube link (optional)" value={draft.video} onChange={e => set({ video: e.target.value.trimStart() })} />
          {draft.video && <div className="mt-3"><TextBox label={hidesVideo(draft) ? 'Text on the button' : 'Text above the video'} max={hidesVideo(draft) ? LIMITS.button : 1500} value={draft.videoText} onChange={videoText => set({ videoText })} emojis={emojis} placeholder="Watch the showcase" /></div>}
          <p className="text-xs text-neutral-500 mt-1.5">{hidesVideo(draft) ? 'Shown only to the person who presses the button. Put a space between two links.' : 'Sent as its own message right after this one, so people can play it inside Discord.'}</p>
        </Fold>

        <Fold title="Discount code" now={codeIn(draft) || 'None'}>
          {codes.error ? <Notice kind="error">{codes.error}</Notice> : !codes.data ? <Loading /> : (() => {
            const now = codeIn(draft), list = codes.data.codes;
            return <>
              <Select label="Discount code" value={now} disabled={!draft.embeds.length} onChange={v => change(withCode(draft, list.find(c => c.code === v) ?? null))} placeholder="No code"
                groups={[{ options: [{ value: '', label: 'No code' }, ...codeOptions(list), ...(now && !list.some(c => c.code === now) ? [{ value: now, label: now, hint: 'Not active in your store anymore' }] : [])] }]} />
              <p className="text-xs text-neutral-500 mt-1.5">{!draft.embeds.length ? 'Add an embed first.' : list.length ? 'Adds a small line with the code and its discount at the bottom. In the Sale template it changes the title and the text.' : 'You have no active codes. Make one under Discounts.'}</p>
            </>;
          })()}
        </Fold>

        <Fold title="Link buttons" now={draft.buttons.length ? draft.buttons.map(b => b.label || 'No text yet').join(', ') : 'None'}>
          <div className="space-y-3">
            {draft.buttons.map((b, i) => (
              <div key={i} className="flex gap-2">
                <input aria-label={`Button ${i + 1} text`} className={`${inputClass} !w-2/5`} maxLength={LIMITS.button} placeholder="Text" value={b.label} onChange={e => set({ buttons: draft.buttons.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)) })} />
                <input aria-label={`Button ${i + 1} link`} className={inputClass} placeholder="https://" value={b.url} onChange={e => set({ buttons: draft.buttons.map((x, k) => (k === i ? { ...x, url: e.target.value.trim() } : x)) })} />
                <IconButton label={`Remove button ${i + 1}`} onClick={() => set({ buttons: draft.buttons.filter((_, k) => k !== i) })}><X className="w-4 h-4" /></IconButton>
              </div>
            ))}
            <Button disabled={draft.buttons.length >= LIMITS.buttons} onClick={() => set({ buttons: [...draft.buttons, { label: '', url: '' }] })}><Plus className="w-4 h-4" /> Add button</Button>
          </div>
        </Fold>
      </div>

      <div className="xl:sticky xl:top-20 space-y-5 min-w-0 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto docs-scrollbar">
        <Card>
          <div className="space-y-4">
            {bot.guilds.length > 1 && !editing && <Select label="Server" value={bot.guild.id} onChange={v => { setServer(v); setChannel(''); }} groups={[{ options: bot.guilds.map(g => ({ value: g.id, label: g.name })) }]} />}
            {editing
              ? <Notice kind="info">You&apos;re editing a message in #{channelName}. <button type="button" className="underline" onClick={() => { setEditing(null); setNote(null); setAsking(false); }}>Send as a new message instead</button></Notice>
              : <Select label="Channel" value={channel} onChange={v => { setChannel(v); setAsking(false); }} placeholder="Choose a channel" groups={channelOptions(bot.groups)} />}
            {note && <Notice kind={note.kind}>{note.text}</Notice>}
            {problems.length > 0 && !note && <ul className="text-sm text-yellow-200/90 space-y-1 list-disc pl-5">{problems.slice(0, 4).map(p => <li key={p}>{p}</li>)}</ul>}
            {asking ? (
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-sm text-white">{editing ? 'Change the message' : 'Send this'} in #{channelName}{draft.ping ? ' and notify everyone mentioned' : ''}?</span>
                <Button kind="primary" busy={busy} onClick={send}>{editing ? 'Yes, update it' : 'Yes, send it'}</Button>
                <Button disabled={busy} onClick={() => setAsking(false)}>Cancel</Button>
              </div>
            ) : <Button kind="primary" disabled={problems.length > 0 || !channel || busy} onClick={() => { setNote(null); setAsking(true); }}><Send className="w-4 h-4" /> {editing ? 'Update message' : 'Send message'}</Button>}
          </div>
        </Card>
        <MessagePreview draft={draft} name={bot.name} names={names} />
      </div>
    </div>
  );
}

// ── The post that goes out by itself ──────────────────────────────────────────

export function NewVideoPosts({ groups }: { groups: ReturnType<typeof channelOptions> }) {
  const codes = useLoad<Codes>('/api/admin/coupons');
  return <div className="max-w-3xl"><NewVideos groups={groups} codes={codes.data} codesError={codes.error} onSaved={codes.reload} /></div>;
}

function NewVideos({ groups, codes, codesError, onSaved }: { groups: ReturnType<typeof channelOptions>; codes: Codes | null; codesError: string; onSaved: () => Promise<void> }) {
  const { data, error, reload } = useLoad<{ on: boolean; channelId: string }>('/api/admin/auto-launch');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<Note>(null);
  const save = async (on: boolean, channelId: string) => {
    setBusy(true); setNote(null);
    try { await api('/api/admin/auto-launch', { on, channelId }); await reload(); setNote({ kind: 'ok', text: on ? 'Saved.' : 'Turned off. The bot stops asking about new videos.' }); }
    catch (e) { setNote({ kind: 'error', text: (e as Error).message }); }
    setBusy(false);
  };
  const saveCode = async (code: string) => {
    setBusy(true); setNote(null);
    try { await api('/api/admin/coupons', { code }, 'PUT'); await onSaved(); setNote({ kind: 'ok', text: 'Saved.' }); }
    catch (e) { setNote({ kind: 'error', text: (e as Error).message }); }
    setBusy(false);
  };
  return (
    <Card title="New videos">
      <p className="text-sm text-neutral-400">Every day at 7 PM New York time the bot looks for new videos on your YouTube channel. If one isn&apos;t in the channel below yet, you get the finished post in a DM and choose if it is sent. Never more than one a day: several videos share one post.</p>
      {error ? <div className="mt-4"><Notice kind="error">{error}</Notice></div> : !data ? <Loading /> : (
        <div className="mt-4 space-y-4">
          <Select label="Channel for new videos" value={data.channelId} onChange={v => { if (!busy) save(data.on, v); }} placeholder="Choose a channel" groups={groups} />
          {codes && !codesError && (
            <div>
              <p className="text-sm font-medium text-neutral-300 mb-1.5">Code under launch posts</p>
              <Select label="Code under launch posts" value={codes.choice} onChange={v => { if (!busy) saveCode(v); }} groups={[{ options: [
                { value: '', label: 'The holiday code, when one is running' }, { value: 'off', label: 'Never add a code' }, ...codeOptions(codes.codes),
                ...(codes.choice && codes.choice !== 'off' && !codes.codes.some(c => c.code === codes.choice) ? [{ value: codes.choice, label: codes.choice, hint: 'Not active anymore, so it is left out' }] : []),
              ] }]} />
              <p className="text-xs text-neutral-500 mt-1.5">Used here, in /launch and in the script templates. A code that ended is left out by itself.</p>
            </div>
          )}
          {data.on && !data.channelId && <Notice kind="info">I couldn&apos;t find one channel called announcements. Choose the channel, or nothing can be posted.</Notice>}
          <Button busy={busy} disabled={!data.on && !data.channelId} onClick={() => save(!data.on, data.channelId)}>{data.on ? 'Turn off' : 'Turn on'}</Button>
        </div>
      )}
      {note && <div className="mt-4"><Notice kind={note.kind}>{note.text}</Notice></div>}
    </Card>
  );
}

// ── One embed ─────────────────────────────────────────────────────────────────

const COLORS = ['#3b82f6', '#5865f2', '#57f287', '#fee75c', '#eb459e', '#ed4245', '#ffffff'];

function EmbedEditor({ embed: e, number, count, emojis, onChange, onMove, onCopy, onRemove }: {
  embed: EmbedDraft; number: number; count: number; emojis: Emoji[];
  onChange: (patch: Partial<EmbedDraft>) => void; onMove: (by: number) => void; onCopy?: () => void; onRemove: () => void;
}) {
  const [open, setOpen] = useState(true);
  const setField = (i: number, patch: Partial<EmbedDraft['fields'][number]>) => onChange({ fields: e.fields.map((f, k) => (k === i ? { ...f, ...patch } : f)) });
  return (
    <section aria-label={`Embed ${number}`} className="rounded-2xl border border-neutral-800 border-l-4 bg-neutral-900 p-5" style={{ borderLeftColor: e.color || '#404040' }}>
      <div className="flex items-center gap-1">
        <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className="flex-1 min-w-0 flex items-center gap-2 text-left text-white font-bold">
          <ChevronDown className={`w-4 h-4 text-neutral-500 transition-transform ${open ? '' : '-rotate-90'}`} /> Embed {number}
          {!open && e.title && <span className="text-sm font-normal text-neutral-500 truncate">{e.title}</span>}
        </button>
        {number > 1 && <IconButton label={`Move embed ${number} up`} onClick={() => onMove(-1)}><ArrowUp className="w-4 h-4" /></IconButton>}
        {number < count && <IconButton label={`Move embed ${number} down`} onClick={() => onMove(1)}><ArrowDown className="w-4 h-4" /></IconButton>}
        {onCopy && <IconButton label={`Duplicate embed ${number}`} onClick={onCopy}><Copy className="w-4 h-4" /></IconButton>}
        <IconButton label={`Remove embed ${number}`} onClick={onRemove}><Trash2 className="w-4 h-4" /></IconButton>
      </div>
      {open && (
        <div className="space-y-5 mt-5">
          <div>
            <p className="text-sm font-medium text-neutral-300 mb-1.5">Color</p>
            <div className="flex items-center gap-2 flex-wrap">
              {COLORS.map(c => <button key={c} type="button" aria-label={`Color ${c}`} aria-pressed={e.color === c} onClick={() => onChange({ color: c })} className={`w-8 h-8 rounded-lg border-2 ${e.color === c ? 'border-white' : 'border-transparent'}`} style={{ background: c }} />)}
              <input type="color" aria-label="Pick a color" className="h-8 w-11 rounded-lg bg-neutral-800 border border-neutral-700 p-0.5 cursor-pointer" value={e.color || '#3b82f6'} onChange={x => onChange({ color: x.target.value })} />
              <HexInput value={e.color} onChange={color => onChange({ color })} />
              <button type="button" onClick={() => onChange({ color: '' })} className="text-sm text-neutral-400 hover:text-white">No color</button>
            </div>
          </div>
          <TextBox label="Title" max={LIMITS.title} value={e.title} onChange={title => onChange({ title })} emojis={emojis} />
          <TextBox label="Text" lines={7} max={LIMITS.description} value={e.description} onChange={description => onChange({ description })} emojis={emojis}
            hint="**bold**, *italic*, __underline__, # heading, > quote, - list, [text](https://link)" />
          <div className="grid sm:grid-cols-2 gap-4">
            <PictureInput label="Banner" hint="Big picture at the bottom" value={e.image} onChange={image => onChange({ image })} />
            <PictureInput label="Small picture" hint="Top right corner" value={e.thumbnail} onChange={thumbnail => onChange({ thumbnail })} />
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-300 mb-2">Fields</p>
            <div className="space-y-3">
              {e.fields.map((f, i) => (
                <div key={i} className="rounded-xl border border-neutral-800 p-3 space-y-3">
                  <TextBox label={`Field ${i + 1} name`} max={LIMITS.fieldName} value={f.name} onChange={name => setField(i, { name })} emojis={emojis} />
                  <TextBox label={`Field ${i + 1} text`} lines={2} max={LIMITS.fieldValue} value={f.value} onChange={value => setField(i, { value })} emojis={emojis} />
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-blue-600" checked={f.inline} onChange={x => setField(i, { inline: x.target.checked })} /> Next to other fields</label>
                    <IconButton label={`Remove field ${i + 1}`} onClick={() => onChange({ fields: e.fields.filter((_, k) => k !== i) })}><Trash2 className="w-4 h-4" /></IconButton>
                  </div>
                </div>
              ))}
              <Button disabled={e.fields.length >= LIMITS.fields} onClick={() => onChange({ fields: [...e.fields, { name: '', value: '', inline: true }] })}><Plus className="w-4 h-4" /> Add field</Button>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <TextBox label="Footer" max={LIMITS.footer} value={e.footer} onChange={footer => onChange({ footer })} />
            <PictureInput label="Footer picture" value={e.footerIcon} onChange={footerIcon => onChange({ footerIcon })} />
          </div>
          <label className="flex items-center gap-3 text-sm cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-blue-600" checked={e.timestamp} onChange={x => onChange({ timestamp: x.target.checked })} /> Show the date and time in the footer</label>
          <details className="rounded-xl border border-neutral-800">
            <summary className="cursor-pointer px-4 py-3 text-sm text-neutral-300">Author line and title link</summary>
            <div className="grid sm:grid-cols-2 gap-4 px-4 pb-4">
              <TextBox label="Author" max={LIMITS.author} value={e.author} onChange={author => onChange({ author })} />
              <PictureInput label="Author picture" value={e.authorIcon} onChange={authorIcon => onChange({ authorIcon })} />
              <TextBox label="Author link" value={e.authorUrl} onChange={v => onChange({ authorUrl: v.trim() })} placeholder="https://" />
              <TextBox label="Title link" value={e.url} onChange={v => onChange({ url: v.trim() })} placeholder="https://" />
            </div>
          </details>
        </div>
      )}
    </section>
  );
}

const IconButton = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition">{children}</button>
);

/** Lets you type or paste a color code; only a finished one is used. */
function HexInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  return <input aria-label="Color code" className={`${inputClass} !w-28 !py-1.5 font-mono`} placeholder="#3b82f6" value={text} onChange={e => {
    const t = e.target.value.trim(); setText(t);
    const m = t.match(/^#?([0-9a-f]{6})$/i); if (m) onChange(`#${m[1].toLowerCase()}`);
  }} onBlur={() => setText(value)} />;
}

function TextBox({ label, hideLabel, value, onChange, lines, max, emojis, hint, placeholder }: {
  label: string; hideLabel?: boolean; value: string; onChange: (v: string) => void; lines?: number; max?: number; emojis?: Emoji[]; hint?: string; placeholder?: string;
}) {
  const id = useId();
  const box = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const spot = useRef<[number, number] | null>(null);
  const remember = () => { const b = box.current; if (b) spot.current = [b.selectionStart ?? value.length, b.selectionEnd ?? value.length]; };
  const insert = (e: Emoji) => {
    const [from, to] = spot.current ?? [value.length, value.length];
    const code = `<${e.animated ? 'a' : ''}:${e.name}:${e.id}>`;
    onChange(value.slice(0, from) + code + value.slice(to));
    spot.current = [from + code.length, from + code.length];
  };
  const shared = { id, ref: box, value, placeholder, onChange: (e: { target: { value: string } }) => onChange(e.target.value), onSelect: remember, onBlur: remember };
  return (
    <div className="min-w-0">
      <div className={`flex items-end justify-between gap-2 ${hideLabel ? '' : 'mb-1.5 min-h-5'}`}>
        <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-sm font-medium text-neutral-300'}>{label}</label>
        {max && value.length > max * 0.8 && <span className={`text-xs tabular-nums ${value.length > max ? 'text-red-300' : 'text-neutral-500'}`}>{value.length} / {max}</span>}
      </div>
      <div className="relative">
        {lines ? <textarea {...shared} rows={lines} className={`${inputClass} leading-relaxed ${emojis ? 'pr-11' : ''}`} /> : <input {...shared} className={`${inputClass} ${emojis ? 'pr-11' : ''}`} />}
        {emojis && <EmojiPicker label={`Add emoji to ${label.toLowerCase()}`} emojis={emojis} onPick={insert} />}
      </div>
      {hint && <p className="text-xs text-neutral-500 mt-1.5">{hint}</p>}
    </div>
  );
}

function EmojiPicker({ label, emojis, onPick }: { label: string; emojis: Emoji[]; onPick: (e: Emoji) => void }) {
  const [find, setFind] = useState('');
  const shown = emojis.filter(e => e.name.toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <Popover onOpenChange={() => setFind('')}>
      <PopoverTrigger asChild><button type="button" aria-label={label} title="Your server's emojis" className="absolute right-1.5 top-1.5 p-1.5 rounded-md text-neutral-400 hover:text-white hover:bg-neutral-700 transition"><Smile className="w-4 h-4" /></button></PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-3 rounded-xl border-neutral-700 bg-neutral-900 shadow-2xl">
        {emojis.length === 0 ? <p className="text-sm text-neutral-400">Your server has no custom emojis the bot can use.</p> : (
          <>
            <input aria-label="Search emojis" autoFocus className={`${inputClass} mb-3`} placeholder={`Search ${emojis.length} emojis`} value={find} onChange={e => setFind(e.target.value)} />
            <div className="grid grid-cols-7 gap-1 max-h-60 overflow-y-auto docs-scrollbar">
              {shown.map(e => <button key={e.id} type="button" aria-label={e.name} title={`:${e.name}:`} onClick={() => onPick(e)} className="p-1.5 rounded-lg hover:bg-neutral-800 transition"><img src={emojiUrl(e)} alt="" loading="lazy" className="w-7 h-7 object-contain" /></button>)}
            </div>
            {shown.length === 0 && <p className="text-sm text-neutral-500">No emoji with that name.</p>}
            <p className="text-xs text-neutral-500 mt-3">You can also type :name: and it turns into the emoji. For normal emojis, press Windows + period.</p>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}

function PictureInput({ label, hint, value, onChange }: { label: string; hint?: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const picker = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true); setError('');
    try { onChange(await uploadPicture(file)); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm font-medium text-neutral-300 mb-1.5 min-h-5">{label}</label>
      <div className="flex gap-2">
        <input id={id} className={inputClass} placeholder="https:// or upload" value={value} onChange={e => { setError(''); onChange(e.target.value.trim()); }} />
        <button type="button" aria-label={`Upload ${label.toLowerCase()}`} title="Upload a picture" disabled={busy} onClick={() => picker.current?.click()} className="px-3 rounded-lg bg-neutral-800 border border-neutral-700 text-neutral-300 hover:text-white transition">{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImagePlus className="w-4 h-4" />}</button>
      </div>
      <input ref={picker} type="file" accept="image/*" aria-label={`${label} file`} className="hidden" onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }} />
      {error ? <p className="text-xs text-red-300 mt-1.5">{error}</p> : hint && <p className="text-xs text-neutral-500 mt-1.5">{hint}. For a moving GIF, paste its link.</p>}
    </div>
  );
}

// ── Templates ─────────────────────────────────────────────────────────────────

const BANNERS = ['Just dropped', 'Out now', 'New script'];
const MLO_LOOK = '2';

interface Scripts extends Pick<TemplateInfo, 'tickets'> { look: number; items: { id: number; name: string; price: string; mlo: { spots: Place[] } | null; video: string; short: string; mini: string; line: string }[] }

function Templates({ codes, channels, channelGroups, onDone }: { codes: ActiveCode[]; channels: TemplateInfo['channels']; channelGroups: ReturnType<typeof channelOptions>; onDone: (draft: MessageDraft, name: string) => void }) {
  const { data, error } = useLoad<Scripts>('/api/admin/launch');
  const [kind, setKind] = useState<'' | 'new' | 'mlo' | 'update' | 'sale'>('');
  const [sale, setSale] = useState<string | null>(null);
  const [scripts, setScripts] = useState<string[]>(['']);
  const [picked, setLook] = useState('');
  const [lines, setLines] = useState<Record<string, string>>({});
  const [videos, setVideos] = useState<string[]>(['']);
  const [text, setText] = useState('');
  const [channel, setChannel] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  if (!data && !error) return <Loading />;
  // Starts on the next design in line, so launches don't all look the same
  const look = picked || (kind === 'mlo' ? MLO_LOOK : String(data?.look ?? 0));
  const isNew = kind === 'new' || kind === 'mlo';
  const word = kind === 'mlo' ? 'MLO' : 'script', Word = kind === 'mlo' ? 'MLO' : 'Script';
  // An MLO post starts with an MLO, and a second one can be anything
  const options = (n: number) => (data?.items ?? []).filter(i => (!isNew || n > 0 || !!i.mlo === (kind === 'mlo')));

  const chosen = (list: string[]) => list.flatMap(id => data?.items.find(i => String(i.id) === id) ?? []);
  const write = (list: string[]) => {
    const items = chosen(list);
    return items.length > 1 ? dropText(items.map(i => ({ name: i.name.replace(/\s*\([^)]*\)/g, '').trim(), page: `https://flakedev.com/product/${i.id}`, price: i.price, mini: i.mini, where: i.mlo?.spots.length ? whereLine(i.mlo.spots) : undefined }))) : items[0]?.short ?? '';
  };
  // Changing the scripts writes the text again, and finds the videos of the new ones
  const change = (list: string[]) => { setVideos(list.map(id => videos[scripts.indexOf(id)] ?? data?.items.find(i => String(i.id) === id)?.video ?? '')); setScripts(list); setText(write(list)); };
  const start = (next: typeof kind) => { if (next === kind) return; setKind(next); setLook(''); setProblem(''); setScripts(['']); setVideos(['']); setText(''); };
  const ids = scripts.filter(Boolean);
  const script = ids.join('-');
  const several = ids.length > 1;
  const video = videos.filter((v, i) => scripts[i] && v);
  const make = async () => {
    setBusy(true); setProblem('');
    try {
      const q = new URLSearchParams({ id: script, look, video: scripts.flatMap((id, i) => (id ? [videos[i]] : [])).join(','), channel: several ? '' : channel, update: kind === 'update' ? '1' : '' });
      if (several) for (const i of chosen(ids)) q.append('line', lines[i.id] ?? i.line);
      const r = await api<{ draft: MessageDraft; name: string }>(`/api/admin/launch?${q}`);
      const draft = cleanMessage(r.draft);
      const short = write(ids);
      // The text may have been changed here before writing the post
      if (isNew && text !== short) draft.embeds = draft.embeds.map((e, i) => {
        if (i) return e;
        return { ...e, description: several ? text : short && e.description.includes(short) ? e.description.replace(short, () => text) : `${e.description}\n${text}`.trim() };
      });
      onDone(draft, r.name);
    } catch (e) { setProblem((e as Error).message); setBusy(false); }
  };
  const saleCode = sale ?? codes[0]?.code ?? '';
  const use = (t: (typeof TEMPLATES)[number], code?: ActiveCode) => onDone(cleanMessage(t.make({ channels, tickets: data?.tickets, code })), t.name);
  const tile = (key: string, name: string, hint: string, onClick: () => void, on = false) => (
    <button key={key} type="button" aria-pressed={on} onClick={onClick} className={`text-left rounded-xl border px-4 py-3 transition ${on ? 'border-blue-500 bg-blue-500/10' : 'border-neutral-800 hover:border-neutral-600'}`}>
      <span className="block text-sm font-semibold text-white">{name}</span><span className="block text-xs text-neutral-500 mt-0.5">{hint}</span>
    </button>
  );
  return (
    <div className="mt-5 space-y-5">
      {error && <Notice kind="error">{error}</Notice>}
      <div className="grid sm:grid-cols-2 gap-3">
        {data && tile('new', 'New script', 'Written from your store', () => start('new'), kind === 'new')}
        {data && tile('mlo', 'New MLO', 'With its coordinates and the map', () => start('mlo'), kind === 'mlo')}
        {data && tile('update', 'Script or MLO update', 'Tell buyers what changed', () => start('update'), kind === 'update')}
        {TEMPLATES.map(t => tile(t.key, t.name, t.hint, () => (t.key === 'sale' && codes.length ? start('sale') : use(t)), t.key === kind))}
      </div>
      {kind === 'mlo' && data && !data.items.some(i => i.mlo) && (
        <Notice kind="info">None of your store products is linked to an MLO yet. Open <a href="#mlos" className="underline">MLO map</a>, open the MLO and pick it under &quot;Product in your store&quot;. A product with MLO in its name shows up here by itself.</Notice>
      )}
      {kind === 'sale' && (
        <div className="space-y-4 border-t border-neutral-800 pt-5">
          <div>
            <p className="text-sm font-medium text-neutral-300 mb-1.5">Which code is the sale for?</p>
            <Select label="Code for the sale" value={saleCode} onChange={setSale} groups={[{ options: [...codeOptions(codes), { value: 'none', label: 'Write it myself' }] }]} />
            <p className="text-xs text-neutral-500 mt-1.5">The discount and the end date are filled in for you.</p>
          </div>
          <Button kind="primary" onClick={() => use(TEMPLATES.find(t => t.key === 'sale')!, codes.find(c => c.code === saleCode))}>Write the post</Button>
        </div>
      )}
      {kind && kind !== 'sale' && data && (kind !== 'mlo' || data.items.some(i => i.mlo)) && (
        <div className="space-y-4 border-t border-neutral-800 pt-5">
          {(kind === 'update' ? scripts.slice(0, 1) : scripts).map((id, n) => (
            <div key={n} className="space-y-1.5">
              <div className="flex gap-2 items-center">
                <Select label={n ? `${Word} ${n + 1}` : Word} value={id} onChange={v => change(scripts.map((x, i) => (i === n ? v : x)))} placeholder={`Choose the ${word}`} groups={[{ options: options(n).filter(i => String(i.id) === id || !scripts.includes(String(i.id))).map(i => ({ value: String(i.id), label: i.name, hint: i.price })) }]} />
                {n > 0 && <IconButton label={`Remove ${word} ${n + 1}`} onClick={() => change(scripts.filter((_, i) => i !== n))}><X className="w-4 h-4" /></IconButton>}
              </div>
              {id && <input aria-label={n ? `Video link ${n + 1}` : 'Video link'} className={inputClass} placeholder="YouTube link of the video" value={videos[n] ?? ''} onChange={e => setVideos(scripts.map((_, i) => (i === n ? e.target.value.trim() : videos[i] ?? '')))} />}
              {id && several && isNew && <input aria-label={`Line on the banner ${n + 1}`} className={inputClass} maxLength={LINE_MAX} placeholder="A few words for the banner" value={lines[id] ?? chosen([id])[0]?.line ?? ''} onChange={e => setLines({ ...lines, [id]: e.target.value })} />}
              {id && !videos[n] && <p className="text-xs text-neutral-500">No video with this name on your channel yet. Paste the link.</p>}
              {id && chosen([id])[0]?.mlo && isNew && (chosen([id])[0].mlo!.spots.length
                ? <p className="text-xs text-green-300/90 whitespace-pre-line">{whereLine(chosen([id])[0].mlo!.spots).replace(/`|-# /g, '')}</p>
                : <p className="text-xs text-yellow-200/90">No coordinates yet. Open this MLO under <a href="#mlos" className="underline">MLO map</a> and pick it as &quot;Product in your store&quot;, then come back.</p>)}
            </div>
          ))}
          {isNew && ids.length === scripts.length && scripts.length < MOST_SCRIPTS && <Button onClick={() => { setVideos([...videos, '']); setScripts([...scripts, '']); }}><Plus className="w-4 h-4" /> Add another {word} to this post</Button>}
          {isNew && script && <TextBox label="Short description" lines={9} max={3500} value={text} onChange={setText} hint="The main things from your store. Change it if you want." />}
          {isNew && script && !several && (
            <div role="radiogroup" aria-label="Banner">
              <p className="text-sm font-medium text-neutral-300 mb-1.5">Banner</p>
              <div className="grid grid-cols-3 gap-3">
                {BANNERS.map((b, i) => (kind === 'mlo' && String(i) === MLO_LOOK ? 'New MLO' : b)).map((name, i) => (
                  <button key={name} type="button" role="radio" aria-checked={look === String(i)} aria-label={name} onClick={() => setLook(String(i))}
                    className={`rounded-lg overflow-hidden border-2 transition ${look === String(i) ? 'border-blue-500' : 'border-transparent opacity-60 hover:opacity-100'}`}>
                    <img src={`/api/launch-picture/${script}?look=${i}&video=${video.length ? 1 : 0}&v=${encodeURIComponent(chosen(ids).map(x => x.price).join())}`} alt="" className="block w-full aspect-[15/7] bg-neutral-800" />
                  </button>
                ))}
              </div>
              <p className="text-xs text-neutral-500 mt-1.5">Click the one you want on top of the post.</p>
            </div>
          )}
          {isNew && !several && (
            <div>
              <p className="text-sm font-medium text-neutral-300 mb-1.5">Does this {word} have its own channel? (optional)</p>
              <Select label={`Channel of this ${word}`} value={channel} onChange={setChannel} placeholder="No channel" groups={[{ options: [{ value: '', label: 'No channel' }] }, ...channelGroups]} />
              <p className="text-xs text-neutral-500 mt-1.5">Adds a line that sends people there. This is not where the post goes.</p>
            </div>
          )}
          {problem && <Notice kind="error">{problem}</Notice>}
          <Button kind="primary" busy={busy} disabled={!script} onClick={make}>Write the post</Button>
        </div>
      )}
    </div>
  );
}

// ── Starting from something that already exists ────────────────────────────────

function OpenMessage({ onDone }: { onDone: (draft: MessageDraft, target: Editing | null) => void }) {
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const open = async () => {
    setBusy(true); setError('');
    try {
      const r = await api<{ draft: MessageDraft; channelId: string; messageId: string; mine: boolean }>('/api/admin/message', { action: 'open', link });
      onDone(cleanMessage(r.draft), r.mine ? { channelId: r.channelId, messageId: r.messageId } : null);
    } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  return (
    <form className="mt-5 space-y-3" onSubmit={e => { e.preventDefault(); open(); }}>
      <p className="text-sm text-neutral-400">In Discord, right-click a message and choose Copy Message Link. Messages your bot sent can be changed here.</p>
      <div className="flex gap-2"><input aria-label="Message link" className={inputClass} placeholder="https://discord.com/channels/..." value={link} onChange={e => setLink(e.target.value)} /><Button type="submit" kind="primary" busy={busy} disabled={!link.trim()}>Open</Button></div>
      {error && <Notice kind="error">{error}</Notice>}
    </form>
  );
}

function CopyScreenshot({ ai, emojis, onDone }: { ai: boolean; emojis: Emoji[]; onDone: (draft: MessageDraft, pictures: string[]) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [answer, setAnswer] = useState('');
  const picker = useRef<HTMLInputElement>(null);

  const read = async (file?: File | null) => {
    if (!file || busy) return;
    setBusy(true); setError('');
    try {
      const r = await api<{ draft: MessageDraft; pictures: string[] }>('/api/admin/message/generate', { image: await pictureData(file), emojis: emojis.map(e => ({ name: e.name })) });
      onDone(cleanMessage(r.draft), r.pictures);
    } catch (e) { setError((e as Error).message); setBusy(false); }
  };
  // A screenshot is usually still on the clipboard, so Ctrl+V works anywhere on the page
  const latest = useRef(read); latest.current = read;
  useEffect(() => {
    if (!ai) return;
    const paste = (e: ClipboardEvent) => { const f = [...(e.clipboardData?.files ?? [])].find(x => x.type.startsWith('image/')); if (f) { e.preventDefault(); latest.current(f); } };
    window.addEventListener('paste', paste);
    return () => window.removeEventListener('paste', paste);
  }, [ai]);

  const copy = async () => {
    setError('');
    try { await navigator.clipboard.writeText(copyPrompt(emojis)); setCopied(true); }
    catch { setError('Your browser blocked copying. Allow clipboard access for this site and try again.'); }
  };
  const accept = (text: string) => {
    setAnswer(text); setError('');
    if (!text.trim()) return;
    try { const r = readCopy(text); onDone(r.draft, r.pictures); } catch (e) { setError((e as Error).message); }
  };

  return (
    <div className="mt-5 space-y-4">
      {ai && (
        <button type="button" disabled={busy} onClick={() => picker.current?.click()} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); read(e.dataTransfer.files[0]); }}
          className="w-full rounded-xl border-2 border-dashed border-neutral-700 hover:border-neutral-500 px-6 py-8 text-center transition">
          {busy ? <Loader2 className="w-6 h-6 text-blue-400 mx-auto mb-3 animate-spin" /> : <Upload className="w-6 h-6 text-blue-400 mx-auto mb-3" />}
          <span className="block text-sm text-white font-medium">{busy ? 'Reading the screenshot…' : 'Paste a screenshot, drop it here, or click to choose it'}</span>
        </button>
      )}
      <input ref={picker} type="file" accept="image/*" aria-label="Screenshot" className="hidden" onChange={e => { read(e.target.files?.[0]); e.target.value = ''; }} />
      {error && <Notice kind="error">{error}</Notice>}
      {!ai && (
        <ol className="text-sm text-neutral-300 list-decimal pl-5 space-y-4">
          <li><span className="block mb-2">Copy the instructions.</span><Button kind="primary" onClick={copy}>{copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} {copied ? 'Copied' : 'Copy instructions'}</Button></li>
          <li>Open a new chat at <a href="https://claude.ai/new" target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">claude.ai</a>, paste them, add your screenshot and send.</li>
          <li><span className="block mb-2">Paste the answer here. The embed fills in by itself.</span><textarea aria-label="Claude's answer" className={`${inputClass} h-24 font-mono text-[13px]`} value={answer} onChange={e => accept(e.target.value)} placeholder="Paste here" /></li>
        </ol>
      )}
    </div>
  );
}
