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

// Ironyard Guns was written from the RedLine Arms text and still had RedLine's name in it.
// Only these exact words are changed, so this does nothing once the text in Tebex is corrected.
const IRONYARD = 7926689;
const fixIronyard = (text: string) => text
  .replace(/themed for Redline Arms/gi, 'themed for Ironyard Guns')
  .replace(/installed alongside Ironyard Guns/gi, 'installed alongside RedLine Arms')
  .replace(/finished in Green, Yellow and White ?,/i, 'finished in green, yellow and white,')
  .replace(/\s*Maps that use hei_dt1_22_strm_0\.ymap will conflict\./i, ''); // that file is RedLine's building

function apply(original: TebexPackage, edits: ProductEdits): TebexPackage {
  const pkg = original.id === IRONYARD ? { ...original, description: fixIronyard(original.description ?? '') } : original;
  const edit = edits[pkg.id];
  if (!edit) return pkg;
  const images = edit.images ?? [];
  return {
    ...pkg,
    description: edit.description === undefined ? pkg.description : pkg.id === IRONYARD ? fixIronyard(edit.description) : edit.description,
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

// Venym licenses are sold on /venym only: a Tebex category with "Venym" in its name stays out of the script store.
export const isVenym = (name?: string | null) => /venym/i.test(name ?? '');

async function allCategories(fresh = false): Promise<{ store: TebexCategory[]; venym: TebexCategory[] }> {
  const [categories, edits] = await Promise.all([tebex.getCategories(fresh), productEdits()]);
  const list = categories.map(c => applyCategory(c, edits));
  return { store: list.filter(c => !isVenym(c.name)), venym: list.filter(c => isVenym(c.name)) };
}

export const getCategories = async (fresh = false): Promise<TebexCategory[]> => (await allCategories(fresh)).store;
export const getVenymPackages = async (): Promise<TebexPackage[]> => (await allCategories()).venym.flatMap(c => c.packages ?? []);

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
