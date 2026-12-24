import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../utils/device';
import { SnowHeightMap } from '../SnowAccumulation/snowHeightMap';
import { SnowballSystem } from '../SnowballPhysics/snowballSystem';
import type { SnowControllerHandle, SnowVortex, SnowflakeParticle } from './snowTypes';

interface SnowCanvasProps {
  paused?: boolean;
  hideHint?: boolean;
  enableLampTint?: boolean;
}

/**
 * Generates cool winter sprites (0..2) and warm lamp-illuminated sprites (3..5)
 * so flakes drifting near golden tree/lamp lights naturally catch warm highlights.
 */
function createCameraSnowSprites(): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = [];

  const makeSoftFlake = (size: number, coreRgba: string, midRgba: string, outerRgba: string) => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const r = size * 0.5;
    const g = ctx.createRadialGradient(r, r, 0, r, r, r - 0.5);
    g.addColorStop(0, coreRgba);
    g.addColorStop(0.38, midRgba);
    g.addColorStop(1, outerRgba);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(r, r, r - 0.5, 0, Math.PI * 2);
    ctx.fill();
    return c;
  };

  const makeDelicateCrystal = (strokeRgba: string, glowRgba: string) => {
    const c = document.createElement('canvas');
    c.width = 40;
    c.height = 40;
    const ctx = c.getContext('2d')!;
    ctx.translate(20, 20);
    ctx.strokeStyle = strokeRgba;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.05;
    ctx.shadowColor = glowRgba;
    ctx.shadowBlur = 3.5;
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((Math.PI / 3) * i);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -13.5);
      ctx.moveTo(0, -8.5);
      ctx.lineTo(-3.4, -11.4);
      ctx.moveTo(0, -8.5);
      ctx.lineTo(3.4, -11.4);
      ctx.stroke();
      ctx.restore();
    }
    return c;
  };

  // Cool sky-lit sprites (0: tiny bokeh, 1: mid soft bokeh, 2: delicate crystal)
  sprites.push(makeSoftFlake(14, 'rgba(238,245,252,0.96)', 'rgba(196,216,238,0.48)', 'rgba(160,190,224,0)'));
  sprites.push(makeSoftFlake(26, 'rgba(244,248,252,0.9)', 'rgba(202,220,240,0.34)', 'rgba(160,190,224,0)'));
  sprites.push(makeDelicateCrystal('rgba(236,244,252,0.88)', 'rgba(182,210,240,0.45)'));

  // Warm tungsten/champagne-lit sprites (3..5)
  sprites.push(makeSoftFlake(14, 'rgba(255,244,220,0.98)', 'rgba(232,206,154,0.52)', 'rgba(212,175,117,0)'));
  sprites.push(makeSoftFlake(26, 'rgba(255,245,224,0.92)', 'rgba(232,206,154,0.36)', 'rgba(212,175,117,0)'));
  sprites.push(makeDelicateCrystal('rgba(252,238,208,0.9)', 'rgba(212,175,117,0.48)'));

  return sprites;
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest(
      'input, textarea, select, button, a, label, [role="button"], [data-snow-ignore="true"]'
    )
  );
}

function getInitialBudget(width: number): number {
  const hw = navigator.hardwareConcurrency ?? 4;
  if (width < 480) return hw <= 4 ? 72 : 112;
  if (width < 900) return hw <= 4 ? 105 : 150;
  return hw <= 4 ? 190 : 285;
}

function initParticle(p: SnowflakeParticle, width: number, height: number, randomY: boolean): void {
  const rKind = Math.random();
  // Mostly delicate tiny camera flakes (68%), medium soft flakes (25%), occasional crystal (7%)
  const kind: 0 | 1 | 2 = rKind < 0.68 ? 0 : rKind < 0.93 ? 1 : 2;
  const rLayer = Math.random();
  const layer: 0 | 1 | 2 = rLayer < 0.42 ? 0 : rLayer < 0.82 ? 1 : 2;

  const sizeBase =
    kind === 0
      ? 0.9 + Math.random() * 0.95
      : kind === 1
        ? 1.7 + Math.random() * 1.45
        : 3.1 + Math.random() * 2.5;

  const layerScale = layer === 0 ? 0.72 : layer === 1 ? 0.96 : 1.24;
  p.kind = kind;
  p.layer = layer;
  p.size = sizeBase * layerScale;
  p.opacity =
    layer === 0
      ? 0.22 + Math.random() * 0.24
      : layer === 1
        ? 0.42 + Math.random() * 0.28
        : 0.56 + Math.random() * 0.28;
  p.baseSpeed =
    (layer === 0 ? 15 : layer === 1 ? 26 : 39) +
    (kind === 2 ? 5 : 0) +
    Math.random() * 14;
  p.x = Math.random() * width;
  p.y = randomY ? Math.random() * (height + 24) - 24 : -14 - Math.random() * 36;
  p.vx = (Math.random() - 0.5) * 9;
  p.vy = p.baseSpeed;
  p.rotation = Math.random() * Math.PI * 2;
  p.spin = (Math.random() - 0.5) * (kind === 0 ? 0.16 : 0.48);
  p.swayPhase = Math.random() * Math.PI * 2;
  p.swayFreq = 0.4 + Math.random() * 0.95;
  p.swayAmp = 8 + Math.random() * 18;
  p.attractFactor = Math.random() < 0.3 ? 1 : -1;
  p.spriteIdx = kind;
}

export const SnowCanvas = forwardRef<SnowControllerHandle, SnowCanvasProps>(function SnowCanvas(
  { paused = false, hideHint = false, enableLampTint = true },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const snowMapRef = useRef<SnowHeightMap | null>(null);
  const snowballRef = useRef<SnowballSystem>(new SnowballSystem(180));
  const pausedRef = useRef(paused);
  const lampTintRef = useRef(enableLampTint);
  const [showHint, setShowHint] = useState(true);
  const hintDismissedRef = useRef(false);
  const swirlPulseRef = useRef(0);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    lampTintRef.current = enableLampTint;
  }, [enableLampTint]);

  useImperativeHandle(ref, () => ({
    emitRimBurst(centerX: number, centerY: number, radius: number) {
      const sys = snowballRef.current;
      for (let i = 0; i < 14; i++) {
        const angle = -Math.PI + (Math.PI * i) / 13 + (Math.random() - 0.5) * 0.18;
        sys.spawnBurst(
          centerX + Math.cos(angle) * radius,
          centerY + Math.sin(angle) * radius,
          2,
          { speed: 95, upwardBias: 42 }
        );
      }
    },
    emitGoldenBurst(centerX: number, centerY: number) {
      snowballRef.current.spawnBurst(centerX, centerY, 30, {
        speed: 145,
        goldenMix: true,
        upwardBias: 85,
      });
    },
    emitSwirlTransition() {
      swirlPulseRef.current = 1.0;
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = prefersReducedMotion();
    const sprites = createCameraSnowSprites();

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2);
    let targetCount = reduced ? 40 : getInitialBudget(width);
    let activeCount = targetCount;

    const snowMap = new SnowHeightMap(width, height);
    snowMapRef.current = snowMap;

    const pool: SnowflakeParticle[] = [];
    for (let i = 0; i < 360; i++) {
      const p: SnowflakeParticle = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        baseSpeed: 24,
        size: 1.5,
        opacity: 0.5,
        rotation: 0,
        spin: 0,
        layer: 1,
        kind: 0,
        swayPhase: 0,
        swayFreq: 0.7,
        swayAmp: 12,
        attractFactor: 1,
        spriteIdx: 0,
      };
      initParticle(p, width, height, true);
      pool.push(p);
    }

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      snowMap.resize(width, height, false);
      targetCount = reduced ? 40 : getInitialBudget(width);
      activeCount = Math.min(activeCount, targetCount);
      if (activeCount < targetCount * 0.75) activeCount = targetCount;
    };
    resizeCanvas();

    const dismissHint = () => {
      if (!hintDismissedRef.current) {
        hintDismissedRef.current = true;
        setShowHint(false);
      }
    };

    const pointer = {
      active: false,
      x: width * 0.5,
      y: height * 0.5,
      vx: 0,
      vy: 0,
      lastX: width * 0.5,
      lastY: height * 0.5,
      lastTime: performance.now(),
      downOnSnow: false,
      downStartX: 0,
      downStartY: 0,
      holdTimer: 0 as number,
    };

    const trailAngles: Array<{ dx: number; dy: number; x: number; y: number; t: number }> = [];
    const vortex: SnowVortex = { x: 0, y: 0, strength: 0, direction: 1, radius: 130 };

    const handlePointerDown = (e: PointerEvent) => {
      if (reduced || isInteractiveTarget(e.target)) return;
      dismissHint();
      pointer.active = true;
      pointer.downOnSnow = true;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.lastX = e.clientX;
      pointer.lastY = e.clientY;
      pointer.downStartX = e.clientX;
      pointer.downStartY = e.clientY;
      pointer.vx = 0;
      pointer.vy = 0;
      pointer.lastTime = performance.now();

      window.clearTimeout(pointer.holdTimer);
      pointer.holdTimer = window.setTimeout(() => {
        if (pointer.downOnSnow) snowballRef.current.startGathering(pointer.x, pointer.y);
      }, 280);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (reduced) return;
      if (isInteractiveTarget(e.target) && !snowballRef.current.activeBall) {
        pointer.active = false;
        return;
      }

      const now = performance.now();
      const dtMs = Math.max(8, now - pointer.lastTime);
      const dx = e.clientX - pointer.lastX;
      const dy = e.clientY - pointer.lastY;
      pointer.vx = (dx / dtMs) * 1000;
      pointer.vy = (dy / dtMs) * 1000;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.lastX = e.clientX;
      pointer.lastY = e.clientY;
      pointer.lastTime = now;
      pointer.active = true;

      const speed = Math.hypot(dx, dy);
      if (speed > 2) dismissHint();

      if (
        pointer.downOnSnow &&
        !snowballRef.current.activeBall &&
        Math.hypot(e.clientX - pointer.downStartX, e.clientY - pointer.downStartY) > 18
      ) {
        window.clearTimeout(pointer.holdTimer);
      }

      if (snowballRef.current.activeBall) {
        snowballRef.current.moveHeld(e.clientX, e.clientY, pointer.vx, pointer.vy);
        return;
      }

      const snowTopY = snowMap.getSurfaceY(e.clientX);
      if (e.clientY >= snowTopY - 34 && (pointer.downOnSnow || e.pointerType === 'mouse')) {
        snowMap.swipeSnow(e.clientX, dx, e.pointerType === 'touch' ? 1.25 : 0.8);
      }

      if (speed > 2.5) {
        trailAngles.push({ dx, dy, x: e.clientX, y: e.clientY, t: now });
        while (trailAngles.length > 14 || (trailAngles.length > 0 && now - trailAngles[0].t > 550)) {
          trailAngles.shift();
        }
        if (trailAngles.length >= 6) {
          let crossSum = 0;
          let cx = 0;
          let cy = 0;
          for (let i = 0; i < trailAngles.length; i++) {
            cx += trailAngles[i].x;
            cy += trailAngles[i].y;
          }
          cx /= trailAngles.length;
          cy /= trailAngles.length;
          for (let i = 1; i < trailAngles.length; i++) {
            crossSum += trailAngles[i - 1].dx * trailAngles[i].dy - trailAngles[i - 1].dy * trailAngles[i].dx;
          }
          if (Math.abs(crossSum) > 540) {
            vortex.x = cx;
            vortex.y = cy;
            vortex.direction = crossSum > 0 ? 1 : -1;
            vortex.strength = Math.min(1.0, Math.abs(crossSum) / 2600);
          }
        }
      }
    };

    const handlePointerUp = () => {
      window.clearTimeout(pointer.holdTimer);
      if (snowballRef.current.activeBall) {
        snowballRef.current.releaseHeld(pointer.vx * 0.9, pointer.vy * 0.9);
      }
      pointer.downOnSnow = false;
      pointer.active = false;
    };

    const handlePointerCancel = () => {
      window.clearTimeout(pointer.holdTimer);
      snowballRef.current.cancelHeld();
      pointer.downOnSnow = false;
      pointer.active = false;
    };

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', handlePointerCancel, { passive: true });

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let slowFrames = 0;
    let fastFrames = 0;
    let isTabHidden = document.hidden;

    const handleVisibility = () => {
      isTabHidden = document.hidden;
      lastTs = performance.now();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const frame = (ts: number) => {
      rafId = window.requestAnimationFrame(frame);
      if (isTabHidden || pausedRef.current) {
        lastTs = ts;
        return;
      }

      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      elapsed += dt;

      if (!reduced) {
        if (rawDt > 0.032) {
          slowFrames++;
          fastFrames = 0;
          if (slowFrames > 25 && activeCount > 55) {
            activeCount = Math.max(55, Math.round(activeCount * 0.85));
            slowFrames = 0;
          }
        } else if (rawDt < 0.019) {
          fastFrames++;
          slowFrames = 0;
          if (fastFrames > 90 && activeCount < targetCount) {
            activeCount = Math.min(targetCount, activeCount + 10);
            fastFrames = 0;
          }
        }
      }

      const swirlBoost = swirlPulseRef.current;
      if (swirlBoost > 0) swirlPulseRef.current = Math.max(0, swirlBoost - dt * 1.1);

      const wind =
        Math.sin(elapsed * 0.2) * 12 +
        Math.sin(elapsed * 0.075 + 1.4) * 17 +
        swirlBoost * 130;

      if (vortex.strength > 0.005) vortex.strength *= Math.pow(0.28, dt);
      else vortex.strength = 0;

      pointer.vx *= Math.pow(0.08, dt);
      pointer.vy *= Math.pow(0.08, dt);

      snowMap.step(dt, wind);
      snowballRef.current.step(dt, width, height, snowMap);

      ctx.clearRect(0, 0, width, height);

      // Warm lamp/tree light coordinates matching our real alpine photography
      const isDesktop = width >= 768;
      const lampX = isDesktop ? width * 0.78 : width * 0.72;
      const lampY = isDesktop ? height * 0.64 : height * 0.56;
      const lampR = isDesktop ? Math.min(340, width * 0.24) : Math.min(220, width * 0.45);
      const lampRSq = lampR * lampR;

      const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);
      for (let i = 0; i < activeCount; i++) {
        const p = pool[i];
        const depthMult = p.layer === 0 ? 0.52 : p.layer === 1 ? 1.0 : 1.38;

        const targetVx =
          wind * depthMult * 0.56 + Math.sin(elapsed * p.swayFreq + p.swayPhase) * p.swayAmp;
        p.vx += (targetVx - p.vx) * Math.min(1, dt * 1.85);
        p.vy += (p.baseSpeed - p.vy) * Math.min(1, dt * 2.1);

        if (pointer.active && !reduced) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const distSq = dx * dx + dy * dy;
          const influenceR = p.layer === 2 ? 145 : 115;
          if (distSq < influenceR * influenceR && distSq > 9) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / influenceR;
            const pull = p.attractFactor * 36 * falloff * dt;
            p.vx += (dx / dist) * pull - (dy / dist) * 24 * falloff * dt;
            p.vy += (dy / dist) * pull + (dx / dist) * 16 * falloff * dt;
            if (pointerSpeed > 45) {
              p.vx += pointer.vx * falloff * 0.08 * depthMult * dt * 16;
              p.vy += pointer.vy * falloff * 0.05 * depthMult * dt * 16;
            }
          }
        }

        if (vortex.strength > 0.01) {
          const dx = p.x - vortex.x;
          const dy = p.y - vortex.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < vortex.radius * vortex.radius && distSq > 16) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / vortex.radius;
            const tx = (-dy / dist) * vortex.direction;
            const ty = (dx / dist) * vortex.direction;
            const force = 235 * vortex.strength * falloff * dt;
            p.vx += tx * force - (dx / dist) * force * 0.22;
            p.vy += ty * force - (dy / dist) * force * 0.22;
          }
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.spin * dt;

        if (p.x < -18) p.x = width + 16;
        if (p.x > width + 18) p.x = -16;

        const surfaceY = snowMap.getSurfaceY(p.x);
        if (p.y >= surfaceY) {
          snowMap.deposit(p.x, p.kind === 2 ? 0.22 : 0.1, 2);
          initParticle(p, width, height, false);
          continue;
        }

        // Subtle warm champagne-gold illumination when passing near street lamp / tree lights
        let isWarmLit = false;
        if (lampTintRef.current) {
          const lx = p.x - lampX;
          const ly = p.y - lampY;
          isWarmLit = lx * lx + ly * ly < lampRSq;
        }

        const sprite = sprites[isWarmLit ? p.spriteIdx + 3 : p.spriteIdx];
        const drawSize = p.kind === 0 ? p.size * 3.1 : p.kind === 1 ? p.size * 2.8 : p.size * 2.6;
        ctx.globalAlpha = isWarmLit ? Math.min(0.95, p.opacity * 1.25) : p.opacity;

        if (p.kind !== 2) {
          ctx.drawImage(sprite, p.x - drawSize * 0.5, p.y - drawSize * 0.5, drawSize, drawSize);
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.drawImage(sprite, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
          ctx.restore();
        }
      }

      ctx.globalAlpha = 1;
      snowMap.render(ctx);
      snowballRef.current.render(ctx);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(pointer.holdTimer);
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30 h-full w-full"
      />
      {showHint && !hideHint && !paused && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed bottom-[max(1.3rem,calc(env(safe-area-inset-bottom)+1rem))] left-1/2 z-30 -translate-x-1/2 transition-opacity duration-500 md:bottom-[max(1.8rem,calc(env(safe-area-inset-bottom)+1.4rem))] md:left-auto md:right-8 md:translate-x-0"
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#D4AF75]/28 bg-[#050A12]/62 px-4 py-1.5 text-[11px] font-medium tracking-[0.07em] text-[#E8D3AA]/90 backdrop-blur-md">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF75]/80" />
            Move or swipe through the snow
          </span>
        </div>
      )}
    </>
  );
});
