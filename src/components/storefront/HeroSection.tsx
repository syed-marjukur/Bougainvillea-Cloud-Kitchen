'use client';

import {
  ArrowDown,
  Clock,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
} from 'lucide-react';
import { HeroVisualStage } from '@/components/three/HeroVisualStage';
import {
  BougainvilleaClusterSVG,
  ChefToqueSVG,
  DeliveryScooterSVG,
} from '@/components/ui/BotanicalFlourishes';
import { formatCompactHourIST, type KitchenStatus } from '@/lib/time-ist';
import { cn, formatINR } from '@/lib/utils';
import type { StoreSettings } from '@/types/database';

interface HeroSectionProps {
  settings: StoreSettings;
  kitchenStatus: KitchenStatus | null;
}

function formatDisplayPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits || '6000828789';
}

export function HeroSection({ settings, kitchenStatus }: HeroSectionProps) {
  const phoneDigits = settings.whatsapp_number.replace(/\D/g, '') || '916000828789';
  const displayPhone = formatDisplayPhone(phoneDigits);
  const hoursLabel = `${formatCompactHourIST(settings.open_hour_ist)} to ${formatCompactHourIST(settings.close_hour_ist)}`;

  const statusTone =
    kitchenStatus?.state === 'OPEN'
      ? 'bg-status-open-bg text-forest border-leaf/25'
      : kitchenStatus?.state === 'CLOSED_FORCE'
        ? 'bg-status-closed-bg text-status-closed-fg border-chilli/25'
        : 'bg-status-preorder-bg text-status-preorder-fg border-saffron-deep/40';

  const statusDot =
    kitchenStatus?.state === 'OPEN'
      ? 'bg-leaf animate-pulse'
      : kitchenStatus?.state === 'CLOSED_FORCE'
        ? 'bg-chilli'
        : 'bg-saffron-deep';

  return (
    <section
      id="hero"
      className="relative overflow-x-clip pt-4 pb-8 sm:pt-6 sm:pb-10 lg:pt-7 lg:pb-12"
    >
      {/* Top-left Bougainvillea botanical cluster */}
      <div className="pointer-events-none absolute -top-4 -left-4 z-0 w-32 opacity-85 sm:w-44 lg:-top-5 lg:-left-5 lg:w-48 lg:opacity-95">
        <BougainvilleaClusterSVG className="h-auto w-full" />
      </div>

      {/* Subtle warm radial glow behind right 3D stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-12 right-0 -z-10 h-72 w-72 rounded-full bg-saffron/20 blur-3xl sm:h-96 sm:w-96"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top utility row: Live IST Status + Freshly Cooked Always callout */}
        <div className="mb-5 flex flex-col items-end gap-2 sm:mb-8 sm:flex-row sm:items-center sm:justify-between lg:mb-12">
          <div className="sm:pl-36 lg:pl-32">
            {kitchenStatus ? (
              <div
                data-testid="kitchen-status-pill"
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold shadow-sm transition-colors sm:text-sm',
                  statusTone
                )}
                title={kitchenStatus.sublabel}
              >
                <span
                  aria-hidden="true"
                  className={cn('h-2.5 w-2.5 rounded-full', statusDot)}
                />
                <span>{kitchenStatus.label}</span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-full border border-border-warm bg-cream-card/90 px-3.5 py-1.5 text-xs font-semibold text-forest sm:text-sm">
                <Clock className="h-3.5 w-3.5 text-magenta-deep" aria-hidden="true" />
                <span>Daily {hoursLabel} IST</span>
              </div>
            )}
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-border-warm bg-cream-card/90 px-3 py-1 text-xs font-semibold text-forest shadow-sm backdrop-blur-sm sm:px-3.5 sm:py-1.5 sm:text-sm">
            <ChefToqueSVG className="h-5 w-5 text-forest" />
            <span className="font-display text-sm tracking-wide text-forest sm:text-base">
              Freshly Cooked Always
            </span>
            <Heart
              className="h-3.5 w-3.5 fill-magenta text-magenta"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Main 2-column Hero grid */}
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
          {/* Brand Copy Column */}
          <div className="order-2 text-center lg:order-1 lg:col-span-6 lg:pl-14 lg:text-left">
            <div className="relative inline-block">
              <h1
                className="font-display text-forest pb-1 tracking-[-0.01em] drop-shadow-[0_2px_0_rgba(255,253,247,0.9)]"
                style={{
                  fontSize: 'clamp(2.75rem, 6.4vw, 5.15rem)',
                  lineHeight: 1.28,
                }}
              >
                Bougainvillea
              </h1>
              {/* Magenta brush-stroke underline flourish echoing flyer */}
              <svg
                viewBox="0 0 280 18"
                aria-hidden="true"
                focusable="false"
                className="mx-auto mt-1 h-3 w-52 text-magenta sm:w-68 lg:mx-0 lg:w-76"
              >
                <path
                  d="M6 12 C62 3, 185 2, 272 10 C220 15, 92 16, 12 14 Z"
                  fill="currentColor"
                  opacity="0.88"
                />
              </svg>
            </div>

            <p className="mt-2.5 text-sm font-extrabold tracking-[0.26em] text-forest uppercase sm:mt-3 sm:text-base lg:text-lg">
              CLOUD KITCHEN
            </p>

            {/* Good Food ♥ Good Mood */}
            <div className="mt-3 flex items-center justify-center gap-3 lg:justify-start">
              <span
                aria-hidden="true"
                className="h-1 w-8 rounded-full bg-saffron-deep sm:w-12"
              />
              <span className="font-display inline-flex items-center gap-1.5 text-lg text-forest sm:text-xl lg:text-2xl">
                Good Food
                <Heart
                  className="h-4 w-4 fill-magenta text-magenta sm:h-5 sm:w-5"
                  aria-hidden="true"
                />
                Good Mood
              </span>
              <span
                aria-hidden="true"
                className="h-1 w-8 rounded-full bg-saffron-deep sm:w-12"
              />
            </div>

            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-muted sm:text-base lg:mx-0">
              Wholesome homemade thalis, aromatic Kabsa &amp; Kabuli pulaos, slow-cooked
              curries, and Sunday Special dum biryanis delivered fresh along{' '}
              <strong className="font-semibold text-forest">
                {settings.delivery_area_label}
              </strong>
              .
            </p>

            {/* Force-closed notice banner if kitchen is paused */}
            {kitchenStatus?.state === 'CLOSED_FORCE' && (
              <div
                role="alert"
                className="mx-auto mt-4 max-w-md rounded-2xl border border-chilli/30 bg-status-closed-bg px-4 py-3 text-left text-sm text-status-closed-fg lg:mx-0"
              >
                <p className="font-bold">{kitchenStatus.label}</p>
                <p className="mt-0.5 text-xs opacity-90">{kitchenStatus.sublabel}</p>
              </div>
            )}

            {/* Primary CTAs */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <a
                href="#menu-start"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-magenta px-6 py-3 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(222,31,123,0.55)] transition-all hover:-translate-y-0.5 hover:bg-magenta-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest sm:text-base"
              >
                <span>Explore Menu</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>

              <a
                href={`https://wa.me/${phoneDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border-2 border-forest bg-cream-card/90 px-5 py-3 text-sm font-bold text-forest shadow-sm transition-all hover:-translate-y-0.5 hover:bg-forest hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magenta sm:text-base"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                <span>WhatsApp Us</span>
              </a>
            </div>
          </div>

          {/* 3D / 2D Culinary Stage Column */}
          <div className="order-1 lg:order-2 lg:col-span-6">
            <div className="relative mx-auto w-full max-w-[440px] lg:max-w-[540px]">
              <HeroVisualStage className="h-[190px] w-full sm:h-[290px] lg:h-[400px]" />
            </div>
          </div>
        </div>

        {/* Flyer-inspired 3-Pill Info Strip (compact 2+1 on mobile, 3-col on desktop) */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-9 sm:grid-cols-3 sm:gap-4">
          {/* Yellow Phone Pill */}
          <a
            href={`tel:+${phoneDigits}`}
            className="group flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-saffron-deep/50 bg-saffron px-3 py-2 text-forest shadow-sm transition-transform hover:-translate-y-0.5 sm:min-h-[58px] sm:gap-3 sm:px-5 sm:py-2.5"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-saffron transition-transform group-hover:scale-105 sm:h-9 sm:w-9">
              <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 text-left leading-tight">
              <p className="text-[10px] font-bold tracking-wider uppercase opacity-80 sm:text-[11px]">
                Contact
              </p>
              <p className="tabular-price truncate text-xs font-extrabold text-ink sm:text-lg">
                {displayPhone}
              </p>
            </div>
          </a>

          {/* Blush Hours Pill */}
          <div className="flex min-h-[52px] items-center justify-center gap-2 rounded-full border border-blush-deep/60 bg-blush px-3 py-2 text-forest shadow-sm sm:min-h-[58px] sm:gap-3 sm:px-5 sm:py-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-forest text-blush sm:h-9 sm:w-9">
              <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 text-left leading-tight">
              <p className="text-[10px] font-bold tracking-wider uppercase opacity-80 sm:text-[11px]">
                Order Time
              </p>
              <p className="truncate text-xs font-extrabold text-forest sm:text-lg">
                {hoursLabel}
              </p>
            </div>
          </div>

          {/* Yellow Delivery Corridor Pill */}
          <div className="col-span-2 flex min-h-[48px] items-center justify-center gap-2.5 rounded-full border border-saffron-deep/50 bg-saffron px-4 py-2 text-forest shadow-sm sm:col-span-1 sm:min-h-[58px] sm:gap-3 sm:px-5 sm:py-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-chilli text-white sm:h-9 sm:w-9">
              <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            </span>
            <div className="text-left leading-tight">
              <p className="text-[10px] font-bold tracking-wider uppercase opacity-80 sm:text-[11px]">
                Delivery Area
              </p>
              <p className="text-xs font-extrabold text-ink sm:text-[15px]">
                {settings.delivery_area_label}
              </p>
            </div>
          </div>
        </div>

        {/* Vivid Magenta Scooter Ribbon */}
        <div className="mt-3 flex justify-center sm:mt-4">
          <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-2.5 rounded-full bg-magenta px-5 py-2 text-center text-white shadow-[0_10px_24px_-8px_rgba(222,31,123,0.48)] sm:px-7 sm:py-2.5">
            <DeliveryScooterSVG className="h-5 w-7 shrink-0 text-white sm:h-6 sm:w-8" />
            <span className="text-xs font-bold tracking-wide sm:text-base">
              {settings.free_delivery_threshold > 0
                ? `Free delivery above ${formatINR(settings.free_delivery_threshold)}`
                : 'Delivery confirmed directly on WhatsApp'}
            </span>
            <Sparkles className="h-4 w-4 shrink-0 text-saffron" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
}
