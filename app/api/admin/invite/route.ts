import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { inviteCode, lookUpInvite, saveInvite } from '@/lib/invite';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    return NextResponse.json(await lookUpInvite(await inviteCode()));
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}

export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const b = await req.json().catch(() => ({}));
  const code = String(b.invite ?? '').trim().replace(/^(?:https?:\/\/)?(?:www\.)?(?:discord\.gg|discord(?:app)?\.com\/invite)\//i, '').replace(/[/?#].*$/, '');
  if (!/^[\w-]{2,40}$/.test(code)) return NextResponse.json({ error: 'Paste an invite like discord.gg/abc123.' }, { status: 400 });
  try {
    const info = await lookUpInvite(code);
    if (!info.valid) return NextResponse.json({ error: 'Discord says that invite is not valid, so it was not saved.' }, { status: 400 });
    await saveInvite(code);
    return NextResponse.json(info);
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
