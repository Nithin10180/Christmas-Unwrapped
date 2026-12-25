import { useEffect, useRef } from 'react';
import type { ButterflyPalette } from '../../config/gifts';
import { prefersReducedMotion } from '../../utils/device';
import {
  generateButterflyFleet,
  sampleButterflyPath,
  type ButterflySpec,
} from './ButterflyFlight';

interface ButterflyExperienceProps {
  active: boolean;
  palette: ButterflyPalette;
  origin: { x: number; y: number } | null;
  skipNonce: number;
  onComplete: () => void;
}

/**
 * Full-viewport (position: fixed; inset: 0; pointer-events: none) articulated butterfly flight.
 * Renders LARGE detailed butterflies with separate upper & lower left/right wings,
 * delicate veins, slender antennae, metallic reflections, soft edge glow, particle trails,
 * and a delicate shooting star right after the final butterfly exits beyond the top edge.
 */
export function ButterflyExperience({
  active,
  palette,
  origin,
  skipNonce,
  onComplete,
}: ButterflyExperienceProps) {
  const layerRef = useRef<HTMLDivElement | null>(null);
  const trailCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wingRefs = useRef<Array<{
    el: HTMLDivElement | null;
    leftW: HTMLDivElement | null;
    rightW: HTMLDivElement | null;
  }>>([]);
  const onCompleteRef = useRef(onComplete);
  const shootingStarRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!active || !origin) return;
    completedRef.current = false;

    if (prefersReducedMotion()) {
      completedRef.current = true;
      onCompleteRef.current();
      return;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const fleet: ButterflySpec[] = generateButterflyFleet({
      originX: origin.x,
      originY: origin.y,
      vw,
      vh,
      isRoyalGold: Boolean(palette.isRoyalGold),
    });

    // Clear previous DOM nodes inside layer safely via React-free imperative pool for silky 60 FPS!
    const layer = layerRef.current;
    const canvas = trailCanvasRef.current;
    if (!layer || !canvas) return;

    const dpr = Math.min(window.devicePixelRatio || 1, vw < 640 ? 1.4 : 1.75);
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    canvas.style.width = `${vw}px`;
    canvas.style.height = `${vh}px`;
    const tCtx = canvas.getContext('2d');
    tCtx?.setTransform(dpr, 0, 0, dpr, 0, 0);

    wingRefs.current = [];
    const createdNodes: HTMLDivElement[] = [];

    const makeWingSvg = (side: 'left' | 'right', idx: number) => {
      const uid = `bf-${idx}-${side}`;
      const flip = side === 'right' ? 'scale(-1, 1)' : '';
      return `
        <svg viewBox="0 0 110 130" style="width:100%;height:100%;overflow:visible;transform:${flip};display:block;">
          <defs>
            <linearGradient id="${uid}-u" x1="100%" y1="70%" x2="8%" y2="8%">
              <stop offset="0%" stop-color="${palette.upperInner}" stop-opacity="0.96"/>
              <stop offset="56%" stop-color="${palette.upperOuter}" stop-opacity="0.94"/>
              <stop offset="100%" stop-color="${palette.upperOuter}" stop-opacity="0.82"/>
            </linearGradient>
            <linearGradient id="${uid}-l" x1="100%" y1="20%" x2="25%" y2="95%">
              <stop offset="0%" stop-color="${palette.lowerInner}" stop-opacity="0.94"/>
              <stop offset="65%" stop-color="${palette.lowerOuter}" stop-opacity="0.9"/>
              <stop offset="100%" stop-color="${palette.lowerOuter}" stop-opacity="0.78"/>
            </linearGradient>
          </defs>
          <!-- Upper forewing with scalloped organic silhouette -->
          <path d="M104 62 C92 34, 62 12, 26 8 C8 6, 4 24, 14 44 C22 60, 48 70, 96 68 Z"
            fill="url(#${uid}-u)" stroke="${palette.rimGlow}" stroke-width="1.35"/>
          <!-- Lower hindwing with graceful swallowtail dip -->
          <path d="M98 70 C74 72, 46 84, 34 102 C28 112, 42 122, 58 114 C72 106, 88 92, 102 76 Z"
            fill="url(#${uid}-l)" stroke="${palette.rimGlow}" stroke-width="1.2"/>
          <!-- Delicate botanical wing veins -->
          <g stroke="${palette.vein}" stroke-width="0.9" stroke-opacity="0.68" fill="none" stroke-linecap="round">
            <path d="M100 62 Q68 38 24 18"/>
            <path d="M96 64 Q64 48 16 38"/>
            <path d="M94 66 Q62 60 32 58"/>
            <path d="M94 74 Q68 88 46 106"/>
            <path d="M96 76 Q78 96 62 110"/>
          </g>
          <!-- Subtle luminous rim / diamond spots -->
          ${
            palette.isRoyalGold
              ? `<polygon points="32,20 38,24 32,29 26,24" fill="${palette.accent}" fill-opacity="0.9"/>
                 <polygon points="22,38 27,42 22,46 17,42" fill="${palette.accent}" fill-opacity="0.8"/>
                 <circle cx="52" cy="98" r="3.4" fill="${palette.accent}" fill-opacity="0.88"/>`
              : `<circle cx="28" cy="24" r="3.2" fill="${palette.accent}" fill-opacity="0.72"/>
                 <circle cx="20" cy="40" r="2.2" fill="${palette.accent}" fill-opacity="0.64"/>
                 <circle cx="48" cy="100" r="2.6" fill="${palette.accent}" fill-opacity="0.68"/>`
          }
          <!-- Translucent iridescent sheen highlight -->
          <ellipse cx="52" cy="36" rx="18" ry="8" transform="rotate(-24 52 36)" fill="${palette.shimmer}" fill-opacity="0.22"/>
        </svg>`;
    };

    fleet.forEach((spec, idx) => {
      const el = document.createElement('div');
      const w = spec.widthPx;
      const h = w * 0.78;
      el.style.cssText = `
        position:absolute;left:0;top:0;width:${w}px;height:${h}px;
        margin-left:${-w / 2}px;margin-top:${-h / 2}px;
        transform:translate3d(${origin.x}px,${origin.y}px,0) scale(0.2);
        transform-style:preserve-3d;perspective:900px;opacity:0;
        filter:drop-shadow(0 6px 14px rgba(0,0,0,0.42)) drop-shadow(0 0 12px ${palette.rimGlow});
        will-change:transform,opacity;
      `;

      const leftW = document.createElement('div');
      leftW.style.cssText = `position:absolute;left:0;top:0;width:50%;height:100%;transform-origin:100% 50%;will-change:transform;`;
      leftW.innerHTML = makeWingSvg('left', idx);

      const rightW = document.createElement('div');
      rightW.style.cssText = `position:absolute;right:0;top:0;width:50%;height:100%;transform-origin:0% 50%;will-change:transform;`;
      rightW.innerHTML = makeWingSvg('right', idx);

      // Slender thorax, abdomen, and delicate curved antennae
      const body = document.createElement('div');
      body.style.cssText = `position:absolute;left:50%;top:50%;width:${Math.max(4, w * 0.045)}px;height:${h * 0.62}px;transform:translate(-50%,-44%);pointer-events:none;`;
      body.innerHTML = `
        <svg viewBox="0 0 24 90" style="width:100%;height:100%;overflow:visible;">
          <path d="M10 18 Q2 4 -4 -6" stroke="${palette.vein}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
          <path d="M14 18 Q22 4 28 -6" stroke="${palette.vein}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
          <circle cx="-4" cy="-6" r="2.2" fill="${palette.accent}"/>
          <circle cx="28" cy="-6" r="2.2" fill="${palette.accent}"/>
          <ellipse cx="12" cy="24" rx="4.5" ry="6" fill="#2A1F18"/>
          <ellipse cx="12" cy="39" rx="5.2" ry="12" fill="#241912"/>
          <ellipse cx="12" cy="64" rx="3.4" ry="18" fill="#1F150E"/>
        </svg>`;

      el.appendChild(leftW);
      el.appendChild(rightW);
      el.appendChild(body);
      layer.appendChild(el);
      createdNodes.push(el);
      wingRefs.current.push({ el, leftW, rightW });
    });

    interface TrailSpark {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      life: number;
      maxLife: number;
    }
    const sparks: TrailSpark[] = [];

    const finishOnce = () => {
      if (completedRef.current) return;
      completedRef.current = true;
      onCompleteRef.current();
    };

    const maxEnd = Math.max(...fleet.map((f) => f.startDelay + f.duration));
    const startWallTs = performance.now();
    let elapsed = 0;
    let lastTs = startWallTs;
    let shootingStarted = false;
    let rafId = 0;

    const tick = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      // Use true wall-clock elapsed time so butterflies ALWAYS complete on schedule even under software WebGL!
      elapsed = (ts - startWallTs) / 1000;

      if (tCtx) {
        tCtx.clearRect(0, 0, vw, vh);
      }

      let allExited = true;
      for (let i = 0; i < fleet.length; i++) {
        const f = fleet[i];
        const refs = wingRefs.current[i];
        if (!refs?.el || !refs.leftW || !refs.rightW) continue;

        const localT = elapsed - f.startDelay;
        if (localT < 0) {
          allExited = false;
          refs.el.style.opacity = '0';
          continue;
        }
        const u = localT / f.duration;
        if (u < 1) allExited = false;

        if (u >= 1) {
          refs.el.style.opacity = '0';
          continue;
        }

        const sample = sampleButterflyPath(f.pts, u);
        // Quick emergence fade-in only while lifting out of envelope mouth; NEVER fade out mid-screen!
        const emergeOpacity = u < 0.06 ? u / 0.06 : 1;
        const heading = Math.max(-42, Math.min(42, (sample.headingDeg - 0) * 0.35));
        refs.el.style.opacity = String(Math.min(1, emergeOpacity));
        refs.el.style.transform = `translate3d(${sample.x.toFixed(1)}px, ${sample.y.toFixed(1)}px, 0) scale(${sample.scale.toFixed(3)}) rotate(${(sample.bankDeg * 0.45 + heading * 0.35).toFixed(1)}deg)`;

        // Natural independent articulated wingbeats with gentle glide variation
        const speedMod = 0.85 + 0.25 * Math.sin(elapsed * 1.4 + f.flapPhase);
        const flap = Math.sin(elapsed * f.flapSpeed * speedMod + f.flapPhase);
        const deg = flap * 66;
        refs.leftW.style.transform = `perspective(500px) rotateY(${deg.toFixed(1)}deg)`;
        refs.rightW.style.transform = `perspective(500px) rotateY(${(-deg).toFixed(1)}deg)`;

        // Luminous delicate trail behind hero & final butterflies
        if (f.leavesTrail && sample.y > -40 && sample.y < vh + 40 && Math.random() < 0.65) {
          sparks.push({
            x: sample.x + (Math.random() - 0.5) * f.widthPx * 0.35,
            y: sample.y + (Math.random() - 0.5) * 14,
            vx: (Math.random() - 0.5) * 24,
            vy: -12 + Math.random() * 28,
            r: 1.5 + Math.random() * 2.8,
            life: 0,
            maxLife: 0.75 + Math.random() * 0.55,
          });
        }
      }

      if (tCtx) {
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.life += dt;
          if (sp.life >= sp.maxLife) {
            sparks.splice(i, 1);
            continue;
          }
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          const a = (1 - sp.life / sp.maxLife) * 0.85;
          const grad = tCtx.createRadialGradient(sp.x, sp.y, 0, sp.x, sp.y, sp.r * 2.4);
          grad.addColorStop(0, palette.accent);
          grad.addColorStop(0.45, palette.rimGlow);
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          tCtx.globalAlpha = a;
          tCtx.fillStyle = grad;
          tCtx.beginPath();
          tCtx.arc(sp.x, sp.y, sp.r * 2.4, 0, Math.PI * 2);
          tCtx.fill();
        }
        tCtx.globalAlpha = 1;
      }

      // Trigger delicate shooting star across top sky right as the final butterfly exits
      if (!shootingStarted && elapsed >= maxEnd - 0.55 && shootingStarRef.current) {
        shootingStarted = true;
        shootingStarRef.current.animate(
          [
            { transform: 'translate3d(-10vw, 12vh, 0) rotate(-14deg) scaleX(0.3)', opacity: 0 },
            { transform: 'translate3d(28vw, 6vh, 0) rotate(-14deg) scaleX(1.1)', opacity: 0.95, offset: 0.35 },
            { transform: 'translate3d(88vw, -2vh, 0) rotate(-14deg) scaleX(0.6)', opacity: 0 },
          ],
          { duration: 920, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'forwards' }
        );
      }

      if (allExited || elapsed > maxEnd + 0.35) {
        window.setTimeout(finishOnce, shootingStarted ? 450 : 80);
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      createdNodes.forEach((n) => n.remove());
    };
  }, [active, origin, palette, skipNonce]);

  if (!active) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[65] overflow-hidden"
    >
      <canvas ref={trailCanvasRef} className="absolute inset-0 h-full w-full" />
      <div ref={layerRef} className="absolute inset-0 h-full w-full" />
      <div
        ref={shootingStarRef}
        className="absolute left-0 top-0 h-[2px] w-[140px] rounded-full opacity-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(248,226,166,0.9) 65%, #FFFFFF 100%)',
          boxShadow: '0 0 12px rgba(248,226,166,0.85)',
        }}
      />
    </div>
  );
}
