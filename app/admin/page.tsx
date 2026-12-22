import type { Metadata } from 'next';
import { isOwner } from '@/lib/admin-auth';
import { AdminLogin } from '@/components/admin/login';
import { AdminApp } from '@/components/admin/admin-app';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false }, alternates: {} };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await isOwner()) return <AdminApp />;
  return <AdminLogin error={(await searchParams).error} />;
}
