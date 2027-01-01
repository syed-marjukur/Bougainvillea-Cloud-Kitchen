import { cn } from '@/lib/utils';

interface FlourishProps {
  className?: string;
}

export function BougainvilleaClusterSVG({ className }: FlourishProps) {
  return (
    <svg
      viewBox="0 0 180 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={cn('pointer-events-none select-none', className)}
    >
      {/* Veined forest & bright leaves */}
      <g>
        <path
          d="M18 92C2 72 8 38 38 30C44 58 38 82 18 92Z"
          fill="#14533D"
        />
        <path
          d="M21 86C24 68 28 52 35 36"
          stroke="#72B964"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M66 36C74 12 104 4 124 22C108 42 84 48 66 36Z"
          fill="#2E7D32"
        />
        <path
          d="M72 34C88 29 102 26 116 23"
          stroke="#A8DF8E"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M96 98C122 86 154 96 164 124C134 134 108 122 96 98Z"
          fill="#0A3B2C"
        />
        <path
          d="M104 102C122 108 138 114 156 121"
          stroke="#4F9D53"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M36 106C28 124 44 144 68 140C68 120 56 106 36 106Z"
          fill="#2E7D32"
        />
      </g>

      {/* Primary bloom 1 (top-left hot magenta) */}
      <g transform="translate(56 60)">
        <ellipse cx="-18" cy="-14" rx="18" ry="13" transform="rotate(-32 -18 -14)" fill="#DE1F7B" />
        <ellipse cx="18" cy="-12" rx="18" ry="13" transform="rotate(28 18 -12)" fill="#E01B77" />
        <ellipse cx="0" cy="18" rx="16" ry="19" fill="#C41669" />
        <ellipse cx="-16" cy="-13" rx="10" ry="6" transform="rotate(-32 -16 -13)" fill="#F7B2C4" opacity="0.4" />
        <circle cx="-2" cy="-2" r="2.6" fill="#FBF5E6" />
        <circle cx="4" cy="1" r="2.3" fill="#F6D251" />
        <circle cx="0" cy="5" r="2.2" fill="#FBF5E6" />
      </g>

      {/* Bloom 2 (upper-right blush vivid) */}
      <g transform="translate(106 52) scale(0.84)">
        <ellipse cx="-16" cy="-12" rx="17" ry="12" transform="rotate(-24 -16 -12)" fill="#E01B77" />
        <ellipse cx="17" cy="-10" rx="17" ry="12" transform="rotate(34 17 -10)" fill="#F24B96" />
        <ellipse cx="2" cy="17" rx="15" ry="17" fill="#DE1F7B" />
        <circle cx="-1" cy="0" r="2.5" fill="#FBF5E6" />
        <circle cx="5" cy="3" r="2.1" fill="#F6D251" />
      </g>

      {/* Bloom 3 (lower-center deep rose) */}
      <g transform="translate(80 96) scale(0.76)">
        <ellipse cx="-16" cy="-10" rx="16" ry="11" transform="rotate(-20 -16 -10)" fill="#F7B2C4" />
        <ellipse cx="15" cy="-10" rx="16" ry="11" transform="rotate(26 15 -10)" fill="#DE1F7B" />
        <ellipse cx="0" cy="15" rx="14" ry="16" fill="#E01B77" />
        <circle cx="0" cy="1" r="2.6" fill="#F6D251" />
        <circle cx="4" cy="-3" r="2" fill="#FBF5E6" />
      </g>

      {/* Loose floating petals */}
      <ellipse cx="144" cy="34" rx="9" ry="5" transform="rotate(-38 144 34)" fill="#F7B2C4" />
      <ellipse cx="156" cy="70" rx="8" ry="4.5" transform="rotate(24 156 70)" fill="#DE1F7B" />
      <ellipse cx="22" cy="126" rx="7" ry="4" transform="rotate(-18 22 126)" fill="#F6D251" opacity="0.9" />
    </svg>
  );
}

export function SpiceDividerSVG({ className }: FlourishProps) {
  return (
    <svg
      viewBox="0 0 360 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={cn('pointer-events-none select-none', className)}
    >
      {/* Left tapered brush stroke */}
      <path
        d="M12 22C48 18 92 20 132 22C92 24 48 26 12 22Z"
        fill="#E5B62C"
        opacity="0.7"
      />
      {/* Right tapered brush stroke */}
      <path
        d="M348 22C312 18 268 20 228 22C268 24 312 26 348 22Z"
        fill="#E5B62C"
        opacity="0.7"
      />
      {/* Sweeping leaf sprigs */}
      <path
        d="M168 22C156 12 144 10 136 16C146 22 158 24 168 22Z"
        fill="#2E7D32"
      />
      <path
        d="M192 22C204 12 216 10 224 16C214 22 202 24 192 22Z"
        fill="#2E7D32"
      />
      {/* Star anise / flower centerpiece */}
      <g transform="translate(180 22)">
        <path
          d="M0 -11L2.6 -3.5L10.5 -3.4L4.2 1.4L6.5 9L0 4.6L-6.5 9L-4.2 1.4L-10.5 -3.4L-2.6 -3.5L0 -11Z"
          fill="#DE1F7B"
        />
        <circle cx="0" cy="0" r="2.6" fill="#F6D251" />
      </g>
      {/* Cardamom pods */}
      <ellipse cx="150" cy="30" rx="5.5" ry="3" transform="rotate(18 150 30)" fill="#7DA84C" />
      <ellipse cx="210" cy="30" rx="5.5" ry="3" transform="rotate(-18 210 30)" fill="#7DA84C" />
      {/* Tiny peppercorns */}
      <circle cx="122" cy="14" r="1.8" fill="#0A3B2C" opacity="0.6" />
      <circle cx="238" cy="14" r="1.8" fill="#0A3B2C" opacity="0.6" />
    </svg>
  );
}

export function FooterBrushWaveSVG({ className }: FlourishProps) {
  return (
    <svg
      viewBox="0 0 1440 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={cn('pointer-events-none block h-8 w-full sm:h-11', className)}
    >
      <path
        d="M0 24C64 14 112 31 182 22C258 12 324 27 408 18C486 10 554 26 632 19C718 11 790 29 874 20C952 12 1030 28 1110 18C1186 9 1252 25 1330 17C1378 12 1412 20 1440 16V44H0V24Z"
        fill="#0A3B2C"
      />
      <path
        d="M0 29C78 21 154 34 240 26C330 18 418 33 520 24C626 15 712 32 820 25C922 18 1020 33 1134 23C1242 14 1344 29 1440 21V44H0V29Z"
        fill="#0A3B2C"
      />
    </svg>
  );
}

export function DeliveryScooterSVG({ className }: FlourishProps) {
  return (
    <svg
      viewBox="0 0 32 22"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={cn('shrink-0', className)}
    >
      {/* Delivery box */}
      <rect x="2" y="4" width="9" height="8" rx="1.5" fill="currentColor" opacity="0.95" />
      {/* Seat & body */}
      <path
        d="M11 11H16.5L19.5 6.5H23.5L25 11.5L27 14.5H12.5L11 11Z"
        fill="currentColor"
      />
      {/* Handlebar */}
      <path
        d="M21 5.5H24.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Wheels */}
      <circle cx="9.5" cy="17.5" r="3" stroke="currentColor" strokeWidth="2" />
      <circle cx="24" cy="17.5" r="3" stroke="currentColor" strokeWidth="2" />
      {/* Speed lines */}
      <path
        d="M0 14.5H4.5M1.5 17.5H5"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}

export function ChefToqueSVG({ className }: FlourishProps) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={cn('shrink-0', className)}
    >
      <path
        d="M8.5 15.5C6 15.5 4.2 13.5 4.5 11C4.8 8.7 6.8 7 9.1 7.2C10.1 4.9 12.4 3.5 14.9 3.8C17.2 4.1 19 5.6 19.7 7.6C22 7.4 23.9 9.2 23.9 11.5C23.9 13.7 22.1 15.5 19.9 15.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8 15.5V22C8 22.8 8.7 23.5 9.5 23.5H18.5C19.3 23.5 20 22.8 20 22V15.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 19.5H19.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SunburstSVG({ className }: FlourishProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
      className={cn('shrink-0', className)}
    >
      <circle cx="12" cy="12" r="4.5" fill="currentColor" />
      <g stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
        <path d="M12 2.2V5" />
        <path d="M12 19V21.8" />
        <path d="M2.2 12H5" />
        <path d="M19 12H21.8" />
        <path d="M5.1 5.1L7.1 7.1" />
        <path d="M16.9 16.9L18.9 18.9" />
        <path d="M18.9 5.1L16.9 7.1" />
        <path d="M7.1 16.9L5.1 18.9" />
      </g>
    </svg>
  );
}
