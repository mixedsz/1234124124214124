import 'server-only';
import { discord } from '@/lib/discord';
import { cleanMessage, newEmbed, newMessage, youtubeId, type MessageDraft } from '@/lib/message';
import { SITE_URL } from '@/lib/seo';
import { money, safe, shopConfig, shopItems, summary, videoOf, type ShopItem } from '@/lib/shop';
import type { GroupKey } from '@/lib/shop-list';

// The post for a new or updated script, written from what is in the store.

export const LOOKS = ['Full', 'Video', 'Short'] as const;
export const NO_PING = 'Nobody was notified, because the bot may not mention @everyone. In Discord, open Server Settings, Roles, the bot\'s role, and turn on "Mention @everyone, @here, and All Roles".';

// Each kind of script has its own color, so two launches in a row don't look the same
const COLORS: Record<GroupKey, string> = { drugs: '#22c55e', crime: '#ef4444', weapons: '#f59e0b', police: '#3b82f6', city: '#a855f7', tools: '#22d3ee', bundles: '#3b82f6' };

export interface LaunchOptions { look?: number; video?: string; channel?: string; ping?: boolean; update?: boolean }

/** A picture from the trailer. YouTube only has the big one for HD videos. */
async function still(id: string): Promise<string> {
  const big = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  const ok = await fetch(big, { method: 'HEAD', signal: AbortSignal.timeout(1200) }).then(r => r.ok, () => false);
  return ok ? big : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export async function launchItems(fresh = false): Promise<ShopItem[]> {
  const { items } = await shopItems((await shopConfig()).edits, fresh);
  // The newest product first: that is nearly always the one being announced
  return [...items].sort((a, b) => b.id - a.id);
}

/** Null when the script isn't in the store. */
export async function launchDraft(id: number, o: LaunchOptions = {}): Promise<{ draft: MessageDraft; look: number; name: string } | null> {
  let items = await launchItems();
  if (!items.some(i => i.id === id)) items = await launchItems(true);
  const item = items.find(i => i.id === id);
  if (!item) return null;

  const videoId = youtubeId(o.video ?? '') ?? youtubeId(videoOf(item.pkg) ?? '');
  const video = videoId ? `https://www.youtube.com/watch?v=${videoId}` : '';
  // Moves on by itself with every script that is added
  let look = o.look ?? items.length % LOOKS.length;
  if (LOOKS[look] === 'Video' && !video) look = 0;
  const kind = LOOKS[look] ?? 'Full';

  const { tickets } = await shopConfig();
  const { intro, features } = summary(item.pkg.description, true);
  const price = money(item.amount, item.currency);
  const shownPrice = `${item.amount < item.before ? `~~${money(item.before, item.currency)}~~ ` : ''}**${price}**`;
  const page = `${SITE_URL}/product/${item.id}`;
  const list = features.map(f => `- ${f}`).join('\n');
  const image = videoId ? await still(videoId) : item.pkg.image ?? '';
  const name = item.name;

  const more = [
    o.channel && `Pictures and details in <#${o.channel}>`,
    item.amount > 0 && tickets && `Cash App, Apple Pay or crypto? Open a ticket in <#${tickets}>`,
  ].filter(Boolean).join('\n');
  const join = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join('\n\n');

  const embed = { ...newEmbed(), color: COLORS[item.group], url: page };
  if (o.update) {
    embed.title = `${name} just got an update`;
    embed.description = join('- {{What is new}}\n- {{What was fixed}}', 'Already own it? The update is free. Download it again from your [Cfx.re portal](https://portal.cfx.re/) and restart the script.');
    embed.image = image;
  } else if (kind === 'Video') {
    embed.title = `See ${name} in action`;
    embed.description = join(intro, shownPrice, more);
  } else if (kind === 'Short') {
    embed.title = `Just dropped: ${name}`;
    embed.description = join(intro.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? intro, `${shownPrice}${more ? `\n${more}` : ''}`);
    embed.image = image;
  } else {
    embed.title = `${name} is out now`;
    embed.description = join(intro, list, shownPrice, more);
    embed.image = image;
  }

  return {
    look, name: item.fullName,
    draft: cleanMessage({
      ...newMessage(),
      content: o.update ? '' : '||@everyone||',
      ping: !o.update && o.ping !== false,
      embeds: [embed],
      buttons: [
        { label: o.update ? 'See the script' : item.amount <= 0 ? 'Get it free' : `Buy for ${price}`, url: page },
        ...(video && (o.update || kind !== 'Video') ? [{ label: 'Watch the video', url: video }] : []),
        ...(o.update ? [] : [{ label: 'All scripts', url: `${SITE_URL}/scripts` }]),
      ],
      video: !o.update && kind === 'Video' ? video : '',
    }),
  };
}

/** Sent as its own message, because Discord only plays a video from a plain link. */
export async function sendVideo(channelId: string, link: string): Promise<boolean> {
  const id = youtubeId(link);
  return !!id && discord('POST', `/channels/${channelId}/messages`, { content: `https://www.youtube.com/watch?v=${id}`, allowed_mentions: { parse: [] } })
    .then(() => true, err => { console.error('[Launch] Video:', err); return false; });
}

/** What Discord shows while the script's name is being typed. */
export async function scriptChoices(typed: string) {
  const words = typed.toLowerCase().split(/\s+/).filter(Boolean);
  return (await launchItems())
    .filter(i => words.every(w => `${i.fullName} ${i.name}`.toLowerCase().includes(w))).slice(0, 25)
    .map(i => ({ name: safe(i.fullName).replace(/\\/g, '').slice(0, 80) + ` (${money(i.amount, i.currency)})`, value: String(i.id) }));
}
