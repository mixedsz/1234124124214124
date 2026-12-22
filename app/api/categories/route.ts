import { NextResponse } from 'next/server';
import { getCategories } from '@/lib/products';

export const revalidate = 30;

export async function GET() {
  const categories = await getCategories();
  return NextResponse.json(categories);
}
