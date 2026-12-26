import { NextRequest, NextResponse } from 'next/server';
import { createSession, finishLogin } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { origin, searchParams } = req.nextUrl;
  // Anything but a successful owner login goes to the homepage
  const back = (problem?: string) => {
    if (problem) console.warn('[Admin login] Refused:', problem);
    return NextResponse.redirect(`${origin}/${problem ? '' : 'admin'}`);
  };

  const stateOk = await finishLogin(searchParams.get('state'));
  const code = searchParams.get('code');
  if (!stateOk || !code) return back('expired');

  try {
    const tokenRes = await fetch('https://discord.com/api/v10/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID ?? '',
        client_secret: process.env.DISCORD_CLIENT_SECRET ?? '',
        grant_type: 'authorization_code',
        code,
        redirect_uri: `${origin}/api/admin/auth/callback`,
      }),
      cache: 'no-store',
    });
    if (!tokenRes.ok) return back('discord');
    const { access_token } = await tokenRes.json();
    const meRes = await fetch('https://discord.com/api/v10/users/@me', {
      headers: { Authorization: `Bearer ${access_token}` },
      cache: 'no-store',
    });
    if (!meRes.ok) return back('discord');
    const me = await meRes.json();
    return (await createSession(String(me.id))) ? back() : back('denied');
  } catch (err) {
    console.error('[Admin login]', err);
    return back('discord');
  }
}
