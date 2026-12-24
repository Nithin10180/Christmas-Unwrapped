import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../utils/device';
import { SnowHeightMap } from '../SnowAccumulation/snowHeightMap';
import { SnowballSystem } from '../SnowballPhysics/snowballSystem';
import type { SnowControllerHandle, SnowVortex, SnowflakeParticle } from './snowTypes';

interface SnowCanvasProps {
  paused?: boolean;
  hideHint?: boolean;
}

function createCrystalSprites(): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = [];

  // 0: Tiny soft dot particle
  const tiny = document.createElement('canvas');
  tiny.width = 16;
  tiny.height = 16;
  const tCtx = tiny.getContext('2d')!;
  const tg = tCtx.createRadialGradient(8, 8, 0, 8, 8, 7.5);
  tg.addColorStop(0, 'rgba(255, 255, 255, 1)');
  tg.addColorStop(0.55, 'rgba(232, 245, 255, 0.72)');
  tg.addColorStop(1, 'rgba(201, 233, 255, 0)');
  tCtx.fillStyle = tg;
  tCtx.beginPath();
  tCtx.arc(8, 8, 7.5, 0, Math.PI * 2);
  tCtx.fill();
  sprites.push(tiny);

  // 1: Medium delicate glowing crystal flake
  const med = document.createElement('canvas');
  med.width = 28;
  med.height = 28;
  const mCtx = med.getContext('2d')!;
  mCtx.translate(14, 14);
  const mg = mCtx.createRadialGradient(0, 0, 0, 0, 0, 12);
  mg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  mg.addColorStop(0.45, 'rgba(232, 244, 255, 0.5)');
  mg.addColorStop(1, 'rgba(201, 233, 255, 0)');
  mCtx.fillStyle = mg;
  mCtx.beginPath();
  mCtx.arc(0, 0, 12, 0, Math.PI * 2);
  mCtx.fill();
  mCtx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  mCtx.lineWidth = 1.2;
  mCtx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    mCtx.save();
    mCtx.rotate((Math.PI / 3) * i);
    mCtx.beginPath();
    mCtx.moveTo(0, 0);
    mCtx.lineTo(0, -7.8);
    mCtx.stroke();
    mCtx.restore();
  }
  sprites.push(med);

  // 2 & 3: Detailed 6-sided dendritic snowflakes (two variants)
  for (let v = 0; v < 2; v++) {
    const lg = document.createElement('canvas');
    lg.width = 48;
    lg.height = 48;
    const ctx = lg.getContext('2d')!;
    ctx.translate(24, 24);
    ctx.strokeStyle = 'rgba(248, 253, 255, 0.96)';
    ctx.lineCap = 'round';
    ctx.lineWidth = v === 0 ? 1.5 : 1.25;
    ctx.shadowColor = 'rgba(201, 233, 255, 0.55)';
    ctx.shadowBlur = 4;

    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((Math.PI / 3) * i);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -17.5);
      // Outer chevron
      ctx.moveTo(0, -11.5);
      ctx.lineTo(-4.6, -15.2);
      ctx.moveTo(0, -11.5);
      ctx.lineTo(4.6, -15.2);
      // Inner chevron
      ctx.moveTo(0, -6.5);
      ctx.lineTo(-3.4, -9.2);
      ctx.moveTo(0, -6.5);
      ctx.lineTo(3.4, -9.2);
      if (v === 1) {
        ctx.moveTo(0, -14.8);
        ctx.lineTo(-2.2, -16.8);
        ctx.moveTo(0, -14.8);
        ctx.lineTo(2.2, -16.8);
      }
      ctx.stroke();
      ctx.restore();
    }
    sprites.push(lg);
  }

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
  if (width < 480) {
    return hw <= 4 ? 82 : 128;
  }
  if (width < 900) {
    return hw <= 4 ? 115 : 165;
  }
  return hw <= 4 ? 220 : 320;
}

function initParticle(p: SnowflakeParticle, width: number, height: number, randomY: boolean): void {
  const rKind = Math.random();
  // ~60% tiny, ~30% medium, ~10% large detailed crystals
  const kind: 0 | 1 | 2 = rKind < 0.6 ? 0 : rKind < 0.9 ? 1 : 2;
  const rLayer = Math.random();
  const layer: 0 | 1 | 2 = rLayer < 0.36 ? 0 : rLayer < 0.78 ? 1 : 2;

  const sizeBase =
    kind === 0
      ? 1.1 + Math.random() * 1.15
      : kind === 1
        ? 2.2 + Math.random() * 1.9
        : 4.4 + Math.random() * 3.4;

  const layerScale = layer === 0 ? 0.76 : layer === 1 ? 1.0 : 1.18;
  p.kind = kind;
  p.layer = layer;
  p.size = sizeBase * layerScale;
  p.opacity =
    layer === 0
      ? 0.28 + Math.random() * 0.26
      : layer === 1
        ? 0.5 + Math.random() * 0.32
        : 0.7 + Math.random() * 0.26;
  p.baseSpeed =
    (layer === 0 ? 18 : layer === 1 ? 30 : 45) +
    (kind === 2 ? 8 : 0) +
    Math.random() * 16;
  p.x = Math.random() * width;
  p.y = randomY ? Math.random() * (height + 24) - 24 : -14 - Math.random() * 40;
  p.vx = (Math.random() - 0.5) * 10;
  p.vy = p.baseSpeed;
  p.rotation = Math.random() * Math.PI * 2;
  p.spin = (Math.random() - 0.5) * (kind === 0 ? 0.25 : 0.78);
  p.swayPhase = Math.random() * Math.PI * 2;
  p.swayFreq = 0.5 + Math.random() * 1.1;
  p.swayAmp = 10 + Math.random() * 20;
  p.attractFactor = Math.random() < 0.3 ? 1 : -1;
  p.spriteIdx = kind === 0 ? 0 : kind === 1 ? 1 : Math.random() < 0.5 ? 2 : 3;
}

export const SnowCanvas = forwardRef<SnowControllerHandle, SnowCanvasProps>(function SnowCanvas(
  { paused = false, hideHint = false },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const snowMapRef = useRef<SnowHeightMap | null>(null);
  const snowballRef = useRef<SnowballSystem>(new SnowballSystem(200));
  const pausedRef = useRef(paused);
  const [showHint, setShowHint] = useState(true);
  const hintDismissedRef = useRef(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const swirlPulseRef = useRef(0);

  useImperativeHandle(ref, () => ({
    emitRimBurst(centerX: number, centerY: number, radius: number) {
      const sys = snowballRef.current;
      // Scatter resting snow along the upper rim of the wheel
      for (let i = 0; i < 16; i++) {
        const angle = -Math.PI + (Math.PI * i) / 15 + (Math.random() - 0.5) * 0.14;
        const x = centerX + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius;
        sys.spawnBurst(x, y, 2, { speed: 120, upwardBias: 70 });
      }
    },
    emitGoldenBurst(centerX: number, centerY: number) {
      snowballRef.current.spawnBurst(centerX, centerY, 46, {
        speed: 250,
        goldenMix: true,
        upwardBias: 135,
      });
    },
    emitSwirlTransition() {
      swirlPulseRef.current = 1.35;
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = prefersReducedMotion();
    const sprites = createCrystalSprites();

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2);
    let targetCount = reduced ? 48 : getInitialBudget(width);
    let activeCount = targetCount;

    const snowMap = new SnowHeightMap(width, height);
    snowMapRef.current = snowMap;

    const pool: SnowflakeParticle[] = [];
    for (let i = 0; i < 400; i++) {
      const p: SnowflakeParticle = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        baseSpeed: 28,
        size: 2,
        opacity: 0.7,
        rotation: 0,
        spin: 0,
        layer: 1,
        kind: 0,
        swayPhase: 0,
        swayFreq: 0.8,
        swayAmp: 14,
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
      targetCount = reduced ? 48 : getInitialBudget(width);
      activeCount = Math.min(activeCount, targetCount);
      if (activeCount < targetCount * 0.75) {
        activeCount = targetCount;
      }
    };
    resizeCanvas();

    const dismissHint = () => {
      if (!hintDismissedRef.current) {
        hintDismissedRef.current = true;
        setShowHint(false);
      }
    };

    // Pointer physics state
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
    const vortex: SnowVortex = { x: 0, y: 0, strength: 0, direction: 1, radius: 135 };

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
        if (pointer.downOnSnow) {
          snowballRef.current.startGathering(pointer.x, pointer.y);
        }
      }, 260);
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

      // If user moves far before hold completes, cancel snowball hold and let swipe physics run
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

      // Swipe through accumulated bottom snowbank
      const snowTopY = snowMap.getSurfaceY(e.clientX);
      if (e.clientY >= snowTopY - 36 && (pointer.downOnSnow || e.pointerType === 'mouse')) {
        snowMap.swipeSnow(e.clientX, dx, e.pointerType === 'touch' ? 1.35 : 0.85);
      }

      // Detect circular gesture -> rotating snow vortex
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
            const a = trailAngles[i - 1];
            const b = trailAngles[i];
            crossSum += a.dx * b.dy - a.dy * b.dx;
          }
          if (Math.abs(crossSum) > 520) {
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
        snowballRef.current.releaseHeld(pointer.vx * 0.92, pointer.vy * 0.92);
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

    const handlePointerLeave = () => {
      if (!snowballRef.current.activeBall) {
        pointer.active = false;
      }
    };

    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', handlePointerCancel, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let slowFrameCounter = 0;
    let fastFrameCounter = 0;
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

      // Adaptive performance scaler (keeps mobile silky smooth)
      if (!reduced) {
        if (rawDt > 0.032) {
          slowFrameCounter++;
          fastFrameCounter = 0;
          if (slowFrameCounter > 25 && activeCount > 60) {
            activeCount = Math.max(60, Math.round(activeCount * 0.85));
            slowFrameCounter = 0;
          }
        } else if (rawDt < 0.019) {
          fastFrameCounter++;
          slowFrameCounter = 0;
          if (fastFrameCounter > 90 && activeCount < targetCount) {
            activeCount = Math.min(targetCount, activeCount + 10);
            fastFrameCounter = 0;
          }
        }
      }

      // Gentle breathing wind gusts + optional transition swirl pulse
      const swirlBoost = swirlPulseRef.current;
      if (swirlBoost > 0) {
        swirlPulseRef.current = Math.max(0, swirlBoost - dt * 1.15);
      }
      const wind =
        Math.sin(elapsed * 0.24) * 14 +
        Math.sin(elapsed * 0.09 + 1.4) * 20 +
        swirlBoost * 165;

      // Decay snow vortex gracefully
      if (vortex.strength > 0.005) {
        vortex.strength *= Math.pow(0.28, dt);
      } else {
        vortex.strength = 0;
      }

      // Decay pointer velocity between moves
      pointer.vx *= Math.pow(0.08, dt);
      pointer.vy *= Math.pow(0.08, dt);

      snowMap.step(dt, wind);
      snowballRef.current.step(dt, width, height, snowMap);

      ctx.clearRect(0, 0, width, height);

      // Update & draw flakes by depth layer (bg -> mid -> fg)
      const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);
      for (let i = 0; i < activeCount; i++) {
        const p = pool[i];
        const depthMult = p.layer === 0 ? 0.55 : p.layer === 1 ? 1.0 : 1.38;

        const targetVx =
          wind * depthMult * 0.6 +
          Math.sin(elapsed * p.swayFreq + p.swayPhase) * p.swayAmp;
        p.vx += (targetVx - p.vx) * Math.min(1, dt * 1.9);
        p.vy += (p.baseSpeed - p.vy) * Math.min(1, dt * 2.2);

        // Pointer gentle swirl, attraction, and fast wind wake
        if (pointer.active && !reduced) {
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const distSq = dx * dx + dy * dy;
          const influenceR = p.layer === 2 ? 150 : 120;
          if (distSq < influenceR * influenceR && distSq > 9) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / influenceR;
            // Some gently drawn toward cursor, others delicately swirl sideways
            const pull = p.attractFactor * 42 * falloff * dt;
            p.vx += (dx / dist) * pull - (dy / dist) * 28 * falloff * dt;
            p.vy += (dy / dist) * pull + (dx / dist) * 18 * falloff * dt;
            // Swipe/wind trail push proportional to velocity
            if (pointerSpeed > 45) {
              p.vx += pointer.vx * falloff * 0.085 * depthMult * dt * 16;
              p.vy += pointer.vy * falloff * 0.055 * depthMult * dt * 16;
            }
          }
        }

        // Rotating circular gesture vortex
        if (vortex.strength > 0.01) {
          const dx = p.x - vortex.x;
          const dy = p.y - vortex.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < vortex.radius * vortex.radius && distSq > 16) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / vortex.radius;
            const tx = (-dy / dist) * vortex.direction;
            const ty = (dx / dist) * vortex.direction;
            const force = 260 * vortex.strength * falloff * dt;
            p.vx += tx * force - (dx / dist) * force * 0.25;
            p.vy += ty * force - (dy / dist) * force * 0.25;
          }
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.spin * dt;

        // Wrap horizontally
        if (p.x < -20) p.x = width + 18;
        if (p.x > width + 20) p.x = -18;

        // Settle onto height-map snowbank at bottom!
        const surfaceY = snowMap.getSurfaceY(p.x);
        if (p.y >= surfaceY) {
          snowMap.deposit(p.x, p.kind === 2 ? 0.28 : 0.14, 2);
          initParticle(p, width, height, false);
          continue;
        }

        // Draw cached sprite
        const sprite = sprites[p.spriteIdx];
        const drawSize = p.kind === 0 ? p.size * 3.1 : p.kind === 1 ? p.size * 2.55 : p.size * 2.3;
        ctx.globalAlpha = p.opacity;
        if (p.kind === 0) {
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
      document.removeEventListener('pointerleave', handlePointerLeave);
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
          className="pointer-events-none fixed bottom-[max(3.15rem,calc(env(safe-area-inset-bottom)+2.6rem))] left-1/2 z-30 -translate-x-1/2 transition-opacity duration-500 sm:bottom-[max(2.6rem,calc(env(safe-area-inset-bottom)+2.2rem))]"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F4D58D]/40 bg-[#07152E]/78 px-3.5 py-1.5 text-xs font-medium tracking-wide text-[#F4FAFF]/95 shadow-[0_6px_20px_rgba(4,12,28,0.55)] backdrop-blur-sm">
            Swipe through the snow ✨
          </span>
        </div>
      )}
    </>
  );
});
