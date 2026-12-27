import type { MetadataRoute } from 'next';
import { getCategories } from '@/lib/products';
import { getPublishedDocs } from '@/lib/docs/store';
import { BUILT_IN_DOCS } from '@/lib/docs/types';
import { DOCS as VENYM_DOCS } from './venym/docs/content';
import { hasMlos } from '@/lib/mlo/store';
import { SITE_URL } from '@/lib/seo';

export const revalidate = 3600;

const PAGES = ['', '/scripts', '/subscription', '/docs', '/guides/gta-6-fivem', '/support', ...(process.env.NEXT_PUBLIC_VENYM_URL ? ['/venym', '/venym/pricing', '/venym/guide', '/venym/docs', ...VENYM_DOCS.map(d => `/venym/docs/${d.slug}`)] : []), '/about', '/refunds', '/terms', '/privacy'];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const docs = new Set([...BUILT_IN_DOCS, ...(await getPublishedDocs()).map(d => d.slug)]);
  const products = (await getCategories().catch(() => [])).flatMap(c => c.packages ?? []);
  return [
    ...[...PAGES, ...((await hasMlos()) ? ['/map'] : [])].map(path => ({ url: SITE_URL + path })),
    ...[...docs].map(slug => ({ url: `${SITE_URL}/docs/${slug}` })),
    // The date is only given when Tebex knows it. A made-up "changed today" teaches Google to ignore dates.
    ...[...new Map(products.map(p => [p.id, p])).values()].map(p => ({
      url: `${SITE_URL}/product/${p.id}`,
      ...(p.updated_at && !Number.isNaN(Date.parse(p.updated_at)) && { lastModified: new Date(p.updated_at) }),
    })),
  ];
}
