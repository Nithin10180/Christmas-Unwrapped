import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { prefersReducedMotion } from '../../utils/device';
import { SnowHeightMap } from '../SnowAccumulation/snowHeightMap';
import { SnowballSystem } from '../SnowballPhysics/snowballSystem';
import type { SnowControllerHandle, SnowVortex, SnowflakeParticle } from './snowTypes';

interface SnowCanvasProps {
  paused?: boolean;
  hideHint?: boolean;
  enableLampTint?: boolean;
  onSnowballImpact?: (x: number, y: number, vx: number, vy: number) => void;
}

/**
 * Generates cool matte/soft winter flakes (0..2) and warm lamp-tinted flakes (3..5).
 * Tuned against the supplied Claude reference recording: delicate, crisp-soft, never bubbly.
 */
function createSnowSprites(): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = [];

  const makeSoft = (size: number, core: string, mid: string, edge: string) => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const r = size * 0.5;
    const g = ctx.createRadialGradient(r, r, 0, r, r, r - 0.5);
    g.addColorStop(0, core);
    g.addColorStop(0.45, mid);
    g.addColorStop(1, edge);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(r, r, r - 0.5, 0, Math.PI * 2);
    ctx.fill();
    return c;
  };

  const makeCrystal = (stroke: string) => {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 32;
    const ctx = c.getContext('2d')!;
    ctx.translate(16, 16);
    ctx.strokeStyle = stroke;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.0;
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((Math.PI / 3) * i);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -10.5);
      ctx.moveTo(0, -6.5);
      ctx.lineTo(-2.8, -8.8);
      ctx.moveTo(0, -6.5);
      ctx.lineTo(2.8, -8.8);
      ctx.stroke();
      ctx.restore();
    }
    return c;
  };

  sprites.push(makeSoft(12, 'rgba(242,246,250,0.95)', 'rgba(202,216,232,0.5)', 'rgba(170,194,222,0)'));
  sprites.push(makeSoft(20, 'rgba(244,248,252,0.88)', 'rgba(204,218,234,0.34)', 'rgba(170,194,222,0)'));
  sprites.push(makeCrystal('rgba(238,244,250,0.85)'));

  sprites.push(makeSoft(12, 'rgba(255,244,222,0.98)', 'rgba(232,206,154,0.5)', 'rgba(212,175,117,0)'));
  sprites.push(makeSoft(20, 'rgba(255,245,225,0.9)', 'rgba(232,206,154,0.34)', 'rgba(212,175,117,0)'));
  sprites.push(makeCrystal('rgba(252,238,208,0.88)'));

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

function getBudget(width: number): number {
  const hw = navigator.hardwareConcurrency ?? 4;
  if (width < 480) return hw <= 4 ? 70 : 110; // LOW/MEDIUM mobile
  if (width < 900) return hw <= 4 ? 100 : 148;
  return hw <= 4 ? 185 : 260; // HIGH desktop
}

/**
 * Exact reference-tuned distribution:
 * 70% tiny (0.8–1.8px), 25% medium (1.8–3.5px), 5% detailed crystals (3.5–6px).
 */
function initParticle(p: SnowflakeParticle, width: number, height: number, randomY: boolean): void {
  const rKind = Math.random();
  const kind: 0 | 1 | 2 = rKind < 0.7 ? 0 : rKind < 0.95 ? 1 : 2;
  const rLayer = Math.random();
  const layer: 0 | 1 | 2 = rLayer < 0.44 ? 0 : rLayer < 0.84 ? 1 : 2;

  const sizeBase =
    kind === 0
      ? 0.8 + Math.random() * 1.0
      : kind === 1
        ? 1.8 + Math.random() * 1.7
        : 3.5 + Math.random() * 2.5;

  const layerScale = layer === 0 ? 0.78 : layer === 1 ? 1.0 : 1.18;
  p.kind = kind;
  p.layer = layer;
  p.size = sizeBase * layerScale;
  p.opacity =
    layer === 0
      ? 0.25 + Math.random() * 0.25
      : layer === 1
        ? 0.46 + Math.random() * 0.26
        : 0.62 + Math.random() * 0.25;
  p.baseSpeed =
    (layer === 0 ? 15 : layer === 1 ? 25 : 37) + (kind === 2 ? 4 : 0) + Math.random() * 12;
  p.x = Math.random() * width;
  p.y = randomY ? Math.random() * (height + 24) - 24 : -14 - Math.random() * 36;
  p.vx = (Math.random() - 0.5) * 8;
  p.vy = p.baseSpeed;
  p.rotation = Math.random() * Math.PI * 2;
  p.spin = (Math.random() - 0.5) * (kind === 0 ? 0.14 : 0.42);
  p.swayPhase = Math.random() * Math.PI * 2;
  p.swayFreq = 0.42 + Math.random() * 0.88;
  p.swayAmp = 7 + Math.random() * 16;
  p.attractFactor = Math.random() < 0.35 ? 1 : -0.3;
  p.spriteIdx = kind;
}

export const SnowCanvas = forwardRef<SnowControllerHandle, SnowCanvasProps>(function SnowCanvas(
  { paused = false, hideHint = false, enableLampTint = true, onSnowballImpact },
  ref
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const snowMapRef = useRef<SnowHeightMap | null>(null);
  const snowballRef = useRef<SnowballSystem>(new SnowballSystem(200));
  const pausedRef = useRef(paused);
  const lampTintRef = useRef(enableLampTint);
  const impactCbRef = useRef(onSnowballImpact);
  const swirlPulseRef = useRef(0);

  const [showHint, setShowHint] = useState(true);
  const [hasSnowObjects, setHasSnowObjects] = useState(false);
  const hintDismissedRef = useRef(false);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    lampTintRef.current = enableLampTint;
  }, [enableLampTint]);
  useEffect(() => {
    impactCbRef.current = onSnowballImpact;
  }, [onSnowballImpact]);

  useImperativeHandle(ref, () => ({
    emitRimBurst(centerX: number, centerY: number, radius: number) {
      const sys = snowballRef.current;
      for (let i = 0; i < 16; i++) {
        const angle = -Math.PI + (Math.PI * i) / 15 + (Math.random() - 0.5) * 0.18;
        sys.spawnBurst(
          centerX + Math.cos(angle) * radius,
          centerY + Math.sin(angle) * radius,
          2,
          { speed: 95, upwardBias: 42 }
        );
      }
    },
    emitGoldenBurst(centerX: number, centerY: number) {
      snowballRef.current.spawnBurst(centerX, centerY, 28, {
        speed: 138,
        goldenMix: true,
        upwardBias: 80,
      });
    },
    emitSwirlTransition() {
      swirlPulseRef.current = 1.0;
    },
  }));

  const handleResetSnow = () => {
    snowballRef.current.reset();
    snowMapRef.current?.reset();
    setHasSnowObjects(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = prefersReducedMotion();
    const sprites = createSnowSprites();

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.5 : 2);
    let targetCount = reduced ? 40 : getBudget(width);
    let activeCount = targetCount;

    const snowMap = new SnowHeightMap(width, height);
    snowMapRef.current = snowMap;

    const pool: SnowflakeParticle[] = [];
    for (let i = 0; i < 320; i++) {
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
      targetCount = reduced ? 40 : getBudget(width);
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
      ax: 0,
      ay: 0,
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

      // 1) Grab an existing resting snowball or top ball of snowman immediately!
      const hitBall = snowballRef.current.findBallAt(e.clientX, e.clientY);
      if (hitBall) {
        snowballRef.current.grabExisting(hitBall);
        document.body.style.cursor = 'grabbing';
        setHasSnowObjects(true);
        return;
      }

      // 2) Hold on snowbank (fast 180ms) or sky (300ms) starts forming a new snowball!
      const onBank = e.clientY >= snowMap.getSurfaceY(e.clientX) - 48;
      window.clearTimeout(pointer.holdTimer);
      pointer.holdTimer = window.setTimeout(
        () => {
          if (pointer.downOnSnow && !snowballRef.current.activeHeldBall) {
            snowballRef.current.startGathering(pointer.x, pointer.y, snowMap);
            document.body.style.cursor = 'grabbing';
            setHasSnowObjects(true);
          }
        },
        onBank ? 170 : 280
      );
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (reduced) return;
      const held = snowballRef.current.activeHeldBall;
      if (isInteractiveTarget(e.target) && !held) {
        pointer.active = false;
        return;
      }

      const now = performance.now();
      const dtMs = Math.max(8, now - pointer.lastTime);
      const dx = e.clientX - pointer.lastX;
      const dy = e.clientY - pointer.lastY;
      const newVx = (dx / dtMs) * 1000;
      const newVy = (dy / dtMs) * 1000;
      pointer.ax = (newVx - pointer.vx) / (dtMs / 1000);
      pointer.ay = (newVy - pointer.vy) / (dtMs / 1000);
      pointer.vx = newVx;
      pointer.vy = newVy;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.lastX = e.clientX;
      pointer.lastY = e.clientY;
      pointer.lastTime = now;
      pointer.active = true;

      const speed = Math.hypot(dx, dy);
      if (speed > 2) dismissHint();

      if (held) {
        snowballRef.current.moveHeld(e.clientX, e.clientY, pointer.vx, pointer.vy, dx, snowMap);
        return;
      }

      // Hover cursor hint over existing snowballs
      const hoverBall = snowballRef.current.findBallAt(e.clientX, e.clientY);
      if (hoverBall && !pointer.downOnSnow) {
        document.body.style.cursor = 'grab';
      } else if (document.body.style.cursor === 'grab') {
        document.body.style.cursor = '';
      }

      // If dragging horizontally along snowbank, carve snow & gently form a rolling snowball!
      const snowTopY = snowMap.getSurfaceY(e.clientX);
      if (e.clientY >= snowTopY - 38 && pointer.downOnSnow) {
        const moved = snowMap.swipeSnow(e.clientX, dx, e.pointerType === 'touch' ? 1.3 : 1.0);
        if (moved > 0 && Math.hypot(e.clientX - pointer.downStartX, e.clientY - pointer.downStartY) > 28) {
          window.clearTimeout(pointer.holdTimer);
          snowballRef.current.startGathering(e.clientX, snowTopY - 10, snowMap);
          document.body.style.cursor = 'grabbing';
          setHasSnowObjects(true);
          return;
        }
      } else if (e.clientY >= snowTopY - 30 && e.pointerType === 'mouse') {
        snowMap.swipeSnow(e.clientX, dx, 0.55);
      }

      if (
        pointer.downOnSnow &&
        !held &&
        Math.hypot(e.clientX - pointer.downStartX, e.clientY - pointer.downStartY) > 22
      ) {
        window.clearTimeout(pointer.holdTimer);
      }

      // CW / CCW circular gesture detection -> rotating snow vortex
      if (speed > 2.0) {
        trailAngles.push({ dx, dy, x: e.clientX, y: e.clientY, t: now });
        while (trailAngles.length > 16 || (trailAngles.length > 0 && now - trailAngles[0].t > 580)) {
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
            crossSum +=
              trailAngles[i - 1].dx * trailAngles[i].dy -
              trailAngles[i - 1].dy * trailAngles[i].dx;
          }
          if (Math.abs(crossSum) > 480) {
            vortex.x = cx;
            vortex.y = cy;
            vortex.direction = crossSum > 0 ? 1 : -1;
            vortex.strength = Math.min(1.0, Math.abs(crossSum) / 2400);
          }
        }
      }
    };

    const handlePointerUp = () => {
      window.clearTimeout(pointer.holdTimer);
      if (snowballRef.current.activeHeldBall) {
        snowballRef.current.releaseHeld(pointer.vx, pointer.vy, snowMap);
      }
      if (document.body.style.cursor === 'grabbing' || document.body.style.cursor === 'grab') {
        document.body.style.cursor = '';
      }
      pointer.downOnSnow = false;
      pointer.active = false;
    };

    const handlePointerCancel = () => {
      window.clearTimeout(pointer.holdTimer);
      if (snowballRef.current.activeHeldBall) {
        snowballRef.current.releaseHeld(0, 0, snowMap);
      }
      document.body.style.cursor = '';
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
    let lastObjectCount = 0;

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
          if (slowFrames > 24 && activeCount > 52) {
            activeCount = Math.max(52, Math.round(activeCount * 0.85));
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
        Math.sin(elapsed * 0.21) * 10 + Math.sin(elapsed * 0.075 + 1.4) * 14 + swirlBoost * 125;

      if (vortex.strength > 0.005) vortex.strength *= Math.pow(0.28, dt);
      else vortex.strength = 0;

      pointer.vx *= Math.pow(0.1, dt);
      pointer.vy *= Math.pow(0.1, dt);

      snowMap.step(dt, wind);
      snowballRef.current.step(dt, width, height, snowMap, impactCbRef.current);

      const currentCount = snowballRef.current.balls.length;
      if ((currentCount > 0) !== (lastObjectCount > 0)) {
        lastObjectCount = currentCount;
        setHasSnowObjects(currentCount > 0);
      }

      ctx.clearRect(0, 0, width, height);

      const isDesktop = width >= 768;
      const influenceR = isDesktop ? 155 : 100;
      const lampX = isDesktop ? width * 0.78 : width * 0.72;
      const lampY = isDesktop ? height * 0.64 : height * 0.56;
      const lampR = isDesktop ? Math.min(340, width * 0.24) : Math.min(220, width * 0.45);
      const lampRSq = lampR * lampR;
      const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);

      for (let i = 0; i < activeCount; i++) {
        const p = pool[i];
        const depthMult = p.layer === 0 ? 0.55 : p.layer === 1 ? 1.0 : 1.32;
        const targetVx =
          wind * depthMult * 0.52 + Math.sin(elapsed * p.swayFreq + p.swayPhase) * p.swayAmp;

        // Gentle inertia & damping (snowflakes preserve momentum briefly after gestures stop!)
        p.vx += (targetVx - p.vx) * Math.min(1, dt * 1.45);
        p.vy += (p.baseSpeed - p.vy) * Math.min(1, dt * 1.85);

        if (pointer.active && !reduced) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < influenceR * influenceR && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const falloff = (1 - dist / influenceR) * (1 - dist / influenceR);
            // Directional current matching exact cursor/finger velocity vector
            const followStrength = Math.min(1.6, pointerSpeed / 360) + 0.15;
            p.vx += pointer.vx * falloff * 0.085 * depthMult * followStrength * dt * 18;
            p.vy += pointer.vy * falloff * 0.075 * depthMult * followStrength * dt * 18;
            // Subtle swirl & soft radial pull
            p.vx += (-dx / dist) * p.attractFactor * 16 * falloff * dt;
          }
        }

        if (vortex.strength > 0.01) {
          const dx = p.x - vortex.x;
          const dy = p.y - vortex.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < vortex.radius * vortex.radius && distSq > 9) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / vortex.radius;
            const tx = (-dy / dist) * vortex.direction;
            const ty = (dx / dist) * vortex.direction;
            const force = 250 * vortex.strength * falloff * dt;
            p.vx += tx * force - (dx / dist) * force * 0.18;
            p.vy += ty * force - (dy / dist) * force * 0.18;
          }
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.spin * dt;

        if (p.x < -16) p.x = width + 14;
        if (p.x > width + 16) p.x = -14;
        if (p.y < -30) {
          p.vy = Math.max(p.vy, 6);
        }

        const surfaceY = snowMap.getSurfaceY(p.x);
        if (p.y >= surfaceY) {
          snowMap.deposit(p.x, p.kind === 2 ? 0.25 : 0.11, 2);
          initParticle(p, width, height, false);
          continue;
        }

        let isWarmLit = false;
        if (lampTintRef.current) {
          const lx = p.x - lampX;
          const ly = p.y - lampY;
          isWarmLit = lx * lx + ly * ly < lampRSq;
        }

        const sprite = sprites[isWarmLit ? p.spriteIdx + 3 : p.spriteIdx];
        const drawSize = p.kind === 0 ? p.size * 3.1 : p.kind === 1 ? p.size * 2.9 : p.size * 2.7;
        ctx.globalAlpha = isWarmLit ? Math.min(0.95, p.opacity * 1.2) : p.opacity;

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
      document.body.style.cursor = '';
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
          <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#D4AF75]/28 bg-[#050A12]/62 px-4 py-1.5 text-[11px] font-medium tracking-[0.06em] text-[#E8D3AA]/92 backdrop-blur-md">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF75]/80" />
            Drag snow to roll a snowball
          </span>
        </div>
      )}
      {hasSnowObjects && !paused && !hideHint && (
        <button
          type="button"
          onClick={handleResetSnow}
          className="fixed bottom-[max(1.3rem,calc(env(safe-area-inset-bottom)+1rem))] left-4 z-40 inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#D4AF75]/25 bg-[#050A12]/65 px-3 text-[11px] font-medium text-[#E8D3AA]/85 backdrop-blur-md transition hover:border-[#D4AF75]/60 hover:text-[#F5EFE5]"
        >
          <RotateCcw className="h-3 w-3" />
          Reset snow
        </button>
      )}
    </>
  );
});
