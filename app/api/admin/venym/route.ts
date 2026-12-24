import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { getVenymPackages } from '@/lib/products';
import { licenseDays } from '@/lib/venym-length';
import { venym, venymReady, venymUrl, type VenymState } from '@/lib/venym';

export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const fail = (err: unknown) => NextResponse.json({ error: (err as Error).message }, { status: 502 });

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  if (!venymReady()) return NextResponse.json({ ready: false });
  try {
    const [state, packages] = await Promise.all([venym<VenymState>('state'), getVenymPackages()]);
    return NextResponse.json({ ready: true, url: venymUrl, ...state, shop: packages.map(p => ({ name: p.name, days: licenseDays(p.name) })) });
  } catch (err) { return fail(err); }
}

export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const b = await req.json().catch(() => ({}));
  const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
  if (!venymReady()) return bad('The bot is not connected to the website yet.');
  try {
    if (b.action === 'create') {
      const days = Number(b.days), count = Number(b.count);
      if (!Number.isInteger(days) || days < 0 || days > 3660) return bad('Choose how long the key lasts.');
      if (!Number.isInteger(count) || count < 1 || count > 50) return bad('Make 1 to 50 keys at a time.');
      return NextResponse.json({ keys: await venym<string[]>('create', { days, count, note: String(b.note ?? '').trim().slice(0, 200) }) });
    }
    if (b.action === 'end' || b.action === 'reset' || b.action === 'move') {
      if (!/^[A-Z0-9-]{10,40}$/.test(String(b.key ?? ''))) return bad('Key not found.');
      if (b.action === 'move' && !/^\d{17,20}$/.test(String(b.to ?? ''))) return bad('Choose a server, or paste its ID. It has 17 to 20 numbers.');
      await venym(b.action, { key: b.key, ...(b.action === 'move' && { to: String(b.to) }) });
      return NextResponse.json({ ok: true });
    }
    if (b.action === 'start' || b.action === 'restart') {
      await venym(b.action);
      return NextResponse.json({ ok: true });
    }
    return bad('Unknown action.');
  } catch (err) { return fail(err); }
}
