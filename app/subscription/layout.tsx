import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'FiveM Script Subscription',
  description: 'Get every current and future Flake Development FiveM script with one subscription.',
  alternates: { canonical: '/subscription' },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
