import 'server-only';
import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

// The only person who can open the admin panel. BOTH accounts must match.
export const OWNER_DISCORD_ID = '498945637539381252';
export const OWNER_FIVEM = 'f4arr';

const SESSION_COOKIE = 'fd_admin';
const LOGIN_COOKIE = 'fd_admin_login';
const SESSION_HOURS = 12;
const LOGIN_MINUTES = 10;

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge,
});

function signingKey(): Buffer | null {
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.DISCORD_CLIENT_SECRET;
  if (!secret) return null;
  return createHmac('sha256', secret).update('flake-admin-session-v1').digest();
}

function sign(payload: Record<string, unknown>, minutes: number): string | null {
  const key = signingKey();
  if (!key) return null;
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + minutes * 60_000 })).toString('base64url');
  return `${body}.${createHmac('sha256', key).update(body).digest('base64url')}`;
}

function verify(token: string | undefined): Record<string, unknown> | null {
  const key = signingKey();
  if (!key || !token) return null;
  const [body, mac] = token.split('.');
  if (!body || !mac) return null;
  const expected = createHmac('sha256', key).update(body).digest();
  const given = Buffer.from(mac, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString());
    return typeof data.exp === 'number' && data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

/** True only when the FiveM account on this Tebex basket is the owner's. */
export async function basketIsOwner(basketIdent: string): Promise<boolean> {
  const token = process.env.NEXT_PUBLIC_TEBEX_PUBLIC_TOKEN;
  if (!token || !/^[a-zA-Z0-9-]{8,80}$/.test(basketIdent)) return false;
  const res = await fetch(`https://headless.tebex.io/api/accounts/${token}/baskets/${basketIdent}`, { cache: 'no-store' });
  if (!res.ok) return false;
  const basket = (await res.json())?.data;
  return !!basket?.username_id && String(basket.username ?? '').toLowerCase() === OWNER_FIVEM;
}

// Step 1 passed (FiveM): remember that in a signed cookie for the Discord round trip.
export async function startLogin(): Promise<string | null> {
  const state = randomBytes(24).toString('base64url');
  const token = sign({ kind: 'login', state }, LOGIN_MINUTES);
  if (!token) return null;
  (await cookies()).set(LOGIN_COOKIE, token, cookieOptions(LOGIN_MINUTES * 60));
  return state;
}

export async function finishLogin(state: string | null): Promise<boolean> {
  const jar = await cookies();
  const login = verify(jar.get(LOGIN_COOKIE)?.value);
  jar.delete(LOGIN_COOKIE);
  return !!state && login?.kind === 'login' && login.state === state;
}

export async function createSession(discordId: string): Promise<boolean> {
  if (discordId !== OWNER_DISCORD_ID) return false;
  const token = sign({ kind: 'session', did: discordId, fivem: OWNER_FIVEM }, SESSION_HOURS * 60);
  if (!token) return false;
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(SESSION_HOURS * 3600));
  return true;
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

export async function isOwner(): Promise<boolean> {
  const s = verify((await cookies()).get(SESSION_COOKIE)?.value);
  return s?.kind === 'session' && s.did === OWNER_DISCORD_ID && s.fivem === OWNER_FIVEM;
}

/**
 * Guard for every admin API route: `const denied = await requireOwner(req); if (denied) return denied;`
 * Everyone else gets a plain 404. Changes must also come from this site itself.
 */
export async function requireOwner(req: NextRequest): Promise<NextResponse | null> {
  const notFound = () => NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (!(await isOwner())) return notFound();
  if (req.method !== 'GET') {
    const origin = req.headers.get('origin');
    let host = '';
    try { host = origin ? new URL(origin).host : ''; } catch { /* invalid origin */ }
    if (host !== req.headers.get('host')) return notFound();
  }
  return null;
}
 
/** An address on this website. Anything else becomes the homepage, so a link to us can never send somebody to another site. */
export function ownUrl(to: unknown, origin: string): URL {
  try { const url = new URL(String(to ?? '/'), origin); if (url.origin === origin && !url.username) return url; } catch { /* not an address */ }
  return new URL('/', origin);
}
