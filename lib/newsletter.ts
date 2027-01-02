import 'server-only';
import { BlobNotFoundError, head, put } from '@vercel/blob';
import { unstable_cache } from 'next/cache';
import { fingerprint, hasDatabase, keyOf, lock, MOVED, pairs, run, SIGNUPS_KEY, unlock } from '@/lib/database';
import { createCoupon, listCoupons } from '@/lib/tebex-admin';

// Newsletter signups.
//
// In the database, once the owner moved everything there: one encrypted signup per address, and at most DAILY new ones a day,
// so a flood of fake signups can't use up the free plan. Before that they are in Blob:
//
// Files in this store can be opened by anyone who knows their address, so an email address is never saved readable:
// every signup is encrypted with a key only the server has. Signups are numbered per month (2026-12/1, /2 …). Finding the
// next free number uses head(), which is free, so a signup costs one save. The store only allows 2,000 saves in 30 days, and a
// flood of fake signups must never use those up. So the list can only grow this much: 15 on the first day of a month, and
// 5 more for every day after that.
const MAX = 165;
const roomToday = () => 10 + 5 * new Date().getUTCDate();
export class ListFull extends Error {}
const FIRST_MONTH = '2026-12';
export const NEWSLETTER_CODE = 'FLAKE10';
export const NEWSLETTER_PERCENT = 10;

export interface Signup { email: string; at: string }

const wait = () => AbortSignal.timeout(10_000);
const file = (month: string, n: number) => `newsletter/${month}/${n}.txt`;
const thisMonth = () => new Date().toISOString().slice(0, 7);

const find = (name: string) => head(name, { abortSignal: wait() }).catch(err => { if (err instanceof BlobNotFoundError) return null; throw err; });

/** How many signups a month has. They have no gaps, so a few looks are enough. */
async function countOf(month: string): Promise<number> {
  let low = 0, high = 1;
  while (high <= MAX && await find(file(month, high))) { low = high; high *= 2; }
  high = Math.min(high, MAX + 1);
  while (high - low > 1) { const mid = (low + high) >> 1; if (await find(file(month, mid))) low = mid; else high = mid; }
  return low;
}

const DAILY = 200;
let fullUntil = 0;
/** False when signups are still kept in Blob. */
async function saveToDatabase(email: string): Promise<boolean> {
  if (fullUntil > Date.now()) throw new ListFull('The newsletter has no room for more signups today');
  const day = keyOf(`signups:${new Date().toISOString().slice(0, 10)}`), id = fingerprint(email);
  const [moved, known, busy, today] = await run<[string | null, number, string | null, number]>(['HGET', SIGNUPS_KEY, MOVED], ['HEXISTS', SIGNUPS_KEY, id], ['GET', keyOf('busy')], ['INCR', day], ['EXPIRE', day, 172_800]);
  if (busy) throw new Error('Everything is being moved right now');
  if (!moved) return false;
  if (today > DAILY) { fullUntil = new Date().setUTCHours(24, 0, 0, 0); throw new ListFull('The newsletter has no room for more signups today'); }
  if (!known) await run(['HSETNX', SIGNUPS_KEY, id, lock({ email, at: new Date().toISOString() } satisfies Signup)]);
  return true;
}

export async function saveSignup(email: string): Promise<void> {
  if (hasDatabase() && await saveToDatabase(email)) return;
  const month = thisMonth(), text = lock({ email, at: new Date().toISOString() } satisfies Signup);
  let n = (await countOf(month)) + 1;
  for (let attempt = 0; attempt < 4; attempt++, n++) {
    if (n > roomToday()) throw new ListFull('The newsletter has no room for more signups today');
    try {
      await put(file(month, n), text, { access: 'public', addRandomSuffix: false, allowOverwrite: false, contentType: 'text/plain', abortSignal: wait() });
      return;
    } catch (err) { if (!/already exists/i.test(String(err))) throw err; } // someone else signed up at the same moment
  }
  throw new Error('Could not save the signup');
}

function months(): string[] {
  const list: string[] = [], last = thisMonth();
  for (let [y, m] = FIRST_MONTH.split('-').map(Number); ; m === 12 ? (y++, m = 1) : m++) {
    const month = `${y}-${String(m).padStart(2, '0')}`;
    if (month > last) return list;
    list.push(month);
  }
}

/** Everyone who signed up, newest first, each address once. Only for the owner. */
export async function listSignups(): Promise<{ signups: Signup[]; unreadable: number }> {
  if (hasDatabase()) {
    const all = pairs((await run<[string[]]>(['HGETALL', SIGNUPS_KEY]))[0]);
    if (all[MOVED]) {
      delete all[MOVED];
      const list = Object.values(all).map(text => unlock<Signup>(text)), signups = list.filter(s => s !== null);
      return { signups: signups.sort((a, b) => b.at.localeCompare(a.at)), unreadable: list.length - signups.length };
    }
  }
  return blobSignups();
}

/** The signups in Blob, also after everything was moved. */
export async function blobSignups(): Promise<{ signups: Signup[]; unreadable: number }> {
  let unreadable = 0;
  const found = new Map<string, Signup>();
  for (const month of months()) {
    const total = await countOf(month);
    for (let from = 1; from <= total; from += 20) {
      const part = await Promise.all(Array.from({ length: Math.min(20, total - from + 1) }, async (_, i) => {
        const blob = await find(file(month, from + i));
        const res = blob && await fetch(`${blob.url}?v=${blob.uploadedAt.getTime()}`, { cache: 'no-store', signal: wait() }).catch(() => null);
        return res?.ok ? unlock<Signup | { removed: true }>(await res.text()) : null;
      }));
      for (const s of part) {
        if (!s) unreadable++;
        else if ('email' in s && !found.has(s.email)) found.set(s.email, s);
      }
    }
  }
  return { signups: [...found.values()].sort((a, b) => b.at.localeCompare(a.at)), unreadable };
}

/** Takes an address off the list. The number stays in use, with nothing in it. */
export async function removeSignup(email: string): Promise<void> {
  if (hasDatabase()) {
    const [moved] = await run<[string | null, number]>(['HGET', SIGNUPS_KEY, MOVED], ['HDEL', SIGNUPS_KEY, fingerprint(email)]);
    // The old copy in Blob goes too. When that fails it's only an encrypted leftover that nothing reads
    if (moved) return removeFromBlob(email).catch(err => console.error('[Newsletter] Old copy:', String(err)));
  }
  return removeFromBlob(email);
}
async function removeFromBlob(email: string): Promise<void> {
  for (const month of months()) {
    const total = await countOf(month);
    for (let n = 1; n <= total; n++) {
      const blob = await find(file(month, n));
      const res = blob && await fetch(`${blob.url}?v=${blob.uploadedAt.getTime()}`, { cache: 'no-store', signal: wait() });
      const s = res?.ok ? unlock<Signup>(await res.text()) : null;
      if (s?.email === email) await put(file(month, n), lock({ removed: true }), { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'text/plain', abortSignal: wait() });
    }
  }
}

// ── The code ──────────────────────────────────────────────────────────────────

/** One code for everyone, which Tebex lets every customer use once. Signing up again with another address gives nothing extra. */
async function makeCode(): Promise<string> {
  const mine = async () => (await listCoupons()).find(c => c.code?.toUpperCase() === NEWSLETTER_CODE);
  let coupon = await mine();
  if (!coupon) {
    coupon = await createCoupon({ code: NEWSLETTER_CODE, type: 'percentage', value: NEWSLETTER_PERCENT, perCustomer: 1, note: 'Newsletter (automatic)' })
      .catch(async err => { const other = await mine(); if (other) return other; throw err; }); // made by a signup at the same moment
  }
  if (coupon.discount?.type !== 'percentage' || Number(coupon.discount.percentage) !== NEWSLETTER_PERCENT) throw new Error(`${NEWSLETTER_CODE} exists in Tebex with another discount`);
  return NEWSLETTER_CODE;
}
export const newsletterCode = unstable_cache(makeCode, ['newsletter-code'], { revalidate: 3600 });

// ── Email, only when a Resend key is set in Vercel ────────────────────────────

export const canEmail = () => !!process.env.RESEND_API_KEY;
const resend = (path: string, body: unknown) => fetch(`https://api.resend.com${path}`, {
  method: 'POST', headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store', signal: wait(),
});

/** Sends the code. False when it didn't go out, so the website can show the code instead. */
export async function emailCode(email: string, code: string): Promise<boolean> {
  if (!canEmail()) return false;
  try {
    await resend('/contacts', { email, unsubscribed: false }).catch(() => {}); // so newsletters can be sent from Resend
    const res = await resend('/emails', {
      from: process.env.NEWSLETTER_FROM || 'Flake Development <news@flakedev.com>', to: [email], reply_to: 'support@flakedev.com',
      subject: `Your ${NEWSLETTER_PERCENT}% off code for Flake Development`,
      text: `Thanks for signing up.\n\nYour code: ${code}\n\nIt takes ${NEWSLETTER_PERCENT}% off a one-time purchase and works once per customer. Enter it in your cart:\nhttps://flakedev.com/scripts\n\nDidn't sign up? Reply to this email and we'll take you off the list.`,
      html: `<div style="background:#0a0d15;padding:32px 16px;font-family:Arial,Helvetica,sans-serif"><div style="max-width:480px;margin:auto;background:#131925;border-radius:16px;padding:32px;color:#fff"><img src="https://flakedev.com/flake-f.png" width="54" alt="Flake Development"><h1 style="font-size:26px;margin:22px 0 10px">Your ${NEWSLETTER_PERCENT}% off code</h1><p style="color:#c5cede;font-size:16px;line-height:1.5;margin:0 0 20px">Thanks for signing up. Enter this code in your cart.</p><p style="background:#fff;color:#0a0d15;border-radius:10px;padding:16px;font-size:24px;font-weight:bold;text-align:center;letter-spacing:2px;margin:0 0 20px">${code}</p><a href="https://flakedev.com/scripts" style="display:block;background:#1f5cff;color:#fff;text-decoration:none;font-weight:bold;text-align:center;border-radius:10px;padding:15px">Browse scripts</a><p style="color:#9aa5ba;font-size:14px;line-height:1.5;margin:22px 0 0">Works once per customer, on one-time purchases. Didn't sign up? Reply to this email and we'll take you off the list.</p></div></div>`,
    });
    if (!res.ok) console.error('[Newsletter] Resend answered', res.status);
    return res.ok;
  } catch { return false; }
}
