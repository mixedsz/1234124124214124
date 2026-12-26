import 'server-only';
import { discord, DiscordError } from '@/lib/discord';
import { launchDraft, LOOKS, NO_PING, sendVideo } from '@/lib/launch';
import { LIMITS, toDiscord, type MessageDraft } from '@/lib/message';

// /launch: a private preview with buttons. Everything needed to post it travels in the buttons and in the preview
// itself, so nothing has to be saved in between.

const ID = /^\d{17,20}$/;
export interface Launch { id: number; look?: number; channel: string; details: string; ping: boolean; video: string }

const pack = (l: Launch) => [l.id, l.look ?? '', l.channel, l.details, l.ping ? 1 : 0, l.video].join(':');
export function unpack(parts: string[]): Launch | null {
  const [id, look, channel, details, ping, video] = parts;
  if (!/^\d{1,12}$/.test(id ?? '') || !ID.test(channel ?? '')) return null;
  return { id: Number(id), look: /^[0-2]$/.test(look) ? Number(look) : undefined, channel, details: ID.test(details) ? details : '', ping: ping === '1', video: /^[\w-]{11}$/.test(video ?? '') ? video : '' };
}

export interface ShownEmbed { title?: string; description?: string }

async function build(l: Launch, text?: ShownEmbed): Promise<{ draft: MessageDraft; look: number } | null> {
  const made = await launchDraft(l.id, { look: l.look, video: l.video && `https://youtu.be/${l.video}`, channel: l.details || undefined, ping: l.ping });
  if (!made) return null;
  if (!l.ping) made.draft.content = '';
  if (text?.title) made.draft.embeds[0].title = text.title.slice(0, LIMITS.title);
  if (text?.description) made.draft.embeds[0].description = text.description.slice(0, LIMITS.description);
  return made;
}

const MISSING = { content: "❌ I can't find that script in the store. Pick one from the list that shows up while you type.", embeds: [], components: [] };

/** The private preview. `mayPing` is what Discord says about the bot's own permission. */
export async function launchPreview(l: Launch, mayPing: boolean, text?: ShownEmbed) {
  const made = await build(l, text);
  if (!made) return MISSING;
  const at = pack({ ...l, look: made.look });
  const { embeds, components } = toDiscord(made.draft, []);
  const lines = [
    `**Only you can see this.** It goes to <#${l.channel}> ${l.ping ? 'and notifies everyone' : 'without notifying anyone'}.`,
    LOOKS[made.look] === 'Video' && 'The video is sent right under it, so people can play it in Discord.',
    l.ping && !mayPing && `⚠️ ${NO_PING.replace('Nobody was notified', 'Nobody will be notified')}`,
  ];
  return {
    content: lines.filter(Boolean).join('\n'), embeds,
    components: [...components, {
      type: 1,
      components: [
        { type: 2, style: 3, label: 'Post it', custom_id: `launch_post:${at}` },
        { type: 2, style: 2, label: 'Change the text', custom_id: `launch_text:${at}` },
        { type: 2, style: 2, label: 'Another look', custom_id: `launch_look:${at}` },
      ],
    }],
  };
}

/** The next look. "Video" is skipped when there is no video, because it would come back as the first one. */
export async function nextLook(l: Launch): Promise<Launch> {
  const now = l.look ?? 0;
  const next = (now + 1) % LOOKS.length;
  const made = await launchDraft(l.id, { look: next, video: l.video && `https://youtu.be/${l.video}` });
  return { ...l, look: made && made.look === now ? (now + 2) % LOOKS.length : next };
}

export const launchTextForm = (l: Launch, text: ShownEmbed) => ({
  type: 9,
  data: {
    custom_id: `launch_edit:${pack(l)}`, title: 'Change the text',
    components: [
      { type: 18, label: 'Title', component: { type: 4, custom_id: 'title', style: 1, required: true, max_length: LIMITS.title, value: text.title ?? '' } },
      { type: 18, label: 'Text', component: { type: 4, custom_id: 'text', style: 2, required: true, max_length: 4000, value: (text.description ?? '').slice(0, 4000) } },
    ],
  },
});

export async function postLaunch(l: Launch, text?: ShownEmbed) {
  const done = (content: string) => ({ content, embeds: [], components: [] });
  const made = await build(l, text);
  if (!made) return MISSING;
  try {
    const sent = await discord<{ id: string; mention_everyone?: boolean }>('POST', `/channels/${l.channel}/messages`, toDiscord(made.draft, []));
    const video = !made.draft.video || await sendVideo(l.channel, made.draft.video);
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
