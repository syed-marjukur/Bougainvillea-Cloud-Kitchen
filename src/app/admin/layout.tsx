import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Kitchen Admin | Bougainvillea Cloud Kitchen',
  description: 'Mobile-first menu and store management for Bougainvillea Cloud Kitchen.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-dvh bg-[#FBF5E6] text-[#1E2622]">
      <div className="mx-auto w-full max-w-3xl">{children}</div>
    </div>
  );
}
