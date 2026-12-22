import { put, list } from '@vercel/blob';

// Reads a JSON file from Vercel Blob. Returns null when the file does not exist,
// and THROWS when it exists but can't be read, so a failed read is never mistaken
// for "empty" and written back over real data.
export async function readJson<T>(pathname: string): Promise<T | null> {
  const { blobs } = await list({ prefix: pathname });
  const blob = blobs.find(b => b.pathname === pathname);
  if (!blob) return null;
  const version = new Date(blob.uploadedAt).getTime();
  const res = await fetch(`${blob.url}?v=${version}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Could not read ${pathname} (HTTP ${res.status})`);
  return (await res.json()) as T;
}

export async function writeJson(pathname: string, data: unknown): Promise<void> {
  const options = {
    access: 'public',
    addRandomSuffix: false,
    allowOverwrite: true,
    cacheControlMaxAge: 60,
    contentType: 'application/json',
  };
  await put(pathname, JSON.stringify(data), options as Parameters<typeof put>[2]);
}
