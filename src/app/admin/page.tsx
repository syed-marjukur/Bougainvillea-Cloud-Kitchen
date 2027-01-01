import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getAdminDashboardData, verifyAdminUser } from '@/lib/supabase/server';
import { AdminDashboard } from '@/components/admin/AdminDashboard';

export const dynamic = 'force-dynamic';

interface AdminPageProps {
  searchParams: Promise<{ demo?: string | string[] }>;
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const resolvedParams = await searchParams;
  const demoParam = Array.isArray(resolvedParams.demo)
    ? resolvedParams.demo[0]
    : resolvedParams.demo;

  const configured = isSupabaseConfigured();

  if (!configured) {
    if (demoParam === '1') {
      const data = await getAdminDashboardData();
      return <AdminDashboard initialData={data} />;
    }
    redirect('/admin/login');
  }

  const auth = await verifyAdminUser();
  if (!auth.ok) {
    redirect('/admin/login');
  }

  const data = await getAdminDashboardData();
  return <AdminDashboard initialData={data} />;
}
