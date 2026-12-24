import 'server-only';
import { cache } from 'react';
import { revalidatePath } from 'next/cache';
import { cachedJson, readJson, writeJson } from '@/lib/store';
import { DocContent, DocRecord } from '@/lib/docs/types';

const PATHNAME = 'config/docs-pages.json';

/** Everything, drafts included, for showing in the admin panel. */
export const viewAllDocs = async (): Promise<DocRecord[]> => (await cachedJson<DocRecord[]>(PATHNAME)) ?? [];

/** Everything, always fresh. Only for changing something. */
export async function readAllDocs(): Promise<DocRecord[]> {
  return (await readJson<DocRecord[]>(PATHNAME)) ?? [];
}

export async function writeAllDocs(docs: DocRecord[]): Promise<void> {
  await writeJson(PATHNAME, docs);
  revalidatePath('/docs', 'layout');
  revalidatePath('/sitemap.xml');
}

export interface PublishedDoc extends DocContent { slug: string }

/** Published pages only. Never throws: the hand-built docs must keep working without storage. */
export const getPublishedDocs = cache(async (): Promise<PublishedDoc[]> => {
  try {
    const docs = (await cachedJson<DocRecord[]>(PATHNAME)) ?? [];
    return docs.flatMap(d => (d.published ? [{ slug: d.slug, ...d.published }] : []));
  } catch (err) {
    console.error('[Docs] Could not load published pages:', (err as Error).message);
    return [];
  }
});
