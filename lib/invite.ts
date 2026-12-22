import 'server-only';
import { cachedJson, writeJson } from '@/lib/store';

// Every "Join Discord" button on the site goes to /discord, which sends people to this invite.
const PATHNAME = 'config/site.json';
const DEFAULT_CODE = 'flakedev';

export const inviteCode = async () => (await cachedJson<{ invite?: string }>(PATHNAME).catch(() => null))?.invite || DEFAULT_CODE;
export const saveInvite = (invite: string) => writeJson(PATHNAME, { invite });

export interface InviteInfo { code: string; valid: boolean; server?: string; members?: number; expires?: string | null }

export async function lookUpInvite(code: string): Promise<InviteInfo> {
  const res = await fetch(`https://discord.com/api/v10/invites/${encodeURIComponent(code)}?with_counts=true&with_expiration=true`, {
    cache: 'no-store', signal: AbortSignal.timeout(8000),
  });
  if (res.status === 404) return { code, valid: false };
  if (!res.ok) throw new Error('Discord could not check the invite right now. Try again in a minute.');
  const d = await res.json();
  return { code, valid: true, server: d.guild?.name, members: d.approximate_member_count, expires: d.expires_at ?? null };
}
