'use client';

import { useEffect, useState } from 'react';
import { Hash, Megaphone } from 'lucide-react';
import { BotEmbed, cleanEmbed, DEFAULT_EMBED } from '@/lib/bot-embed';
import { newEmbed, newMessage } from '@/lib/message';
import { MessagePreview } from './discord-message';
import { NewVideoPosts } from './embeds-tab';
import { NewChannel } from './new-channel';
import { CategoryLocks } from './category-locks';
import { Giveaways } from './giveaways';
import { ScriptsChannel } from './scripts-channel';
import { OptionGroup, Select } from './select';
import { api, Button, Card, Field, inputClass, Loading, Notice, useLoad } from './ui';

export interface ChannelGroup { name: string; channels: { id: string; name: string; news: boolean }[] }
export interface BotData {
  name: string; connected: boolean; invite: string; groups: ChannelGroup[];
  guild: { id: string; name: string } | null; guilds: { id: string; name: string }[];
  config: { channelId: string; resultsChannelId: string; lock: boolean; embed?: BotEmbed } | null;
}
type Message = { kind: 'ok' | 'error' | 'info'; text: string } | null;

/** Channels under their Discord categories, in Discord's order */
export const channelOptions = (groups: ChannelGroup[]): OptionGroup[] =>
  groups.map(g => ({ label: g.name, options: g.channels.map(c => ({ value: c.id, label: c.name, icon: c.news ? <Megaphone className="w-4 h-4" /> : <Hash className="w-4 h-4" /> })) }));

export type DiscordSection = 'discord' | 'giveaways' | 'videos' | 'scripts-channel' | 'channels';
/** Every Discord tool has its own page. They share this component, so switching between them keeps what was typed. */
export function DiscordBot({ section }: { section: DiscordSection }) {
  const [server, setServer] = useState('');
  const { data, error, reload } = useLoad<BotData>(`/api/admin/bot${server ? `?guild=${server}` : ''}`);
  const [made, setMade] = useState(0);
  const [channel, setChannel] = useState('');
  const [results, setResults] = useState('same');
  const [lock, setLock] = useState(true);
  const [embed, setEmbed] = useState<BotEmbed>(DEFAULT_EMBED);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState<Message>(null);
  const [embedMessage, setEmbedMessage] = useState<Message>(null);
  useEffect(() => {
    const c = data?.config;
    if (!c) return;
    setChannel(c.channelId);
    setResults(c.resultsChannelId === c.channelId ? 'same' : c.resultsChannelId || 'off');
    setLock(c.lock);
    setEmbed(cleanEmbed(c.embed));
  }, [data]);
  if (error) return <Notice kind="error">{error}</Notice>;
  if (!data) return <Loading />;

  const act = async (name: string, body: Record<string, unknown>, show: (m: Message) => void, done: (r: { warning?: string; deleted?: number }) => Message) => {
    setBusy(name); show(null);
    try { const r = await api<{ warning?: string; deleted?: number }>('/api/admin/bot', body); await reload(); show(done(r)); } catch (e) { show({ kind: 'error', text: (e as Error).message }); }
    setBusy('');
  };
  const live = data.connected && !!data.config;

  if (!data.guild) {
    return (
      <Card title={`${data.name} isn't in any Discord server`} className="max-w-2xl">
        <p className="text-sm text-neutral-400 leading-relaxed mb-5">Add it to your server, then come back here and press Check again. The button already asks for the permissions it needs.</p>
        <div className="flex gap-3 flex-wrap">
          <a href={data.invite} target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#5865F2] hover:bg-[#4752C4] text-white transition">Add the bot to a server</a>
          <Button onClick={reload}>Check again</Button>
        </div>
      </Card>
    );
  }

  const set = (patch: Partial<BotEmbed>) => setEmbed(e => ({ ...e, ...patch }));
  const channels = channelOptions(data.groups);

  if (section === 'giveaways') return <Giveaways channels={channels} />;
  if (section === 'videos') return <NewVideoPosts groups={channels} />;
  if (section === 'scripts-channel') return <ScriptsChannel channels={channels} reviewsChannel={data.config?.channelId ?? ''} />;
  if (section === 'channels') return (
    <div className="grid 2xl:grid-cols-2 gap-6 items-start">
      <NewChannel key={`new-${data.guild.id}`} guild={data.guild.id} onMade={() => setMade(n => n + 1)} />
      <CategoryLocks key={`${data.guild.id}-${made}`} guild={data.guild.id} />
    </div>
  );

  return (
    <div className="space-y-6">
      <Notice kind={live ? 'ok' : 'info'}>{live ? `${data.name} is working in ${data.guild.name}.` : `${data.name} is in ${data.guild.name}. Pick a channel below to turn it on.`}</Notice>

      <Card title="Reviews channel" className="max-w-3xl">
        <div className="space-y-5">
          {data.guilds.length > 1 && (
            <Field label="Server"><Select label="Server" value={data.guild.id} onChange={v => { setServer(v); setChannel(''); setResults('same'); }} groups={[{ options: data.guilds.map(g => ({ value: g.id, label: g.name })) }]} /></Field>
          )}
          <div className="grid sm:grid-cols-2 gap-5">
            <Field label="Leave a Review message goes in"><Select label="Reviews channel" value={channel} onChange={setChannel} placeholder="Choose a channel" groups={channels} /></Field>
            <Field label="Submitted reviews are posted in">
              <Select label="Submitted reviews" value={results} onChange={setResults} groups={[
                { options: [{ value: 'same', label: 'The same channel' }, { value: 'off', label: "Don't post them", hint: 'Reviews only show on the website' }] },
                ...channels,
              ]} />
            </Field>
          </div>
          <label className="flex gap-3 text-sm cursor-pointer">
            <input type="checkbox" className="mt-0.5 w-4 h-4 accent-blue-600" checked={lock} onChange={e => setLock(e.target.checked)} />
            <span><span className="text-white font-medium">Lock this channel</span>
              <span className="block text-neutral-500 mt-1 leading-relaxed">Nobody except server admins can type here, so there is nothing to delete. Members still see the channel and use the button. Turning this off gives every role its old permissions back.</span></span>
          </label>
          {message && <Notice kind={message.kind}>{message.text}</Notice>}
          <div className="flex gap-3 flex-wrap">
            <Button kind="primary" busy={busy === 'setup'} disabled={!channel || !!busy} onClick={() => act('setup', { action: 'setup', channelId: channel, resultsChannelId: results === 'same' ? channel : results === 'off' ? '' : results, lock, embed }, setMessage, r => (r.warning ? { kind: 'info', text: r.warning } : { kind: 'ok', text: 'Done. The message is posted and the bot commands are up to date.' }))}>
              {data.config ? 'Save and repost message' : 'Turn on and post message'}
            </Button>
            {data.config && <Button busy={busy === 'sweep'} disabled={!!busy} onClick={() => act('sweep', { action: 'sweep' }, setMessage, r => ({ kind: 'ok', text: r.deleted ? `Removed ${r.deleted} message${r.deleted === 1 ? '' : 's'}.` : 'The channel is already clean.' }))}>Clean the channel now</Button>}
          </div>
        </div>
      </Card>

      <Card title="Leave a Review message">
        <div className="grid xl:grid-cols-2 gap-8 items-start">
          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="flex-1"><Field label="Title"><input className={inputClass} maxLength={256} value={embed.title} onChange={e => set({ title: e.target.value })} /></Field></div>
              <Field label="Color"><input type="color" aria-label="Color" className="h-[42px] w-16 rounded-lg bg-neutral-800/60 border border-neutral-700 p-1 cursor-pointer" value={embed.color} onChange={e => set({ color: e.target.value })} /></Field>
            </div>
            <Field label="Text" hint="**bold**, *italic*, [link](https://...). Channel mention: <#channel ID>"><textarea className={`${inputClass} h-56 leading-relaxed`} maxLength={4000} value={embed.description} onChange={e => set({ description: e.target.value })} /></Field>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Button text"><input className={inputClass} maxLength={80} value={embed.button} onChange={e => set({ button: e.target.value })} /></Field>
              <Field label="Small text at the bottom"><input className={inputClass} maxLength={300} value={embed.footer} onChange={e => set({ footer: e.target.value })} placeholder="None" /></Field>
            </div>
            <Field label="Big picture"><input className={inputClass} value={embed.image} onChange={e => set({ image: e.target.value.trim() })} placeholder="https://... link to a picture" /></Field>
            <label className="flex items-center gap-3 text-sm cursor-pointer"><input type="checkbox" className="w-4 h-4 accent-blue-600" checked={embed.logo} onChange={e => set({ logo: e.target.checked })} /> Show the F logo in the corner</label>
            {embedMessage && <Notice kind={embedMessage.kind}>{embedMessage.text}</Notice>}
            <div className="flex gap-3 flex-wrap">
              {data.config
                ? <Button kind="primary" busy={busy === 'embed'} disabled={!!busy} onClick={() => act('embed', { action: 'embed', embed }, setEmbedMessage, () => ({ kind: 'ok', text: 'Updated in Discord.' }))}>Update message in Discord</Button>
                : <p className="text-sm text-neutral-500">This is used when you turn the bot on above.</p>}
              <Button disabled={!!busy} onClick={() => setEmbed(DEFAULT_EMBED)}>Use the original text</Button>
            </div>
          </div>
          <EmbedPreview embed={embed} name={data.name} />
        </div>
      </Card>

      <p className="text-sm text-neutral-500 leading-relaxed">Discord shows the bot as offline because it runs on your website and only wakes up when it&apos;s used. That&apos;s normal. Wrong server? <a href={data.invite} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">Add the bot to another one</a>, then refresh this page.</p>
    </div>
  );
}

function EmbedPreview({ embed, name }: { embed: BotEmbed; name: string }) {
  const draft = {
    ...newMessage(),
    embeds: [{ ...newEmbed(), color: embed.color, title: embed.title, description: embed.description, footer: embed.footer, image: embed.image, thumbnail: embed.logo ? '/flake-icon-192.png' : '' }],
  };
  return (
    <div className="xl:sticky xl:top-20">
      <p className="text-sm font-medium text-neutral-300 mb-1.5">Preview</p>
      <MessagePreview draft={draft} name={name}>
        <span className="inline-block mt-2 bg-[#5865f2] text-white text-sm font-medium px-4 py-2 rounded">⭐ {embed.button || DEFAULT_EMBED.button}</span>
      </MessagePreview>
    </div>
  );
}
