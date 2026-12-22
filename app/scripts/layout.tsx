import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'FiveM Scripts for QBCore, Qbox & ESX',
  description: 'Browse every Flake Development FiveM script: roleplay systems, EMS, drugs, shops, loading screens and more for QBCore, Qbox and ESX servers.',
  alternates: { canonical: '/scripts' },
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
