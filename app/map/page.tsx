import type { Metadata } from 'next';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { JsonLd } from '@/components/json-ld';
import { mapMlos } from '@/lib/mlo/store';
import { breadcrumbs } from '@/lib/seo';
import { MloMap } from './mlo-map';

export const revalidate = 300;

const title = 'FiveM MLO Map: Where Our Maps Are in GTA 5';
const description = 'See where every Flake Development MLO stands in Los Santos and Blaine County. Click a pin for details, the exact coordinates and the store page.';
export const metadata: Metadata = { title, description, alternates: { canonical: '/map' }, openGraph: { title, description, url: '/map' } };

export default async function MapPage() {
  const mlos = await mapMlos();
  return (
    <div className="min-h-screen bg-neutral-900 flex flex-col">
      <JsonLd data={breadcrumbs([['Home', '/'], ['MLO Map', '/map']])} />
      <Header />
      <section className="px-4 sm:px-6 lg:px-8 pt-10 pb-6">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2">MLO map</h1>
          <p className="text-neutral-400">{mlos.length ? 'Click a pin to see the MLO, its price and the exact coordinates.' : 'Our first MLOs are on the way. They will show up here.'}</p>
        </div>
      </section>
      <main className="px-4 sm:px-6 lg:px-8 pb-14 flex-1"><MloMap mlos={mlos} /></main>
      <Footer />
    </div>
  );
}
