import { cachedJson, writeJson } from '@/lib/store';

export interface ShowcaseVideo {
  videoId: string;
  title: string;
  updatedAt: string;
}

const PATHNAME = 'showcase-video.json';

export async function readShowcaseVideo(): Promise<ShowcaseVideo | null> {
  return cachedJson<ShowcaseVideo>(PATHNAME).catch(() => null);
}

export async function writeShowcaseVideo(video: ShowcaseVideo): Promise<void> {
  await writeJson(PATHNAME, video);
}

export function extractVideoId(input: string): string | null {
  const m = input.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  if (m) return m[1];
  if (/^[a-zA-Z0-9_-]{11}$/.test(input.trim())) return input.trim();
  return null;
}
