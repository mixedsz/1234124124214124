import { NextRequest, NextResponse } from 'next/server';
import { readReviews } from '@/lib/reviews';

export const dynamic = 'force-dynamic';

// Only reading. Reviews are added by the Discord bot and removed in the admin panel.
// GET /api/reviews — public, returns all reviews sorted newest first
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const productId = searchParams.get('product_id');
  const limit = Math.min(Math.max(parseInt(searchParams.get('limit') || '50', 10) || 50, 1), 500);

  const reviews = await readReviews();
  let filtered = reviews;

  if (productId) {
    filtered = reviews.filter(r => String(r.product_id) === productId);
  }

  const sorted = filtered
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, limit);

  const avgRating = sorted.length
    ? sorted.reduce((sum, r) => sum + r.rating, 0) / sorted.length
    : 0;

  return NextResponse.json({ reviews: sorted, total: sorted.length, avg_rating: avgRating });
}
