import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { isOwner } from '@/lib/admin-auth';
import { AdminApp } from '@/components/admin/admin-app';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Flake Development', robots: { index: false, follow: false }, alternates: {} };

// Anyone who isn't logged in as the owner lands on the homepage. The owner logs in with the
// Admin Panel button in the profile menu, which only the owner's FiveM account can see.
export default async function AdminPage() {
  if (!(await isOwner())) redirect('/');
  return <AdminApp />;
}
