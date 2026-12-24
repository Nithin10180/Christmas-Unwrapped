/**
 * Full interactive Snowball & Snowman Physics Engine inspired by the supplied reference recording:
 * - Multiple independent textured organic snowballs
 * - Rolling along accumulated snow grows balls and carves real depressions
 * - Lift & drag existing snowballs cleanly
 * - Gentle placement rests on snowbank without exploding
 * - Stacking 2 balls -> minimal snowman (dark eyes, carrot nose, slender twig arms)
 * - Stacking 3 balls -> classic 3-tier snowman (adds burgundy knit scarf & subtle buttons)
 * - Stacking 4+ balls / instability / hard hit -> tilt wobble -> crumbles back into a real snow mound!
 * - High-speed throwing with gravity, drag, ground bounce, and 3D tree/gift impact hook.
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
  seed: number; // for subtle organic hand-rolled silhouette
  state: 'held' | 'flying' | 'resting' | 'collapsing';
  stackId: number | null;
  stackOrder: number; // 0 = bottom, 1 = middle, 2 = head, 3+ = unstable overload!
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
  private rollAccum = 0;

  constructor(poolSize = 200) {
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
  }

  findBallAt(x: number, y: number): Snowball | null {
    // Check top-most (highest stackOrder / last rendered) first
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.state === 'collapsing') continue;
      if (Math.hypot(x - b.x, y - b.y) <= Math.max(22, b.radius + 7)) {
        return b;
      }
    }
    return null;
  }

  grabExisting(ball: Snowball): void {
    // Detach cleanly from stack if grabbing a stacked ball
    if (ball.stackId !== null) {
      const stack = this.stacks.find((s) => s.id === ball.stackId);
      if (stack) {
        const idx = stack.ballIds.indexOf(ball.id);
        if (idx >= 0) {
          // Only grab top ball cleanly or detach everything above
          const detachedIds = stack.ballIds.slice(idx);
          stack.ballIds = stack.ballIds.slice(0, idx);
          detachedIds.forEach((did) => {
            const db = this.balls.find((bb) => bb.id === did);
            if (db && db.id !== ball.id) {
              db.stackId = null;
              db.stackOrder = 0;
              db.state = 'flying';
              db.vy = -40;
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
    // Limit resting snowballs gracefully to preserve mobile performance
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
      radius: 10,
      maxRadius: 27,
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
    this.rollAccum = 0;
    if (y >= snowMap.getSurfaceY(x) - 54) {
      snowMap.scoop(x, 3.8, 4);
    }
    return ball;
  }

  moveHeld(x: number, y: number, vx: number, vy: number, dx: number, snowMap: SnowHeightMap): void {
    const ball = this.activeHeldBall;
    if (!ball) return;
    ball.x = x;
    ball.y = y;
    ball.vx = Math.max(-920, Math.min(920, vx));
    ball.vy = Math.max(-920, Math.min(920, vy));
    ball.angle += dx * 0.04;

    // Rolling along the snowbank grows the snowball and carves a visible groove!
    const surfY = snowMap.getSurfaceY(x);
    if (y >= surfY - ball.radius - 26 && Math.abs(dx) > 0.6) {
      const scooped = snowMap.scoop(x, Math.min(2.6, Math.abs(dx) * 0.16), 4);
      this.rollAccum += scooped;
      if (scooped > 0.05) {
        ball.radius = Math.min(ball.maxRadius, ball.radius + scooped * 0.34);
        if (Math.random() < 0.35) {
          this.spawnBurst(x - Math.sign(dx) * ball.radius * 0.5, surfY - 2, 1, {
            speed: 45,
            upwardBias: 36,
          });
        }
      }
    }
  }

  releaseHeld(vx: number, vy: number, snowMap: SnowHeightMap): void {
    const ball = this.activeHeldBall;
    if (!ball) return;
    this.heldBallId = null;

    const speed = Math.hypot(vx, vy);
    const surfY = snowMap.getSurfaceY(ball.x);

    // 1) Check stacking onto an existing resting snowball or snowman!
    const stackTarget = this.findStackTarget(ball);
    if (stackTarget && speed < 440) {
      this.attachToStack(ball, stackTarget);
      return;
    }

    // 2) Gentle placement near the ground rests smoothly without breaking
    if (speed < 310 && ball.y + ball.radius >= surfY - 68) {
      ball.state = 'resting';
      ball.y = Math.min(ball.y, surfY - ball.radius + 3);
      ball.vx = vx * 0.12;
      ball.vy = 0;
      return;
    }

    // 3) Otherwise throw physically!
    ball.state = 'flying';
    ball.vx = Math.max(-940, Math.min(940, vx * 0.92));
    ball.vy = Math.max(-940, Math.min(720, vy * 0.92));
    ball.vAngle = vx * 0.01;
  }

  private findStackTarget(ball: Snowball): Snowball | null {
    let best: Snowball | null = null;
    let bestDist = Infinity;

    for (const other of this.balls) {
      if (other.id === ball.id || other.state !== 'resting') continue;
      // Only allow stacking onto the top of a stack or an unstacked resting ball
      if (other.stackId !== null) {
        const stack = this.stacks.find((s) => s.id === other.stackId);
        if (!stack || stack.collapsing) continue;
        if (stack.ballIds[stack.ballIds.length - 1] !== other.id) continue;
      }
      const dx = Math.abs(ball.x - other.x);
      const dy = other.y - ball.y; // positive if dragged ball is above other
      const minSnapY = -other.radius * 0.2;
      const maxSnapY = other.radius + ball.radius + 46;
      if (dx <= Math.max(other.radius, ball.radius) * 1.45 && dy >= minSnapY && dy <= maxSnapY) {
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
    const clampedOffset = Math.max(-target.radius * 0.48, Math.min(target.radius * 0.48, rawOffset));
    ball.stackId = stack.id;
    ball.stackOrder = order;
    ball.stackOffsetX = clampedOffset * 0.45;
    ball.state = 'resting';
    ball.vx = 0;
    ball.vy = 0;

    // Slight gentle shrink for natural snowman proportions when stacking 2nd/3rd ball
    if (order === 1 && ball.radius > target.radius * 0.92) {
      ball.radius = Math.max(13, target.radius * 0.8);
    } else if (order === 2 && ball.radius > target.radius * 0.94) {
      ball.radius = Math.max(11, target.radius * 0.82);
    }

    ball.x = target.x + ball.stackOffsetX;
    ball.y = target.y - (target.radius + ball.radius) * 0.82;
    stack.ballIds.push(ball.id);

    this.spawnBurst(ball.x, ball.y + ball.radius * 0.7, 6, { speed: 46, upwardBias: 24 });

    // 4th+ ball OR heavily top-heavy/off-center stack triggers Claude-style wobble & collapse!
    const topHeavy = order >= 1 && ball.radius > target.radius * 1.18;
    const tooTall = stack.ballIds.length >= 4;
    const tooOffCenter = Math.abs(rawOffset) > target.radius * 0.82;
    if (tooTall || topHeavy || tooOffCenter) {
      stack.collapsing = true;
      stack.collapseTimer = 0;
      stack.tiltVel = (rawOffset >= 0 ? 1 : -1) * 0.42;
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
    // Slowly grow held ball when held in snow
    const held = this.activeHeldBall;
    if (held) {
      held.life += dt;
      if (held.y >= snowMap.getSurfaceY(held.x) - held.radius - 38) {
        const sc = snowMap.scoop(held.x, dt * 4.5, 4);
        held.radius = Math.min(held.maxRadius, held.radius + Math.max(0.06, sc * 0.45) * dt * 8);
      }
    }

    // Update snowman stacks (settle gently onto ground & handle unstable collapse!)
    for (let si = this.stacks.length - 1; si >= 0; si--) {
      const stack = this.stacks[si];
      const baseBall = this.balls.find((b) => b.id === stack.ballIds[0]);
      if (!baseBall) {
        this.stacks.splice(si, 1);
        continue;
      }

      if (stack.collapsing) {
        stack.collapseTimer += dt;
        // Phase 1: wobble & tilt dramatically (~0.52s)
        stack.tiltVel += Math.sign(stack.tiltVel || 1) * dt * 4.8;
        stack.tiltAngle += stack.tiltVel * dt;

        // Position tiers along tilting spine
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

        // Phase 2: break apart cleanly into tumbling snow chunks -> mound on ground!
        if (Math.abs(stack.tiltAngle) > 0.62 || stack.collapseTimer > 0.58) {
          const collapseDir = Math.sign(stack.tiltAngle || 1);
          const moundX = stack.baseX + collapseDir * 14;
          let totalMass = 0;

          for (let k = 0; k < stack.ballIds.length; k++) {
            const tb = this.balls.find((b) => b.id === stack.ballIds[k]);
            if (!tb) continue;
            totalMass += tb.radius * 0.7;
            this.spawnBurst(tb.x, tb.y, 12, { speed: 120, upwardBias: 60 });
            tb.stackId = null;
            tb.state = 'collapsing';
            tb.vx = collapseDir * (55 + k * 42 + Math.random() * 25);
            tb.vy = -45 - k * 18;
          }
          snowMap.depositMound(moundX, Math.min(28, totalMass * 0.55));
          this.stacks.splice(si, 1);
        }
      } else {
        // Keep base settled smoothly onto changing height-map
        const targetBaseY = snowMap.getSurfaceY(stack.baseX) - baseBall.radius + 3;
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

    // Update free / flying / collapsing snowballs
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.state === 'held' || (b.state === 'resting' && b.stackId !== null)) continue;

      if (b.state === 'resting') {
        const gy = snowMap.getSurfaceY(b.x) - b.radius + 3;
        b.y += (gy - b.y) * Math.min(1, dt * 7);
        b.x += b.vx * dt;
        b.vx *= Math.pow(0.06, dt);
        continue;
      }

      // Flying or collapsing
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

      // Check collision against an existing snowman stack!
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
            continue;
          }
        }
        // Check approximate mid-screen impact with 3D carousel / tree zone
        const inZone =
          b.y > height * 0.24 &&
          b.y < height * 0.66 &&
          b.x > width * 0.22 &&
          b.x < width * 0.78 &&
          Math.hypot(b.vx, b.vy) > 260;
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
          // Gentle landing stays resting!
          b.state = 'resting';
          b.y = Math.min(surfY - b.radius + 3, height - b.radius);
          b.vx *= 0.2;
          b.vy = 0;
        }
      }
    }

    // Update burst puff particles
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

    // Subtle organic hand-packed silhouette (inspired by reference recording)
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
    grad.addColorStop(0, '#F7FAFC');
    grad.addColorStop(0.58, '#DDE5EE');
    grad.addColorStop(1, '#9BAFC4');
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 0.8;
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
    // Slender twig arms on torso
    ctx.strokeStyle = '#3B2820';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    const armY = torso.y - torso.radius * 0.12;
    // Left twig arm
    ctx.beginPath();
    ctx.moveTo(torso.x - torso.radius * 0.84, armY);
    ctx.lineTo(torso.x - torso.radius * 1.72, armY - torso.radius * 0.5);
    ctx.moveTo(torso.x - torso.radius * 1.42, armY - torso.radius * 0.34);
    ctx.lineTo(torso.x - torso.radius * 1.62, armY - torso.radius * 0.68);
    ctx.stroke();
    // Right twig arm
    ctx.beginPath();
    ctx.moveTo(torso.x + torso.radius * 0.84, armY);
    ctx.lineTo(torso.x + torso.radius * 1.7, armY - torso.radius * 0.46);
    ctx.moveTo(torso.x + torso.radius * 1.4, armY - torso.radius * 0.3);
    ctx.lineTo(torso.x + torso.radius * 1.6, armY - torso.radius * 0.65);
    ctx.stroke();

    // Rotate head facial details & scarf naturally with wobble tilt during collapse
    if (ordered.length >= 3) {
      const neckY = head.y + head.radius * 0.72;
      ctx.save();
      ctx.translate(head.x, neckY);
      ctx.rotate(stack.tiltAngle * 0.85);
      ctx.fillStyle = '#8A2A2D';
      ctx.beginPath();
      ctx.roundRect(-head.radius * 0.88, -4, head.radius * 1.76, 9.5, 4.5);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(head.radius * 0.38, 2);
      ctx.lineTo(head.radius * 0.72, 18);
      ctx.lineTo(head.radius * 0.26, 21);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(232, 211, 170, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-head.radius * 0.68, 1);
      ctx.lineTo(head.radius * 0.68, 1);
      ctx.stroke();
      ctx.restore();

      // Tiny minimal coal buttons on middle torso
      ctx.fillStyle = '#1E242D';
      ctx.beginPath();
      ctx.arc(torso.x, torso.y + torso.radius * 0.08, 1.9, 0, Math.PI * 2);
      ctx.arc(torso.x, torso.y + torso.radius * 0.44, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(stack.tiltAngle * 0.9);
    // Minimalist coal eyes
    const eyeY = -head.radius * 0.14;
    const eyeSpacing = head.radius * 0.34;
    ctx.fillStyle = '#1B2028';
    ctx.beginPath();
    ctx.arc(-eyeSpacing, eyeY, Math.max(1.5, head.radius * 0.11), 0, Math.PI * 2);
    ctx.arc(eyeSpacing, eyeY, Math.max(1.5, head.radius * 0.11), 0, Math.PI * 2);
    ctx.fill();

    // Subtle delicate burnt-orange carrot nose
    ctx.fillStyle = '#C96333';
    ctx.beginPath();
    ctx.moveTo(-1.5, head.radius * 0.02);
    ctx.lineTo(head.radius * 0.72, head.radius * 0.14);
    ctx.lineTo(-1.5, head.radius * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  render(ctx: CanvasRenderingContext2D): void {
    // Draw ground contact shadows first
    ctx.save();
    for (const b of this.balls) {
      if (b.state === 'resting' && b.stackOrder === 0) {
        ctx.fillStyle = 'rgba(18, 30, 48, 0.24)';
        ctx.beginPath();
        ctx.ellipse(b.x, b.y + b.radius - 1, b.radius * 0.95, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Draw all balls bottom-to-top
    const sorted = [...this.balls].sort((a, b) => a.stackOrder - b.stackOrder);
    for (const b of sorted) {
      this.drawOrganicBall(ctx, b);
    }

    // Draw snowman minimal facial & scarf details on top of stacked balls
    for (const st of this.stacks) {
      this.drawSnowmanDetails(ctx, st);
    }

    // Draw soft burst snow / golden motes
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
