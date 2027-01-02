import { BlobNotFoundError, del, head, list, put } from '@vercel/blob';
import { revalidateTag, unstable_cache } from 'next/cache';
import { FILES_KEY, hasDatabase, isPreview, keyOf, lock, MOVED, pairs, run, SIGNUPS_KEY, unlock } from '@/lib/database';

// The website's own JSON files: settings, reviews, docs and so on. They are in the database (lib/database.ts) once the owner
// moved them there in the admin panel, and in Vercel Blob before that. An encrypted backup of the whole database goes to
// Blob every day. Visitors see that when the database can't be reached, but nothing is ever saved on top of it.
//
// JSON files in Vercel Blob:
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

const MODE = 'store-mode';
type Look<T> = { moved: false } | { moved: true; data: T | null };
async function look<T>(pathname: string): Promise<Look<T>> {
  const [[moved, text]] = await run<[[string | null, string | null]]>(['HMGET', FILES_KEY, MOVED, pathname]);
  if (moved) return { moved: true, data: text === null ? null : JSON.parse(text) as T };
  await refuseEmpty();
  return { moved: false };
}

/** Always fresh, for use right before changing something. Null when nothing was ever saved; throws when storage can't be read. */
export async function readJson<T>(pathname: string): Promise<T | null> {
  if (hasDatabase()) { const found = await look<T>(pathname); if (found.moved) return found.data; }
  const latest = (await currentFiles())[pathname];
  return latest ? load<T>(latest, pathname) : null;
}

/** For showing things, to visitors and in the admin panel. Refreshed by writeJson. Throws when storage can't be read. */
export async function cachedJson<T>(pathname: string): Promise<T | null> {
  if (hasDatabase()) {
    try {
      const found = await unstable_cache(() => look<T>(pathname), ['database', FILES_KEY, pathname], { tags: [pathname, MODE], revalidate: WEEK })();
      if (found.moved) return found.data;
    } catch (err) {
      const backup = await recentBackup();
      console.error(`[Store] ${pathname} from ${backup ? 'the backup' : 'Blob'}:`, String(err));
      if (backup) return backup.files[pathname] ? JSON.parse(backup.files[pathname]) as T : null;
    }
  }
  const latest = (await cachedFiles())[pathname];
  // A saved version never changes, so its contents can be kept
  return latest ? unstable_cache(() => load<T>(latest, pathname), ['store', latest.url, String(latest.version)], { tags: [pathname], revalidate: WEEK })() : null;
}

// ── Backups of the database ───────────────────────────────────────────────────

const BACKUP = 'config/database-backup.txt';
export interface Backup { at: string; files: Record<string, string>; signups: Record<string, string> }

/** The last backup, or null when everything was never moved (or moved back). Throws when there is one that can't be read. */
export async function readBackup(): Promise<Backup | null> {
  if (isPreview) return null; // only the live website makes them
  const blob = await head(BACKUP, { abortSignal: wait() }).catch(err => { if (err instanceof BlobNotFoundError) return null; throw err; });
  if (!blob) return null;
  const res = await fetch(`${blob.url}?v=${new Date(blob.uploadedAt).getTime()}`, { cache: 'no-store', signal: wait() });
  const backup = res.ok ? unlock<Backup>(await res.text()) : null;
  if (!backup) throw new Error('The backup of the database could not be read');
  return backup;
}
let recent: { until: number; backup: Backup | null } | undefined;
async function recentBackup(): Promise<Backup | null> {
  if (!recent || recent.until < Date.now()) recent = { until: Date.now() + 300_000, backup: await readBackup().catch(() => null) };
  return recent.backup;
}

/** A backup means everything was moved. A database without anything in it was emptied or replaced then, and the old files in Blob must not quietly come back. */
let neverMoved = 0;
async function refuseEmpty(): Promise<void> {
  if (isPreview || neverMoved > Date.now()) return;
  const there = await head(BACKUP, { abortSignal: wait() }).catch(err => { if (err instanceof BlobNotFoundError) return null; throw err; });
  if (there) throw new Error('The database is empty. Press "Put the backup back" on the Website page of the admin panel.');
  neverMoved = Date.now() + 600_000;
}

/** Two copies: the newest, and one for each day of the week. */
export async function saveBackup(): Promise<void> {
  if (isPreview) return;
  const [files, signups] = (await run<[string[], string[]]>(['HGETALL', FILES_KEY], ['HGETALL', SIGNUPS_KEY])).map(pairs);
  if (!files[MOVED]) throw new Error('The database is empty, so there is nothing to back up');
  delete files[MOVED]; delete signups[MOVED];
  const text = lock({ at: new Date().toISOString(), files, signups } satisfies Backup);
  await put(BACKUP.replace('.txt', `-${new Date().getUTCDay()}.txt`), text, options('text/plain', true));
  await put(BACKUP, text, options('text/plain', true));
  neverMoved = 0; recent = undefined;
}

/** When everything was moved to the database, or null when it's still in Blob. */
export async function movedAt(): Promise<string | null> {
  return hasDatabase() ? (await run<[string | null]>(['HGET', FILES_KEY, MOVED]))[0] : null;
}

/** For moving: the text of every file in Blob, and a mark that changes with every save. */
export async function blobFiles(): Promise<{ mark: string; files: Record<string, string> }> {
  const list = Object.entries(await currentFiles()), files: Record<string, string> = {};
  for (let i = 0; i < list.length; i += 8) await Promise.all(list.slice(i, i + 8).map(async ([name, f]) => { files[name] = JSON.stringify(await load(f, name)); }));
  return { mark: JSON.stringify(list.map(([name, f]) => [name, f.version]).sort()), files };
}
/** For moving back: saves these files to Blob again, with a single change of the index, and forgets the backup. */
export async function toBlob(files: Record<string, string>): Promise<void> {
  const version = Date.now(), saved: Files = {};
  for (const [name, text] of Object.entries(files)) saved[name] = { url: (await put(`${name}.v/${version}.json`, text, options('application/json'))).url, version };
  await changeIndex(index => { Object.assign(index, saved); });
}
export async function dropBackup(): Promise<void> {
  const last = await head(BACKUP, { abortSignal: wait() }).catch(err => { if (err instanceof BlobNotFoundError) return null; throw err; });
  if (last) await del(last.url);
  recent = undefined;
}
/** Everything is read again, from the place where it is now. */
export function forgetEverything(names: string[]): void {
  for (const tag of [MODE, FILES, ...names]) revalidateTag(tag, { expire: 0 });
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

export const BUSY_KEY = keyOf('busy');

export async function writeJson(pathname: string, data: unknown): Promise<void> {
  const text = JSON.stringify(data);
  if (hasDatabase()) {
    const [moved, busy] = await run<[string | null, string | null]>(['HGET', FILES_KEY, MOVED], ['GET', BUSY_KEY]);
    if (busy) throw new Error('Your settings are being moved right now. Try again in a minute.');
    if (moved) {
      await run(['HSET', FILES_KEY, pathname, text]);
      revalidateTag(pathname, { expire: 0 });
      return;
    }
    await refuseEmpty();
  }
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

/** Once a day. Makes a backup of the database. Without one, with one listing: repairs the index when it missed a save, and deletes all but the newest few versions (deleting is free). */
export async function tidyStore(pathnames: string[]): Promise<void> {
  if (hasDatabase()) {
    if (await movedAt()) return saveBackup();
    await refuseEmpty();
  }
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
