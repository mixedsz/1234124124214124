import 'server-only';
import { cache } from 'react';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { readJson, writeJson } from '@/lib/store';
import { DocContent, DocRecord } from '@/lib/docs/types';

const PATHNAME = 'config/docs-pages.json';

/** Everything, drafts included. Admin use only. */
export async function readAllDocs(): Promise<DocRecord[]> {
  return (await readJson<DocRecord[]>(PATHNAME)) ?? [];
}

export async function writeAllDocs(docs: DocRecord[]): Promise<void> {
  await writeJson(PATHNAME, docs);
  revalidateTag('docs-pages', { expire: 0 });
  revalidatePath('/docs', 'layout');
  revalidatePath('/sitemap.xml');
}

export interface PublishedDoc extends DocContent { slug: string }

const load = unstable_cache(
  async (): Promise<PublishedDoc[]> =>
    (await readAllDocs()).flatMap(d => (d.published ? [{ slug: d.slug, ...d.published }] : [])),
  ['docs-pages'],
  { tags: ['docs-pages'], revalidate: 300 },
);

/** Published pages only. Never throws: the hand-built docs must keep working without storage. */
export const getPublishedDocs = cache(async (): Promise<PublishedDoc[]> => {
  try {
    return await load();
  } catch (err) {
    console.error('[Docs] Could not load published pages:', (err as Error).message);
    return [];
  }
});
