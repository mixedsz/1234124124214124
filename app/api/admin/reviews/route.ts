import { NextRequest, NextResponse } from 'next/server';
import { requireOwner } from '@/lib/admin-auth';
import { deleteReview, readReviewsForUpdate } from '@/lib/reviews';
import { removeReviewMessage } from '@/lib/discord';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  try {
    const reviews = await readReviewsForUpdate();
    return NextResponse.json({ reviews: reviews.sort((a, b) => b.created_at.localeCompare(a.created_at)) });
  } catch {
    return NextResponse.json({ error: 'Could not load reviews. Try again.' }, { status: 502 });
  }
}

export async function DELETE(req: NextRequest) {
  const denied = await requireOwner(req);
  if (denied) return denied;
  const id = req.nextUrl.searchParams.get('id') ?? '';
  try {
    if (!(await deleteReview(id))) return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
    await removeReviewMessage(id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Could not delete the review. Try again.' }, { status: 502 });
  }
}
