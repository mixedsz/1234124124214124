import 'server-only';

// Venym, the Discord bot, runs on its own server. This is the private line to it for the admin panel.
export const venymUrl = (process.env.NEXT_PUBLIC_VENYM_URL ?? '').trim().replace(/\/+$/, '');
const key = () => (process.env.VENYM_KEY ?? '').trim();

export interface VenymLicense {
  key: string; trial?: boolean; here?: boolean; guildId?: string | null; days: number; note: string; order?: string; ref?: string; server: string; at: number; endsAt: number | null;
  state: 'unused' | 'active' | 'expired' | 'ended';
}
export interface VenymState {
  bot: { state: 'online' | 'starting' | 'restarting' | 'stopping' | 'stopped' | 'blocked'; message: string | null };
  licenses: VenymLicense[] | null;
  /** The bot can make keys for Tebex orders by itself. Missing in older versions. */
  orders?: boolean;
  /** Every server the bot is in. Missing when the bot on the VPS is an older version. */
  servers?: { id: string; name: string; members: number }[] | null;
}

export const venymReady = () => /^https?:\/\/\S+$/.test(venymUrl) && key().length >= 32;

export async function venym<T>(action: 'state' | 'create' | 'order' | 'refund' | 'end' | 'reset' | 'move' | 'start' | 'restart', args: Record<string, unknown> = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${venymUrl}/site`, {
      method: 'POST', cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(20_000),
      headers: { Authorization: `Bearer ${key()}`, 'Content-Type': 'application/json', 'x-panel': '1' },
      body: JSON.stringify({ action, args }),
    });
  } catch {
    throw new Error('The bot’s server is not answering. Check that your VPS is on.');
  }
  const data = await res.json().catch(() => null);
  if (res.status === 404 || res.status === 429) throw new Error('The bot did not accept the key. VENYM_KEY in Vercel must be the same as website.key in config.json on your VPS.');
  if (!res.ok) throw new Error(data?.error ?? `The bot’s server answered with an error (HTTP ${res.status}).`);
  return data as T;
}
