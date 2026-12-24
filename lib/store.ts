import { del, list, put } from '@vercel/blob';
import { revalidateTag, unstable_cache } from 'next/cache';

// JSON files in Vercel Blob.
//
// Blob's free plan allows 2,000 list/put calls in 30 days and locks the store for 30 days after that. Overwriting a
// file can show the old version for up to a minute. So:
//   - every save goes to a NEW file name (always fresh), keeping a few old ones as backups
//   - pages and the admin panel read through cachedJson, which only touches Blob again after a save (or once a week)
//   - readJson is the always-fresh version, for use right before changing something

const WEEK = 7 * 86_400;
const KEEP = 3;
const versionOf = (pathname: string, file: string) => {
  if (file === pathname) return 0; // saved before versions existed
  const m = file.slice(pathname.length).match(/^\.v\/(\d+)\.json$/);
  return m ? Number(m[1]) : -1;
};

interface Version { url: string; version: number; uploaded: number }
interface Found { url: string; pathname: string; uploadedAt: Date | string }

const newestFirst = (files: Found[], pathname: string): Version[] => files
  .filter(b => b.pathname.startsWith(pathname))
  .map(b => ({ url: b.url, version: versionOf(pathname, b.pathname), uploaded: new Date(b.uploadedAt).getTime() }))
  .filter(b => b.version >= 0)
  .sort((a, b) => b.version - a.version);

const versions = async (pathname: string) =>
  newestFirst((await list({ prefix: pathname, abortSignal: AbortSignal.timeout(10_000) })).blobs, pathname);

async function everyFile(): Promise<Found[]> {
  const all: Found[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ cursor, abortSignal: AbortSignal.timeout(10_000) });
    all.push(...page.blobs.map(({ url, pathname, uploadedAt }) => ({ url, pathname, uploadedAt })));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return all;
}

// One listing answers for every file, and is only made again after a save (or once a week)
const FILES = 'store-files';
const cachedFiles = unstable_cache(everyFile, [FILES], { tags: [FILES], revalidate: WEEK });

async function load<T>(v: Version, pathname: string): Promise<T> {
  const res = await fetch(`${v.url}?v=${v.uploaded}`, { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`Could not read ${pathname} (HTTP ${res.status})`);
  return (await res.json()) as T;
}

/** Always fresh. Costs one listing, so only use it right before changing something. Null when nothing was ever saved; throws when storage can't be read. */
export async function readJson<T>(pathname: string): Promise<T | null> {
  const [latest] = await versions(pathname);
  return latest ? load<T>(latest, pathname) : null;
}

/** For showing things, to visitors and in the admin panel. Refreshed by writeJson. Throws when storage can't be read. */
export async function cachedJson<T>(pathname: string): Promise<T | null> {
  const [latest] = newestFirst(await cachedFiles(), pathname);
  // A saved version never changes, so its contents can be kept
  return latest ? unstable_cache(() => load<T>(latest, pathname), ['store', latest.url, String(latest.uploaded)], { tags: [pathname], revalidate: WEEK })() : null;
}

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
  revalidateTag(FILES, { expire: 0 });
}

/** Deletes all but the newest few versions. Deleting is free, looking them up is not, so this runs on Sundays only. */
export async function tidyStore(pathnames: string[]): Promise<void> {
  if (new Date().getUTCDay() !== 0) return;
  const files = await everyFile();
  const old = pathnames.flatMap(p => newestFirst(files, p).slice(KEEP).filter(v => v.version > 0));
  if (old.length) await del(old.map(v => v.url));
}
