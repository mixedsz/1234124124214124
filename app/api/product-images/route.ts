import { NextResponse } from 'next/server';
import { productEdits } from '@/lib/products';

export const revalidate = 300;

// Pictures changed in the admin panel, so the cart matches the product pages
export async function GET() {
  const edits = await productEdits();
  return NextResponse.json(Object.fromEntries(Object.entries(edits).flatMap(([id, e]) => (e.images?.[0] ? [[id, e.images[0]]] : []))));
}
