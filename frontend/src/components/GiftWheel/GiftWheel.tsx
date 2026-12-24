import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { GIFT_WRAPPINGS, type GiftId } from '../../config/gifts';
import { prefersReducedMotion } from '../../utils/device';
import { GiftBoxArt } from '../GiftBox/GiftBoxArt';

interface GiftWheelProps {
  openedGifts: GiftId[];
  disabled?: boolean;
  onRequestSpin: () => Promise<{ giftId: GiftId; slotIndex: number; requestId: string } | null>;
  onSpinStart?: (rect: DOMRect) => void;
  onSpinComplete: (result: { giftId: GiftId; slotIndex: number; requestId: string }) => void;
}

const TOTAL_SLOTS = 10;
const SLOT_ANGLE = 360 / TOTAL_SLOTS; // 36° exact interval

export function GiftWheel({
  openedGifts,
  disabled = false,
  onRequestSpin,
  onSpinStart,
  onSpinComplete,
}: GiftWheelProps) {
  const wheelWrapperRef = useRef<HTMLDivElement | null>(null);
  const rotorRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef<SVGSVGElement | null>(null);
  const spinBtnRef = useRef<HTMLButtonElement | null>(null);

  const rotationRef = useRef(0);
  const spinningRef = useRef(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [activeLightIdx, setActiveLightIdx] = useState<number | null>(null);
  const [highlightedSlot, setHighlightedSlot] = useState<number | null>(null);
  const [snowOnRim, setSnowOnRim] = useState(true);
  const [spinError, setSpinError] = useState<string | null>(null);

  const openedSet = useMemo(() => new Set(openedGifts), [openedGifts]);

  // Precomputed decorative wreath pine tufts, berries, and warm fairy bulbs around radius 190
  const wreathDetails = useMemo(() => {
    const needles: Array<{ x: number; y: number; angle: number; scale: number; light: boolean }> = [];
    for (let i = 0; i < 40; i++) {
      const deg = i * 9;
      const rad = ((deg - 90) * Math.PI) / 180;
      const r = i % 2 === 0 ? 189 : 197;
      needles.push({
        x: 210 + Math.cos(rad) * r,
        y: 210 + Math.sin(rad) * r,
        angle: deg + (i % 2 === 0 ? 14 : -14),
        scale: i % 3 === 0 ? 1.12 : 0.92,
        light: i % 2 === 0,
      });
    }

    const lights: Array<{ x: number; y: number; color: string }> = [];
    for (let i = 0; i < 20; i++) {
      const deg = i * 18;
      const rad = ((deg - 90) * Math.PI) / 180;
      const r = i % 2 === 0 ? 180 : 199;
      lights.push({
        x: 210 + Math.cos(rad) * r,
        y: 210 + Math.sin(rad) * r,
        color: i % 4 === 0 ? '#FFE9A8' : i % 3 === 0 ? '#F4D58D' : '#FFF8EB',
      });
    }

    const berries: Array<{ x: number; y: number; angle: number }> = [];
    for (let i = 0; i < 10; i++) {
      const deg = i * 36 + 18;
      const rad = ((deg - 90) * Math.PI) / 180;
      berries.push({
        x: 210 + Math.cos(rad) * 192,
        y: 210 + Math.sin(rad) * 192,
        angle: deg,
      });
    }

    return { needles, lights, berries };
  }, []);

  // Sequential bulb chasing light while wheel is rotating
  useEffect(() => {
    if (!isSpinning) {
      setActiveLightIdx(null);
      return;
    }
    let idx = 0;
    const id = window.setInterval(() => {
      setActiveLightIdx(idx % 20);
      idx++;
    }, 95);
    return () => window.clearInterval(id);
  }, [isSpinning]);

  const handleSpinClick = async () => {
    if (disabled || spinningRef.current) return;
    spinningRef.current = true;
    setIsSpinning(true);
    setSpinError(null);
    setHighlightedSlot(null);

    if (spinBtnRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        spinBtnRef.current,
        { scale: 1 },
        { scale: 0.91, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out' }
      );
    }

    // Backend determines the winning gift BEFORE the wheel starts spinning!
    let result: { giftId: GiftId; slotIndex: number; requestId: string } | null = null;
    try {
      result = await onRequestSpin();
    } catch (err) {
      setSpinError(err instanceof Error ? err.message : 'Unable to spin right now. Please try again.');
      spinningRef.current = false;
      setIsSpinning(false);
      return;
    }

    if (!result) {
      spinningRef.current = false;
      setIsSpinning(false);
      return;
    }

    // Scatter snow resting on the upper rim of the wreath!
    setSnowOnRim(false);
    if (wheelWrapperRef.current && onSpinStart) {
      onSpinStart(wheelWrapperRef.current.getBoundingClientRect());
    }

    const reduced = prefersReducedMotion();
    const targetMod = (360 - ((result.slotIndex * SLOT_ANGLE) % 360)) % 360;
    const currentMod = ((rotationRef.current % 360) + 360) % 360;
    const deltaToTarget = (targetMod - currentMod + 360) % 360;
    const fullTurns = reduced ? 1 : 6 + (Math.random() < 0.5 ? 0 : 1); // 6–7 full rotations (within 5–8)
    const finalAngle = rotationRef.current + fullTurns * 360 + deltaToTarget;

    if (!rotorRef.current) {
      rotationRef.current = finalAngle;
      setHighlightedSlot(result.slotIndex);
      spinningRef.current = false;
      setIsSpinning(false);
      onSpinComplete(result);
      return;
    }

    // Subtle pointer tick bounce at the end of the settle
    const settlePointer = () => {
      if (pointerRef.current && !reduced) {
        gsap.fromTo(
          pointerRef.current,
          { rotate: 0, transformOrigin: '50% 25%' },
          { rotate: -10, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out' }
        );
      }
    };

    gsap.to(rotorRef.current, {
      rotation: finalAngle,
      duration: reduced ? 0.95 : 5.1,
      ease: reduced ? 'power2.out' : 'power4.out',
      onComplete: () => {
        rotationRef.current = finalAngle;
        setHighlightedSlot(result!.slotIndex);
        settlePointer();
        // Snow softly starts gathering again after stop
        window.setTimeout(() => setSnowOnRim(true), 2200);
        // Brief celebratory golden pause before launching the gift opening reveal
        window.setTimeout(() => {
          spinningRef.current = false;
          setIsSpinning(false);
          onSpinComplete(result!);
        }, reduced ? 260 : 760);
      },
    });
  };

  return (
    <div className="flex flex-col items-center">
      {/* Main Wreath Wheel Container */}
      <div
        ref={wheelWrapperRef}
        data-snow-ignore="true"
        className="relative aspect-square w-[min(88vw,46vh,390px)] select-none sm:w-[min(460px,54vh)] lg:w-[min(450px,56vh)]"
      >
        {/* Warm ambient halo behind wreath */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6 rounded-full opacity-70"
          style={{
            background:
              'radial-gradient(circle, rgba(244, 213, 141, 0.22) 0%, rgba(18, 75, 56, 0.18) 46%, transparent 72%)',
          }}
        />

        {/* Fixed Golden Star Selection Pointer at 12 o'clock */}
        <svg
          ref={pointerRef}
          aria-hidden="true"
          viewBox="0 0 64 68"
          className="pointer-events-none absolute -top-5 left-1/2 z-30 h-14 w-14 -translate-x-1/2 drop-shadow-[0_4px_12px_rgba(244,213,141,0.65)] sm:-top-6 sm:h-16 sm:w-16"
        >
          <defs>
            <linearGradient id="ptrGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF7DC" />
              <stop offset="45%" stopColor="#F4D58D" />
              <stop offset="100%" stopColor="#B88628" />
            </linearGradient>
          </defs>
          {/* Pointer downward needle */}
          <path d="M32 62 L22 34 L42 34 Z" fill="url(#ptrGold)" stroke="#FFF8EB" strokeWidth="1.2" />
          {/* Crown Star */}
          <path
            d="M32 4 L37.8 18 L53 19.2 L41.2 29 L44.8 44 L32 36 L19.2 44 L22.8 29 L11 19.2 L26.2 18 Z"
            fill="url(#ptrGold)"
            stroke="#FFF8EB"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="26" r="4.2" fill="#C62838" stroke="#FFF8EB" strokeWidth="1.1" />
        </svg>

        {/* Resting snow cap along the stationary upper wreath rim (scatters on spin!) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 62"
          className="pointer-events-none absolute -top-0.5 left-1/2 z-20 w-[72%] -translate-x-1/2 transition-opacity duration-700"
          style={{ opacity: snowOnRim ? 0.94 : 0 }}
        >
          <path
            d="M14 54 Q46 18 96 14 Q118 22 140 10 Q162 20 184 10 Q208 22 228 14 Q276 20 306 54 Q282 38 250 34 Q212 24 160 22 Q108 24 70 34 Q38 38 14 54 Z"
            fill="#F4FAFF"
          />
          <path
            d="M28 46 Q88 19 160 17 Q232 19 292 46"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>

        {/* Rotating Wreath & Ten Gift Slots */}
        <div
          ref={rotorRef}
          className="relative h-full w-full will-change-transform"
          style={{ transform: 'rotate(0deg)' }}
        >
          <svg viewBox="0 0 420 420" className="h-full w-full overflow-visible">
            <defs>
              <radialGradient id="wheelInnerBg" cx="50%" cy="46%" r="54%">
                <stop offset="0%" stopColor="#1B4674" />
                <stop offset="56%" stopColor="#0D2546" />
                <stop offset="100%" stopColor="#07152E" />
              </radialGradient>
              <linearGradient id="goldRing" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#FFF0C2" />
                <stop offset="30%" stopColor="#E6BA5E" />
                <stop offset="68%" stopColor="#A97B24" />
                <stop offset="100%" stopColor="#F4D58D" />
              </linearGradient>
              <radialGradient id="wreathBase" cx="50%" cy="50%" r="50%">
                <stop offset="76%" stopColor="#0A2B20" />
                <stop offset="86%" stopColor="#124B38" />
                <stop offset="94%" stopColor="#1D754E" />
                <stop offset="100%" stopColor="#082118" />
              </radialGradient>
            </defs>

            {/* Outer shadow */}
            <circle cx="210" cy="215" r="204" fill="#020814" opacity="0.48" />

            {/* Deep green pine wreath base ring */}
            <circle cx="210" cy="210" r="192" fill="none" stroke="url(#wreathBase)" strokeWidth="36" />

            {/* Detailed pine needle clusters around wreath */}
            {wreathDetails.needles.map((n, idx) => (
              <g
                key={idx}
                transform={`translate(${n.x.toFixed(1)}, ${n.y.toFixed(1)}) rotate(${n.angle.toFixed(1)}) scale(${n.scale})`}
              >
                <path
                  d="M0 -13 Q-6 -2 -2 12 Q4 2 8 -10 Z"
                  fill={n.light ? '#1D754E' : '#124B38'}
                  opacity="0.92"
                />
                <path d="M0 -11 Q-3 -1 0 10" stroke="#4CA67B" strokeWidth="0.9" opacity="0.45" fill="none" />
              </g>
            ))}

            {/* Outer & Inner Champagne Gold Metallic Rings */}
            <circle cx="210" cy="210" r="175" fill="none" stroke="url(#goldRing)" strokeWidth="3.8" />
            <circle cx="210" cy="210" r="168" fill="none" stroke="#F4D58D" strokeWidth="0.9" opacity="0.45" />
            <circle cx="210" cy="210" r="207" fill="none" stroke="url(#goldRing)" strokeWidth="1.8" opacity="0.8" />

            {/* Inner Midnight Blue Starlit Medallion */}
            <circle cx="210" cy="210" r="172.5" fill="url(#wheelInnerBg)" />

            {/* Subtle 10-segment festive radial dividers (36° apart) */}
            {GIFT_WRAPPINGS.map((gift) => {
              const boundaryDeg = gift.slotIndex * SLOT_ANGLE - SLOT_ANGLE / 2;
              const rad = ((boundaryDeg - 90) * Math.PI) / 180;
              return (
                <line
                  key={`div-${gift.id}`}
                  x1={210 + Math.cos(rad) * 56}
                  y1={210 + Math.sin(rad) * 56}
                  x2={210 + Math.cos(rad) * 171}
                  y2={210 + Math.sin(rad) * 171}
                  stroke="#F4D58D"
                  strokeWidth="1"
                  opacity="0.22"
                />
              );
            })}

            {/* Subtle decorative golden ring behind the 10 gifts */}
            <circle
              cx="210"
              cy="210"
              r="128"
              fill="none"
              stroke="#F4D58D"
              strokeWidth="1.1"
              strokeDasharray="3 6"
              opacity="0.34"
            />

            {/* Holly leaves & crimson berry clusters around wreath */}
            {wreathDetails.berries.map((b, idx) => (
              <g key={idx} transform={`translate(${b.x.toFixed(1)}, ${b.y.toFixed(1)}) rotate(${b.angle})`}>
                <path d="M-2 0 Q-12 -8 -16 2 Q-10 8 -2 0 Z" fill="#0F4734" />
                <path d="M2 0 Q12 -8 16 2 Q10 8 2 0 Z" fill="#186848" />
                <circle cx="0" cy="-3.5" r="3.4" fill="#C62838" />
                <circle cx="-3.6" cy="2" r="3.2" fill="#941D2E" />
                <circle cx="3.6" cy="2" r="3.2" fill="#D93646" />
                <circle cx="-1" cy="-4.5" r="1" fill="#FFF8EB" opacity="0.7" />
              </g>
            ))}

            {/* Warm glowing fairy bulbs around the wreath */}
            {wreathDetails.lights.map((l, idx) => {
              const isChase = activeLightIdx === idx || (activeLightIdx !== null && (activeLightIdx + 10) % 20 === idx);
              return (
                <g
                  key={idx}
                  className={isSpinning ? undefined : 'anim-fairy'}
                  style={
                    !isSpinning
                      ? ({
                          '--fl-dur': `${2.2 + (idx % 5) * 0.45}s`,
                          '--fl-delay': `${(idx % 6) * 0.28}s`,
                        } as React.CSSProperties)
                      : undefined
                  }
                >
                  <circle
                    cx={l.x}
                    cy={l.y}
                    r={isChase ? 11 : 7.5}
                    fill={l.color}
                    opacity={isChase ? 0.56 : 0.2}
                  />
                  <circle cx={l.x} cy={l.y} r={isChase ? 3.8 : 2.9} fill={isChase ? '#FFFFFF' : l.color} />
                </g>
              );
            })}
          </svg>

          {/* Exactly 10 dimensional wrapped gift boxes at equal 36° intervals */}
          {GIFT_WRAPPINGS.map((gift) => {
            const angleDeg = gift.slotIndex * SLOT_ANGLE;
            const rad = ((angleDeg - 90) * Math.PI) / 180;
            const radiusPct = 30.8; // percentage of container width (sits cleanly inside r=172 gold ring)
            const leftPct = 50 + Math.cos(rad) * radiusPct;
            const topPct = 50 + Math.sin(rad) * radiusPct;
            const isOpened = openedSet.has(gift.id);
            const isWinner = highlightedSlot === gift.slotIndex;

            return (
              <div
                key={gift.id}
                aria-label={isOpened ? `Opened surprise ${gift.slotIndex + 1}` : `Mystery gift ${gift.slotIndex + 1}`}
                className="pointer-events-none absolute flex items-center justify-center"
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  transform: `translate(-50%, -50%) rotate(${angleDeg}deg) ${isWinner ? 'scale(1.18)' : 'scale(1)'}`,
                  transition: 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1), filter 380ms ease',
                  filter: isWinner
                    ? 'drop-shadow(0 0 18px rgba(244, 213, 141, 0.92))'
                    : isOpened
                      ? 'brightness(0.88) drop-shadow(0 2px 5px rgba(4,12,28,0.5))'
                      : 'drop-shadow(0 4px 7px rgba(4,12,28,0.6))',
                }}
              >
                <GiftBoxArt
                  visual={gift}
                  size={58}
                  opened={isOpened}
                  showSnowCap={snowOnRim}
                  className="h-[clamp(44px,13.4vw,64px)] w-[clamp(44px,13.4vw,64px)]"
                />
              </div>
            );
          })}
        </div>

        {/* Central Premium Circular SPIN Button */}
        <div className="pointer-events-auto absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2">
          <button
            ref={spinBtnRef}
            type="button"
            disabled={disabled || isSpinning}
            onClick={handleSpinClick}
            className="group relative flex h-[96px] w-[96px] flex-col items-center justify-center rounded-full border-[3px] border-[#F4D58D] text-[#FFF8EB] shadow-[0_12px_28px_rgba(2,8,20,0.68),0_0_26px_rgba(244,213,141,0.34),inset_0_2px_4px_rgba(255,248,235,0.45)] transition hover:scale-[1.04] hover:shadow-[0_14px_34px_rgba(2,8,20,0.72),0_0_34px_rgba(244,213,141,0.55)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-90 sm:h-[112px] sm:w-[112px]"
            style={{
              background:
                'radial-gradient(circle at 32% 26%, #E54B59 0%, #C62838 48%, #7E1422 100%)',
            }}
            aria-label="Spin the Christmas gift wheel"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-[5px] rounded-full border border-[#F4D58D]/65"
            />
            <span className="font-festive text-[1.45rem] leading-none tracking-wider text-[#FFF8EB] drop-shadow-[0_2px_4px_rgba(7,21,46,0.65)] sm:text-[1.7rem]">
              {isSpinning ? '•••' : 'SPIN'}
            </span>
            <span className="mt-1 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[#F4D58D] sm:text-[10px]">
              Your Gift
            </span>
          </button>
        </div>
      </div>

      {/* Caption & Progress Indicator (frosted midnight pill for crisp legibility over snow) */}
      <div className="mt-4 flex flex-col items-center gap-1.5 rounded-2xl border border-[#F4D58D]/28 bg-[#07152E]/72 px-5 py-2.5 text-center shadow-[0_8px_24px_rgba(3,10,24,0.45)] backdrop-blur-sm">
        <p className="font-editorial text-sm font-medium tracking-wide text-[#F4D58D]">
          Your Christmas Gift
        </p>

        {/* Subtle ornamental dot progress bar */}
        <div className="flex items-center gap-1.5" aria-hidden="true">
          {GIFT_WRAPPINGS.map((g) => (
            <span
              key={g.id}
              className={`h-2 w-2 rounded-full border transition-all duration-300 ${
                openedSet.has(g.id)
                  ? 'scale-110 border-[#FFF8EB]/90 bg-[#F4D58D] shadow-[0_0_8px_rgba(244,213,141,0.7)]'
                  : 'border-[#F4D58D]/50 bg-[#07152E]/70'
              }`}
            />
          ))}
        </div>

        <p
          aria-live="polite"
          className="text-xs font-medium text-[#F4FAFF]/95 sm:text-sm"
        >
          {openedGifts.length} of 10 surprises opened
        </p>

        {spinError && (
          <p
            role="alert"
            className="mt-1 max-w-xs rounded-xl border border-[#F4D58D]/40 bg-[#941D2E]/85 px-3 py-1.5 text-xs text-[#FFF8EB]"
          >
            {spinError}
          </p>
        )}
      </div>
    </div>
  );
}
