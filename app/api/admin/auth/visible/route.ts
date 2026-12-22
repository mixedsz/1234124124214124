import { NextRequest, NextResponse } from 'next/server';
import { basketIsOwner } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

// Whether to show the Admin Panel button. Checked against Tebex, never trusted from the browser.
export async function POST(req: NextRequest) {
  const { basketIdent } = await req.json().catch(() => ({}));
  return NextResponse.json({ show: await basketIsOwner(String(basketIdent ?? '')).catch(() => false) });
}
