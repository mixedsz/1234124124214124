import { NextRequest, NextResponse } from 'next/server';
import { extractVideoId, readShowcaseVideo, writeShowcaseVideo } from '@/lib/showcase-video';
import { requireOwner } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

// GET /api/showcase-video — returns current manually-set video (or null)
export async function GET() {
  const video = await readShowcaseVideo();
  return NextResponse.json(video);
}

// POST /api/showcase-video — changes the video
// Body: { videoUrl: string, title?: string }
// Only for the logged-in owner
export async function POST(request: NextRequest) {
  const denied = await requireOwner(request);
  if (denied) return denied;

  let body: { videoUrl?: string | null; title?: string };
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 }); }

  const { videoUrl, title } = body;
  if (body.videoUrl === null) {
    // Back to showing the newest upload
    await writeShowcaseVideo({ videoId: '', title: '', updatedAt: new Date().toISOString() });
    return NextResponse.json({ success: true, videoId: null });
  }
  if (!videoUrl) return NextResponse.json({ error: 'videoUrl is required' }, { status: 400 });

  const videoId = extractVideoId(videoUrl);
  if (!videoId) return NextResponse.json({ error: 'Could not extract a valid YouTube video ID from that URL' }, { status: 400 });

  await writeShowcaseVideo({ videoId, title: title || '', updatedAt: new Date().toISOString() });
  return NextResponse.json({ success: true, videoId });
}
