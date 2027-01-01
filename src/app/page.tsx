import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { getStorefrontData } from '@/lib/supabase/server';

export const revalidate = 300;

export default async function HomePage() {
  const data = await getStorefrontData();
  return <StorefrontShell initialData={data} />;
}
