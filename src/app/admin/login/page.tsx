import { redirect } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { verifyAdminUser } from '@/lib/supabase/server';
import { AdminLoginForm } from '@/components/admin/AdminLoginForm';

export const dynamic = 'force-dynamic';

export default async function AdminLoginPage() {
  const configured = isSupabaseConfigured();

  if (configured) {
    const auth = await verifyAdminUser();
    if (auth.ok) {
      redirect('/admin');
    }
  }

  return <AdminLoginForm isConfigured={configured} />;
}
