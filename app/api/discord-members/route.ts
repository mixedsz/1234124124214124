import { NextResponse } from 'next/server';
import { inviteCode, lookUpInvite } from '@/lib/invite';

export const dynamic = 'force-dynamic';

export async function GET() {
  const info = await inviteCode().then(lookUpInvite).catch(() => null);
  return NextResponse.json({ members: info?.members ?? null }, { headers: { 'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600' } });
}
