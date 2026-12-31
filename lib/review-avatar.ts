import 'server-only';
import { discord, DiscordError } from '@/lib/discord';
import type { Review } from '@/lib/reviews';

// The Discord picture of someone who left a review. The link saved with the review stops working as soon as they change
// their picture, so Discord is asked first and the saved link is only one of the fallbacks.

const GUILD = process.env.DISCORD_GUILD_ID || '1056710846938361976';
const CDN = 'https://cdn.discordapp.com';
interface User { id: string; username: string; avatar?: string | null }
interface Member { avatar?: string | null; user?: User }

const isId = (id?: string) => !!id && /^\d{17,20}$/.test(id);
const userPicture = (u?: User | null) => (u?.avatar ? `${CDN}/avatars/${u.id}/${u.avatar}.png?size=128` : null);
const serverPicture = (m: Member | null, id: string) => (m?.avatar ? `${CDN}/guilds/${GUILD}/users/${id}/avatars/${m.avatar}.png?size=128` : null);
const plainPicture = (id: string) => `${CDN}/embed/avatars/${Number((BigInt(id) >> 22n) % 6n)}.png`;
/** Only Discord's own addresses: this server opens the link itself */
const savedPicture = (url?: string) => {
  try { const u = new URL(url ?? ''); return u.protocol === 'https:' && /^(cdn\.discordapp\.com|media\.discordapp\.net)$/.test(u.hostname) && !u.pathname.startsWith('/embed/') ? u.href : null; } catch { return null; }
};

async function download(url: string | null) {
  if (!url) return null;
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(6000) }).catch(() => null);
  const type = res?.headers.get('content-type') ?? '';
  return res?.ok && /^image\/(png|jpeg|webp|gif)/.test(type) ? { bytes: await res.arrayBuffer(), type } : null;
}

/** `sure` is false when Discord couldn't be asked, so a worse answer isn't kept for long. Null when nobody was found. */
export async function reviewPicture(review: Review): Promise<{ bytes: ArrayBuffer; type: string; sure: boolean } | null> {
  let sure = true;
  // "Doesn't exist" is an answer too. Anything else means Discord is busy or down
  const ask = <T,>(path: string) => discord<T>('GET', path).catch(err => { if (!(err instanceof DiscordError && err.status === 404)) sure = false; return null; });
  const found = async (url: string | null) => { const p = await download(url); return p && { ...p, sure: true }; };

  let id = isId(review.discord_id) ? review.discord_id : null;
  if (!id) {
    // Older reviews have no Discord ID. Usernames are unique, so an exact match in the server is the same person.
    // Display names (with capitals, spaces and so on) are not unique and are never used
    const name = review.username.replace(/^@/, '');
    if (/^[a-z0-9._]{2,32}$/.test(name)) {
      const members = await ask<Member[]>(`/guilds/${GUILD}/members/search?query=${encodeURIComponent(name)}&limit=25`);
      id = (Array.isArray(members) ? members : []).find(m => m.user?.username === name)?.user?.id ?? null;
    }
    if (!id) return found(savedPicture(review.avatar_url));
  }

  // 1. their profile   2. their profile in your server   3. the link saved with the review   4. Discord's standard picture
  const fresh = await found(userPicture(await ask<User>(`/users/${id}`)));
  if (fresh) return fresh;
  const member = await ask<Member>(`/guilds/${GUILD}/members/${id}`);
  const other = await found(serverPicture(member, id)) ?? await found(userPicture(member?.user)) ?? await found(savedPicture(review.avatar_url));
  if (other) return { ...other, sure };
  const plain = await download(plainPicture(id));
  return plain && { ...plain, sure };
}
