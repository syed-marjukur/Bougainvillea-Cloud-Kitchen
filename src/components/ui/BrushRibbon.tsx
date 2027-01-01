import type { ReactNode } from 'react';
import type { AccentTheme } from '@/types/database';
import { cn } from '@/lib/utils';

interface BrushRibbonProps {
  theme: AccentTheme;
  title: string;
  subtitle?: string | null;
  icon?: ReactNode;
  className?: string;
}

const THEME_CONFIG: Record<
  AccentTheme,
  {
    fill: string;
    shadowFill: string;
    textClass: string;
    subtitleClass: string;
  }
> = {
  saffron: {
    fill: '#F6D251',
    shadowFill: '#E5B62C',
    textClass: 'text-forest',
    subtitleClass: 'text-forest/85',
  },
  magenta: {
    fill: '#DE1F7B',
    shadowFill: '#B81462',
    textClass: 'text-white',
    subtitleClass: 'text-white/95',
  },
  forest: {
    fill: '#0A3B2C',
    shadowFill: '#06261C',
    textClass: 'text-white',
    subtitleClass: 'text-parchment/90',
  },
  purple: {
    fill: '#7B2D9E',
    shadowFill: '#5C1F78',
    textClass: 'text-white',
    subtitleClass: 'text-white/95',
  },
};

export function BrushRibbon({
  theme,
  title,
  subtitle,
  icon,
  className,
}: BrushRibbonProps) {
  const palette = THEME_CONFIG[theme];

  return (
    <div className={cn('inline-flex flex-col items-start gap-1.5', className)}>
      <div className="relative inline-flex items-center px-6 py-2.5 sm:px-8 sm:py-3">
        {/* Organic ragged-edge hand-painted brush stroke SVG */}
        <svg
          viewBox="0 0 360 72"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        >
          {/* Subtle offset paint depth edge */}
          <path
            d="M14 14C62 9 148 11 232 10C284 9 322 12 346 16C350 22 342 29 349 38C354 45 344 54 338 59C292 65 212 63 136 65C74 67 28 63 11 58C4 51 12 43 7 34C2 26 9 19 14 14Z"
            fill={palette.shadowFill}
            opacity="0.35"
            transform="translate(2 3)"
          />
          {/* Main organic brush fill */}
          <path
            d="M11 10C58 5 144 8 228 6C282 5 322 8 345 12C353 18 341 25 349 33C356 41 345 50 339 56C290 62 206 60 128 62C68 64 26 59 9 54C2 46 11 39 5 31C0 22 7 15 11 10Z"
            fill={palette.fill}
          />
          {/* Tiny paint flick droplets at right tail */}
          <circle cx="354" cy="21" r="2.2" fill={palette.fill} />
          <ellipse
            cx="356"
            cy="43"
            rx="3.2"
            ry="1.8"
            transform="rotate(-12 356 43)"
            fill={palette.fill}
          />
          <circle cx="3" cy="48" r="1.8" fill={palette.fill} />
        </svg>

        <h2
          className={cn(
            'relative z-10 flex items-center gap-2.5 font-display text-[1.625rem] leading-[1.15] tracking-[0.01em] sm:text-[2rem]',
            palette.textClass
          )}
        >
          {icon ? (
            <span className="inline-flex shrink-0 items-center" aria-hidden="true">
              {icon}
            </span>
          ) : null}
          <span>{title}</span>
        </h2>
      </div>

      {subtitle ? (
        <p className="pl-2 text-sm font-medium text-ink-muted">{subtitle}</p>
      ) : null}
    </div>
  );
}
