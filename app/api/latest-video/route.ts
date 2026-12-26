import { NextResponse } from 'next/server';
import { readShowcaseVideo } from '@/lib/showcase-video';

const CHANNEL_ID = 'UChl49qE7X_bOhdZmO6Hv4EA';
const UPLOADS_PLAYLIST = 'UU' + CHANNEL_ID.slice(2);

export const dynamic = 'force-dynamic';

// What the homepage shows: the video picked in the admin panel, or else the newest upload
export async function GET() {
  const picked = await readShowcaseVideo();
  if (picked?.videoId) {
    return NextResponse.json({ ...picked, source: 'picked' }, { headers: { 'Cache-Control': 'public, s-maxage=30' } });
  }

  const apiKey = process.env.YOUTUBE_API_KEY;

  try {
    // 1. YouTube Data API v3
    if (apiKey) {
      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${UPLOADS_PLAYLIST}&maxResults=1&key=${apiKey}`,
        { signal: AbortSignal.timeout(5000), next: { revalidate: 1800 } }
      );
      if (res.ok) {
        const data = await res.json();
        const item = data.items?.[0]?.snippet;
        if (item?.resourceId?.videoId) {
          return NextResponse.json(
            { videoId: item.resourceId.videoId, title: item.title ?? '', source: 'newest' },
            { headers: { 'Cache-Control': 'public, s-maxage=30' } }
          );
        }
      }
    }

    // 2. YouTube RSS feed
    const rss = await fetch(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`,
      { signal: AbortSignal.timeout(4000), next: { revalidate: 1800 } }
    );
    if (rss.ok) {
      const xml = await rss.text();
      const videoIdMatch = xml.match(/<yt:videoId>([\w-]{11})<\/yt:videoId>/);
      const titleMatch = xml.match(/<entry>[\s\S]*?<title>([^<]+)<\/title>/);
      if (videoIdMatch) {
        return NextResponse.json(
          {
            videoId: videoIdMatch[1],
            title: titleMatch
              ? titleMatch[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
              : '',
            source: 'newest',
          },
          { headers: { 'Cache-Control': 'public, s-maxage=30' } }
        );
      }
    }
  } catch {
    // YouTube could not be reached
  }

  return NextResponse.json(null);
}
