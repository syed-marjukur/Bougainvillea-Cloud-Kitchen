'use client';

import Link from 'next/link';
import {
  Heart,
  Leaf,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { FooterBrushWaveSVG } from '@/components/ui/BotanicalFlourishes';
import type { StoreSettings } from '@/types/database';

interface FooterProps {
  settings: StoreSettings;
}

const TRUST_PILLARS = [
  {
    icon: Leaf,
    title: 'Quality Ingredients',
    detail: 'Fresh whole spices & handpicked produce daily',
  },
  {
    icon: Heart,
    title: 'Homemade Taste',
    detail: 'Slow-cooked comfort recipes made with love',
  },
  {
    icon: ShieldCheck,
    title: 'Hygienic & Fresh',
    detail: 'Clean cloud kitchen, cooked to order every time',
  },
] as const;

export function Footer({ settings }: FooterProps) {
  const phoneDigits = settings.whatsapp_number.replace(/\D/g, '') || '916000828789';
  const displayPhone =
    phoneDigits.length === 12 && phoneDigits.startsWith('91')
      ? `+91 ${phoneDigits.slice(2)}`
      : `+${phoneDigits}`;

  return (
    <footer className="mt-14 pb-24 sm:mt-18 md:pb-10">
      {/* Heritage Closing Quote Band */}
      <div className="mx-auto max-w-5xl px-4 pb-8 text-center sm:px-6">
        <p className="font-display text-2xl leading-snug text-purple sm:text-3xl">
          Real Ingredients, Homemade Taste With Love{' '}
          <Heart
            className="inline h-5 w-5 fill-magenta text-magenta align-middle sm:h-6 sm:w-6"
            aria-hidden="true"
          />
        </p>
        <p className="mt-2 text-xs font-medium text-ink-muted sm:text-sm">
          Serving warm, freshly prepared meals across {settings.delivery_area_label}
        </p>
      </div>

      {/* Organic Forest-Green Brush Wave Edge */}
      <div className="w-full overflow-hidden leading-none">
        <FooterBrushWaveSVG className="block h-8 w-full text-forest sm:h-11" />
      </div>

      {/* Deep Forest Trust Band */}
      <div className="bg-forest text-parchment">
        <div className="mx-auto max-w-7xl px-4 pt-8 pb-10 sm:px-6 lg:px-8">
          {/* 3 Trust Pillars */}
          <div className="grid grid-cols-1 gap-6 border-b border-parchment/15 pb-8 sm:grid-cols-3 sm:gap-4 sm:divide-x sm:divide-parchment/20">
            {TRUST_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="flex flex-col items-center px-4 text-center"
                >
                  <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-parchment/12 text-saffron">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="text-base font-bold text-parchment">
                    {pillar.title}
                  </h3>
                  <p className="mt-1 max-w-[230px] text-xs text-parchment/80 sm:text-[13px]">
                    {pillar.detail}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Bottom brand & meta row */}
          <div className="mt-7 flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
            <div>
              <p className="font-display text-2xl text-parchment">
                Bougainvillea
              </p>
              <p className="text-[11px] font-bold tracking-[0.22em] text-saffron uppercase">
                CLOUD KITCHEN
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-parchment/90 sm:text-sm">
              <a
                href={`tel:${displayPhone.replace(/\s/g, '')}`}
                className="inline-flex items-center gap-1.5 font-semibold hover:text-saffron"
              >
                <Phone className="h-3.5 w-3.5 text-saffron" aria-hidden="true" />
                <span className="tabular-price">{displayPhone}</span>
              </a>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-saffron" aria-hidden="true" />
                <span>{settings.delivery_area_label}</span>
              </span>
            </div>

            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border border-parchment/25 px-3.5 py-1.5 text-xs font-semibold text-parchment/80 transition-colors hover:border-saffron hover:text-saffron"
            >
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Kitchen Admin</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
