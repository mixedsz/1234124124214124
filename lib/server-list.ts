import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { readJson, writeJson } from '@/lib/store';

const BLOB_PATH = 'config/featured-servers.json';

// Hardcoded fallback used until Blob has been written at least once
const DEFAULT_IDS = ['l7o9o4', 'ql64g9', 'javxzp', 'yjbqg5', '7b9kqrb'];

// Throws if storage can't be read, so a bad read is never saved over the real list
async function readIds(): Promise<string[]> {
  const ids = await readJson<string[]>(BLOB_PATH);
  return Array.isArray(ids) ? ids : DEFAULT_IDS;
}

async function writeIds(ids: string[]): Promise<void> {
  await writeJson(BLOB_PATH, ids);
  revalidateTag('featured-servers', { expire: 0 });
  revalidatePath('/');
}

const loadIds = unstable_cache(readIds, ['featured-servers'], { tags: ['featured-servers'], revalidate: 300 });

export async function getServerIds(): Promise<string[]> {
  return loadIds().catch(() => DEFAULT_IDS);
}

export async function addServerId(id: string): Promise<{ ids: string[]; added: boolean }> {
  const ids = await readIds();
  if (ids.includes(id)) return { ids, added: false };
  const updated = [...ids, id];
  await writeIds(updated);
  return { ids: updated, added: true };
}

export async function removeServerId(id: string): Promise<{ ids: string[]; removed: boolean }> {
  const ids = await readIds();
  if (!ids.includes(id)) return { ids, removed: false };
  const updated = ids.filter(s => s !== id);
  await writeIds(updated);
  return { ids: updated, removed: true };
}
