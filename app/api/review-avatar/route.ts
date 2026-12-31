import { NextRequest, NextResponse } from 'next/server';
import { viewReviews } from '@/lib/reviews';
import { reviewPicture } from '@/lib/review-avatar';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/** Picture for one review, by the review's own id, so nobody can use this to look up other Discord members. */
export async function GET(req: NextRequest) {
  const none = (keep: number) => new NextResponse(null, { status: 404, headers: { 'Cache-Control': `public, max-age=0, s-maxage=${keep}` } });
  const reviews = await viewReviews().catch(() => null);
  if (!reviews) return none(10);
  const review = reviews.find(r => r.id === req.nextUrl.searchParams.get('r'));
  if (!review) return none(300);
  const picture = await reviewPicture(review).catch(() => null);
  if (!picture) return none(600);
  return new NextResponse(picture.bytes, { headers: {
    'Content-Type': picture.type, 'X-Content-Type-Options': 'nosniff',
    // Sent through this website and kept for a few hours: Discord is asked rarely, and it also works where Discord is blocked
    'Cache-Control': picture.sure ? 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400' : 'public, max-age=0, s-maxage=60',
  } });
}
