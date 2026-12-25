/**
 * Phase 4 Complete Interactive Snowball & Snowman Physics Engine:
 * - Multiple independent textured organic snowballs
 * - Rolling through snow grows ball & carves real depressions
 * - Larger touch-friendly snap tolerance + soft golden snap-ring preview while dragging near a stack target
 * - Gentle placement rests smoothly without exploding
 * - 2-tier minimal snowman (eyes, carrot nose, slender twig arms)
 * - 3-tier classic snowman (burgundy knitted scarf, coal buttons, refined dark felt winter hat!)
 * - 4th+ ball / top-heavy / off-center / hard throw -> tilt wobble -> crumbles cleanly back into a real snow mound!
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
  state: 'held' | 'flying' | 'resting' | 'collapsing';
  stackId: number | null;
  stackOrder: number;
  stackOffsetX: number;
  life: number;
}

export interface SnowmanStack {
  id: number;
  baseX: number;
  ballIds: number[];
  tiltAngle: number;
  tiltVel: number;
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

export class SnowballSystem {
  public balls: Snowball[] = [];
  public stacks: SnowmanStack[] = [];
  public burstPool: BurstParticle[] = [];
  private nextBallId = 1;
  private nextStackId = 1;
  private heldBallId: number | null = null;
  private previewSnapTarget: Snowball | null = null;

  constructor(poolSize = 220) {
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
    this.heldBallId = null;
    this.previewSnapTarget = null;
  }

  findBallAt(x: number, y: number, isTouch = false): Snowball | null {
    const pad = isTouch ? 14 : 8;
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.state === 'collapsing') continue;
      if (Math.hypot(x - b.x, y - b.y) <= Math.max(isTouch ? 28 : 22, b.radius + pad)) {
        return b;
      }
    }
    return null;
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
    ball.vx = 0;
    ball.vy = 0;
    this.heldBallId = ball.id;
  }

  startGathering(x: number, y: number, snowMap: SnowHeightMap): Snowball {
    if (this.balls.length >= 12) {
      const oldestFree = this.balls.find((b) => b.stackId === null && b.state === 'resting');
      if (oldestFree) {
        snowMap.deposit(oldestFree.x, oldestFree.radius * 0.25, 3);
        this.balls = this.balls.filter((b) => b.id !== oldestFree.id);
      }
    }
    const ball: Snowball = {
      id: this.nextBallId++,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 12,
      maxRadius: 29,
      angle: 0,
      vAngle: 0,
      seed: Math.random() * 100,
      state: 'held',
      stackId: null,
      stackOrder: 0,
      stackOffsetX: 0,
      life: 0,
    };
    this.balls.push(ball);
    this.heldBallId = ball.id;
    if (y >= snowMap.getSurfaceY(x) - 64) {
      snowMap.scoop(x, 4.2, 5);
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
    ball.x = x;
    ball.y = y;
    ball.vx = Math.max(-920, Math.min(920, vx));
    ball.vy = Math.max(-920, Math.min(920, vy));
    ball.angle += dx * 0.04;

    const surfY = snowMap.getSurfaceY(x);
    if (y >= surfY - ball.radius - 34 && Math.abs(dx) > 0.5) {
      const scooped = snowMap.scoop(x, Math.min(2.8, Math.abs(dx) * 0.18), 5);
      if (scooped > 0.04) {
        ball.radius = Math.min(ball.maxRadius, ball.radius + scooped * 0.36);
        if (Math.random() < 0.38) {
          this.spawnBurst(x - Math.sign(dx) * ball.radius * 0.5, surfY - 2, 1, {
            speed: 48,
            upwardBias: 38,
          });
        }
      }
    }

    // Update live magnetic golden snap-ring preview!
    this.previewSnapTarget = this.findStackTarget(ball, isMobile);
  }

  releaseHeld(vx: number, vy: number, snowMap: SnowHeightMap, isMobile = false): void {
    const ball = this.activeHeldBall;
    if (!ball) return;
    this.heldBallId = null;
    this.previewSnapTarget = null;

    const speed = Math.hypot(vx, vy);
    const surfY = snowMap.getSurfaceY(ball.x);

    // 1) Generous stacking check (larger snap tolerance on mobile!)
    const stackTarget = this.findStackTarget(ball, isMobile);
    if (stackTarget && speed < 490) {
      this.attachToStack(ball, stackTarget);
      return;
    }

    // 2) Gentle placement near the ground rests smoothly without breaking
    if (speed < 340 && ball.y + ball.radius >= surfY - 78) {
      ball.state = 'resting';
      ball.y = Math.min(ball.y, surfY - ball.radius + 4);
      ball.vx = vx * 0.1;
      ball.vy = 0;
      return;
    }

    // 3) Throw physically
    ball.state = 'flying';
    ball.vx = Math.max(-940, Math.min(940, vx * 0.92));
    ball.vy = Math.max(-940, Math.min(720, vy * 0.92));
    ball.vAngle = vx * 0.01;
  }

  private findStackTarget(ball: Snowball, isMobile = false): Snowball | null {
    let best: Snowball | null = null;
    let bestDist = Infinity;
    const horizMult = isMobile ? 1.85 : 1.55;
    const vertSlack = isMobile ? 64 : 50;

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
    const clampedOffset = Math.max(-target.radius * 0.42, Math.min(target.radius * 0.42, rawOffset));
    ball.stackId = stack.id;
    ball.stackOrder = order;
    ball.stackOffsetX = clampedOffset * 0.35;
    ball.state = 'resting';
    ball.vx = 0;
    ball.vy = 0;

    // Gentle sculptural proportion taper for classic snowman silhouette
    if (order === 1 && ball.radius > target.radius * 0.9) {
      ball.radius = Math.max(14, target.radius * 0.78);
    } else if (order === 2 && ball.radius > target.radius * 0.92) {
      ball.radius = Math.max(11, target.radius * 0.8);
    }

    ball.x = target.x + ball.stackOffsetX;
    ball.y = target.y - (target.radius + ball.radius) * 0.82;
    stack.ballIds.push(ball.id);

    this.spawnBurst(ball.x, ball.y + ball.radius * 0.7, 7, { speed: 46, upwardBias: 24 });

    // Unstable 4th+ ball or heavily off-center/top-heavy stack wobbles & collapses into a mound!
    const topHeavy = order >= 1 && ball.radius > target.radius * 1.2;
    const tooTall = stack.ballIds.length >= 4;
    const tooOffCenter = Math.abs(rawOffset) > target.radius * 0.98;
    if (tooTall || topHeavy || tooOffCenter) {
      stack.collapsing = true;
      stack.collapseTimer = 0;
      stack.tiltVel = (rawOffset >= 0 ? 1 : -1) * 0.44;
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
      p.radius = 0.9 + Math.random() * 1.8;
      p.alpha = 0.78;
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
    const held = this.activeHeldBall;
    if (held) {
      held.life += dt;
      if (held.y >= snowMap.getSurfaceY(held.x) - held.radius - 42) {
        const sc = snowMap.scoop(held.x, dt * 4.8, 4);
        held.radius = Math.min(held.maxRadius, held.radius + Math.max(0.08, sc * 0.45) * dt * 8);
      }
    }

    for (let si = this.stacks.length - 1; si >= 0; si--) {
      const stack = this.stacks[si];
      const baseBall = this.balls.find((b) => b.id === stack.ballIds[0]);
      if (!baseBall) {
        this.stacks.splice(si, 1);
        continue;
      }

      if (stack.collapsing) {
        stack.collapseTimer += dt;
        stack.tiltVel += Math.sign(stack.tiltVel || 1) * dt * 4.8;
        stack.tiltAngle += stack.tiltVel * dt;

        let prevY = snowMap.getSurfaceY(stack.baseX) - baseBall.radius + 3;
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

        if (Math.abs(stack.tiltAngle) > 0.62 || stack.collapseTimer > 0.58) {
          const collapseDir = Math.sign(stack.tiltAngle || 1);
          const moundX = stack.baseX + collapseDir * 14;
          let totalMass = 0;

          for (let k = 0; k < stack.ballIds.length; k++) {
            const tb = this.balls.find((b) => b.id === stack.ballIds[k]);
            if (!tb) continue;
            totalMass += tb.radius * 0.72;
            this.spawnBurst(tb.x, tb.y, 12, { speed: 120, upwardBias: 60 });
            tb.stackId = null;
            tb.state = 'collapsing';
            tb.vx = collapseDir * (55 + k * 42 + Math.random() * 25);
            tb.vy = -45 - k * 18;
          }
          snowMap.depositMound(moundX, Math.min(30, totalMass * 0.58));
          this.stacks.splice(si, 1);
        }
      } else {
        const targetBaseY = snowMap.getSurfaceY(stack.baseX) - baseBall.radius + 4;
        baseBall.y += (targetBaseY - baseBall.y) * Math.min(1, dt * 8);
        baseBall.x = stack.baseX;
        let prevY = baseBall.y;
        let prevX = baseBall.x;
        let prevR = baseBall.radius;
        for (let k = 1; k < stack.ballIds.length; k++) {
          const tb = this.balls.find((b) => b.id === stack.ballIds[k]);
          if (!tb) continue;
          tb.x = prevX + tb.stackOffsetX;
          tb.y = prevY - (prevR + tb.radius) * 0.82;
          prevX = tb.x;
          prevY = tb.y;
          prevR = tb.radius;
        }
      }
    }

    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.state === 'held' || (b.state === 'resting' && b.stackId !== null)) continue;

      if (b.state === 'resting') {
        const gy = snowMap.getSurfaceY(b.x) - b.radius + 4;
        b.y += (gy - b.y) * Math.min(1, dt * 7);
        b.x += b.vx * dt;
        b.vx *= Math.pow(0.06, dt);
        continue;
      }

      b.vy += 650 * dt;
      b.vx *= Math.pow(0.84, dt * 10);
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.angle += b.vAngle * dt;

      if (b.x < b.radius) {
        b.x = b.radius;
        b.vx = Math.abs(b.vx) * 0.4;
      } else if (b.x > width - b.radius) {
        b.x = width - b.radius;
        b.vx = -Math.abs(b.vx) * 0.4;
      }

      if (b.state === 'flying') {
        for (const st of this.stacks) {
          if (st.collapsing) continue;
          const hit = st.ballIds.some((id) => {
            const tb = this.balls.find((x) => x.id === id);
            return tb && Math.hypot(b.x - tb.x, b.y - tb.y) < b.radius + tb.radius;
          });
          if (hit && Math.hypot(b.vx, b.vy) > 190) {
            this.triggerStackCollapse(st, Math.sign(b.vx || 1));
            this.spawnBurst(b.x, b.y, 14, { speed: 125, upwardBias: 60 });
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
      if (b.y + b.radius >= surfY || b.y > height + 36) {
        const impactSpeed = Math.hypot(b.vx, b.vy);
        if (b.state === 'collapsing' || impactSpeed > 340) {
          this.spawnBurst(b.x, Math.min(surfY, height - 4) - 4, Math.round(12 + b.radius * 0.5), {
            speed: 105 + impactSpeed * 0.14,
            upwardBias: 62,
          });
          snowMap.deposit(b.x, Math.min(10, b.radius * 0.34), 4);
          this.balls.splice(i, 1);
        } else {
          b.state = 'resting';
          b.y = Math.min(surfY - b.radius + 4, height - b.radius);
          b.vx *= 0.2;
          b.vy = 0;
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
      p.vy += (p.warm ? -20 : 210) * dt;
      p.vx *= Math.pow(0.88, dt * 10);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const t = p.life / p.maxLife;
      p.alpha = (1 - t) * (1 - t * 0.35) * 0.8;
    }
  }

  private drawOrganicBall(ctx: CanvasRenderingContext2D, b: Snowball): void {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle * 0.25);

    const steps = 16;
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble =
        1 +
        Math.sin(a * 3 + b.seed) * 0.032 +
        Math.cos(a * 5 - b.seed * 0.7) * 0.018;
      const px = Math.cos(a) * b.radius * wobble;
      const py = Math.sin(a) * b.radius * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    const grad = ctx.createRadialGradient(
      -b.radius * 0.28,
      -b.radius * 0.34,
      b.radius * 0.12,
      0,
      0,
      b.radius * 1.04
    );
    grad.addColorStop(0, '#FAFBFD');
    grad.addColorStop(0.56, '#DCE4EE');
    grad.addColorStop(1, '#96ACC2');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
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

    ctx.save();
    // Slender twig arms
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
    ctx.beginPath();
    ctx.moveTo(torso.x + torso.radius * 0.84, armY);
    ctx.lineTo(torso.x + torso.radius * 1.7, armY - torso.radius * 0.46);
    ctx.moveTo(torso.x + torso.radius * 1.4, armY - torso.radius * 0.3);
    ctx.lineTo(torso.x + torso.radius * 1.6, armY - torso.radius * 0.65);
    ctx.stroke();

    if (ordered.length >= 3) {
      // Refined burgundy knitted scarf with gold trim stitch
      const neckY = head.y + head.radius * 0.72;
      ctx.save();
      ctx.translate(head.x, neckY);
      ctx.rotate(stack.tiltAngle * 0.85);
      ctx.fillStyle = '#781C2D';
      ctx.beginPath();
      ctx.roundRect(-head.radius * 0.92, -4.5, head.radius * 1.84, 10, 4.5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(head.radius * 0.36, 2);
      ctx.lineTo(head.radius * 0.72, 19);
      ctx.lineTo(head.radius * 0.24, 22);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 211, 170, 0.65)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([2.5, 2]);
      ctx.beginPath();
      ctx.moveTo(-head.radius * 0.72, 0.8);
      ctx.lineTo(head.radius * 0.72, 0.8);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Coal buttons on middle torso
      ctx.fillStyle = '#1E242D';
      ctx.beginPath();
      ctx.arc(torso.x, torso.y + torso.radius * 0.06, 2.0, 0, Math.PI * 2);
      ctx.arc(torso.x, torso.y + torso.radius * 0.44, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(stack.tiltAngle * 0.9);
    // Coal eyes
    const eyeY = -head.radius * 0.14;
    const eyeSpacing = head.radius * 0.34;
    ctx.fillStyle = '#1B2028';
    ctx.beginPath();
    ctx.arc(-eyeSpacing, eyeY, Math.max(1.5, head.radius * 0.11), 0, Math.PI * 2);
    ctx.arc(eyeSpacing, eyeY, Math.max(1.5, head.radius * 0.11), 0, Math.PI * 2);
    ctx.fill();

    // Carrot nose
    ctx.fillStyle = '#C96333';
    ctx.beginPath();
    ctx.moveTo(-1.5, head.radius * 0.02);
    ctx.lineTo(head.radius * 0.74, head.radius * 0.14);
    ctx.lineTo(-1.5, head.radius * 0.24);
    ctx.closePath();
    ctx.fill();

    // Refined felt winter hat on completed 3-tier snowman!
    if (ordered.length >= 3) {
      const hatBaseY = -head.radius * 0.76;
      ctx.fillStyle = '#181E27';
      ctx.beginPath();
      ctx.ellipse(0, hatBaseY, head.radius * 0.98, head.radius * 0.18, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(-head.radius * 0.56, hatBaseY - head.radius * 0.88, head.radius * 1.12, head.radius * 0.88, 3);
      ctx.fill();
      // Burgundy hat band with tiny gold sheen
      ctx.fillStyle = '#781C2D';
      ctx.fillRect(-head.radius * 0.56, hatBaseY - head.radius * 0.22, head.radius * 1.12, head.radius * 0.2);
    }

    ctx.restore();
    ctx.restore();
  }

  render(ctx: CanvasRenderingContext2D): void {
    // Contact shadows under resting ground snowballs
    ctx.save();
    for (const b of this.balls) {
      if (b.state === 'resting' && b.stackOrder === 0) {
        ctx.fillStyle = 'rgba(18, 30, 48, 0.28)';
        ctx.beginPath();
        ctx.ellipse(b.x, b.y + b.radius - 1, b.radius * 0.98, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Soft golden magnetic snap-ring indicator when hovering a dragged ball over a stack target
    if (this.previewSnapTarget) {
      const t = this.previewSnapTarget;
      const snapY = t.y - t.radius * 1.45;
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 211, 170, 0.72)';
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
