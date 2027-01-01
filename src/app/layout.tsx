import type { Metadata, Viewport } from 'next';
import { Pacifico, Plus_Jakarta_Sans } from 'next/font/google';
import { ToastProvider } from '@/components/ui/ToastProvider';
import {
  BRAND_NAME,
  DELIVERY_AREA_LABEL,
  DEFAULT_FREE_DELIVERY_MIN,
} from '@/lib/constants';
import './globals.css';

const pacifico = Pacifico({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-pacifico',
  display: 'swap',
});

const plusJakartaSans = Plus_Jakarta_Sans({
  weight: ['400', '500', '600', '700', '800'],
  subsets: ['latin'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: `${BRAND_NAME} — Freshly Cooked Homemade Food | Jorhat to Dergaon`,
  description: `Good Food, Good Mood! Order freshly cooked homemade Snacks, Thali, Pulao & Fried Rice, Curries, and Sunday Special Chicken Biryani from ${BRAND_NAME}. Delivering across ${DELIVERY_AREA_LABEL}. Free delivery above ₹${DEFAULT_FREE_DELIVERY_MIN}. WhatsApp +91 6000828789.`,
  keywords: [
    'Bougainvillea Cloud Kitchen',
    'Jorhat cloud kitchen',
    'Dergaon home food delivery',
    'Jorhat Bypass to Dergaon food',
    'homemade thali Jorhat',
    'chicken biryani Sunday special Jorhat',
    'Kabsa Pulao Jorhat',
    'Assamese homemade food',
  ],
  openGraph: {
    title: `${BRAND_NAME} — Freshly Cooked Homemade Food`,
    description: `Real ingredients, homemade taste with love. Delivering ${DELIVERY_AREA_LABEL}, 9 AM – 9 PM IST. Free delivery above ₹${DEFAULT_FREE_DELIVERY_MIN}. Order on WhatsApp +91 6000828789.`,
    type: 'website',
    locale: 'en_IN',
    siteName: BRAND_NAME,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${BRAND_NAME} — Good Food, Good Mood`,
    description: `Freshly cooked homemade food from ${DELIVERY_AREA_LABEL}. Free delivery above ₹${DEFAULT_FREE_DELIVERY_MIN}. WhatsApp +91 6000828789.`,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: '#0A3B2C',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${pacifico.variable} ${plusJakartaSans.variable}`}
    >
      <body className="bg-parchment-grain text-ink font-sans antialiased overflow-x-clip min-h-dvh">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
