import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { canEmail, listSignups, NEWSLETTER_CODE, removeSignup } from '@/lib/newsletter';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const failed = () => NextResponse.json({ error: 'The list could not be loaded or changed. Try again in a minute.' }, { status: 502 });

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try { return NextResponse.json({ ...(await listSignups()), code: NEWSLETTER_CODE, emails: canEmail() }, { headers: { 'Cache-Control': 'no-store' } }); } catch { return failed(); }
}

export async function DELETE(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const { email } = await req.json().catch(() => ({}));
  if (typeof email !== 'string' || !email) return NextResponse.json({ error: 'Which email?' }, { status: 400 });
  try { await removeSignup(email); return NextResponse.json({ ok: true }); } catch { return failed(); }
}
