/**
 * Refined snowball physics and delicate champagne/snow motes (no cartoonish explosions).
 */

import type { SnowHeightMap } from '../SnowAccumulation/snowHeightMap';

export interface Snowball {
  active: boolean;
  held: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  life: number;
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
  public activeBall: Snowball | null = null;
  public thrownBalls: Snowball[] = [];
  public burstPool: BurstParticle[] = [];

  constructor(poolSize = 180) {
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
        color: '#EBF1F7',
        warm: false,
      });
    }
  }

  startGathering(x: number, y: number): void {
    this.activeBall = {
      active: true,
      held: true,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 5,
      maxRadius: 20,
      life: 0,
    };
  }

  moveHeld(x: number, y: number, vx: number, vy: number): void {
    if (!this.activeBall || !this.activeBall.held) return;
    this.activeBall.x = x;
    this.activeBall.y = y;
    this.activeBall.vx = Math.max(-880, Math.min(880, vx));
    this.activeBall.vy = Math.max(-880, Math.min(880, vy));
  }

  releaseHeld(vx: number, vy: number): void {
    if (!this.activeBall) return;
    const ball = this.activeBall;
    ball.held = false;
    ball.vx = Math.max(-940, Math.min(940, vx));
    ball.vy = Math.max(-940, Math.min(680, vy));
    if (this.thrownBalls.length >= 5) {
      this.thrownBalls.shift();
    }
    this.thrownBalls.push(ball);
    this.activeBall = null;
  }

  cancelHeld(): void {
    this.activeBall = null;
  }

  spawnBurst(
    x: number,
    y: number,
    count: number,
    options?: { speed?: number; color?: string; goldenMix?: boolean; upwardBias?: number }
  ): void {
    const speed = options?.speed ?? 120;
    const baseColor = options?.color ?? '#EBF2F8';
    const goldenMix = options?.goldenMix ?? false;
    const upwardBias = options?.upwardBias ?? 60;
    let spawned = 0;

    for (let i = 0; i < this.burstPool.length && spawned < count; i++) {
      const p = this.burstPool[i];
      if (p.active) continue;
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.28 + Math.random() * 0.78) * speed;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 14;
      p.y = y + (Math.random() - 0.5) * 10;
      p.vx = Math.cos(angle) * mag;
      p.vy = Math.sin(angle) * mag - upwardBias * (0.35 + Math.random() * 0.7);
      p.radius = 1.0 + Math.random() * 2.1;
      p.alpha = 0.72;
      p.life = 0;
      p.maxLife = 0.8 + Math.random() * 1.1;
      p.warm = goldenMix && Math.random() < 0.7;
      p.color = p.warm
        ? Math.random() < 0.55
          ? '#E8D3AA'
          : '#D4AF75'
        : baseColor;
      spawned++;
    }
  }

  step(dt: number, width: number, height: number, snowMap: SnowHeightMap): void {
    if (this.activeBall && this.activeBall.held) {
      this.activeBall.life += dt;
      this.activeBall.radius = Math.min(
        this.activeBall.maxRadius,
        this.activeBall.radius + dt * 9.5
      );
      if (this.activeBall.y > snowMap.getSurfaceY(this.activeBall.x) - 42) {
        snowMap.scoop(this.activeBall.x, dt * 6);
      }
    }

    for (let i = this.thrownBalls.length - 1; i >= 0; i--) {
      const ball = this.thrownBalls[i];
      ball.life += dt;
      ball.vy += 640 * dt;
      ball.vx *= Math.pow(0.84, dt * 10);
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      if (ball.x < ball.radius) {
        ball.x = ball.radius;
        ball.vx = Math.abs(ball.vx) * 0.35;
      } else if (ball.x > width - ball.radius) {
        ball.x = width - ball.radius;
        ball.vx = -Math.abs(ball.vx) * 0.35;
      }

      const groundY = snowMap.getSurfaceY(ball.x);
      if (ball.y + ball.radius >= groundY || ball.y > height + 40) {
        const impactY = Math.min(groundY, height - 4);
        this.spawnBurst(ball.x, impactY - 3, Math.round(12 + ball.radius * 0.6), {
          speed: 110 + Math.hypot(ball.vx, ball.vy) * 0.16,
          upwardBias: 72,
        });
        snowMap.deposit(ball.x, Math.min(9, ball.radius * 0.28), 4);
        this.thrownBalls.splice(i, 1);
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
      p.vy += (p.warm ? -18 : 190) * dt;
      p.vx *= Math.pow(0.9, dt * 10);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const t = p.life / p.maxLife;
      p.alpha = (1 - t) * (1 - t * 0.4) * 0.8;
    }
  }

  private drawBall(ctx: CanvasRenderingContext2D, ball: Snowball): void {
    ctx.save();
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(
      ball.x - ball.radius * 0.3,
      ball.y - ball.radius * 0.35,
      ball.radius * 0.1,
      ball.x,
      ball.y,
      ball.radius
    );
    grad.addColorStop(0, '#F6F9FC');
    grad.addColorStop(0.58, '#BACADF');
    grad.addColorStop(1, '#587192');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (this.activeBall) this.drawBall(ctx, this.activeBall);
    for (let i = 0; i < this.thrownBalls.length; i++) this.drawBall(ctx, this.thrownBalls[i]);

    ctx.save();
    for (let i = 0; i < this.burstPool.length; i++) {
      const p = this.burstPool[i];
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.alpha);
      const r = p.warm ? p.radius * 2.2 : p.radius * 1.4;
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
