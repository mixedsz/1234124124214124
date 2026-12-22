import { del, list, put } from '@vercel/blob';
import { revalidateTag, unstable_cache } from 'next/cache';

// JSON files in Vercel Blob.
//
// Blob's free plan has a small monthly allowance for list/put calls, and overwriting a
// file can show the old version for up to a minute. So:
//   - every save goes to a NEW file name (always fresh), keeping a few old ones as backups
//   - pages read through cachedJson, which only touches Blob again after a save (or once a day)
//   - readJson is the always-fresh version, for use right before changing something

const DAY = 86_400;
const KEEP = 3;
const versionOf = (pathname: string, file: string) => {
  if (file === pathname) return 0; // saved before versions existed
  const m = file.slice(pathname.length).match(/^\.v\/(\d+)\.json$/);
  return m ? Number(m[1]) : -1;
};

async function versions(pathname: string) {
  const { blobs } = await list({ prefix: pathname, abortSignal: AbortSignal.timeout(10_000) });
  return blobs
    .map(b => ({ url: b.url, version: versionOf(pathname, b.pathname), uploaded: new Date(b.uploadedAt).getTime() }))
    .filter(b => b.version >= 0)
    .sort((a, b) => b.version - a.version);
}

/** Always fresh. Null when nothing was ever saved; throws when storage can't be read. */
export async function readJson<T>(pathname: string): Promise<T | null> {
  const [latest] = await versions(pathname);
  if (!latest) return null;
  const res = await fetch(`${latest.url}?v=${latest.uploaded}`, { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Could not read ${pathname} (HTTP ${res.status})`);
  return (await res.json()) as T;
}

/** For showing things to visitors. Refreshed by writeJson. Throws when storage can't be read. */
export const cachedJson = <T,>(pathname: string): Promise<T | null> =>
  unstable_cache(() => readJson<T>(pathname), ['store', pathname], { tags: [pathname], revalidate: DAY })();

export async function writeJson(pathname: string, data: unknown): Promise<void> {
  const options = { access: 'public', addRandomSuffix: false, contentType: 'application/json' };
  const text = JSON.stringify(data);
  const { url } = await put(`${pathname}.v/${Date.now()}.json`, text, options as Parameters<typeof put>[2]);
  // Read it back before anyone is told "Saved"
  const check = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
  if (!check.ok || (await check.text()) !== text) {
    await del(url).catch(() => {});
    throw new Error(`${pathname} was not saved correctly`);
  }
  revalidateTag(pathname, { expire: 0 });
}

/** Deletes all but the newest few versions. Deleting is free; called once a day. */
export async function tidyStore(pathnames: string[]): Promise<void> {
  for (const pathname of pathnames) {
    const old = (await versions(pathname)).slice(KEEP).filter(v => v.version > 0);
    if (old.length) await del(old.map(v => v.url));
  }
}
