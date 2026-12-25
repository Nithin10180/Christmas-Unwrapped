import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Snowflake } from 'lucide-react';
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
 * Generates cool moonlit winter sprites (0..3) and warm lamp-tinted sprites (4..7).
 * Phase 4 4-layer distribution:
 * 65% tiny (0.7–1.5px), 25% medium (1.5–3px), 8% detailed crystal (3–5px), 2% foreground soft-focus (5–8px).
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

  const makeBokeh = (size: number, core: string, edge: string) => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const r = size * 0.5;
    const g = ctx.createRadialGradient(r, r, 0, r, r, r);
    g.addColorStop(0, core);
    g.addColorStop(0.55, core.replace(/[\d.]+\)$/, '0.28)'));
    g.addColorStop(1, edge);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(r, r, r, 0, Math.PI * 2);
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
    ctx.lineWidth = 1.05;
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

  // Cool moonlit set (0..3)
  sprites.push(makeSoft(12, 'rgba(242,247,252,0.95)', 'rgba(196,216,238,0.52)', 'rgba(162,190,224,0)'));
  sprites.push(makeSoft(20, 'rgba(244,249,254,0.88)', 'rgba(198,218,240,0.34)', 'rgba(162,190,224,0)'));
  sprites.push(makeCrystal('rgba(238,246,254,0.88)'));
  sprites.push(makeBokeh(28, 'rgba(238,246,255,0.55)', 'rgba(180,210,242,0)'));

  // Warm street-lamp amber set (4..7)
  sprites.push(makeSoft(12, 'rgba(255,244,220,0.98)', 'rgba(236,204,148,0.52)', 'rgba(212,175,117,0)'));
  sprites.push(makeSoft(20, 'rgba(255,246,226,0.9)', 'rgba(236,204,148,0.34)', 'rgba(212,175,117,0)'));
  sprites.push(makeCrystal('rgba(252,238,208,0.9)'));
  sprites.push(makeBokeh(28, 'rgba(255,236,196,0.55)', 'rgba(212,175,117,0)'));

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
  if (width < 480) return hw <= 4 ? 76 : 120;
  if (width < 900) return hw <= 4 ? 110 : 160;
  return hw <= 4 ? 195 : 275;
}

function initParticle(p: SnowflakeParticle, width: number, height: number, randomY: boolean): void {
  const rKind = Math.random();
  // Exact Phase 4 distribution: 65% tiny, 25% medium, 8% crystals, 2% soft foreground bokeh flakes
  const kind: 0 | 1 | 2 | 3 =
    rKind < 0.65 ? 0 : rKind < 0.9 ? 1 : rKind < 0.98 ? 2 : 3;
  const layer: 0 | 1 | 2 | 3 =
    kind === 3 ? 3 : kind === 2 ? 2 : Math.random() < 0.55 ? 0 : 1;

  const sizeBase =
    kind === 0
      ? 0.7 + Math.random() * 0.8
      : kind === 1
        ? 1.5 + Math.random() * 1.5
        : kind === 2
          ? 3.0 + Math.random() * 2.0
          : 5.0 + Math.random() * 3.0;

  p.kind = kind;
  p.layer = layer;
  p.size = sizeBase;
  p.opacity =
    layer === 0
      ? 0.24 + Math.random() * 0.24
      : layer === 1
        ? 0.44 + Math.random() * 0.26
        : layer === 2
          ? 0.62 + Math.random() * 0.26
          : 0.4 + Math.random() * 0.25;
  p.baseSpeed =
    (layer === 0 ? 14 : layer === 1 ? 24 : layer === 2 ? 34 : 44) + Math.random() * 12;
  p.x = Math.random() * width;
  p.y = randomY ? Math.random() * (height + 24) - 24 : -16 - Math.random() * 36;
  p.vx = (Math.random() - 0.5) * 9;
  p.vy = p.baseSpeed;
  p.rotation = Math.random() * Math.PI * 2;
  p.spin = (Math.random() - 0.5) * (kind === 0 ? 0.14 : 0.44);
  p.swayPhase = Math.random() * Math.PI * 2;
  p.swayFreq = 0.4 + Math.random() * 0.9;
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
  const snowballRef = useRef<SnowballSystem>(new SnowballSystem(220));
  const pausedRef = useRef(paused);
  const lampTintRef = useRef(enableLampTint);
  const impactCbRef = useRef(onSnowballImpact);
  const swirlPulseRef = useRef(0);
  const goldenSnowUntilRef = useRef(0);
  const starTrailsRef = useRef<
    Array<{ x0: number; y0: number; x1: number; y1: number; life: number; maxLife: number; royal: boolean }>
  >([]);
  const wakeImpulsesRef = useRef<Array<{ x: number; y: number; life: number }>>([]);

  const [showHint, setShowHint] = useState(true);
  const [hasSnowObjects, setHasSnowObjects] = useState(false);
  const [showGhostDemo, setShowGhostDemo] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const hintDismissedRef = useRef(false);

  useEffect(() => {
    setIsTouchDevice(
      window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768
    );
  }, []);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    lampTintRef.current = enableLampTint;
  }, [enableLampTint]);
  useEffect(() => {
    impactCbRef.current = onSnowballImpact;
  }, [onSnowballImpact]);

  // Show subtle ghost gathering cue after 6.5s idle before first snowball
  useEffect(() => {
    if (hideHint || paused || hintDismissedRef.current || hasSnowObjects) {
      setShowGhostDemo(false);
      return;
    }
    const id = window.setTimeout(() => {
      if (!hintDismissedRef.current && !snowballRef.current.hasObjects) {
        setShowGhostDemo(true);
      }
    }, 6500);
    return () => window.clearTimeout(id);
  }, [hideHint, paused, hasSnowObjects]);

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
    emitGoldenSnowShift(durationMs = 4800) {
      goldenSnowUntilRef.current = performance.now() + durationMs;
    },
    emitStarTrail(fromX: number, fromY: number, toX: number, toY: number, isRoyal = false) {
      starTrailsRef.current.push({
        x0: fromX,
        y0: fromY,
        x1: toX,
        y1: toY,
        life: 0,
        maxLife: isRoyal ? 1.15 : 0.85,
        royal: isRoyal,
      });
      snowballRef.current.spawnBurst(fromX, fromY, isRoyal ? 36 : 18, {
        speed: isRoyal ? 190 : 120,
        goldenMix: true,
        upwardBias: 45,
      });
    },
    emitSwirlTransition() {
      swirlPulseRef.current = 1.0;
    },
    emitWakeImpulse(x: number, y: number) {
      wakeImpulsesRef.current.push({ x, y, life: 0.7 });
      if (wakeImpulsesRef.current.length > 8) wakeImpulsesRef.current.shift();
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
    let targetCount = reduced ? 44 : getBudget(width);
    let activeCount = targetCount;

    const snowMap = new SnowHeightMap(width, height);
    snowMapRef.current = snowMap;

    const pool: SnowflakeParticle[] = [];
    for (let i = 0; i < 340; i++) {
      const p: SnowflakeParticle = {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        baseSpeed: 24,
        size: 1.4,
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
      targetCount = reduced ? 44 : getBudget(width);
      activeCount = Math.min(activeCount, targetCount);
      if (activeCount < targetCount * 0.75) activeCount = targetCount;
    };
    resizeCanvas();

    const dismissHintAfterSnowball = () => {
      if (!hintDismissedRef.current) {
        hintDismissedRef.current = true;
        setShowHint(false);
        setShowGhostDemo(false);
      }
    };

    const pointer = {
      active: false,
      isTouch: false,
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
      pendingGrabBall: null as ReturnType<SnowballSystem['findBallAt']>,
      holdTimer: 0 as number,
    };

    const trailAngles: Array<{ dx: number; dy: number; x: number; y: number; t: number }> = [];
    const vortex: SnowVortex = { x: 0, y: 0, strength: 0, direction: 1, radius: 145 };

    const handlePointerDown = (e: PointerEvent) => {
      if (reduced || isInteractiveTarget(e.target)) return;

      pointer.active = true;
      pointer.isTouch = e.pointerType === 'touch';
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
      pointer.pendingGrabBall = null;

      const hitBall = snowballRef.current.findBallAt(e.clientX, e.clientY, pointer.isTouch);
      if (hitBall) {
        // Defer grabbing until drag >= 6px so a quick tap waves the snowman without pulling it apart!
        pointer.pendingGrabBall = hitBall;
        document.body.style.userSelect = 'none';
        return;
      }

      const onBank = e.clientY >= snowMap.getSurfaceY(e.clientX) - (pointer.isTouch ? 74 : 58);
      if (onBank) {
        // Soft powder puff on tapping accumulated snow!
        snowballRef.current.spawnBurst(e.clientX, snowMap.getSurfaceY(e.clientX) - 2, 5, {
          speed: 44,
          upwardBias: 36,
        });
      }
      window.clearTimeout(pointer.holdTimer);
      pointer.holdTimer = window.setTimeout(
        () => {
          if (pointer.downOnSnow && !snowballRef.current.activeHeldBall) {
            snowballRef.current.startGathering(pointer.x, pointer.y, snowMap, pointer.isTouch || width < 768);
            document.body.style.cursor = 'grabbing';
            setHasSnowObjects(true);
            dismissHintAfterSnowball();
          }
        },
        onBank ? 130 : 280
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
      pointer.vx = (dx / dtMs) * 1000;
      pointer.vy = (dy / dtMs) * 1000;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.lastX = e.clientX;
      pointer.lastY = e.clientY;
      pointer.lastTime = now;
      pointer.active = true;
      pointer.isTouch = e.pointerType === 'touch';

      const speed = Math.hypot(dx, dy);

      if (pointer.pendingGrabBall && !held) {
        const dragDist = Math.hypot(e.clientX - pointer.downStartX, e.clientY - pointer.downStartY);
        if (dragDist >= 6) {
          const targetBall = pointer.pendingGrabBall;
          pointer.pendingGrabBall = null;
          snowballRef.current.grabExisting(targetBall);
          document.body.style.cursor = 'grabbing';
          setHasSnowObjects(true);
          dismissHintAfterSnowball();
          snowballRef.current.moveHeld(
            e.clientX,
            e.clientY,
            pointer.vx,
            pointer.vy,
            dx,
            snowMap,
            pointer.isTouch || width < 768
          );
        }
        return;
      }

      if (held) {
        snowballRef.current.moveHeld(
          e.clientX,
          e.clientY,
          pointer.vx,
          pointer.vy,
          dx,
          snowMap,
          pointer.isTouch || width < 768
        );
        return;
      }

      const hoverBall = snowballRef.current.findBallAt(e.clientX, e.clientY, false);
      if (hoverBall && !pointer.downOnSnow) {
        document.body.style.cursor = 'grab';
      } else if (document.body.style.cursor === 'grab') {
        document.body.style.cursor = '';
      }

      const snowTopY = snowMap.getSurfaceY(e.clientX);
      if (e.clientY >= snowTopY - 58 && pointer.downOnSnow) {
        const dragDist = Math.hypot(e.clientX - pointer.downStartX, e.clientY - pointer.downStartY);
        const moved = snowMap.swipeSnow(e.clientX, dx, pointer.isTouch ? 1.4 : 1.1);
        // Effortless direct sliding begins rolling a snowball after just ~5–6px!
        if (dragDist >= 6 && moved >= 0) {
          window.clearTimeout(pointer.holdTimer);
          snowballRef.current.startGathering(
            e.clientX,
            Math.max(snowTopY - 12, Math.min(e.clientY, snowTopY - 6)),
            snowMap,
            pointer.isTouch || width < 768
          );
          document.body.style.cursor = 'grabbing';
          document.body.style.userSelect = 'none';
          setHasSnowObjects(true);
          dismissHintAfterSnowball();
          return;
        }
      } else if (e.clientY >= snowTopY - 36 && e.pointerType === 'mouse') {
        snowMap.swipeSnow(e.clientX, dx, 0.55);
      }

      if (
        pointer.downOnSnow &&
        !held &&
        Math.hypot(e.clientX - pointer.downStartX, e.clientY - pointer.downStartY) > 24
      ) {
        window.clearTimeout(pointer.holdTimer);
      }

      if (speed > 1.8) {
        trailAngles.push({ dx, dy, x: e.clientX, y: e.clientY, t: now });
        while (trailAngles.length > 16 || (trailAngles.length > 0 && now - trailAngles[0].t > 600)) {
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
          if (Math.abs(crossSum) > 420) {
            vortex.x = cx;
            vortex.y = cy;
            vortex.direction = crossSum > 0 ? 1 : -1;
            vortex.strength = Math.min(1.0, Math.abs(crossSum) / 2200);
          }
        }
      }
    };

    const handlePointerUp = () => {
      window.clearTimeout(pointer.holdTimer);
      if (pointer.pendingGrabBall) {
        snowballRef.current.tapSnowmanAt(pointer.downStartX, pointer.downStartY);
        pointer.pendingGrabBall = null;
      }
      if (snowballRef.current.activeHeldBall) {
        snowballRef.current.releaseHeld(
          pointer.vx,
          pointer.vy,
          snowMap,
          pointer.isTouch || width < 768
        );
      }
      if (document.body.style.cursor === 'grabbing' || document.body.style.cursor === 'grab') {
        document.body.style.cursor = '';
      }
      document.body.style.userSelect = '';
      pointer.downOnSnow = false;
      pointer.active = false;
    };

    const handlePointerCancel = () => {
      window.clearTimeout(pointer.holdTimer);
      pointer.pendingGrabBall = null;
      if (snowballRef.current.activeHeldBall) {
        snowballRef.current.releaseHeld(0, 0, snowMap, pointer.isTouch || width < 768);
      }
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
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
          if (slowFrames > 24 && activeCount > 56) {
            activeCount = Math.max(56, Math.round(activeCount * 0.85));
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
        Math.sin(elapsed * 0.21) * 10 + Math.sin(elapsed * 0.075 + 1.4) * 15 + swirlBoost * 125;

      if (vortex.strength > 0.005) vortex.strength *= Math.pow(0.28, dt);
      else vortex.strength = 0;

      // Decay Santa wake impulses
      for (let w = wakeImpulsesRef.current.length - 1; w >= 0; w--) {
        wakeImpulsesRef.current[w].life -= dt;
        if (wakeImpulsesRef.current[w].life <= 0) wakeImpulsesRef.current.splice(w, 1);
      }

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
      const influenceR = isDesktop ? 165 : 108;
      const lampX = isDesktop ? width * 0.78 : width * 0.72;
      const lampY = isDesktop ? height * 0.64 : height * 0.56;
      const lampR = isDesktop ? Math.min(350, width * 0.26) : Math.min(230, width * 0.46);
      const lampRSq = lampR * lampR;
      const pointerSpeed = Math.hypot(pointer.vx, pointer.vy);
      const wakes = wakeImpulsesRef.current;

      for (let i = 0; i < activeCount; i++) {
        const p = pool[i];
        const depthMult = p.layer === 0 ? 0.52 : p.layer === 1 ? 0.94 : p.layer === 2 ? 1.24 : 1.5;
        const targetVx =
          wind * depthMult * 0.52 + Math.sin(elapsed * p.swayFreq + p.swayPhase) * p.swayAmp;

        p.vx += (targetVx - p.vx) * Math.min(1, dt * 1.45);
        p.vy += (p.baseSpeed - p.vy) * Math.min(1, dt * 1.85);

        if (pointer.active && !reduced) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < influenceR * influenceR && distSq > 4) {
            const dist = Math.sqrt(distSq);
            const falloff = (1 - dist / influenceR) * (1 - dist / influenceR);
            const followStrength = Math.min(1.65, pointerSpeed / 340) + 0.16;
            p.vx += pointer.vx * falloff * 0.088 * depthMult * followStrength * dt * 18;
            p.vy += pointer.vy * falloff * 0.078 * depthMult * followStrength * dt * 18;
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
            const force = 265 * vortex.strength * falloff * dt;
            p.vx += tx * force - (dx / dist) * force * 0.24; // slight inward gathering cluster!
            p.vy += ty * force - (dy / dist) * force * 0.24;
          }
        }

        for (let w = 0; w < wakes.length; w++) {
          const wk = wakes[w];
          const dx = p.x - wk.x;
          const dy = p.y - wk.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < 180 * 180 && dSq > 4) {
            const d = Math.sqrt(dSq);
            const f = (1 - d / 180) * wk.life * 260 * dt;
            p.vx += (dx / d) * f;
            p.vy += (dy / d) * f;
          }
        }

        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotation += p.spin * dt;

        if (p.x < -20) p.x = width + 18;
        if (p.x > width + 20) p.x = -18;
        if (p.y < -32) {
          p.vy = Math.max(p.vy, 6);
        }

        const surfaceY = snowMap.getSurfaceY(p.x);
        if (p.y >= surfaceY) {
          snowMap.deposit(p.x, p.kind >= 2 ? 0.26 : 0.12, 2);
          initParticle(p, width, height, false);
          continue;
        }

        let isWarmLit = ts < goldenSnowUntilRef.current;
        if (!isWarmLit && lampTintRef.current) {
          const lx = p.x - lampX;
          const ly = p.y - lampY;
          isWarmLit = lx * lx + ly * ly < lampRSq;
        }

        const sprite = sprites[isWarmLit ? p.spriteIdx + 4 : p.spriteIdx];
        const drawSize =
          p.kind === 0
            ? p.size * 3.1
            : p.kind === 1
              ? p.size * 2.9
              : p.kind === 2
                ? p.size * 2.7
                : p.size * 3.4;
        ctx.globalAlpha = isWarmLit ? Math.min(0.95, p.opacity * 1.18) : p.opacity;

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

      // Render animated golden star-to-gift / Santa-to-tree trails
      const trails = starTrailsRef.current;
      for (let t = trails.length - 1; t >= 0; t--) {
        const tr = trails[t];
        tr.life += dt;
        if (tr.life >= tr.maxLife) {
          snowballRef.current.spawnBurst(tr.x1, tr.y1, tr.royal ? 42 : 20, {
            speed: tr.royal ? 185 : 115,
            goldenMix: true,
            upwardBias: 55,
          });
          trails.splice(t, 1);
          continue;
        }
        const u = tr.life / tr.maxLife;
        const cx = (tr.x0 + tr.x1) * 0.5;
        const cy = Math.min(tr.y0, tr.y1) - (tr.royal ? 110 : 75);
        const px = (1 - u) * (1 - u) * tr.x0 + 2 * (1 - u) * u * cx + u * u * tr.x1;
        const py = (1 - u) * (1 - u) * tr.y0 + 2 * (1 - u) * u * cy + u * u * tr.y1;
        if (Math.random() < 0.85) {
          snowballRef.current.spawnBurst(px, py, tr.royal ? 3 : 1, {
            speed: 44,
            goldenMix: true,
            upwardBias: 18,
          });
        }
        const g = ctx.createRadialGradient(px, py, 0, px, py, tr.royal ? 24 : 15);
        g.addColorStop(0, 'rgba(255,250,224,0.98)');
        g.addColorStop(0.42, 'rgba(244,210,126,0.65)');
        g.addColorStop(1, 'rgba(212,175,117,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, tr.royal ? 24 : 15, 0, Math.PI * 2);
        ctx.fill();
      }

      snowMap.render(ctx);
      snowballRef.current.render(ctx);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(pointer.holdTimer);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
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
      {/* Subtle ghost rolling demo circle on snowbank after idle seconds */}
      {showGhostDemo && !hideHint && !paused && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed bottom-[28px] right-[18%] z-[31] flex items-center gap-2 md:right-[15%]"
        >
          <span className="h-7 w-7 animate-ping rounded-full border border-[#E8D3AA]/70 bg-white/15" />
        </div>
      )}
      {showHint && !hideHint && !paused && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed bottom-[max(1.6rem,calc(env(safe-area-inset-bottom)+1.1rem))] left-1/2 z-30 -translate-x-1/2 transition-opacity duration-500 md:bottom-[max(2.1rem,calc(env(safe-area-inset-bottom)+1.6rem))] md:left-auto md:right-8 md:translate-x-0"
        >
          <span className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#D4AF75]/28 bg-[#050A12]/66 px-4 py-1.5 text-[11px] font-medium tracking-[0.06em] text-[#E8D3AA]/92 backdrop-blur-md">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#D4AF75]/85" />
            {isTouchDevice
              ? 'Slide through the snow to build a snowman.'
              : 'Slide through the snow to roll, throw, or build a snowman.'}
          </span>
        </div>
      )}
      {!paused && !hideHint && hasSnowObjects && (
        <button
          type="button"
          onClick={handleResetSnow}
          aria-label="Reset snow"
          title="Reset snow"
          className="fixed bottom-[max(1.5rem,calc(env(safe-area-inset-bottom)+1rem))] left-4 z-40 inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#D4AF75]/28 bg-[#050A12]/68 px-3 text-[11px] font-medium text-[#E8D3AA]/88 backdrop-blur-md transition hover:border-[#D4AF75]/65 hover:text-[#F5EFE5]"
        >
          <Snowflake className="h-3.5 w-3.5 text-[#D4AF75]" />
          <span>Reset</span>
        </button>
      )}
    </>
  );
});
