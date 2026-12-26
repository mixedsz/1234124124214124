import { BlobNotFoundError, del, head, list, put } from '@vercel/blob';
import { revalidateTag, unstable_cache } from 'next/cache';

// JSON files in Vercel Blob.
//
// Blob's free plan allows 2,000 list/put calls in 30 days and locks the store for 30 days after that. Reading a file or
// its details does not count. Overwriting a file can show the old version for up to a minute. So:
//   - every save goes to a NEW file name (always fresh), keeping a few old ones as backups
//   - an index says which version of each file is the newest, so nothing has to be listed to find them. A build reads
//     the store from several processes at once and page refreshes skip the cache, so listing there adds up fast
//   - every index is a new file as well: store-index.v/7.json. Which one is current is the SIZE of a tiny marker file
//     (7 bytes), because head() always knows the real size, while the text of an overwritten file can be a minute old
//   - a listing is only made once a day to check the index, or when the index can't be trusted

const WEEK = 7 * 86_400;
const KEEP = 3;
const MARKER = 'config/store-index.txt';
const indexName = (n: number) => `config/store-index.v/${n}.json`;
const INDEX_FILE = /^config\/store-index\.v\/(\d+)\.json$/;
const wait = () => AbortSignal.timeout(10_000);

interface Saved { url: string; version: number }
type Files = Record<string, Saved>;
interface Index { n: number; files: Files }

// ── Finding files ─────────────────────────────────────────────────────────────

const VERSIONED = /^(.+\.json)\.v\/(\d+)\.json$/;

interface Listing { files: Record<string, Saved[]>; indexes: Saved[] }
/** Everything in the store, newest version first. Counts towards the limit. */
async function listAll(): Promise<Listing> {
  const files: Record<string, Saved[]> = {};
  const indexes: Saved[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ cursor, abortSignal: wait() });
    for (const { url, pathname } of page.blobs) {
      const index = pathname.match(INDEX_FILE);
      const m = pathname.match(VERSIONED);
      if (index) indexes.push({ url, version: Number(index[1]) });
      else if (m || pathname.endsWith('.json')) (files[m ? m[1] : pathname] ??= []).push({ url, version: m ? Number(m[2]) : 0 }); // 0 = saved before versions existed
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  for (const versions of [indexes, ...Object.values(files)]) versions.sort((a, b) => b.version - a.version);
  return { files, indexes };
}
const newest = ({ files }: Listing): Files => Object.fromEntries(Object.entries(files).map(([name, v]) => [name, v[0]]));

/** Null when there is no index yet. Throws when storage can't be reached. */
async function readIndex(): Promise<Index | null> {
  const marker = await head(MARKER, { abortSignal: wait() }).catch(err => { if (err instanceof BlobNotFoundError) return null; throw err; });
  if (!marker) return null;
  const res = await fetch(marker.url.replace(MARKER, indexName(marker.size)), { cache: 'no-store', signal: wait() }).catch(() => null);
  return res?.ok ? { n: marker.size, files: await res.json() } : null;
}

const options = (type: string, overwrite = false) => ({ access: 'public' as const, addRandomSuffix: false, allowOverwrite: overwrite, contentType: type, abortSignal: wait() });

async function writeIndex({ n, files }: Index, overwrite = false): Promise<void> {
  await put(indexName(n), JSON.stringify(files), options('application/json', overwrite)); // refused when another save took this number
  await put(MARKER, '.'.repeat(n), options('text/plain', true));
}

// Test (preview) deployments and builds only read. Otherwise the index could start while an older live version,
// which doesn't know about it, is still saving
const mayWriteIndex = () => process.env.NEXT_PHASE !== 'phase-production-build' && (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production');

async function currentFiles(): Promise<Files> {
  const index = await readIndex();
  if (index) return index.files;
  const all = await listAll();
  const files = newest(all);
  // First time: make the index, so this was the only listing. Two pages can try this together, and one is enough
  if (mayWriteIndex()) await writeIndex({ n: (all.indexes[0]?.version ?? 0) + 1, files }).catch(err => console.error('[Store] Index:', String(err)));
  return files;
}

const FILES = 'store-files';
const cachedFiles = unstable_cache(currentFiles, [FILES], { tags: [FILES], revalidate: WEEK });

// ── Reading ───────────────────────────────────────────────────────────────────

async function load<T>({ url, version }: Saved, pathname: string): Promise<T> {
  const res = await fetch(`${url}?v=${version}`, { cache: 'no-store', signal: wait() });
  if (!res.ok) throw new Error(`Could not read ${pathname} (HTTP ${res.status})`);
  return (await res.json()) as T;
}

/** Always fresh, for use right before changing something. Null when nothing was ever saved; throws when storage can't be read. */
export async function readJson<T>(pathname: string): Promise<T | null> {
  const latest = (await currentFiles())[pathname];
  return latest ? load<T>(latest, pathname) : null;
}

/** For showing things, to visitors and in the admin panel. Refreshed by writeJson. Throws when storage can't be read. */
export async function cachedJson<T>(pathname: string): Promise<T | null> {
  const latest = (await cachedFiles())[pathname];
  // A saved version never changes, so its contents can be kept
  return latest ? unstable_cache(() => load<T>(latest, pathname), ['store', latest.url, String(latest.version)], { tags: [pathname], revalidate: WEEK })() : null;
}

// ── Saving ────────────────────────────────────────────────────────────────────

let queue: Promise<unknown> = Promise.resolve();
/** Changes the index, one save at a time. When a save on another server was first, it starts over with that result. */
function changeIndex(change: (files: Files) => void): Promise<void> {
  const next = queue.then(async () => {
    for (let attempt = 1; ; attempt++) {
      let index = await readIndex();
      if (!index) { const all = await listAll(); index = { n: all.indexes[0]?.version ?? 0, files: newest(all) }; }
      change(index.files);
      try {
        // Still taken after a few tries means a save stopped halfway and nothing points to that index
        return await writeIndex({ n: index.n + 1, files: index.files }, attempt >= 4);
      } catch (err) {
        if (attempt >= 4 || !/already exists/i.test(String(err))) throw err;
        await new Promise(done => setTimeout(done, 300 * attempt));
      }
    }
  });
  queue = next.catch(() => {});
  return next;
}

export async function writeJson(pathname: string, data: unknown): Promise<void> {
  const text = JSON.stringify(data);
  const version = Date.now();
  const { url } = await put(`${pathname}.v/${version}.json`, text, options('application/json'));
  try {
    // Read it back before anyone is told "Saved"
    const check = await fetch(url, { cache: 'no-store', signal: wait() });
    if (!check.ok || (await check.text()) !== text) throw new Error(`${pathname} was not saved correctly`);
    await changeIndex(files => { files[pathname] = { url, version }; });
  } catch (err) {
    await del(url).catch(() => {});
    throw err;
  }
  revalidateTag(pathname, { expire: 0 });
  revalidateTag(FILES, { expire: 0 });
}

/** Once a day, with one listing: repairs the index when it missed a save, and deletes all but the newest few versions (deleting is free). */
export async function tidyStore(pathnames: string[]): Promise<void> {
  const all = await listAll();
  const index = await readIndex();
  const missed = Object.entries(newest(all)).filter(([name, f]) => f.version > (index?.files[name]?.version ?? -1));
  if (missed.length) {
    await changeIndex(files => { for (const [name, f] of missed) if (f.version > (files[name]?.version ?? -1)) files[name] = f; });
    revalidateTag(FILES, { expire: 0 });
  }
  const old = pathnames.flatMap(p => (all.files[p] ?? []).slice(KEEP).filter(v => v.version > 0));
  const oldIndexes = index ? all.indexes.filter(v => v.version < index.n - 5) : [];
  if (old.length + oldIndexes.length) await del([...old, ...oldIndexes].map(v => v.url));
}
