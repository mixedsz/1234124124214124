import { NextRequest, NextResponse } from 'next/server';
import { endSession, requireOwner } from '@/lib/admin-auth';

export async function POST(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  await endSession();
  return NextResponse.json({ ok: true });
}
