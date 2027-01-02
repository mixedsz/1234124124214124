import { NextRequest, NextResponse } from 'next/server';
import { emailCode, ListFull, newsletterCode, saveSignup } from '@/lib/newsletter';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const tries = new Map<string, { n: number; until: number }>();
function tooMany(ip: string) {
  const now = Date.now();
  if (tries.size > 5000) tries.clear();
  const t = tries.get(ip);
  if (!t || t.until < now) { tries.set(ip, { n: 1, until: now + 3_600_000 }); return false; }
  return ++t.n > 5;
}

export async function POST(req: NextRequest) {
  const answer = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
  let host = '';
  try { host = new URL(req.headers.get('origin') ?? '').host; } catch { /* no origin */ }
  if (host !== req.headers.get('host')) return answer({ error: 'Not allowed' }, 403);
  const b = await req.json().catch(() => ({}));
  const email = String(b?.email ?? '').trim().toLowerCase();
  if (b?.website) return answer({ ok: true, emailed: true }); // a field people can't see, so only bots fill it in
  if (email.length > 254 || !/^[^\s@<>"',;:\\()[\]]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(email)) return answer({ error: 'That email address doesn’t look right. Check it and try again.' }, 400);
  if (tooMany(req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown')) return answer({ error: 'You signed up a few times already. Try again in an hour.' }, 429);
  try { await saveSignup(email); } catch (err) {
    console.error('[Newsletter] Save:', (err as Error).message);
    return answer({ error: err instanceof ListFull ? 'Sign-ups are full for today. Please try again tomorrow.' : 'We couldn’t save your email. Try again in a minute.' }, 503);
  }
  const code = await newsletterCode().catch(err => { console.error('[Newsletter] Code:', (err as Error).message); return null; });
  if (!code) return answer({ ok: true });
  return answer(await emailCode(email, code) ? { ok: true, emailed: true } : { ok: true, code });
}
