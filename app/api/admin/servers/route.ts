import { NextRequest, NextResponse } from 'next/server';
import { getServerIds, addServerId, removeServerId } from '@/lib/server-list';
import { hasBotKey, requireOwner } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

async function authorized(req: NextRequest): Promise<boolean> {
  return hasBotKey(req) || !(await requireOwner(req));
}

export async function GET(req: NextRequest) {
  if (!(await authorized(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const ids = await getServerIds();
  return NextResponse.json({ ids });
}

export async function POST(req: NextRequest) {
  if (!(await authorized(req))) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { id?: string; action?: string };
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }

  const id = body.id?.trim();
  if (!id || !/^[a-zA-Z0-9]{4,8}$/.test(id)) {
    return NextResponse.json({ error: 'Invalid server ID' }, { status: 400 });
  }

  if (body.action === 'remove') {
    const result = await removeServerId(id);
    return NextResponse.json({ ok: true, ...result });
  }

  const result = await addServerId(id);
  return NextResponse.json({ ok: true, ...result });
}
