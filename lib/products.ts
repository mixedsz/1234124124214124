import 'server-only';
import { revalidatePath } from 'next/cache';
import { cachedJson, readJson, writeJson } from '@/lib/store';
import * as tebex from '@/lib/tebex';
import type { TebexCategory, TebexPackage } from '@/lib/tebex';

// Descriptions and pictures edited in the admin panel. They only change this website:
// Tebex has no official way to update a product from outside, and it always sets the price.
export interface ProductEdit { description?: string; images?: string[] }
export type ProductEdits = Record<string, ProductEdit>;

const PATHNAME = 'config/products.json';
export const readProductEdits = async (): Promise<ProductEdits> => (await readJson<ProductEdits>(PATHNAME)) ?? {};
export const productEdits = async (): Promise<ProductEdits> => (await cachedJson<ProductEdits>(PATHNAME).catch(() => null)) ?? {};

export async function writeProductEdits(edits: ProductEdits): Promise<void> {
  await writeJson(PATHNAME, edits);
  revalidatePath('/', 'layout');
}

function apply(pkg: TebexPackage, edits: ProductEdits): TebexPackage {
  const edit = edits[pkg.id];
  if (!edit) return pkg;
  const images = edit.images ?? [];
  return {
    ...pkg,
    description: edit.description ?? pkg.description,
    ...(images.length > 0 && {
      image: images[0],
      media: [
        ...images.map((url, i) => ({ type: 'image', name: null, url, primary: i === 0 })),
        ...(pkg.media ?? []).filter(m => m.type !== 'image').map(m => ({ ...m, primary: false })),
      ],
    }),
  };
}

const applyCategory = (c: TebexCategory, edits: ProductEdits) => ({ ...c, packages: c.packages?.map(p => apply(p, edits)) });

export async function getCategories(): Promise<TebexCategory[]> {
  const [categories, edits] = await Promise.all([tebex.getCategories(), productEdits()]);
  return categories.map(c => applyCategory(c, edits));
}

export async function getCategory(id: number): Promise<TebexCategory | null> {
  const [category, edits] = await Promise.all([tebex.getCategory(id), productEdits()]);
  return category && applyCategory(category, edits);
}

export async function getPackages(): Promise<TebexPackage[]> {
  return (await getCategories()).flatMap(c => c.packages ?? []);
}

export async function getPackage(id: number): Promise<TebexPackage | null> {
  const [pkg, edits] = await Promise.all([tebex.getPackage(id), productEdits()]);
  return pkg && apply(pkg, edits);
}
