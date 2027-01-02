import 'server-only';
import { Command, FILES_KEY, fingerprint, hasDatabase, isPreview, keyOf, lock, MOVED, pairs, run, SIGNUPS_KEY } from '@/lib/database';
import { blobSignups } from '@/lib/newsletter';
import { blobFiles, BUSY_KEY, dropBackup, forgetEverything, movedAt, readBackup, saveBackup, toBlob } from '@/lib/store';

// Moves everything from Blob to the database, and back. Nothing in Blob is changed or deleted by moving.

export interface DatabaseState { connected: boolean; preview: boolean; moved: string | null; files: number; signups: number; backup: string | null; canRestore: boolean }

export async function databaseState(): Promise<DatabaseState> {
  const none = { connected: hasDatabase(), preview: isPreview, moved: null, files: 0, signups: 0, backup: null, canRestore: false };
  if (!none.connected) return none;
  const [moved, files, signups] = await run<[string | null, number, number]>(['HGET', FILES_KEY, MOVED], ['HLEN', FILES_KEY], ['HLEN', SIGNUPS_KEY]);
  const backup = (await readBackup().catch(() => null))?.at ?? null;
  return moved ? { ...none, moved, files: files - 1, signups: Math.max(0, signups - 1), backup } : { ...none, backup, canRestore: !!backup };
}

/** Nothing can be saved while this works. The pause ends by itself when the website stops halfway. */
async function paused<T>(work: () => Promise<T>): Promise<T> {
  if ((await run<[string | null]>(['SET', BUSY_KEY, '1', 'NX', 'EX', 90]))[0] !== 'OK') throw new Error('This is already running. Wait a minute and refresh the page.');
  try { return await work(); } finally { await run(['DEL', BUSY_KEY]).catch(() => {}); }
}

const same = (a: Record<string, string>, b: Record<string, string>) => Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, v]) => b[k] === v);

export async function moveToDatabase(): Promise<{ files: number; signups: number; unreadable: number }> {
  return paused(async () => {
    if (await movedAt()) throw new Error('Everything is already in the database.');
    const backup = await readBackup();
    let files: Record<string, string>, signups: Record<string, string> = {}, unreadable = 0;
    if (backup) ({ files, signups } = backup);
    else {
      // A save that was already on its way when the pause started is picked up by looking twice
      for (let tries = 0; ; tries++) {
        const first = await blobFiles();
        await new Promise(done => setTimeout(done, 2_500));
        const second = await blobFiles();
        if (first.mark === second.mark) { files = second.files; break; }
        if (tries === 2) throw new Error('Something kept saving, so nothing was moved. Try again in a few minutes.');
      }
    }
    const already = pairs((await run<[string[]]>(['HGETALL', SIGNUPS_KEY]))[0]);
    if (already[MOVED]) { signups = already; delete signups[MOVED]; } // they stayed when the files went back to Blob
    else if (!backup) {
      const list = await blobSignups();
      unreadable = list.unreadable;
      for (const s of list.signups) signups[fingerprint(s.email)] = lock(s);
    }
    if (!Object.keys(files).length) throw new Error('No files were found in Blob, so nothing was moved.');

    // Into a copy next to the real one, which only becomes the real one after every single file was read back and compared
    const newFiles = keyOf('files-new'), newSignups = keyOf('newsletter-new');
    await run(['DEL', newFiles, newSignups]);
    for (const [name, text] of Object.entries(files)) await run(['HSET', newFiles, name, text]);
    const people = Object.entries(signups);
    for (let i = 0; i < people.length; i += 500) await run(['HSET', newSignups, ...people.slice(i, i + 500).flat()]);
    const [a, b] = (await run<[string[], string[]]>(['HGETALL', newFiles], ['HGETALL', newSignups])).map(pairs);
    if (!same(files, a) || !same(signups, b)) throw new Error('The copy was not exactly the same, so nothing was moved. Try again.');

    const now = new Date().toISOString();
    const last: Command[] = [['HSET', newFiles, MOVED, now], ['HSET', newSignups, MOVED, now], ['RENAME', newFiles, FILES_KEY], ['RENAME', newSignups, SIGNUPS_KEY]];
    await run(...last);
    forgetEverything(Object.keys(files));
    await saveBackup().catch(err => console.error('[Database] First backup:', String(err))); // made again every day
    return { files: Object.keys(files).length, signups: people.length, unreadable };
  });
}

/** Everything as it is now goes back to Blob. Newsletter signups stay in the database, because Blob has room for only a few. */
export async function moveToBlob(): Promise<{ files: number }> {
  if (isPreview) throw new Error('Only the live website can go back, because both share the same files in Blob.');
  return paused(async () => {
    const files = pairs((await run<[string[]]>(['HGETALL', FILES_KEY]))[0]);
    if (!files[MOVED]) throw new Error('Everything is already in Blob.');
    delete files[MOVED];
    await toBlob(files);
    await dropBackup();
    await run(['RENAME', FILES_KEY, keyOf('files-old')]);
    forgetEverything(Object.keys(files));
    return { files: Object.keys(files).length };
  });
}
