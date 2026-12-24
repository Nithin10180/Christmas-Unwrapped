import { memo } from 'react';

interface ChristmasBackgroundProps {
  dimmed?: boolean;
  zoomed?: boolean;
}

const STARS = [
  { x: 6, y: 8, r: 1.4, dur: '3.6s', delay: '0.2s', glint: true },
  { x: 14, y: 18, r: 1.0, dur: '4.5s', delay: '1.1s', glint: false },
  { x: 22, y: 6, r: 1.6, dur: '3.1s', delay: '0.7s', glint: true },
  { x: 31, y: 14, r: 0.9, dur: '5.2s', delay: '2.0s', glint: false },
  { x: 39, y: 5, r: 1.2, dur: '3.9s', delay: '0.4s', glint: false },
  { x: 47, y: 11, r: 1.5, dur: '4.2s', delay: '1.5s', glint: true },
  { x: 55, y: 4, r: 1.0, dur: '4.8s', delay: '0.9s', glint: false },
  { x: 63, y: 15, r: 1.3, dur: '3.4s', delay: '2.4s', glint: false },
  { x: 71, y: 7, r: 1.1, dur: '5.0s', delay: '1.2s', glint: false },
  { x: 78, y: 20, r: 1.4, dur: '3.8s', delay: '0.3s', glint: true },
  { x: 86, y: 9, r: 1.0, dur: '4.6s', delay: '1.8s', glint: false },
  { x: 93, y: 17, r: 1.2, dur: '3.7s', delay: '0.5s', glint: false },
  { x: 10, y: 27, r: 0.9, dur: '4.9s', delay: '2.2s', glint: false },
  { x: 26, y: 24, r: 1.1, dur: '3.3s', delay: '1.4s', glint: false },
  { x: 43, y: 22, r: 0.8, dur: '5.1s', delay: '0.8s', glint: false },
  { x: 59, y: 26, r: 1.1, dur: '4.0s', delay: '1.9s', glint: false },
  { x: 73, y: 29, r: 0.9, dur: '4.4s', delay: '2.7s', glint: false },
  { x: 89, y: 28, r: 1.0, dur: '3.5s', delay: '1.0s', glint: false },
  { x: 18, y: 34, r: 0.8, dur: '4.7s', delay: '0.6s', glint: false },
  { x: 51, y: 32, r: 0.9, dur: '3.9s', delay: '2.5s', glint: false },
  { x: 82, y: 35, r: 0.8, dur: '5.3s', delay: '1.6s', glint: false },
  { x: 35, y: 30, r: 1.2, dur: '4.1s', delay: '0.1s', glint: false },
  { x: 67, y: 23, r: 1.3, dur: '3.6s', delay: '1.3s', glint: true },
  { x: 95, y: 5, r: 1.1, dur: '4.3s', delay: '0.4s', glint: false },
];

export const ChristmasBackground = memo(function ChristmasBackground({
  dimmed = false,
  zoomed = false,
}: ChristmasBackgroundProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Layer 1: Midnight sky backdrop with warm horizon glow */}
      <div
        className="absolute inset-0 transition-transform duration-1000 ease-out"
        style={{
          background:
            'radial-gradient(ellipse 80% 52% at 78% 12%, rgba(44, 82, 134, 0.36), transparent 62%), radial-gradient(ellipse 70% 42% at 50% 82%, rgba(28, 66, 114, 0.45), transparent 72%), linear-gradient(180deg, #040D20 0%, #07152E 34%, #0C2346 66%, #13365E 100%)',
          transform: zoomed ? 'scale(1.035)' : 'scale(1)',
        }}
      />

      {/* Layer 1b: Subtle twinkling starfield across any aspect ratio */}
      <svg
        className="absolute inset-0 h-[55%] w-full"
        viewBox="0 0 100 50"
        preserveAspectRatio="none"
      >
        {STARS.map((s, idx) =>
          s.glint ? (
            <g
              key={idx}
              className="anim-twinkle"
              style={
                {
                  '--tw-dur': s.dur,
                  '--tw-delay': s.delay,
                } as React.CSSProperties
              }
            >
              <circle cx={s.x} cy={s.y} r={s.r * 0.28} fill="#FFF8EB" opacity="0.95" />
              <line
                x1={s.x - s.r * 0.85}
                y1={s.y}
                x2={s.x + s.r * 0.85}
                y2={s.y}
                stroke="#F4D58D"
                strokeWidth="0.09"
                opacity="0.72"
              />
              <line
                x1={s.x}
                y1={s.y - s.r * 0.85}
                x2={s.x}
                y2={s.y + s.r * 0.85}
                stroke="#F4D58D"
                strokeWidth="0.09"
                opacity="0.72"
              />
            </g>
          ) : (
            <circle
              key={idx}
              cx={s.x}
              cy={s.y}
              r={s.r * 0.2}
              fill={idx % 3 === 0 ? '#C9E9FF' : '#FFF8EB'}
              className="anim-twinkle"
              style={
                {
                  '--tw-dur': s.dur,
                  '--tw-delay': s.delay,
                } as React.CSSProperties
              }
            />
          )
        )}
      </svg>

      {/* Layer 1c: Glowing crescent moon anchored responsively so mobile & desktop always frame it */}
      <div className="absolute right-[5%] top-[max(1.2rem,env(safe-area-inset-top))] h-16 w-16 sm:right-[7%] sm:top-[5%] sm:h-24 sm:w-24 lg:h-28 lg:w-28">
        <div
          className="absolute -inset-8 rounded-full opacity-65 sm:-inset-12"
          style={{
            background:
              'radial-gradient(circle, rgba(244, 213, 141, 0.32) 0%, rgba(201, 233, 255, 0.14) 38%, transparent 72%)',
          }}
        />
        <svg viewBox="0 0 100 100" className="relative h-full w-full drop-shadow-[0_0_18px_rgba(255,245,214,0.65)]">
          <defs>
            <linearGradient id="moonGrad" x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor="#FFFDF5" />
              <stop offset="58%" stopColor="#F9EBC4" />
              <stop offset="100%" stopColor="#E6C984" />
            </linearGradient>
          </defs>
          <path
            d="M66 15 A37 37 0 1 0 85 68 A30 30 0 1 1 66 15 Z"
            fill="url(#moonGrad)"
          />
          <circle cx="37" cy="40" r="3.4" fill="#E3C47C" opacity="0.28" />
          <circle cx="44" cy="64" r="2.2" fill="#E3C47C" opacity="0.22" />
          <circle cx="29" cy="54" r="1.8" fill="#E3C47C" opacity="0.2" />
        </svg>
      </div>

      {/* Layer 2: Soft moving winter clouds */}
      <svg
        className="anim-cloud-a absolute left-[-10%] top-[6%] h-[20%] w-[120%] opacity-45"
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="cloudGradA" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5D84B4" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#16355F" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M0 120 Q90 60 190 88 Q270 30 390 70 Q480 42 570 92 Q660 66 750 112 L750 220 L0 220 Z"
          fill="url(#cloudGradA)"
        />
        <path
          d="M780 128 Q890 52 1020 82 Q1120 34 1250 76 Q1350 56 1440 96 L1440 220 L780 220 Z"
          fill="url(#cloudGradA)"
        />
      </svg>
      <svg
        className="anim-cloud-b absolute left-[-8%] top-[14%] h-[18%] w-[116%] opacity-35"
        viewBox="0 0 1440 200"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="cloudGradB" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8DB4DD" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#102D52" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M160 110 Q270 46 390 78 Q500 22 650 72 Q770 48 890 98 L890 200 L160 200 Z"
          fill="url(#cloudGradB)"
        />
        <path
          d="M960 115 Q1070 58 1190 86 Q1280 48 1390 92 L1440 110 L1440 200 L960 200 Z"
          fill="url(#cloudGradB)"
        />
      </svg>

      {/* Layer 3, 4 & 5: Parallax mountain range, village, cottages, chimney smoke, fairy lights & illuminated pines */}
      <div
        className="absolute inset-x-0 bottom-0 h-[56%] transition-transform duration-1000 ease-out sm:h-[60%] lg:h-[64%]"
        style={{ transform: zoomed ? 'scale(1.045) translateY(1%)' : 'scale(1)' }}
      >
        {/* Distant snow-capped alpine mountains */}
        <svg
          className="absolute inset-x-0 bottom-[6%] h-[88%] w-full"
          viewBox="0 0 1600 560"
          preserveAspectRatio="xMidYMax slice"
        >
          <defs>
            <linearGradient id="mtnFar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#264D7C" />
              <stop offset="55%" stopColor="#122B4E" />
              <stop offset="100%" stopColor="#091C39" />
            </linearGradient>
            <linearGradient id="mtnSnow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#DCEEFD" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#89B4D8" stopOpacity="0.62" />
            </linearGradient>
            <linearGradient id="mtnNear" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B3E68" />
              <stop offset="68%" stopColor="#0E2544" />
              <stop offset="100%" stopColor="#091A34" />
            </linearGradient>
            <linearGradient id="hillSnow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#DCEFFE" />
              <stop offset="32%" stopColor="#B2D4EF" />
              <stop offset="72%" stopColor="#6B95BD" />
              <stop offset="100%" stopColor="#3B6289" />
            </linearGradient>
            <linearGradient id="hillMid" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C4E1F7" />
              <stop offset="55%" stopColor="#7EA5CA" />
              <stop offset="100%" stopColor="#345A80" />
            </linearGradient>
          </defs>

          {/* Back alpine range */}
          <path
            d="M0 390 L130 220 L250 320 L405 145 L555 295 L695 190 L850 285 L1005 130 L1165 268 L1315 162 L1470 280 L1600 215 L1600 560 L0 560 Z"
            fill="url(#mtnFar)"
          />
          {/* Moonlit snow ridges on far peaks */}
          <path d="M405 145 L465 206 L432 212 L408 192 L378 214 L348 208 Z" fill="url(#mtnSnow)" opacity="0.7" />
          <path d="M1005 130 L1070 198 L1035 204 L1008 180 L974 202 L948 196 Z" fill="url(#mtnSnow)" opacity="0.75" />
          <path d="M1315 162 L1375 218 L1342 222 L1318 204 L288 220 Z" fill="none" />
          <path d="M1315 162 L1375 218 L1342 222 L1318 204 L1288 220 L1266 212 Z" fill="url(#mtnSnow)" opacity="0.65" />
          <path d="M695 190 L748 238 L718 242 L696 226 L665 240 Z" fill="url(#mtnSnow)" opacity="0.58" />
          <path d="M130 220 L182 268 L152 272 L132 254 L102 270 Z" fill="url(#mtnSnow)" opacity="0.55" />

          {/* Secondary misty ridge */}
          <path
            d="M0 365 Q180 288 380 342 Q590 280 790 338 Q1020 278 1240 334 Q1420 286 1600 340 L1600 560 L0 560 Z"
            fill="url(#mtnNear)"
          />

          {/* Distant frosted pine treeline silhouettes */}
          <g fill="#0E2E3B" opacity="0.92">
            {[
              40, 82, 128, 175, 224, 290, 342, 412, 470, 540, 610, 675, 750, 822, 895, 960, 1020,
              1090, 1152, 1218, 1280, 1345, 1412, 1478, 1545,
            ].map((tx, i) => {
              const h = 38 + ((i * 19) % 28);
              const base = 368 + Math.sin(tx * 0.008) * 16;
              return (
                <g key={tx}>
                  <path
                    d={`M${tx} ${base - h} L${tx - h * 0.28} ${base - h * 0.45} L${tx - h * 0.14} ${base - h * 0.45} L${tx - h * 0.38} ${base} L${tx + h * 0.38} ${base} L${tx + h * 0.14} ${base - h * 0.45} L${tx + h * 0.28} ${base - h * 0.45} Z`}
                  />
                  {/* Frosted tip */}
                  <path
                    d={`M${tx} ${base - h} L${tx - h * 0.15} ${base - h * 0.72} L${tx + h * 0.15} ${base - h * 0.72} Z`}
                    fill="#B9DBF4"
                    opacity="0.34"
                  />
                </g>
              );
            })}
          </g>

          {/* Back snowy hill slope */}
          <path
            d="M0 398 Q260 342 540 388 Q820 350 1120 384 Q1380 346 1600 392 L1600 560 L0 560 Z"
            fill="url(#hillMid)"
          />

          {/* Foreground rolling snow hillside */}
          <path
            d="M0 442 Q280 392 610 434 Q960 400 1280 432 Q1460 406 1600 434 L1600 560 L0 560 Z"
            fill="url(#hillSnow)"
          />
        </svg>

        {/* Layer 4 & 5: Cozy Christmas village cottages, chimneys, warm windows, golden fairy lights, hero Christmas trees */}
        {/* Use compact xMidYMax viewBox centered around the visible scene so mobile & desktop BOTH see cottages & tree! */}
        <svg
          className="absolute inset-x-0 bottom-[5%] h-[68%] w-full sm:bottom-[6%] sm:h-[74%]"
          viewBox="0 0 1280 420"
          preserveAspectRatio="xMidYMax slice"
        >
          <defs>
            <radialGradient id="winGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFE99B" stopOpacity="0.95" />
              <stop offset="48%" stopColor="#F5A641" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#F5A641" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="lampHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF5CC" stopOpacity="0.95" />
              <stop offset="35%" stopColor="#F4D58D" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#F4D58D" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="cottageWall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6C4B3B" />
              <stop offset="100%" stopColor="#432C24" />
            </linearGradient>
            <linearGradient id="cottageWallBlue" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4D586F" />
              <stop offset="100%" stopColor="#2A3244" />
            </linearGradient>
            <linearGradient id="pineDeep" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1D754E" />
              <stop offset="55%" stopColor="#124B38" />
              <stop offset="100%" stopColor="#092B22" />
            </linearGradient>
            <linearGradient id="roofSnow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#BCDCF4" />
            </linearGradient>
          </defs>

          {/* Left Desktop Cottage (visible on tablet/desktop) */}
          <g transform="translate(150, 212)">
            {/* Shadow on snow */}
            <ellipse cx="75" cy="112" rx="88" ry="12" fill="#25486F" opacity="0.34" />
            {/* Chimney */}
            <rect x="104" y="2" width="16" height="36" fill="#5D4138" stroke="#2D1E19" strokeWidth="1.2" />
            <ellipse cx="112" cy="2" rx="10" ry="3.2" fill="#EAF5FE" />
            {/* Smoke */}
            <circle cx="112" cy="-6" r="6.5" fill="#DCECF9" className="anim-smoke" style={{ '--sm-dur': '7.4s', '--sm-delay': '0s' } as React.CSSProperties} />
            <circle cx="114" cy="-8" r="8" fill="#DCECF9" className="anim-smoke" style={{ '--sm-dur': '7.4s', '--sm-delay': '2.4s' } as React.CSSProperties} />
            <circle cx="110" cy="-6" r="5.5" fill="#DCECF9" className="anim-smoke" style={{ '--sm-dur': '7.4s', '--sm-delay': '4.8s' } as React.CSSProperties} />
            {/* Body */}
            <rect x="16" y="48" width="118" height="62" rx="2" fill="url(#cottageWall)" />
            {/* Warm spill */}
            <ellipse cx="52" cy="110" rx="28" ry="9" fill="#F4C16B" opacity="0.22" />
            <ellipse cx="106" cy="110" rx="22" ry="7" fill="#F4C16B" opacity="0.18" />
            {/* Door */}
            <rect x="70" y="72" width="18" height="38" rx="9" fill="#7D232A" stroke="#F4D58D" strokeWidth="1.1" />
            <circle cx="83" cy="92" r="1.4" fill="#F4D58D" />
            {/* Windows */}
            <circle cx="44" cy="76" r="24" fill="url(#winGlow)" opacity="0.55" className="anim-window" style={{ '--wn-dur': '4.6s', '--wn-delay': '0.3s' } as React.CSSProperties} />
            <rect x="33" y="65" width="22" height="22" rx="2" fill="#FFD982" stroke="#3D2419" strokeWidth="2.2" />
            <line x1="44" y1="65" x2="44" y2="87" stroke="#3D2419" strokeWidth="1.8" />
            <line x1="33" y1="76" x2="55" y2="76" stroke="#3D2419" strokeWidth="1.8" />
            <circle cx="107" cy="76" r="21" fill="url(#winGlow)" opacity="0.5" className="anim-window" style={{ '--wn-dur': '5.5s', '--wn-delay': '1.2s' } as React.CSSProperties} />
            <rect x="97" y="66" width="20" height="20" rx="2" fill="#FFD371" stroke="#3D2419" strokeWidth="2.2" />
            <line x1="107" y1="66" x2="107" y2="86" stroke="#3D2419" strokeWidth="1.8" />
            <line x1="97" y1="76" x2="117" y2="76" stroke="#3D2419" strokeWidth="1.8" />
            {/* Snow-laden pitched roof */}
            <path d="M2 52 L75 6 L148 52 L140 58 L75 18 L10 58 Z" fill="#4E2326" />
            <path d="M-2 52 Q36 22 75 3 Q114 22 152 52 Q144 61 133 55 Q122 61 112 52 Q75 26 38 52 Q26 60 16 54 Q6 60 -2 52 Z" fill="url(#roofSnow)" />
          </g>

          {/* Center-Left Village Cottage (ALWAYS visible on mobile & desktop!) */}
          <g transform="translate(465, 224) scale(0.84)">
            <ellipse cx="64" cy="108" rx="78" ry="11" fill="#234469" opacity="0.34" />
            <rect x="86" y="4" width="14" height="32" fill="#543D38" />
            <ellipse cx="93" cy="4" rx="9" ry="3" fill="#EAF5FE" />
            <circle cx="93" cy="-4" r="6" fill="#DCECF9" className="anim-smoke" style={{ '--sm-dur': '6.8s', '--sm-delay': '1.0s' } as React.CSSProperties} />
            <circle cx="96" cy="-6" r="7" fill="#DCECF9" className="anim-smoke" style={{ '--sm-dur': '6.8s', '--sm-delay': '3.4s' } as React.CSSProperties} />
            <rect x="14" y="44" width="100" height="60" fill="url(#cottageWallBlue)" />
            <circle cx="42" cy="70" r="22" fill="url(#winGlow)" opacity="0.62" className="anim-window" style={{ '--wn-dur': '4.2s', '--wn-delay': '0.6s' } as React.CSSProperties} />
            <rect x="32" y="60" width="20" height="20" rx="2" fill="#FFE08E" stroke="#232B3A" strokeWidth="2" />
            <line x1="42" y1="60" x2="42" y2="80" stroke="#232B3A" strokeWidth="1.6" />
            <line x1="32" y1="70" x2="52" y2="70" stroke="#232B3A" strokeWidth="1.6" />
            <circle cx="84" cy="70" r="22" fill="url(#winGlow)" opacity="0.58" className="anim-window" style={{ '--wn-dur': '5.1s', '--wn-delay': '1.7s' } as React.CSSProperties} />
            <rect x="74" y="60" width="20" height="20" rx="2" fill="#FFD97D" stroke="#232B3A" strokeWidth="2" />
            <line x1="84" y1="60" x2="84" y2="80" stroke="#232B3A" strokeWidth="1.6" />
            <line x1="74" y1="70" x2="94" y2="70" stroke="#232B3A" strokeWidth="1.6" />
            <rect x="57" y="75" width="14" height="29" rx="7" fill="#6F2329" />
            <path d="M2 48 L64 4 L126 48 Z" fill="#3B2326" />
            <path d="M-2 48 Q30 19 64 2 Q98 19 130 48 Q121 56 112 50 Q100 57 90 48 Q64 24 38 48 Q26 57 16 50 Q5 56 -2 48 Z" fill="url(#roofSnow)" />
          </g>

          {/* Center-Right Cozy Cottage (ALWAYS visible on mobile & desktop!) */}
          <g transform="translate(718, 228) scale(0.8)">
            <ellipse cx="62" cy="106" rx="76" ry="10" fill="#234469" opacity="0.32" />
            <rect x="26" y="6" width="13" height="30" fill="#5D4138" />
            <ellipse cx="32.5" cy="6" rx="8.5" ry="2.8" fill="#EAF5FE" />
            <circle cx="32.5" cy="-2" r="5.5" fill="#DCECF9" className="anim-smoke" style={{ '--sm-dur': '7.8s', '--sm-delay': '0.6s' } as React.CSSProperties} />
            <circle cx="34" cy="-5" r="7" fill="#DCECF9" className="anim-smoke" style={{ '--sm-dur': '7.8s', '--sm-delay': '3.8s' } as React.CSSProperties} />
            <rect x="14" y="44" width="96" height="58" fill="url(#cottageWall)" />
            <circle cx="44" cy="70" r="21" fill="url(#winGlow)" opacity="0.6" className="anim-window" style={{ '--wn-dur': '4.8s', '--wn-delay': '0.9s' } as React.CSSProperties} />
            <rect x="34" y="60" width="20" height="20" rx="2" fill="#FFD97D" stroke="#3B2318" strokeWidth="2" />
            <line x1="44" y1="60" x2="44" y2="80" stroke="#3B2318" strokeWidth="1.6" />
            <line x1="34" y1="70" x2="54" y2="70" stroke="#3B2318" strokeWidth="1.6" />
            <circle cx="84" cy="70" r="19" fill="url(#winGlow)" opacity="0.54" />
            <rect x="76" y="62" width="16" height="16" rx="2" fill="#FFE08E" stroke="#3B2318" strokeWidth="2" />
            <path d="M2 48 L62 6 L122 48 Z" fill="#462023" />
            <path d="M-2 48 Q28 21 62 3 Q96 21 126 48 Q116 56 105 49 Q94 55 86 48 Q62 24 38 48 Q27 56 16 50 Q6 56 -2 48 Z" fill="url(#roofSnow)" />
          </g>

          {/* Right Desktop Cottage */}
          <g transform="translate(1002, 206)">
            <ellipse cx="78" cy="116" rx="92" ry="12" fill="#25486F" opacity="0.34" />
            <rect x="30" y="6" width="15" height="34" fill="#5D4138" />
            <ellipse cx="37.5" cy="6" rx="9.5" ry="3" fill="#EAF5FE" />
            <circle cx="37.5" cy="-3" r="6.5" fill="#DCECF9" className="anim-smoke" style={{ '--sm-dur': '7.2s', '--sm-delay': '1.6s' } as React.CSSProperties} />
            <circle cx="40" cy="-6" r="8" fill="#DCECF9" className="anim-smoke" style={{ '--sm-dur': '7.2s', '--sm-delay': '4.2s' } as React.CSSProperties} />
            <rect x="16" y="48" width="124" height="64" fill="url(#cottageWallBlue)" />
            <rect x="68" y="72" width="18" height="40" rx="9" fill="#18513B" stroke="#F4D58D" strokeWidth="1.2" />
            <circle cx="44" cy="76" r="24" fill="url(#winGlow)" opacity="0.58" className="anim-window" style={{ '--wn-dur': '4.4s', '--wn-delay': '0.1s' } as React.CSSProperties} />
            <rect x="33" y="65" width="22" height="22" rx="2" fill="#FFE08E" stroke="#222C3C" strokeWidth="2.2" />
            <line x1="44" y1="65" x2="44" y2="87" stroke="#222C3C" strokeWidth="1.8" />
            <line x1="33" y1="76" x2="55" y2="76" stroke="#222C3C" strokeWidth="1.8" />
            <circle cx="110" cy="76" r="24" fill="url(#winGlow)" opacity="0.52" className="anim-window" style={{ '--wn-dur': '5.8s', '--wn-delay': '2.1s' } as React.CSSProperties} />
            <rect x="99" y="65" width="22" height="22" rx="2" fill="#FFD371" stroke="#222C3C" strokeWidth="2.2" />
            <line x1="110" y1="65" x2="110" y2="87" stroke="#222C3C" strokeWidth="1.8" />
            <line x1="99" y1="76" x2="121" y2="76" stroke="#222C3C" strokeWidth="1.8" />
            <path d="M0 52 L78 4 L156 52 Z" fill="#4B2428" />
            <path d="M-4 52 Q36 20 78 2 Q120 20 160 52 Q150 61 139 54 Q126 62 114 52 Q78 25 42 52 Q28 60 16 54 Q5 61 -4 52 Z" fill="url(#roofSnow)" />
          </g>

          {/* Subtle golden fairy light string draped across the village */}
          <path
            d="M0 296 Q160 332 320 296 Q480 332 640 298 Q800 334 960 296 Q1120 332 1280 296"
            fill="none"
            stroke="#514635"
            strokeWidth="1.1"
            opacity="0.7"
          />
          {[
            [68, 309], [122, 316], [176, 316], [230, 311], [282, 301],
            [368, 307], [420, 315], [472, 316], [526, 311], [582, 304],
            [682, 307], [736, 316], [790, 317], [848, 311], [906, 303],
            [1008, 307], [1062, 315], [1118, 315], [1174, 309], [1228, 301],
          ].map(([lx, ly], idx) => (
            <g
              key={idx}
              className="anim-fairy"
              style={
                {
                  '--fl-dur': `${2.4 + (idx % 5) * 0.55}s`,
                  '--fl-delay': `${(idx % 7) * 0.32}s`,
                } as React.CSSProperties
              }
            >
              <circle cx={lx} cy={ly} r="8" fill="#F4D58D" opacity="0.22" />
              <circle
                cx={lx}
                cy={ly}
                r="2.4"
                fill={idx % 5 === 0 ? '#FFE6A8' : idx % 4 === 0 ? '#E8706C' : '#F4D58D'}
              />
            </g>
          ))}

          {/* Vintage glowing street lamps (framed off-center so center stage under wheel stays clean) */}
          {[378, 566, 916].map((lx, idx) => (
            <g key={lx} transform={`translate(${lx}, ${270 + (idx === 1 ? 8 : 0)})`}>
              <line x1="0" y1="0" x2="0" y2="66" stroke="#1E2B3D" strokeWidth="3.2" />
              <rect x="-5" y="-6" width="10" height="10" rx="2" fill="#FFE8A3" stroke="#1E2B3D" strokeWidth="1.5" />
              <path d="M-7 -6 L0 -12 L7 -6 Z" fill="#EBF5FD" />
              <circle cx="0" cy="-1" r="24" fill="url(#lampHalo)" opacity="0.72" className="anim-window" style={{ '--wn-dur': '3.8s', '--wn-delay': `${idx * 0.8}s` } as React.CSSProperties} />
            </g>
          ))}

          {/* Illuminated Hero Christmas Tree (Left flank on desktop + mid-left pine visible on mobile) */}
          <g transform="translate(308, 128) scale(1.06)">
            <ellipse cx="64" cy="212" rx="54" ry="11" fill="#1D3E63" opacity="0.38" />
            <rect x="55" y="182" width="18" height="30" rx="2" fill="#4A2E20" />
            {/* Layered pine boughs */}
            <path d="M64 10 L26 76 L102 76 Z" fill="url(#pineDeep)" />
            <path d="M64 44 L18 118 L110 118 Z" fill="url(#pineDeep)" />
            <path d="M64 80 L10 162 L118 162 Z" fill="url(#pineDeep)" />
            <path d="M64 116 L4 192 L124 192 Z" fill="url(#pineDeep)" />
            {/* Natural snow resting on branch tips */}
            <path d="M64 10 L44 43 Q55 48 64 41 Q73 48 84 43 Z" fill="#ECF6FE" opacity="0.86" />
            <path d="M26 76 Q38 82 52 74 Q42 84 22 86 Z" fill="#DCEFFC" opacity="0.78" />
            <path d="M102 76 Q90 82 76 74 Q86 84 106 86 Z" fill="#DCEFFC" opacity="0.78" />
            <path d="M18 118 Q36 126 54 116 Q38 128 14 130 Z" fill="#DCEFFC" opacity="0.78" />
            <path d="M110 118 Q92 126 74 116 Q90 128 114 130 Z" fill="#DCEFFC" opacity="0.78" />
            <path d="M10 162 Q34 170 54 160 Q36 172 6 174 Z" fill="#DCEFFC" opacity="0.78" />
            <path d="M118 162 Q94 170 74 160 Q92 172 122 174 Z" fill="#DCEFFC" opacity="0.78" />
            {/* Soft warm lights & baubles */}
            {[
              [64, 52, '#F4D58D'], [52, 68, '#C62838'], [78, 72, '#F4D58D'],
              [42, 98, '#FFF8EB'], [62, 102, '#F4D58D'], [86, 106, '#C62838'],
              [34, 138, '#F4D58D'], [58, 134, '#C62838'], [78, 146, '#FFF8EB'], [96, 138, '#F4D58D'],
              [26, 174, '#FFF8EB'], [50, 178, '#F4D58D'], [74, 170, '#C62838'], [98, 178, '#F4D58D'],
            ].map(([cx, cy, color], idx) => (
              <g
                key={idx}
                className="anim-fairy"
                style={{ '--fl-dur': `${2.1 + (idx % 4) * 0.6}s`, '--fl-delay': `${idx * 0.18}s` } as React.CSSProperties}
              >
                <circle cx={cx as number} cy={cy as number} r="7.5" fill={color as string} opacity="0.28" />
                <circle cx={cx as number} cy={cy as number} r="3.1" fill={color as string} />
              </g>
            ))}
            {/* Glowing star topper */}
            <circle cx="64" cy="10" r="18" fill="url(#lampHalo)" opacity="0.8" className="anim-star-pulse" />
            <path
              d="M64 -4 L67 6 L77 6 L69 12 L72 22 L64 16 L56 22 L59 12 L51 6 L61 6 Z"
              fill="#F4D58D"
              stroke="#FFF8EB"
              strokeWidth="0.8"
            />
          </g>

          {/* Secondary Illuminated Pine on Right Flank */}
          <g transform="translate(888, 152) scale(0.92)">
            <ellipse cx="64" cy="204" rx="48" ry="10" fill="#1D3E63" opacity="0.34" />
            <rect x="56" y="178" width="16" height="28" rx="2" fill="#4A2E20" />
            <path d="M64 14 L26 78 L102 78 Z" fill="url(#pineDeep)" />
            <path d="M64 48 L18 122 L110 122 Z" fill="url(#pineDeep)" />
            <path d="M64 88 L10 166 L118 166 Z" fill="url(#pineDeep)" />
            <path d="M64 126 L6 190 L122 190 Z" fill="url(#pineDeep)" />
            <path d="M64 14 L46 46 Q56 50 64 44 Q74 50 82 46 Z" fill="#ECF6FE" opacity="0.82" />
            <path d="M22 122 Q40 130 56 120 Q40 132 16 134 Z" fill="#DCEFFC" opacity="0.72" />
            <path d="M108 122 Q90 130 74 120 Q90 132 114 134 Z" fill="#DCEFFC" opacity="0.72" />
            {[
              [64, 58, '#F4D58D'], [50, 88, '#FFF8EB'], [78, 96, '#C62838'],
              [42, 134, '#F4D58D'], [66, 138, '#FFF8EB'], [90, 146, '#F4D58D'],
              [34, 174, '#C62838'], [62, 176, '#F4D58D'], [88, 172, '#FFF8EB'],
            ].map(([cx, cy, color], idx) => (
              <g
                key={idx}
                className="anim-fairy"
                style={{ '--fl-dur': `${2.4 + (idx % 3) * 0.7}s`, '--fl-delay': `${idx * 0.28}s` } as React.CSSProperties}
              >
                <circle cx={cx as number} cy={cy as number} r="6.5" fill={color as string} opacity="0.25" />
                <circle cx={cx as number} cy={cy as number} r="2.8" fill={color as string} />
              </g>
            ))}
            <circle cx="64" cy="14" r="14" fill="url(#lampHalo)" opacity="0.65" className="anim-star-pulse" />
            <path
              d="M64 3 L66.5 11 L74.5 11 L68 15.5 L70.5 23.5 L64 18.8 L57.5 23.5 L60 15.5 L53.5 11 L61.5 11 Z"
              fill="#F4D58D"
            />
          </g>

          {/* Outer flanking snow-dusted pines (desktop panorama depth) */}
          {[
            [44, 198, 1.0],
            [1182, 196, 1.02],
          ].map(([px, py, sc]) => (
            <g key={px} transform={`translate(${px}, ${py}) scale(${sc})`}>
              <rect x="34" y="138" width="12" height="22" fill="#3C271E" />
              <path d="M40 8 L10 68 L70 68 Z" fill="#0F3E2F" />
              <path d="M40 38 L4 108 L76 108 Z" fill="#0E382B" />
              <path d="M40 72 L-2 142 L82 142 Z" fill="#0C3025" />
              <path d="M40 8 L26 36 Q34 40 40 35 Q46 40 54 36 Z" fill="#E6F4FD" opacity="0.72" />
              <path d="M10 108 Q26 114 40 106 Q54 114 70 108 L64 118 L16 118 Z" fill="#CBE5F9" opacity="0.45" />
            </g>
          ))}
        </svg>
      </div>

      {/* Subtle atmospheric dim overlay when unwrapping a gift */}
      <div
        className="absolute inset-0 bg-[#030A18] transition-opacity duration-700"
        style={{ opacity: dimmed ? 0.52 : 0 }}
      />
    </div>
  );
});
