'use client';

import { Fragment, ReactNode, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { buttonIcon, hidesVideo, fillEmojis, videoIds, type EmbedDraft, type EmbedField, type Emoji, type MessageDraft } from '@/lib/message';

export interface Role { id: string; name: string; color: number }
export interface Names { emojis?: Emoji[]; roles?: Role[]; channels?: { id: string; name: string }[] }

export const emojiUrl = (e: { id: string; animated: boolean }) => `https://cdn.discordapp.com/emojis/${e.id}.webp?size=48${e.animated ? '&animated=true' : ''}`;
const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

function Spoiler({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <span onClick={() => setOpen(true)} className={`rounded px-0.5 ${open ? 'bg-white/10' : 'bg-[#1e1f22] text-transparent cursor-pointer [&_*]:text-transparent'}`}>{children}</span>;
}

const INLINE = /(`[^`\n]+`|\*\*\*[^\n]+?\*\*\*|\*\*[\s\S]+?\*\*|__[\s\S]+?__|~~[\s\S]+?~~|\|\|[\s\S]+?\|\||\*[^*\n]+\*|(?<![\w/])_[^_\n]+_(?!\w)|\[[^\]\n]+\]\(<?https?:\/\/[^)\s>]+>?\)|<a?:\w+:\d+>|<#\d+>|<@[!&]?\d+>|<t:-?\d+(?::[tTdDfFR])?>|<?https?:\/\/[^\s<>]+>?|@everyone|@here)/g;

/** Discord's inline formatting as plain React elements, never as HTML. */
function inline(text: string, names: Names): ReactNode {
  return text.split(INLINE).map((part, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
    const inner = (n: number) => inline(part.slice(n, -n), names);
    const mention = (label: string, color?: string) => <span key={i} className="bg-[#5865f2]/30 text-[#c9cdfb] px-0.5 rounded font-medium" style={color ? { color, background: `${color}22` } : undefined}>{label}</span>;
    if (part.startsWith('`')) return <code key={i} className="bg-[#1e1f22] px-1 py-0.5 rounded text-[85%]">{part.slice(1, -1)}</code>;
    if (part.startsWith('***')) return <strong key={i}><em>{inner(3)}</em></strong>;
    if (part.startsWith('**')) return <strong key={i} className="font-bold">{inner(2)}</strong>;
    if (part.startsWith('__')) return <u key={i}>{inner(2)}</u>;
    if (part.startsWith('~~')) return <s key={i}>{inner(2)}</s>;
    if (part.startsWith('||')) return <Spoiler key={i}>{inner(2)}</Spoiler>;
    if (/^[*_]/.test(part)) return <em key={i}>{inner(1)}</em>;
    const link = part.match(/^\[(.+)\]\((.+)\)$/);
    if (link) return <span key={i} title={link[2]} className="text-[#00a8fc]">{inline(link[1], names)}</span>;
    const emoji = part.match(/^<(a?):(\w+):(\d+)>$/);
    if (emoji) return <img key={i} src={emojiUrl({ id: emoji[3], animated: !!emoji[1] })} alt={`:${emoji[2]}:`} title={`:${emoji[2]}:`} className="inline-block w-[1.375em] h-[1.375em] object-contain align-[-0.3em]" />;
    const id = part.match(/\d+/)?.[0];
    if (part.startsWith('<#')) return mention(`#${names.channels?.find(c => c.id === id)?.name ?? 'channel'}`);
    if (part.startsWith('<@&')) { const r = names.roles?.find(x => x.id === id); return mention(`@${r?.name ?? 'role'}`, r?.color ? hex(r.color) : undefined); }
    if (part.startsWith('<@')) return mention('@user');
    if (part.startsWith('@')) return mention(part);
    if (part.startsWith('<t:')) return <span key={i} className="bg-white/10 rounded px-0.5">{new Date(Number(part.match(/-?\d+/)![0]) * 1000).toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })}</span>;
    return <span key={i} className="text-[#00a8fc] break-all">{part.replace(/^<|>$/g, '')}</span>;
  });
}

/** A block of Discord text: headings, quotes, lists, code blocks and everything inline. */
export function DiscordText({ text, names = {} }: { text: string; names?: Names }) {
  const filled = fillEmojis(text, names.emojis ?? []);
  return (
    <>
      {filled.split(/(```[\s\S]*?```)/g).map((block, b) => {
        if (b % 2) return <pre key={b} className="my-1 p-2 rounded bg-[#1e1f22] border border-[#1a1b1e] text-[13px] whitespace-pre-wrap break-words font-mono">{block.slice(3, -3).replace(/^[a-z0-9+-]*\n/i, '')}</pre>;
        const lines = (b > 0 ? block.replace(/^\n/, '') : block).split('\n');
        if (lines.length === 1 && !lines[0]) return null;
        return lines.map((line, i) => {
          const key = `${b}-${i}`;
          const h = line.match(/^(#{1,3}) +(.+)$/);
          if (h) return <p key={key} className={`text-white font-bold ${['text-2xl mt-2 mb-1', 'text-xl mt-2 mb-1', 'text-base mt-2'][h[1].length - 1]}`}>{inline(h[2], names)}</p>;
          if (/^-# +/.test(line)) return <p key={key} className="text-xs text-[#949ba4]">{inline(line.slice(3), names)}</p>;
          if (/^>( |$)/.test(line)) return <p key={key} className="border-l-4 border-[#4e5058] pl-3 min-h-[1.4em]">{inline(line.slice(2), names)}</p>;
          const li = line.match(/^( *)(?:[-*]|(\d+)\.) +(.+)$/);
          if (li) return <p key={key} className="flex gap-2" style={{ paddingLeft: 6 + li[1].length * 8 }}><span>{li[2] ? `${li[2]}.` : '•'}</span><span className="min-w-0">{inline(li[3], names)}</span></p>;
          return <p key={key} className="min-h-[1.4em]">{inline(line, names)}</p>;
        });
      })}
    </>
  );
}

// Discord puts up to three inline fields next to each other
function rows(fields: EmbedField[]): EmbedField[][] {
  const out: EmbedField[][] = [];
  for (const f of fields) {
    const last = out[out.length - 1];
    if (f.inline && last?.[0].inline && last.length < 3) last.push(f); else out.push([f]);
  }
  return out;
}

// While a link is still being typed there is no picture to show yet
const isPicture = (src: string) => /^(https?:\/\/\S+\.\S+|\/)/.test(src);
const Picture = ({ src, className }: { src: string; className: string }) => (isPicture(src) ? <img key={src} src={src} alt="" className={className} onError={e => { e.currentTarget.style.visibility = 'hidden'; }} /> : null);

function Embed({ e, names }: { e: EmbedDraft; names: Names }) {
  const now = new Date().toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return (
    <div className="mt-1.5 rounded bg-[#2b2d31] border-l-4 px-4 pt-2.5 pb-4 max-w-[520px] w-fit min-w-48 text-sm leading-[1.4]" style={{ borderColor: e.color || '#1e1f22' }}>
      <div className="flex gap-4">
        <div className="min-w-0 flex-1">
          {e.author.trim() && <p className="flex items-center gap-2 mt-1.5 text-white font-semibold break-words"><Picture src={e.authorIcon} className="w-6 h-6 rounded-full object-cover" /> {e.author}</p>}
          {e.title.trim() && <div className={`mt-1.5 text-base font-semibold break-words ${e.url ? 'text-[#00a8fc]' : 'text-white'}`}><DiscordText text={e.title} names={names} /></div>}
          {e.description.trim() && <div className="mt-1.5 break-words"><DiscordText text={e.description} names={names} /></div>}
          {rows(e.fields).map((row, i) => (
            <div key={i} className="mt-2 grid gap-x-4" style={{ gridTemplateColumns: `repeat(${row[0].inline ? Math.max(row.length, 2) : 1}, minmax(0, 1fr))` }}>
              {row.map((f, k) => (
                <div key={k} className="min-w-0">
                  <div className="text-white font-semibold break-words"><DiscordText text={f.name || ' '} names={names} /></div>
                  <div className="break-words"><DiscordText text={f.value || ' '} names={names} /></div>
                </div>
              ))}
            </div>
          ))}
        </div>
        <Picture src={e.thumbnail} className="w-20 h-20 mt-1.5 rounded object-contain flex-shrink-0" />
      </div>
      <Picture src={e.image} className="mt-4 rounded max-w-full max-h-[300px]" />
      {(e.footer.trim() || e.timestamp) && (
        <p className="flex items-center gap-2 mt-2.5 text-xs break-words">
          {e.footer.trim() && <Picture src={e.footerIcon} className="w-5 h-5 rounded-full object-cover" />}
          <span className="min-w-0">{e.footer}{e.footer.trim() && e.timestamp && ' • '}{e.timestamp && `Today at ${now}`}</span>
        </p>
      )}
    </div>
  );
}

/** Everything in one frame, with lines between the parts. */
function Box({ draft, names }: { draft: MessageDraft; names: Names }) {
  return (
    <div className="mt-1.5 rounded-lg bg-[#2b2d31] border border-[#3f4147] border-l-4 p-3 max-w-[560px] text-sm leading-[1.4]" style={{ borderLeftColor: draft.embeds.find(e => e.color)?.color || '#3f4147' }}>
      {draft.embeds.map((e, i) => (
        <div key={i} className={i ? 'border-t border-[#3f4147] mt-3 pt-3' : ''}>
          <Picture src={e.image} className="w-full rounded mb-2" />
          {e.title.trim() && <div className={`font-semibold text-base ${e.url ? 'text-[#00a8fc]' : 'text-white'}`}><DiscordText text={e.title} names={names} /></div>}
          <div className="break-words"><DiscordText text={e.description} names={names} /></div>
          {e.fields.map((f, k) => <div key={k}><b className="text-white">{f.name}</b><DiscordText text={f.value} names={names} /></div>)}
          {e.footer.trim() && <p className="text-xs text-[#949ba4]">{e.footer}</p>}
        </div>
      ))}
      {draft.under && <Buttons draft={draft} names={names} />}
    </div>
  );
}

function shownButtons(d: MessageDraft): { label: string; url: string; answers?: boolean }[] {
  const all: { label: string; url: string; answers?: boolean }[] = [...d.buttons];
  if (hidesVideo(d) && d.video) all.push({ label: d.videoText.trim() || 'Watch the showcase', url: d.video.split(' ')[0], answers: true });
  return all;
}

function Buttons({ draft, names }: { draft: MessageDraft; names: Names }) {
  const all = shownButtons(draft);
  if (!all.length) return null;
  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {all.map((b, i) => <span key={i} className="inline-flex items-center gap-2 bg-[#4e5058] text-white text-sm font-medium px-4 py-2 rounded">{(e => e && <img src={emojiUrl(e)} alt="" className="w-5 h-5 object-contain" />)(buttonIcon(b.url, names.emojis ?? []))}{b.label || 'Button'} {!b.answers && <ExternalLink className="w-3.5 h-3.5" />}</span>)}
    </div>
  );
}

/** How the message will look in Discord's dark theme. */
export function MessagePreview({ draft, name, names = {}, children }: { draft: MessageDraft; name: string; names?: Names; children?: ReactNode }) {
  return (
    <div className="rounded-xl bg-[#313338] p-4 text-[#dbdee1]" data-testid="discord-preview">
      <div className="flex gap-3">
        <img src="/flake-icon-192.png" alt="" className="w-10 h-10 rounded-full bg-[#1e1f22] p-1.5 flex-shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-white font-medium">{name} <span className="bg-[#5865f2] text-white text-[10px] font-semibold px-1 py-0.5 rounded ml-1">APP</span></p>
          {draft.content.trim() && <div className="mt-0.5 leading-[1.4] break-words"><DiscordText text={draft.content} names={names} /></div>}
          {draft.box ? <Box draft={draft} names={names} /> : draft.embeds.map((e, i) => <Embed key={i} e={e} names={names} />)}
          {!draft.under && <Buttons draft={draft} names={names} />}
          {children}
          {!hidesVideo(draft) && videoIds(draft.video).some(Boolean) && (
            <div className="mt-4">
              {draft.videoText.trim() && <DiscordText text={draft.videoText} names={names} />}
              {videoIds(draft.video).map((id, i) => id && <p key={i} className="text-[#00a8fc] break-all">https://www.youtube.com/watch?v={id}</p>)}
              {videoIds(draft.video).map((id, i) => id && (
                <div key={i} className="mt-1.5 rounded bg-[#2b2d31] border-l-4 border-[#ff0000] p-3 max-w-[432px]">
                  <div className="relative"><img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" className="w-full aspect-video object-cover rounded" /><span className="absolute inset-0 m-auto w-12 h-12 rounded-full bg-black/70 grid place-items-center text-white pl-1">▶</span></div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
