import { NextResponse } from 'next/server';
import { shopConfig, shopItems, summary } from '@/lib/shop';

export const revalidate = 300;

/** Every script the popup can pick from. Hidden ones, bundles and weapon packs stay out. */
export async function GET() {
  try {
    const { items } = await shopItems((await shopConfig()).edits);
    return NextResponse.json(items.filter(i => i.show && i.group !== 'bundles' && !/weapon pack/i.test(i.fullName) && i.pkg.image).map(i => ({
      id: i.id, name: i.fullName, image: i.pkg.image, amount: i.amount, before: i.before, currency: i.currency, isNew: i.isNew,
      text: summary(i.pkg.description ?? '').intro.replace(/\\(.)/g, '$1'),
    })));
  } catch {
    return NextResponse.json([]);
  }
}
