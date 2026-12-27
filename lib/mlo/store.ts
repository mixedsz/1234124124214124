import 'server-only';
import { revalidatePath } from 'next/cache';
import { getPackages } from '@/lib/products';
import { cachedJson, readJson, writeJson } from '@/lib/store';
import { NAME_MAX, SPOTS_MAX, TEXT_MAX, type MapMlo, type Mlo, type MloSpot } from './types';

export const MLO_FILE = 'config/mlos.json';
export const readMlos = async (): Promise<Mlo[]> => (await readJson<Mlo[]>(MLO_FILE)) ?? [];
const savedMlos = async (): Promise<Mlo[]> => (await cachedJson<Mlo[]>(MLO_FILE).catch(() => null)) ?? [];

export async function writeMlos(mlos: Mlo[]): Promise<void> {
  await writeJson(MLO_FILE, mlos);
  revalidatePath('/', 'layout'); // the menu link shows up with the first MLO
}

const visible = (m: Mlo) => !m.hidden && m.spots.length > 0;
export const hasMlos = async (): Promise<boolean> => (await savedMlos()).some(visible);

/** Said in the product's name or category, or picked as the store product on the MLO map. */
export const soundsLikeMlo = (name: string, category = '') => /\bmlos?\b/i.test(`${name} ${category}`);
/** The MLOs by the store product they are sold as. */
export async function soldMlos(): Promise<Map<number, Mlo>> {
  return new Map((await savedMlos()).flatMap(m => (m.productId && m.spots.length ? [[m.productId, m] as const] : [])));
}

export async function mapMlos(): Promise<MapMlo[]> {
  const mlos = (await savedMlos()).filter(visible);
  const packages = mlos.some(m => m.productId) ? await getPackages().catch(() => []) : [];
  return mlos.map(({ id, name, text, spots, image, productId }) => {
    const pkg = packages.find(p => p.id === productId);
    return {
      id, name, text, spots, image: image ?? pkg?.image ?? undefined,
      ...(pkg && { product: { id: pkg.id, price: pkg.discount > 0 ? Math.max(0, pkg.base_price - pkg.discount) : pkg.total_price, before: pkg.base_price, currency: pkg.currency } }),
    };
  });
}

const words = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').trim().slice(0, max) : '');
const round = (n: number) => Math.round(n * 100) / 100;

function spot(raw: unknown): MloSpot | null {
  const s = (raw ?? {}) as Record<string, unknown>;
  const [x, y, z] = [s.x, s.y, s.z].map(Number);
  if (![x, y, z].every(Number.isFinite) || Math.abs(x) > 16_000 || Math.abs(y) > 16_000 || Math.abs(z) > 3_000) return null;
  return { x: round(x), y: round(y), z: round(z), place: words(s.place, 120) };
}

/** Takes only the fields an MLO has. Null when the name or every location is missing. */
export function cleanMlo(raw: Record<string, unknown>, before?: Mlo): Mlo | null {
  const name = words(raw.name, NAME_MAX);
  const spots = (Array.isArray(raw.spots) ? raw.spots : []).slice(0, SPOTS_MAX).map(spot).filter(s => s !== null);
  if (!name || !spots.length) return null;
  const image = typeof raw.image === 'string' && /^https:\/\/[^\s"'<>]+$/.test(raw.image) ? raw.image.slice(0, 600) : undefined;
  const productId = Number(raw.productId);
  return {
    id: before?.id ?? crypto.randomUUID().slice(0, 8), name, text: words(raw.text, TEXT_MAX), spots,
    ...(image && { image }), ...(Number.isInteger(productId) && productId > 0 && { productId }), ...(raw.hidden === true && { hidden: true }),
    createdAt: before?.createdAt ?? new Date().toISOString(),
  };
}
