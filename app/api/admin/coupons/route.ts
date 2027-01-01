import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { activeCodes, launchCodeChoice, saveLaunchCode } from '@/lib/codes';
import { shopConfig, shopItems } from '@/lib/shop';
import { createCoupon, deleteCoupon } from '@/lib/tebex-admin';

export const dynamic = 'force-dynamic';

// The codes that work right now, ready for the embed sender
export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const currency = await shopItems((await shopConfig()).edits).then(r => r.items[0]?.currency).catch(() => undefined) ?? 'USD';
    const [codes, choice] = await Promise.all([activeCodes(currency), launchCodeChoice()]);
    return NextResponse.json({ codes, choice });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}

// Which code goes under launch posts. Body: { code: '' | 'off' | a code }
export async function PUT(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const code = (await req.json().catch(() => ({}))).code;
  if (typeof code !== 'string' || code.length > 60) return NextResponse.json({ error: 'Choose a code.' }, { status: 400 });
  await saveLaunchCode(code);
  return NextResponse.json({ ok: true });
}

export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const b = await req.json().catch(() => ({}));
  const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
  const code = String(b.code ?? '').trim().toUpperCase();
  const type = b.type === 'amount' ? 'amount' : 'percentage';
  const value = Number(b.value);
  const whole = (v: unknown) => (v === '' || v == null ? undefined : Number(v));
  const uses = whole(b.uses), perCustomer = whole(b.perCustomer);
  if (!/^[A-Z0-9_-]{3,40}$/.test(code)) return bad('Use 3 to 40 letters, numbers, - or _ for the code.');
  if (!(value > 0) || (type === 'percentage' && value > 100)) return bad(type === 'percentage' ? 'The discount must be between 1 and 100%.' : 'Enter an amount above 0.');
  if ([uses, perCustomer].some(n => n !== undefined && (!Number.isInteger(n) || n < 1))) return bad('Limits must be whole numbers, or empty for no limit.');
  const expires = b.expires ? new Date(b.expires) : undefined;
  if (expires && !(expires.getTime() > Date.now())) return bad('The end date must be in the future.');
  try {
    return NextResponse.json({ coupon: await createCoupon({ code, type, value, uses, perCustomer, expires, subscriptions: b.subscriptions === true }) });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}

export async function DELETE(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: 'Coupon not found.' }, { status: 400 });
  try {
    await deleteCoupon(id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
