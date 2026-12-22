import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { createGiftCard, GiftCard, tebexAdmin, voidGiftCard } from '@/lib/tebex-admin';

export const dynamic = 'force-dynamic';

const fail = (err: unknown) => NextResponse.json({ error: (err as Error).message }, { status: 502 });

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const cards = await tebexAdmin<GiftCard[]>('GET', '/gift-cards?paginated=true&page=1');
    return NextResponse.json({ cards: Array.isArray(cards) ? cards : [] });
  } catch (err) { return fail(err); }
}

export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const b = await req.json().catch(() => ({}));
  const amount = Number(b.amount);
  if (!(amount > 0) || amount > 500) return NextResponse.json({ error: 'Enter an amount between 1 and 500.' }, { status: 400 });
  try {
    return NextResponse.json({ card: await createGiftCard(amount, String(b.note ?? '').slice(0, 200)) });
  } catch (err) { return fail(err); }
}

export async function DELETE(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const id = Number(req.nextUrl.searchParams.get('id'));
  if (!Number.isInteger(id) || id < 1) return NextResponse.json({ error: 'Gift card not found.' }, { status: 400 });
  try {
    await voidGiftCard(id);
    return NextResponse.json({ ok: true });
  } catch (err) { return fail(err); }
}
