/**
 * Phase 5 Complete Interactive Snowball, Rolling, Throwing & Snowman Physics Engine:
 * - Preserves full ballistic upward/sideways throwing (never deleted above top edge — falls back cleanly!)
 * - Direct sliding across snowbank creates & rolls a snowball immediately after ~5px of travel
 * - Physically consistent volume-based growth (r = cbrt(r^3 + dm)), capped if snow is depleted
 * - True rolling rotation (rotationDelta = dx / max(8, radius)) with rotating procedural snow speckles!
 * - Mobile lift offset keeps held snowball cleanly visible above finger
 * - Subtle golden magnetic placement ring for stacking 2-tier & 3-tier snowmen
 * - 3-tier snowman features blinking coal eyes, carrot nose, twig arms, gently swaying burgundy
 *   knitted scarf, coal buttons, felt winter hat & subtle snow cap, tap-to-wave reaction!
 * - Gentle snowball hits wobble/dust; 4th+ ball or strong hit wobbles & crumbles scarf/carrot/snow
 *   back into a natural uneven snow mound!
 */

import type { SnowHeightMap } from '../SnowAccumulation/snowHeightMap';

export interface Snowball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  angle: number;
  vAngle: number;
  seed: number;
  squash: number; // subtle compression factor on landing/stacking
  state: 'held' | 'flying' | 'resting' | 'collapsing';
  stackId: number | null;
  stackOrder: number;
  stackOffsetX: number;
  life: number;
  rollingOnSnow: boolean;
}

export interface SnowmanStack {
  id: number;
  baseX: number;
  ballIds: number[];
  tiltAngle: number;
  tiltVel: number;
  waveTimer: number;
  blinkPhase: number;
  collapsing: boolean;
  collapseTimer: number;
}

export interface BurstParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  warm: boolean;
}

export interface FallingProp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vRot: number;
  life: number;
  kind: 'carrot' | 'scarf' | 'twig';
}

export class SnowballSystem {
  public balls: Snowball[] = [];
  public stacks: SnowmanStack[] = [];
  public burstPool: BurstParticle[] = [];
  public fallingProps: FallingProp[] = [];
  private nextBallId = 1;
  private nextStackId = 1;
  private heldBallId: number | null = null;
  private previewSnapTarget: Snowball | null = null;
  private elapsed = 0;

  constructor(poolSize = 260) {
    for (let i = 0; i < poolSize; i++) {
      this.burstPool.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 1.5,
        alpha: 0,
        life: 0,
        maxLife: 1,
        color: '#ECF1F6',
        warm: false,
      });
    }
  }

  get hasObjects(): boolean {
    return this.balls.length > 0;
  }

  get activeHeldBall(): Snowball | null {
    if (this.heldBallId === null) return null;
    return this.balls.find((b) => b.id === this.heldBallId) ?? null;
  }

  reset(): void {
    this.balls = [];
    this.stacks = [];
    this.fallingProps = [];
    this.heldBallId = null;
    this.previewSnapTarget = null;
  }

  findBallAt(x: number, y: number, isTouch = false): Snowball | null {
    const pad = isTouch ? 16 : 9;
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.state === 'collapsing') continue;
      if (Math.hypot(x - b.x, y - b.y) <= Math.max(isTouch ? 30 : 22, b.radius + pad)) {
        return b;
      }
    }
    return null;
  }

  tapSnowmanAt(x: number, y: number): boolean {
    for (const st of this.stacks) {
      if (st.collapsing || st.ballIds.length < 2) continue;
      const hit = st.ballIds.some((id) => {
        const b = this.balls.find((bb) => bb.id === id);
        return b && Math.hypot(x - b.x, y - b.y) <= b.radius + 12;
      });
      if (hit) {
        st.waveTimer = 1.6;
        return true;
      }
    }
    return false;
  }

  grabExisting(ball: Snowball): void {
    if (ball.stackId !== null) {
      const stack = this.stacks.find((s) => s.id === ball.stackId);
      if (stack) {
        const idx = stack.ballIds.indexOf(ball.id);
        if (idx >= 0) {
          const detachedIds = stack.ballIds.slice(idx);
          stack.ballIds = stack.ballIds.slice(0, idx);
          detachedIds.forEach((did) => {
            const db = this.balls.find((bb) => bb.id === did);
            if (db && db.id !== ball.id) {
              db.stackId = null;
              db.stackOrder = 0;
              db.state = 'flying';
              db.vy = -38;
            }
          });
          if (stack.ballIds.length <= 1) {
            stack.ballIds.forEach((bid) => {
              const bb = this.balls.find((x) => x.id === bid);
              if (bb) {
                bb.stackId = null;
                bb.stackOrder = 0;
              }
            });
            this.stacks = this.stacks.filter((s) => s.id !== stack.id);
          }
        }
      }
      ball.stackId = null;
      ball.stackOrder = 0;
    }
    ball.state = 'held';
    ball.rollingOnSnow = false;
    ball.vx = 0;
    ball.vy = 0;
    this.heldBallId = ball.id;
  }

  startGathering(x: number, y: number, snowMap: SnowHeightMap, isMobile = false): Snowball {
    if (this.balls.length >= 14) {
      const oldestFree = this.balls.find((b) => b.stackId === null && b.state === 'resting');
      if (oldestFree) {
        snowMap.deposit(oldestFree.x, oldestFree.radius * 0.25, 3);
        this.balls = this.balls.filter((b) => b.id !== oldestFree.id);
      }
    }
    const maxR = isMobile ? 36 : 48;
    const ball: Snowball = {
      id: this.nextBallId++,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: isMobile ? 9.5 : 11,
      maxRadius: maxR,
      angle: 0,
      vAngle: 0,
      seed: Math.random() * 100,
      squash: 1,
      state: 'held',
      stackId: null,
      stackOrder: 0,
      stackOffsetX: 0,
      life: 0,
      rollingOnSnow: y >= snowMap.getSurfaceY(x) - 52,
    };
    this.balls.push(ball);
    this.heldBallId = ball.id;
    if (ball.rollingOnSnow) {
      snowMap.scoop(x, 3.2, 5);
    }
    return ball;
  }

  moveHeld(
    x: number,
    y: number,
    vx: number,
    vy: number,
    dx: number,
    snowMap: SnowHeightMap,
    isMobile = false
  ): void {
    const ball = this.activeHeldBall;
    if (!ball) return;

    const surfY = snowMap.getSurfaceY(x);
    const onGround = y >= surfY - ball.radius - 30;
    const visualY = isMobile && !onGround ? y - Math.min(34, ball.radius + 10) : y;

    ball.x = x;
    ball.y = onGround ? Math.min(visualY, surfY - ball.radius + 6) : visualY;
    ball.vx = Math.max(-1080, Math.min(1080, vx));
    ball.vy = Math.max(-1080, Math.min(1080, vy));
    ball.rollingOnSnow = onGround;

    // Physically consistent rolling rotation: rotationDelta = travelledDistance / currentRadius
    ball.angle += dx / Math.max(8, ball.radius);

    // Volume-based growth while rolling across available snowbank (no growth without snow!)
    if (onGround && Math.abs(dx) > 0.45 && ball.radius < ball.maxRadius) {
      const scooped = snowMap.scoop(x, Math.min(3.4, Math.abs(dx) * 0.22), 5);
      if (scooped > 0.03) {
        const addedVolume = scooped * 520 * (isMobile ? 0.9 : 1.05);
        const nextR = Math.cbrt(ball.radius * ball.radius * ball.radius + addedVolume);
        ball.radius = Math.min(ball.maxRadius, nextR);
        ball.squash = 0.94;
        if (Math.random() < 0.48) {
          this.spawnBurst(x - Math.sign(dx) * ball.radius * 0.55, surfY - 2, 1, {
            speed: 52,
            upwardBias: 42,
          });
        }
      }
    }

    this.previewSnapTarget = !onGround || y < surfY - 22 ? this.findStackTarget(ball, isMobile) : null;
  }

  releaseHeld(vx: number, vy: number, snowMap: SnowHeightMap, isMobile = false): void {
    const ball = this.activeHeldBall;
    if (!ball) return;
    this.heldBallId = null;
    this.previewSnapTarget = null;
    ball.rollingOnSnow = false;

    const speed = Math.hypot(vx, vy);
    const surfY = snowMap.getSurfaceY(ball.x);

    // 1) Generous stacking check when released calmly over another ball!
    const stackTarget = this.findStackTarget(ball, isMobile);
    if (stackTarget && speed < 520) {
      this.attachToStack(ball, stackTarget);
      return;
    }

    // 2) Gentle placement near ground stays intact!
    if (speed < 340 && ball.y + ball.radius >= surfY - 82) {
      ball.state = 'resting';
      ball.y = Math.min(ball.y, surfY - ball.radius + 4);
      ball.vx = vx * 0.14;
      ball.vy = 0;
      ball.squash = 0.9;
      return;
    }

    // 3) Full ballistic upward / sideways throw!
    ball.state = 'flying';
    ball.vx = Math.max(-1080, Math.min(1080, vx * 0.95));
    ball.vy = Math.max(-1180, Math.min(780, vy * 0.95));
    ball.vAngle = vx / Math.max(12, ball.radius * 2.2);
  }

  private findStackTarget(ball: Snowball, isMobile = false): Snowball | null {
    let best: Snowball | null = null;
    let bestDist = Infinity;
    const horizMult = isMobile ? 2.0 : 1.65;
    const vertSlack = isMobile ? 74 : 58;

    for (const other of this.balls) {
      if (other.id === ball.id || other.state !== 'resting') continue;
      if (other.stackId !== null) {
        const stack = this.stacks.find((s) => s.id === other.stackId);
        if (!stack || stack.collapsing) continue;
        if (stack.ballIds[stack.ballIds.length - 1] !== other.id) continue;
      }
      const dx = Math.abs(ball.x - other.x);
      const dy = other.y - ball.y;
      const minSnapY = -other.radius * 0.25;
      const maxSnapY = other.radius + ball.radius + vertSlack;
      if (dx <= Math.max(other.radius, ball.radius) * horizMult && dy >= minSnapY && dy <= maxSnapY) {
        const dist = Math.hypot(dx, dy - (other.radius + ball.radius));
        if (dist < bestDist) {
          bestDist = dist;
          best = other;
        }
      }
    }
    return best;
  }

  private attachToStack(ball: Snowball, target: Snowball): void {
    let stack = target.stackId !== null ? this.stacks.find((s) => s.id === target.stackId) : null;
    if (!stack) {
      stack = {
        id: this.nextStackId++,
        baseX: target.x,
        ballIds: [target.id],
        tiltAngle: 0,
        tiltVel: 0,
        waveTimer: 0,
        blinkPhase: Math.random() * 6,
        collapsing: false,
        collapseTimer: 0,
      };
      target.stackId = stack.id;
      target.stackOrder = 0;
      target.stackOffsetX = 0;
      this.stacks.push(stack);
    }

    const order = stack.ballIds.length;
    const rawOffset = ball.x - target.x;
    const clampedOffset = Math.max(-target.radius * 0.4, Math.min(target.radius * 0.4, rawOffset));
    ball.stackId = stack.id;
    ball.stackOrder = order;
    ball.stackOffsetX = clampedOffset * 0.32;
    ball.state = 'resting';
    ball.squash = 0.88;
    ball.vx = 0;
    ball.vy = 0;

    // Gentle proportion taper for classic snowman look
    if (order === 1 && ball.radius > target.radius * 0.88) {
      ball.radius = Math.max(15, target.radius * 0.78);
    } else if (order === 2 && ball.radius > target.radius * 0.9) {
      ball.radius = Math.max(12, target.radius * 0.78);
    }

    ball.x = target.x + ball.stackOffsetX;
    ball.y = target.y - (target.radius + ball.radius) * 0.82;
    stack.ballIds.push(ball.id);

    this.spawnBurst(ball.x, ball.y + ball.radius * 0.72, 9, { speed: 52, upwardBias: 28 });

    // Unstable 4th+ ball or heavily top-heavy/off-center stack wobbles & collapses naturally!
    const topHeavy = order >= 1 && ball.radius > target.radius * 1.18;
    const tooTall = stack.ballIds.length >= 4;
    const tooOffCenter = Math.abs(rawOffset) > target.radius * 1.05;
    if (tooTall || topHeavy || tooOffCenter) {
      stack.collapsing = true;
      stack.collapseTimer = 0;
      stack.tiltVel = (rawOffset >= 0 ? 1 : -1) * 0.46;
    }
  }

  public triggerStackCollapse(stack: SnowmanStack, dir = 1): void {
    if (stack.collapsing) return;
    stack.collapsing = true;
    stack.collapseTimer = 0;
    stack.tiltVel = dir * 1.25;
  }

  spawnBurst(
    x: number,
    y: number,
    count: number,
    options?: { speed?: number; color?: string; goldenMix?: boolean; upwardBias?: number }
  ): void {
    const speed = options?.speed ?? 105;
    const baseColor = options?.color ?? '#EEF3F8';
    const goldenMix = options?.goldenMix ?? false;
    const upwardBias = options?.upwardBias ?? 55;
    let spawned = 0;

    for (let i = 0; i < this.burstPool.length && spawned < count; i++) {
      const p = this.burstPool[i];
      if (p.active) continue;
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.28 + Math.random() * 0.78) * speed;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 10;
      p.y = y + (Math.random() - 0.5) * 8;
      p.vx = Math.cos(angle) * mag;
      p.vy = Math.sin(angle) * mag - upwardBias * (0.35 + Math.random() * 0.7);
      p.radius = 0.9 + Math.random() * 1.9;
      p.alpha = 0.82;
      p.life = 0;
      p.maxLife = 0.65 + Math.random() * 0.85;
      p.warm = goldenMix && Math.random() < 0.72;
      p.color = p.warm ? (Math.random() < 0.55 ? '#E8D3AA' : '#D4AF75') : baseColor;
      spawned++;
    }
  }

  step(
    dt: number,
    width: number,
    height: number,
    snowMap: SnowHeightMap,
    onTargetImpact?: (x: number, y: number, vx: number, vy: number) => void
  ): void {
    this.elapsed += dt;

    // Spring squash back to 1.0 smoothly
    for (const b of this.balls) {
      b.squash += (1 - b.squash) * Math.min(1, dt * 11);
    }

    // Update falling detached props (carrot nose, scarf, twigs) during snowman collapse!
    for (let i = this.fallingProps.length - 1; i >= 0; i--) {
      const pr = this.fallingProps[i];
      pr.life -= dt;
      pr.vy += 420 * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.rot += pr.vRot * dt;
      const sy = snowMap.getSurfaceY(pr.x);
      if (pr.y > sy - 2) {
        pr.y = sy - 2;
        pr.vy *= -0.18;
        pr.vx *= 0.65;
        pr.vRot *= 0.5;
      }
      if (pr.life <= 0) this.fallingProps.splice(i, 1);
    }

    // Gentle grow if holding stationary in snowbank
    const held = this.activeHeldBall;
    if (held && held.rollingOnSnow && held.radius < held.maxRadius) {
      held.life += dt;
      const sc = snowMap.scoop(held.x, dt * 3.8, 4);
      if (sc > 0.01) {
        held.radius = Math.min(
          held.maxRadius,
          Math.cbrt(held.radius * held.radius * held.radius + sc * 280)
        );
      }
    }

    // Update snowman stacks
    for (let si = this.stacks.length - 1; si >= 0; si--) {
      const stack = this.stacks[si];
      if (stack.waveTimer > 0) stack.waveTimer = Math.max(0, stack.waveTimer - dt);
      const baseBall = this.balls.find((b) => b.id === stack.ballIds[0]);
      if (!baseBall) {
        this.stacks.splice(si, 1);
        continue;
      }

      if (stack.collapsing) {
        stack.collapseTimer += dt;
        stack.tiltVel += Math.sign(stack.tiltVel || 1) * dt * 5.0;
        stack.tiltAngle += stack.tiltVel * dt;

        let prevY = snowMap.getSurfaceY(stack.baseX) - baseBall.radius + 4;
        let prevX = stack.baseX;
        let prevR = baseBall.radius;
        for (let k = 1; k < stack.ballIds.length; k++) {
          const tb = this.balls.find((b) => b.id === stack.ballIds[k]);
          if (!tb) continue;
          const dist = (prevR + tb.radius) * 0.82;
          tb.x = prevX + Math.sin(stack.tiltAngle * (1 + k * 0.25)) * dist;
          tb.y = prevY - Math.cos(stack.tiltAngle * (1 + k * 0.25)) * dist;
          prevX = tb.x;
          prevY = tb.y;
          prevR = tb.radius;
        }

        if (Math.abs(stack.tiltAngle) > 0.65 || stack.collapseTimer > 0.56) {
          const collapseDir = Math.sign(stack.tiltAngle || 1);
          const moundX = stack.baseX + collapseDir * 14;
          let totalMass = 0;

          const head = this.balls.find((b) => b.id === stack.ballIds[stack.ballIds.length - 1]);
          if (head) {
            this.fallingProps.push(
              { x: head.x, y: head.y, vx: collapseDir * 68, vy: -95, rot: 0, vRot: 5 * collapseDir, life: 2.2, kind: 'carrot' },
              { x: head.x, y: head.y + head.radius * 0.6, vx: collapseDir * 42, vy: -60, rot: 0, vRot: -3.2 * collapseDir, life: 2.2, kind: 'scarf' },
              { x: head.x - 16, y: head.y + 18, vx: -62, vy: -78, rot: 0.4, vRot: -4.2, life: 2.0, kind: 'twig' }
            );
          }

          for (let k = 0; k < stack.ballIds.length; k++) {
            const tb = this.balls.find((b) => b.id === stack.ballIds[k]);
            if (!tb) continue;
            totalMass += tb.radius * 0.72;
            this.spawnBurst(tb.x, tb.y, 14, { speed: 125, upwardBias: 64 });
            tb.stackId = null;
            tb.state = 'collapsing';
            tb.vx = collapseDir * (58 + k * 42 + Math.random() * 24);
            tb.vy = -52 - k * 20;
          }
          snowMap.depositMound(moundX, Math.min(34, totalMass * 0.62));
          this.stacks.splice(si, 1);
        }
      } else {
        // Gentle idle tilt wobble decay
        stack.tiltAngle += stack.tiltVel * dt;
        stack.tiltVel += -stack.tiltAngle * 24 * dt;
        stack.tiltVel *= Math.pow(0.08, dt);

        const targetBaseY = snowMap.getSurfaceY(stack.baseX) - baseBall.radius + 4;
        baseBall.y += (targetBaseY - baseBall.y) * Math.min(1, dt * 8);
        baseBall.x = stack.baseX;
        let prevY = baseBall.y;
        let prevX = baseBall.x;
        let prevR = baseBall.radius;
        for (let k = 1; k < stack.ballIds.length; k++) {
          const tb = this.balls.find((b) => b.id === stack.ballIds[k]);
          if (!tb) continue;
          const dist = (prevR + tb.radius) * 0.82;
          tb.x = prevX + tb.stackOffsetX + Math.sin(stack.tiltAngle * k) * dist * 0.25;
          tb.y = prevY - dist;
          prevX = tb.x;
          prevY = tb.y;
          prevR = tb.radius;
        }
      }
    }

    // Update free / flying / collapsing snowballs
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.state === 'held' || (b.state === 'resting' && b.stackId !== null)) continue;

      if (b.state === 'resting') {
        const gy = snowMap.getSurfaceY(b.x) - b.radius + 4;
        b.y += (gy - b.y) * Math.min(1, dt * 7);
        b.x += b.vx * dt;
        b.angle += (b.vx * dt) / Math.max(8, b.radius);
        b.vx *= Math.pow(0.06, dt);
        continue;
      }

      // Full ballistic gravity & air resistance — DO NOT destroy when thrown above viewport top!
      b.vy += 680 * dt;
      b.vx *= Math.pow(0.86, dt * 10);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.vAngle * dt;

      // Subtle trailing snow puffs while flying fast
      if (b.state === 'flying' && Math.hypot(b.vx, b.vy) > 300 && Math.random() < 0.45) {
        this.spawnBurst(b.x, b.y, 1, { speed: 26, upwardBias: 8 });
      }

      if (b.x < b.radius) {
        b.x = b.radius;
        b.vx = Math.abs(b.vx) * 0.45;
      } else if (b.x > width - b.radius) {
        b.x = width - b.radius;
        b.vx = -Math.abs(b.vx) * 0.45;
      }

      if (b.state === 'flying') {
        for (const st of this.stacks) {
          if (st.collapsing) continue;
          const hit = st.ballIds.some((id) => {
            const tb = this.balls.find((x) => x.id === id);
            return tb && Math.hypot(b.x - tb.x, b.y - tb.y) < b.radius + tb.radius;
          });
          if (hit) {
            const impactSpd = Math.hypot(b.vx, b.vy);
            if (impactSpd > 290) {
              this.triggerStackCollapse(st, Math.sign(b.vx || 1));
            } else if (impactSpd > 110) {
              // Medium hit wobbles the snowman gracefully!
              st.tiltVel += Math.sign(b.vx || 1) * 1.45;
            }
            this.spawnBurst(b.x, b.y, 14, { speed: 120, upwardBias: 58 });
            this.balls.splice(i, 1);
            break;
          }
        }
        if (!this.balls[i] || this.balls[i] !== b) continue;

        const inZone =
          b.y > height * 0.2 &&
          b.y < height * 0.68 &&
          b.x > width * 0.22 &&
          b.x < width * 0.88 &&
          Math.hypot(b.vx, b.vy) > 250;
        if (inZone && onTargetImpact) {
          onTargetImpact(b.x, b.y, b.vx, b.vy);
        }
      }

      const surfY = snowMap.getSurfaceY(b.x);
      // Only check ground landing when coming back down inside viewport bottom!
      if (b.y >= 0 && b.y + b.radius >= surfY) {
        const impactSpeed = Math.hypot(b.vx, b.vy);
        if (b.state === 'collapsing' || impactSpeed > 520) {
          this.spawnBurst(b.x, Math.min(surfY, height - 4) - 4, Math.round(14 + b.radius * 0.55), {
            speed: 108 + impactSpeed * 0.14,
            upwardBias: 64,
          });
          snowMap.deposit(b.x, Math.min(12, b.radius * 0.36), 5);
          this.balls.splice(i, 1);
        } else if (impactSpeed > 230) {
          // Soft powder bounce before settling!
          b.y = surfY - b.radius + 3;
          b.vy = -impactSpeed * 0.24;
          b.vx *= 0.55;
          b.squash = 0.84;
          this.spawnBurst(b.x, surfY - 2, 6, { speed: 60, upwardBias: 40 });
        } else {
          b.state = 'resting';
          b.y = Math.min(surfY - b.radius + 4, height - b.radius);
          b.vx *= 0.25;
          b.vy = 0;
          b.squash = 0.9;
        }
      }
    }

    for (let i = 0; i < this.burstPool.length; i++) {
      const p = this.burstPool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy += (p.warm ? -20 : 215) * dt;
      p.vx *= Math.pow(0.88, dt * 10);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const t = p.life / p.maxLife;
      p.alpha = (1 - t) * (1 - t * 0.35) * 0.82;
    }
  }

  private drawOrganicBall(ctx: CanvasRenderingContext2D, b: Snowball): void {
    ctx.save();
    ctx.translate(b.x, b.y);
    const stretchX = 1 / Math.max(0.84, b.squash);
    ctx.scale(stretchX, b.squash);
    // Visible rolling rotation!
    ctx.rotate(b.angle);

    const steps = 18;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble =
        1 +
        Math.sin(a * 3 + b.seed) * 0.036 +
        Math.cos(a * 5 - b.seed * 0.7) * 0.022;
      const px = Math.cos(a) * b.radius * wobble;
      const py = Math.sin(a) * b.radius * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(
      -b.radius * 0.28,
      -b.radius * 0.34,
      b.radius * 0.1,
      0,
      0,
      b.radius * 1.05
    );
    grad.addColorStop(0, '#FBFCFE');
    grad.addColorStop(0.54, '#DCE4EE');
    grad.addColorStop(1, '#92A8BF');
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle packed-snow texture clumps rotating with the ball so rolling motion reads instantly!
    ctx.fillStyle = 'rgba(122, 148, 176, 0.2)';
    for (let k = 0; k < 5; k++) {
      const ang = b.seed + k * 1.32;
      const dist = b.radius * (0.28 + (k % 3) * 0.19);
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist, Math.max(1.4, b.radius * 0.1), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();
  }

  private drawSnowmanDetails(ctx: CanvasRenderingContext2D, stack: SnowmanStack): void {
    const ordered = stack.ballIds
      .map((id) => this.balls.find((b) => b.id === id))
      .filter((b): b is Snowball => Boolean(b));
    if (ordered.length < 2) return;

    const head = ordered[Math.min(2, ordered.length - 1)];
    const torso = ordered.length >= 3 ? ordered[1] : ordered[0];
    const waveOffset = stack.waveTimer > 0 ? Math.sin(this.elapsed * 12) * 0.42 : 0;
    const scarfSway = Math.sin(this.elapsed * 2.1 + stack.blinkPhase) * 2.5;
    const blinking = Math.sin(this.elapsed * 0.9 + stack.blinkPhase) > 0.97;

    ctx.save();
    // Slender twig arms (right arm waves when tapped!)
    ctx.strokeStyle = '#3B2820';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    const armY = torso.y - torso.radius * 0.12;
    ctx.beginPath();
    ctx.moveTo(torso.x - torso.radius * 0.84, armY);
    ctx.lineTo(torso.x - torso.radius * 1.72, armY - torso.radius * 0.5);
    ctx.moveTo(torso.x - torso.radius * 1.42, armY - torso.radius * 0.34);
    ctx.lineTo(torso.x - torso.radius * 1.62, armY - torso.radius * 0.68);
    ctx.stroke();

    ctx.save();
    ctx.translate(torso.x + torso.radius * 0.84, armY);
    ctx.rotate(waveOffset);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(torso.radius * 0.88, -torso.radius * 0.48);
    ctx.moveTo(torso.radius * 0.58, -torso.radius * 0.31);
    ctx.lineTo(torso.radius * 0.78, -torso.radius * 0.66);
    ctx.stroke();
    ctx.restore();

    if (ordered.length >= 3) {
      const neckY = head.y + head.radius * 0.72;
      ctx.save();
      ctx.translate(head.x, neckY);
      ctx.rotate(stack.tiltAngle * 0.85);
      ctx.fillStyle = '#781C2D';
      ctx.beginPath();
      ctx.roundRect(-head.radius * 0.94, -4.5, head.radius * 1.88, 10, 4.5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(head.radius * 0.36, 2);
      ctx.lineTo(head.radius * 0.74 + scarfSway, 20);
      ctx.lineTo(head.radius * 0.24 + scarfSway * 0.7, 23);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 211, 170, 0.7)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([2.5, 2]);
      ctx.beginPath();
      ctx.moveTo(-head.radius * 0.72, 0.8);
      ctx.lineTo(head.radius * 0.72, 0.8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.fillStyle = '#1E242D';
      ctx.beginPath();
      ctx.arc(torso.x, torso.y + torso.radius * 0.08, 2.1, 0, Math.PI * 2);
      ctx.arc(torso.x, torso.y + torso.radius * 0.44, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(stack.tiltAngle * 0.9 + Math.sin(this.elapsed * 0.8 + stack.blinkPhase) * 0.03);
    const eyeY = -head.radius * 0.14;
    const eyeSpacing = head.radius * 0.34;
    ctx.fillStyle = '#1B2028';
    if (blinking) {
      ctx.strokeStyle = '#1B2028';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-eyeSpacing - 2, eyeY);
      ctx.lineTo(-eyeSpacing + 2, eyeY);
      ctx.moveTo(eyeSpacing - 2, eyeY);
      ctx.lineTo(eyeSpacing + 2, eyeY);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-eyeSpacing, eyeY, Math.max(1.6, head.radius * 0.11), 0, Math.PI * 2);
      ctx.arc(eyeSpacing, eyeY, Math.max(1.6, head.radius * 0.11), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#C96333';
    ctx.beginPath();
    ctx.moveTo(-1.5, head.radius * 0.02);
    ctx.lineTo(head.radius * 0.76, head.radius * 0.14);
    ctx.lineTo(-1.5, head.radius * 0.24);
    ctx.closePath();
    ctx.fill();

    if (ordered.length >= 3) {
      const hatBaseY = -head.radius * 0.76;
      ctx.fillStyle = '#181E27';
      ctx.beginPath();
      ctx.ellipse(0, hatBaseY, head.radius * 1.0, head.radius * 0.18, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-head.radius * 0.56, hatBaseY - head.radius * 0.9, head.radius * 1.12, head.radius * 0.9, 3);
      ctx.fill();
      ctx.fillStyle = '#781C2D';
      ctx.fillRect(-head.radius * 0.56, hatBaseY - head.radius * 0.22, head.radius * 1.12, head.radius * 0.2);
      // Fresh snow dusting on hat crown
      ctx.fillStyle = '#F2F6FA';
      ctx.beginPath();
      ctx.ellipse(0, hatBaseY - head.radius * 0.88, head.radius * 0.52, head.radius * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();
  }

  render(ctx: CanvasRenderingContext2D): void {
    // Ground contact shadows
    ctx.save();
    for (const b of this.balls) {
      if (b.state === 'resting' && b.stackOrder === 0) {
        ctx.fillStyle = 'rgba(18, 30, 48, 0.28)';
        ctx.beginPath();
        ctx.ellipse(b.x, b.y + b.radius - 1, b.radius * 1.02, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Soft golden magnetic snap-ring placement preview!
    if (this.previewSnapTarget) {
      const t = this.previewSnapTarget;
      const snapY = t.y - t.radius * 1.48;
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 211, 170, 0.82)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(t.x, snapY, Math.max(12, t.radius * 0.72), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const sorted = [...this.balls].sort((a, b) => a.stackOrder - b.stackOrder);
    for (const b of sorted) {
      this.drawOrganicBall(ctx, b);
    }

    for (const st of this.stacks) {
      this.drawSnowmanDetails(ctx, st);
    }

    // Falling detached collapse props (carrot, burgundy scarf, twig!)
    for (const pr of this.fallingProps) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, pr.life));
      if (pr.kind === 'carrot') {
        ctx.fillStyle = '#C96333';
        ctx.beginPath();
        ctx.moveTo(-6, -2); ctx.lineTo(7, 0); ctx.lineTo(-6, 3);
        ctx.closePath(); ctx.fill();
      } else if (pr.kind === 'scarf') {
        ctx.fillStyle = '#781C2D';
        ctx.fillRect(-10, -3, 20, 6);
      } else {
        ctx.strokeStyle = '#3B2820';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-8, 0); ctx.lineTo(8, 0);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    for (let i = 0; i < this.burstPool.length; i++) {
      const p = this.burstPool[i];
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.alpha);
      const r = p.warm ? p.radius * 2.2 : p.radius * 1.45;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      g.addColorStop(0, p.color);
      g.addColorStop(1, 'rgba(212, 175, 117, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
