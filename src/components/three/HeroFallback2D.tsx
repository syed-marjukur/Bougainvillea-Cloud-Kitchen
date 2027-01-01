import { cn } from '@/lib/utils';

interface HeroFallback2DProps {
  className?: string;
}

export function HeroFallback2D({ className }: HeroFallback2DProps) {
  return (
    <div
      className={cn(
        'relative flex h-full min-h-[260px] w-full items-center justify-center overflow-visible select-none sm:min-h-[320px] lg:min-h-[420px]',
        className
      )}
      aria-hidden="true"
    >
      {/* Warm golden saffron & bougainvillea ambient aura halo */}
      <div
        className="pointer-events-none absolute h-[78%] w-[78%] rounded-full blur-2xl"
        style={{
          background:
            'radial-gradient(circle, rgba(246, 210, 81, 0.38) 0%, rgba(222, 31, 123, 0.16) 46%, rgba(251, 245, 230, 0) 74%)',
        }}
      />

      {/* Soft grounded contact shadow under platter */}
      <div
        className="pointer-events-none absolute bottom-[11%] h-10 w-[68%] max-w-[330px] rounded-full blur-xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(10, 59, 44, 0.32) 0%, rgba(10, 59, 44, 0) 72%)',
        }}
      />

      {/* Drifting CSS bougainvillea petals */}
      <svg
        viewBox="0 0 28 22"
        className="animate-petal-drift pointer-events-none absolute top-[12%] left-[12%] h-7 w-8 drop-shadow-sm"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M3 12C5 4 14 1 24 6C26 14 17 21 7 18C4 17 2 15 3 12Z"
          fill="#DE1F7B"
        />
        <path
          d="M7 13C11 10 16 8 21 8"
          stroke="#F7B2C4"
          strokeWidth="1.2"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>

      <svg
        viewBox="0 0 28 22"
        className="animate-petal-drift-alt pointer-events-none absolute top-[16%] right-[11%] h-6 w-7 drop-shadow-sm"
        style={{ animationDelay: '0.8s' }}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M4 11C6 3 15 2 24 7C25 15 16 20 7 17C4 16 3 14 4 11Z"
          fill="#F7B2C4"
        />
        <path
          d="M8 12C12 9 17 8 22 9"
          stroke="#DE1F7B"
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.45"
        />
      </svg>

      <svg
        viewBox="0 0 28 22"
        className="animate-petal-drift pointer-events-none absolute bottom-[22%] left-[8%] h-5 w-6 drop-shadow-sm"
        style={{ animationDelay: '1.7s' }}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M3 12C5 4 14 2 24 8C24 15 15 20 6 17Z"
          fill="#E01B77"
        />
      </svg>

      <svg
        viewBox="0 0 28 22"
        className="animate-petal-drift-alt pointer-events-none absolute bottom-[18%] right-[10%] h-6 w-7 drop-shadow-sm"
        style={{ animationDelay: '2.3s' }}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M3 12C6 4 16 2 25 8C24 16 14 21 6 17Z"
          fill="#DE1F7B"
        />
      </svg>

      <svg
        viewBox="0 0 24 18"
        className="animate-petal-drift pointer-events-none absolute top-[44%] right-[5%] h-4 w-5 opacity-90"
        style={{ animationDelay: '1.2s' }}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <ellipse cx="12" cy="9" rx="10" ry="6" transform="rotate(-18 12 9)" fill="#F6D251" />
      </svg>

      {/* Centerpiece illustrated brass thali + copper biryani handi */}
      <div className="animate-handi-bob relative z-10 w-[86%] max-w-[380px]">
        <svg
          viewBox="0 0 420 320"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-auto w-full drop-shadow-[0_18px_28px_rgba(10,59,44,0.22)]"
        >
          <defs>
            <linearGradient id="brassRim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F5DC86" />
              <stop offset="45%" stopColor="#D6A94A" />
              <stop offset="80%" stopColor="#F1CF6D" />
              <stop offset="100%" stopColor="#A97926" />
            </linearGradient>
            <radialGradient id="thaliInner" cx="46%" cy="42%" r="60%">
              <stop offset="0%" stopColor="#E6E7E3" />
              <stop offset="68%" stopColor="#C8C9C3" />
              <stop offset="100%" stopColor="#9FA39B" />
            </radialGradient>
            <linearGradient id="handiBody" x1="15%" y1="15%" x2="88%" y2="85%">
              <stop offset="0%" stopColor="#C96B3B" />
              <stop offset="42%" stopColor="#9F4824" />
              <stop offset="85%" stopColor="#6D2D15" />
              <stop offset="100%" stopColor="#58230F" />
            </linearGradient>
            <linearGradient id="lidBrass" x1="10%" y1="10%" x2="90%" y2="90%">
              <stop offset="0%" stopColor="#FCE9A5" />
              <stop offset="48%" stopColor="#DFB459" />
              <stop offset="100%" stopColor="#B8862B" />
            </linearGradient>
            <radialGradient id="riceDome" cx="45%" cy="38%" r="60%">
              <stop offset="0%" stopColor="#FFF7DF" />
              <stop offset="55%" stopColor="#F7D56D" />
              <stop offset="100%" stopColor="#DF9F2C" />
            </radialGradient>
            <radialGradient id="dalGrad" cx="42%" cy="38%" r="60%">
              <stop offset="0%" stopColor="#F8CF4B" />
              <stop offset="100%" stopColor="#C98316" />
            </radialGradient>
            <radialGradient id="curryGrad" cx="40%" cy="38%" r="60%">
              <stop offset="0%" stopColor="#CE4F24" />
              <stop offset="100%" stopColor="#7C220D" />
            </radialGradient>
            <radialGradient id="mintGrad" cx="42%" cy="38%" r="60%">
              <stop offset="0%" stopColor="#5AA95F" />
              <stop offset="100%" stopColor="#1B5E31" />
            </radialGradient>
          </defs>

          {/* Soft rising aroma wisps */}
          <g className="animate-aroma-float" style={{ animationDelay: '0s' }}>
            <ellipse cx="186" cy="76" rx="14" ry="18" fill="#FFFDF7" opacity="0.58" />
          </g>
          <g className="animate-aroma-float" style={{ animationDelay: '1.2s' }}>
            <ellipse cx="216" cy="58" rx="18" ry="22" fill="#FFFDF7" opacity="0.48" />
          </g>
          <g className="animate-aroma-float" style={{ animationDelay: '2.1s' }}>
            <ellipse cx="238" cy="82" rx="12" ry="15" fill="#FFFDF7" opacity="0.42" />
          </g>

          {/* Elevated brass thali rim base */}
          <ellipse cx="210" cy="222" rx="164" ry="68" fill="#8C631D" opacity="0.9" />
          <ellipse cx="210" cy="210" rx="166" ry="68" fill="url(#brassRim)" />
          <ellipse cx="210" cy="208" rx="146" ry="56" fill="url(#thaliInner)" />
          <ellipse
            cx="210"
            cy="208"
            rx="146"
            ry="56"
            stroke="#FFF4CF"
            strokeWidth="2"
            opacity="0.55"
          />

          {/* Katori 1 — Saffron Dal (left) */}
          <g transform="translate(88 188)">
            <ellipse cx="32" cy="30" rx="31" ry="16" fill="#6F511A" opacity="0.3" />
            <path d="M2 16C2 32 14 40 32 40C50 40 62 32 62 16" fill="url(#brassRim)" />
            <ellipse cx="32" cy="16" rx="30" ry="13" fill="url(#brassRim)" />
            <ellipse cx="32" cy="16" rx="25" ry="10.2" fill="url(#dalGrad)" />
            <circle cx="24" cy="14" r="2.2" fill="#9E2A1C" opacity="0.7" />
            <ellipse cx="38" cy="15" rx="3.4" ry="1.8" fill="#2E7D32" />
          </g>

          {/* Katori 2 — Mint Chutney (front-left/center) */}
          <g transform="translate(154 226)">
            <ellipse cx="28" cy="26" rx="27" ry="14" fill="#6F511A" opacity="0.28" />
            <path d="M2 14C2 28 12 36 28 36C44 36 54 28 54 14" fill="url(#brassRim)" />
            <ellipse cx="28" cy="14" rx="26" ry="11.5" fill="url(#brassRim)" />
            <ellipse cx="28" cy="14" rx="21.5" ry="9" fill="url(#mintGrad)" />
            <circle cx="25" cy="12" r="2.1" fill="#CBE7BD" opacity="0.65" />
          </g>

          {/* Katori 3 — Rich Chicken Curry (right) */}
          <g transform="translate(274 188)">
            <ellipse cx="32" cy="30" rx="31" ry="16" fill="#6F511A" opacity="0.3" />
            <path d="M2 16C2 32 14 40 32 40C50 40 62 32 62 16" fill="url(#brassRim)" />
            <ellipse cx="32" cy="16" rx="30" ry="13" fill="url(#brassRim)" />
            <ellipse cx="32" cy="16" rx="25" ry="10.2" fill="url(#curryGrad)" />
            <ellipse cx="24" cy="14" rx="4.2" ry="2.2" fill="#E37C3A" opacity="0.8" />
            <circle cx="38" cy="16" r="2.4" fill="#E37C3A" opacity="0.65" />
            <circle cx="33" cy="12" r="1.8" fill="#52B757" />
          </g>

          {/* Central Biryani Handi Pot */}
          <g transform="translate(130 98)">
            {/* Contact shadow inside thali */}
            <ellipse cx="80" cy="116" rx="68" ry="24" fill="#0A3B2C" opacity="0.28" />

            {/* Rounded copper-brass pot body */}
            <path
              d="M18 62C8 94 28 124 80 124C132 124 152 94 142 62C136 46 122 36 80 36C38 36 24 46 18 62Z"
              fill="url(#handiBody)"
            />

            {/* Decorative forest-green & saffron painted band */}
            <path
              d="M19 72C40 88 120 88 141 72"
              stroke="#0A3B2C"
              strokeWidth="7"
              strokeLinecap="round"
              opacity="0.88"
            />
            <path
              d="M23 72C44 85 116 85 137 72"
              stroke="#F6D251"
              strokeWidth="1.8"
              strokeDasharray="4 6"
              strokeLinecap="round"
              opacity="0.85"
            />

            {/* Specular copper highlight */}
            <ellipse cx="44" cy="70" rx="10" ry="20" transform="rotate(-18 44 70)" fill="#FFF2DC" opacity="0.22" />

            {/* Brass neck collar */}
            <ellipse cx="80" cy="44" rx="54" ry="18" fill="url(#brassRim)" />
            <ellipse cx="80" cy="44" rx="46" ry="14" fill="#5E2712" />

            {/* Saffron-tinted biryani rice dome */}
            <ellipse cx="80" cy="42" rx="44" ry="16" fill="url(#riceDome)" />
            {/* Tiny cilantro garnish & saffron strands */}
            <circle cx="64" cy="39" r="2.6" fill="#2E7D32" />
            <circle cx="88" cy="36" r="2.4" fill="#2E7D32" />
            <circle cx="76" cy="46" r="2.2" fill="#14533D" />
            <circle cx="96" cy="43" r="2.1" fill="#DE1F7B" opacity="0.7" />
            <path d="M56 44C61 42 66 43 70 41" stroke="#D96B16" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M84 44C89 43 93 41 99 42" stroke="#D96B16" strokeWidth="1.6" strokeLinecap="round" />

            {/* Slightly tilted floating brass lid */}
            <g transform="translate(88 -4) rotate(13)">
              <ellipse cx="0" cy="18" rx="46" ry="13" fill="#B68329" />
              <ellipse cx="0" cy="14" rx="46" ry="13" fill="url(#lidBrass)" />
              <path d="M-38 14C-34 -8 34 -8 38 14" fill="url(#lidBrass)" />
              <ellipse cx="-14" cy="4" rx="12" ry="4" transform="rotate(-14 -14 4)" fill="#FFFDF5" opacity="0.45" />
              <circle cx="0" cy="-4" r="6" fill="url(#brassRim)" />
              <circle cx="-1.5" cy="-5.5" r="2" fill="#FFFDF5" opacity="0.7" />
            </g>
          </g>

          {/* Foreground tiny bougainvillea garnish bloom resting beside thali */}
          <g transform="translate(324 238) scale(0.58)">
            <ellipse cx="-14" cy="-8" rx="14" ry="9" transform="rotate(-26 -14 -8)" fill="#DE1F7B" />
            <ellipse cx="14" cy="-8" rx="14" ry="9" transform="rotate(28 14 -8)" fill="#F7B2C4" />
            <ellipse cx="0" cy="13" rx="12" ry="14" fill="#E01B77" />
            <circle cx="0" cy="1" r="3" fill="#F6D251" />
          </g>
        </svg>
      </div>
    </div>
  );
}
