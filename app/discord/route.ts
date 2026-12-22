import { NextResponse } from 'next/server';
import { inviteCode } from '@/lib/invite';

export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.redirect(`https://discord.gg/${await inviteCode()}`, 307);
}
