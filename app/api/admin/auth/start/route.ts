import { NextRequest, NextResponse } from 'next/server';
import { basketIsOwner, isOwner, startLogin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

// The Admin Panel button calls this. Anyone who isn't the owner gets nothing useful back.
export async function POST(req: NextRequest) {
  if (await isOwner()) return NextResponse.json({ url: '/admin' });
  const clientId = process.env.DISCORD_CLIENT_ID;
  if (!clientId || !process.env.DISCORD_CLIENT_SECRET) {
    return NextResponse.json({ error: 'Discord login is not set up yet. Add DISCORD_CLIENT_ID and DISCORD_CLIENT_SECRET in Vercel, then redeploy.' }, { status: 503 });
  }
  const { basketIdent } = await req.json().catch(() => ({}));
  if (!(await basketIsOwner(String(basketIdent ?? '')).catch(() => false))) {
    return NextResponse.json({ error: 'This account does not have access.' }, { status: 403 });
  }
  const state = await startLogin();
  const url = new URL('https://discord.com/oauth2/authorize');
  url.search = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    scope: 'identify',
    state: state ?? '',
    redirect_uri: `${req.nextUrl.origin}/api/admin/auth/callback`,
  }).toString();
  return NextResponse.json({ url: url.toString() });
}
