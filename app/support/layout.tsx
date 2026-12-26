import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'FiveM Script Support',
  description: 'Get help with a Flake Development script: installation, Cfx.re escrow errors, orders and refunds.',
  alternates: { canonical: '/support' },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
