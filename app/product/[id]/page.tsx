import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound } from 'next/navigation';
import { getCategories, getPackage } from '@/lib/products';
import { productJsonLd, productSeo } from '@/lib/seo';
import { JsonLd } from '@/components/json-ld';
import ProductClientPage from './product-client';

// Shared by generateMetadata and the page, so Tebex is asked once
const loadPackage = cache(async (id: string) => {
  if (!/^\d+$/.test(id)) notFound();
  const pkg = await getPackage(Number(id)).catch(() => null);
  if (pkg) return pkg;
  // Tebex says no: a real 404 only if Tebex is answering and doesn't list this product.
  const listed = (await getCategories().catch(() => [])).flatMap(c => c.packages ?? []);
  if (listed.length > 0 && !listed.some(p => p.id === Number(id))) notFound();
  return null;
});

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const pkg = await loadPackage(id);
  if (!pkg) return { title: 'Product', robots: { index: false } };
  const { title, description } = productSeo(pkg);
  return {
    title,
    description,
    alternates: { canonical: `/product/${id}` },
    openGraph: {
      type: 'website', siteName: 'Flake Development', title, description, url: `/product/${id}`,
      // 256px plus the 'summary' card keeps Discord's picture small, on the right of the preview.
      images: pkg.image ? [{ url: pkg.image, width: 256, height: 256, alt: pkg.name }] : [{ url: '/flake-icon-192.png', alt: 'Flake Development' }],
    },
    twitter: { card: 'summary', site: '@flakedevelopment' },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pkg = await loadPackage(id);
  return (
    <>
      {pkg && <JsonLd data={productJsonLd(pkg)} />}
      <ProductClientPage initialPackage={pkg} />
    </>
  );
}
