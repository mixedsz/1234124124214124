export interface MloSpot { x: number; y: number; z: number; place: string }
export interface Mlo {
  id: string;
  name: string;
  text: string;
  spots: MloSpot[];
  image?: string;
  productId?: number;   // the Tebex product it is sold as
  hidden?: boolean;
  createdAt: string;
}
/** What the public page gets. */
export interface MapMlo extends Omit<Mlo, 'hidden' | 'createdAt' | 'productId'> { product?: { id: number; price: number; before: number; currency: string } }

export const NAME_MAX = 80;
export const TEXT_MAX = 1200;
export const SPOTS_MAX = 20;

export const vector = (s: { x: number; y: number; z: number }) => `vector3(${s.x.toFixed(2)}, ${s.y.toFixed(2)}, ${s.z.toFixed(2)})`;
