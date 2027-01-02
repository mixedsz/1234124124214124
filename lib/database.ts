import 'server-only';
import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'crypto';

// The Upstash Redis database that Vercel connects (Storage > Upstash for Redis). It is used once the owner presses
// "Move to the database" in the admin panel. Until then, and when none is connected, everything stays in Vercel Blob.
//
//   live:files       every settings file: its name > its text, and MOVED > the time it was moved
//   live:newsletter  every signup, encrypted, and MOVED as well
//
// Previews share the same database, but have their own copy (preview:files), so testing never changes the live website.

const SPACE = process.env.VERCEL_ENV === 'production' ? 'live' : process.env.VERCEL_ENV || 'local';
export const isPreview = SPACE === 'preview';
export const keyOf = (name: string) => `${SPACE}:${name}`;
export const FILES_KEY = keyOf('files');
export const SIGNUPS_KEY = keyOf('newsletter');
export const MOVED = '~moved';

/** Vercel names these KV_REST_API_… and puts a prefix in front when the owner typed one. */
function setting(...names: string[]): string | undefined {
  for (const name of names) {
    const key = process.env[name] ? name : Object.keys(process.env).find(k => k.endsWith(`_${name}`) && process.env[k]);
    if (key) return process.env[key];
  }
}
const address = () => setting('KV_REST_API_URL', 'UPSTASH_REDIS_REST_URL');
const password = () => setting('KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_TOKEN');
export const hasDatabase = () => !!(address() && password());

export type Command = (string | number)[];
/** Runs commands in order, all or nothing. Throws when the database can't be reached or refuses one. */
export async function run<T extends unknown[]>(...commands: Command[]): Promise<T> {
  const res = await fetch(`${address()!.replace(/\/+$/, '')}/${commands.length > 1 ? 'multi-exec' : 'pipeline'}`, {
    method: 'POST', headers: { Authorization: `Bearer ${password()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(commands), cache: 'no-store', signal: AbortSignal.timeout(8_000),
  });
  const answer = await res.json().catch(() => null) as { result?: unknown; error?: string }[] | { error?: string } | null;
  const error = Array.isArray(answer) ? answer.find(a => a.error)?.error : answer?.error ?? `HTTP ${res.status}`;
  if (!res.ok || error) throw new Error(`Database: ${String(error).slice(0, 200)}`);
  return (answer as { result: unknown }[]).map(a => a.result) as T;
}

/** A whole HGETALL answer, which is a list of name, value, name, value. */
export function pairs(list: string[]): Record<string, string> {
  const all: Record<string, string> = {};
  for (let i = 0; i < list.length; i += 2) all[list[i]] = list[i + 1];
  return all;
}

// ── Encryption, for email addresses and for backups, which are kept where anyone with the address could open them ──

function key(): Buffer {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.DISCORD_CLIENT_SECRET;
  if (!secret) throw new Error('No secret to encrypt with');
  return createHmac('sha256', secret).update('flake-newsletter-v1').digest();
}
export const fingerprint = (text: string) => createHmac('sha256', key()).update(text).digest('hex').slice(0, 40);
export function lock(data: unknown): string {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([c.update(JSON.stringify(data), 'utf8'), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64');
}
export function unlock<T>(text: string): T | null {
  try {
    const b = Buffer.from(text, 'base64'), d = createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28));
    return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')) as T;
  } catch { return null; }
}
