import type { Metadata } from 'next';
import { Barlow } from 'next/font/google';
import { ICON, PANEL } from './frame';
import './venym.css';

const barlow = Barlow({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-venym', display: 'swap' });

export const metadata: Metadata = {
  applicationName: 'Venym',
  ...(!PANEL && { robots: { index: false, follow: false } }),
  icons: { icon: [{ url: '/venym/favicon-48.png', type: 'image/png', sizes: '48x48' }, { url: ICON.url, type: 'image/png', sizes: '192x192' }], apple: '/venym/icon.png' },
};
export default function VenymLayout({ children }: { children: React.ReactNode }) { return <div className={`venym ${barlow.variable}`}>{children}</div>; }
