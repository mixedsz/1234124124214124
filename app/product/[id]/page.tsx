import type { Metadata } from 'next';
import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';
import { getCategories, getPackage, isVenym } from '@/lib/products';
import { productJsonLd, productSeo } from '@/lib/seo';
import { JsonLd } from '@/components/json-ld';
import ProductClientPage from './product-client';

// Discord and other link previews use this wording. Google uses the per-product title and description instead.
const PREVIEW_DESC = 'Premium FiveM scripts trusted by Grizzley World, District 10, and hundreds of top servers. QBCore, Qbox & ESX compatible. Instant Cfx.re delivery, free updates forever.';

// Shared by generateMetadata and the page, so Tebex is asked once
const loadPackage = cache(async (id: string) => {
  if (!/^\d+$/.test(id)) notFound();
  const pkg = await getPackage(Number(id)).catch(() => null);
  if (isVenym(pkg?.category?.name)) redirect('/venym#license');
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
  const previewTitle = `${pkg.name} | Flake Development | QBCore, Qbox & ESX FiveM Scripts`;
  return {
    title,
    description,
    alternates: { canonical: `/product/${id}` },
    openGraph: {
      type: 'website', siteName: 'Flake Development', title: previewTitle, description: PREVIEW_DESC, url: `/product/${id}`,
      // 256px plus the 'summary' card keeps Discord's picture small, on the right of the preview.
      images: pkg.image ? [{ url: pkg.image, width: 256, height: 256, alt: pkg.name }] : [{ url: '/flake-icon-192.png', alt: 'Flake Development' }],
    },
    twitter: { card: 'summary', site: '@flakedevelopment', title: previewTitle, description: PREVIEW_DESC },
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
