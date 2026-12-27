import 'server-only';
import { discord, DiscordError } from '@/lib/discord';
import { botIcons } from '@/lib/bot-emojis';
import { launchDraft, LOOKS, NO_PING, sendVideo, textOf } from '@/lib/launch';
import { LIMITS, toDiscord, V2, type MessageDraft } from '@/lib/message';

// /launch: a private preview with buttons. Everything needed to post it travels in the buttons and in the preview
// itself, so nothing has to be saved in between.

const ID = /^\d{17,20}$/;
export interface Launch { ids: number[]; look?: number; channel: string; details: string; ping: boolean; video: string }

const pack = (l: Launch) => [l.ids.join('-'), l.look ?? '', l.channel, l.details, l.ping ? 1 : 0, l.video].join(':');
export function unpack(parts: string[]): Launch | null {
  const [id, look, channel, details, ping, video] = parts;
  if (!/^\d{1,12}(-\d{1,12}){0,2}$/.test(id ?? '') || !ID.test(channel ?? '')) return null;
  return { ids: id.split('-').map(Number), look: /^[0-2]$/.test(look) ? Number(look) : undefined, channel, details: ID.test(details) ? details : '', ping: ping === '1', video: /^[\w-]{11}$/.test(video ?? '') ? video : '' };
}

/** Posts with several scripts use Discord's newer layout, and such a message can't hold ordinary text or embeds. */
export const isBox = (l: Launch) => l.ids.length > 1;
export const boxed = (content: string) => ({ flags: V2, components: [{ type: 10, content }] });

/** The text in a preview that is already on screen. */
export function shownText(message?: { embeds?: ShownEmbed[]; components?: { type: number; components?: { type: number; content?: string }[] }[] }): ShownEmbed | undefined {
  const frame = message?.components?.find(c => c.type === 17);
  return frame ? { description: frame.components?.find(c => c.type === 10)?.content } : textOf(message?.embeds);
}

export interface ShownEmbed { url?: string; title?: string; description?: string }

async function build(l: Launch, text?: ShownEmbed): Promise<{ draft: MessageDraft; look: number; unplaced: string[] } | null> {
  const made = await launchDraft(l.ids, { look: l.look, video: l.video && `https://youtu.be/${l.video}`, channel: l.details || undefined, ping: l.ping });
  if (!made) return null;
  if (!l.ping) made.draft.content = '';
  const embed = made.draft.box ? made.draft.embeds[0] : textOf(made.draft.embeds);
  if (embed && text?.title) embed.title = text.title.slice(0, LIMITS.title);
  if (embed && text?.description) embed.description = text.description.slice(0, LIMITS.description);
  return made;
}

const MISSING = { content: "❌ I can't find that in the store. Pick each one from the list that shows up while you type, and don't pick the same one twice.", embeds: [], components: [] };

/** The private preview. `mayPing` is what Discord says about the bot's own permission. */
export async function launchPreview(l: Launch, mayPing: boolean, text?: ShownEmbed) {
  const made = await build(l, text);
  if (!made) return MISSING;
  const at = pack({ ...l, look: made.look });
  const message = toDiscord(made.draft, await botIcons());
  const lines = [
    `**Only you can see this.** It goes to <#${l.channel}> ${l.ping ? 'and notifies everyone' : 'without notifying anyone'}.`,
    isBox(l) ? (made.draft.video ? 'People watch the videos with the button, and only they see them.' : 'No video was found, so there is no showcase button.')
      : made.draft.video ? `The video is sent right under it: ${made.draft.video.split(' ').map(v => `<${v}>`).join(' ')}` : 'No video was found for it. Use the video option to add one.',
    made.unplaced.length > 0 && `⚠️ No coordinates for ${made.unplaced.join(' and ')}. In the admin panel, open MLO map, open that MLO and pick it under "Product in your store".`,
    l.ping && !mayPing && `⚠️ ${NO_PING.replace('Nobody was notified', 'Nobody will be notified')}`,
  ];
  const controls = {
    type: 1,
    components: [
      { type: 2, style: 3, label: 'Post it', custom_id: `launch_post:${at}` },
      { type: 2, style: 2, label: 'Change the text', custom_id: `launch_text:${at}` },
      ...(isBox(l) ? [] : [{ type: 2, style: 2, label: 'Another look', custom_id: `launch_look:${at}` }]),
    ],
  };
  const above = lines.filter(Boolean).join('\n');
  const components = [...(message.components as object[]), controls];
  return isBox(l) ? { flags: V2, components: [{ type: 10, content: above }, ...components] } : { content: above, embeds: message.embeds as object[], components };
}

export const nextLook = (l: Launch): Launch => ({ ...l, look: ((l.look ?? 0) + 1) % LOOKS.length });

export const launchTextForm = (l: Launch, text: ShownEmbed) => ({
  type: 9,
  data: {
    custom_id: `launch_edit:${pack(l)}`, title: 'Change the text',
    components: [
      ...(isBox(l) ? [] : [{ type: 18, label: 'Title', component: { type: 4, custom_id: 'title', style: 1, required: true, max_length: LIMITS.title, value: text.title ?? '' } }]),
      { type: 18, label: 'Text', component: { type: 4, custom_id: 'text', style: 2, required: true, max_length: isBox(l) ? 3000 : 4000, value: (text.description ?? '').slice(0, isBox(l) ? 3000 : 4000) } },
    ],
  },
});

export async function postLaunch(l: Launch, text?: ShownEmbed) {
  const done = (content: string) => ({ content, embeds: [], components: [] });
  const made = await build(l, text);
  if (!made) return MISSING;
  try {
    const sent = await discord<{ id: string; mention_everyone?: boolean }>('POST', `/channels/${l.channel}/messages`, toDiscord(made.draft, await botIcons()));
    const video = made.draft.box || !made.draft.video || await sendVideo(l.channel, made.draft.video, made.draft.videoText);
    return done([
      `✅ Posted in <#${l.channel}>.`,
      l.ping && !sent.mention_everyone && `⚠️ ${NO_PING}`,
      !video && '⚠️ The video could not be sent under it.',
    ].filter(Boolean).join('\n'));
  } catch (err) {
    console.error('[Launch]', err);
    if (err instanceof DiscordError && err.status === 403) return done(`❌ Nothing was posted. The bot may not write in <#${l.channel}>. In that channel's settings, open Permissions, add the bot and allow View Channel, Send Messages and Embed Links.`);
    return done('❌ Discord did not confirm the post. Look in the channel before you try again, so it isn\'t posted twice.');
  }
}
