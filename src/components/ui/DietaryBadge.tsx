import { DIETARY_BADGE_MODE } from '@/lib/constants';
import type { DietaryType } from '@/types/database';
import { cn } from '@/lib/utils';

interface DietaryBadgeProps {
  type: DietaryType;
  showLabel?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

const BADGE_META: Record<
  DietaryType,
  {
    label: string;
    shortLabel: string;
    stroke: string;
    textClass: string;
    shape: 'dot' | 'triangle';
  }
> = {
  veg: {
    label: 'Vegetarian',
    shortLabel: 'Veg',
    stroke: '#156B33',
    textClass: 'text-fssai-veg',
    shape: 'dot',
  },
  egg: {
    label: 'Contains Egg',
    shortLabel: 'Egg',
    stroke: DIETARY_BADGE_MODE === 'strict_fssai' ? '#B81D24' : '#9A5B00',
    textClass:
      DIETARY_BADGE_MODE === 'strict_fssai'
        ? 'text-fssai-nonveg'
        : 'text-fssai-egg',
    shape: DIETARY_BADGE_MODE === 'strict_fssai' ? 'triangle' : 'dot',
  },
  non_veg: {
    label: 'Non-Vegetarian',
    shortLabel: 'Non-Veg',
    stroke: '#B81D24',
    textClass: 'text-fssai-nonveg',
    shape: 'triangle',
  },
};

export function DietaryBadge({
  type,
  showLabel = false,
  size = 'md',
  className,
}: DietaryBadgeProps) {
  const meta = BADGE_META[type];
  const dimension = size === 'sm' ? 14 : 16;

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 align-middle',
        className
      )}
      aria-label={meta.label}
      title={meta.label}
    >
      <svg
        width={dimension}
        height={dimension}
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="14"
          height="14"
          rx="2.5"
          fill="#FFFDF7"
          stroke={meta.stroke}
          strokeWidth="1.6"
        />
        {meta.shape === 'dot' ? (
          <circle cx="8" cy="8" r="3.6" fill={meta.stroke} />
        ) : (
          <path d="M8 4L12.3 11.4H3.7L8 4Z" fill={meta.stroke} />
        )}
      </svg>
      {(showLabel || (type === 'egg' && DIETARY_BADGE_MODE === 'strict_fssai')) && (
        <span
          className={cn(
            'font-semibold leading-none tracking-wide',
            size === 'sm' ? 'text-[11px]' : 'text-xs',
            meta.textClass
          )}
        >
          {meta.shortLabel}
        </span>
      )}
    </span>
  );
}
