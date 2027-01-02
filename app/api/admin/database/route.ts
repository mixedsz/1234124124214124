import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { databaseState, moveToBlob, moveToDatabase } from '@/lib/store-move';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const failed = (err: unknown) => { console.error('[Database]', err); return NextResponse.json({ error: (err as Error).message }, { status: 502 }); };

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try { return NextResponse.json(await databaseState()); } catch (err) { return failed(err); }
}

export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const { action } = await req.json().catch(() => ({}));
  try {
    if (action === 'move') return NextResponse.json(await moveToDatabase());
    if (action === 'back') return NextResponse.json(await moveToBlob());
  } catch (err) { return failed(err); }
  return NextResponse.json({ error: 'Move where?' }, { status: 400 });
}
