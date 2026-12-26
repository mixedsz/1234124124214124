import type { Metadata } from 'next';
import { Top, Foot, PANEL } from '../frame';
import { YourKey } from './your-key';

export const metadata: Metadata = { title: 'Your Venym key', description: 'Get the license key of your Venym order.', robots: { index: false }, referrer: 'no-referrer' };

export default function KeyPage() {
  return (
    <>
      <Top />
      <main className="v-wrap v-keys"><YourKey panel={PANEL} /></main>
      <Foot />
    </>
  );
}
