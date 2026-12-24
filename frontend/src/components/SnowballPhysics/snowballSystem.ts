/**
 * Interactive snowball physics: press-and-hold gathering, drag tracking,
 * velocity-based throwing, gravity, drag, bounce friction, and soft burst shatter.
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
  isStar: boolean;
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
        radius: 2,
        alpha: 0,
        life: 0,
        maxLife: 1,
        color: '#FFFFFF',
        isStar: false,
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
      radius: 6,
      maxRadius: 24,
      life: 0,
    };
  }

  moveHeld(x: number, y: number, vx: number, vy: number): void {
    if (!this.activeBall || !this.activeBall.held) return;
    this.activeBall.x = x;
    this.activeBall.y = y;
    this.activeBall.vx = Math.max(-920, Math.min(920, vx));
    this.activeBall.vy = Math.max(-920, Math.min(920, vy));
  }

  releaseHeld(vx: number, vy: number): void {
    if (!this.activeBall) return;
    const ball = this.activeBall;
    ball.held = false;
    ball.vx = Math.max(-980, Math.min(980, vx));
    ball.vy = Math.max(-980, Math.min(720, vy));
    if (this.thrownBalls.length >= 6) {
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
    const speed = options?.speed ?? 190;
    const baseColor = options?.color ?? '#F4FAFF';
    const goldenMix = options?.goldenMix ?? false;
    const upwardBias = options?.upwardBias ?? 85;
    let spawned = 0;

    for (let i = 0; i < this.burstPool.length && spawned < count; i++) {
      const p = this.burstPool[i];
      if (p.active) continue;
      const angle = Math.random() * Math.PI * 2;
      const mag = (0.35 + Math.random() * 0.85) * speed;
      p.active = true;
      p.x = x + (Math.random() - 0.5) * 10;
      p.y = y + (Math.random() - 0.5) * 8;
      p.vx = Math.cos(angle) * mag;
      p.vy = Math.sin(angle) * mag - upwardBias * (0.4 + Math.random() * 0.8);
      p.radius = 1.6 + Math.random() * 3.4;
      p.alpha = 0.9;
      p.life = 0;
      p.maxLife = 0.55 + Math.random() * 0.85;
      p.isStar = goldenMix && Math.random() < 0.48;
      p.color = p.isStar
        ? Math.random() < 0.65
          ? '#F4D58D'
          : '#FFF8EB'
        : baseColor;
      spawned++;
    }
  }

  step(dt: number, width: number, height: number, snowMap: SnowHeightMap): void {
    if (this.activeBall && this.activeBall.held) {
      this.activeBall.life += dt;
      this.activeBall.radius = Math.min(
        this.activeBall.maxRadius,
        this.activeBall.radius + dt * 11
      );
      if (this.activeBall.y > snowMap.getSurfaceY(this.activeBall.x) - 48) {
        snowMap.scoop(this.activeBall.x, dt * 7);
      }
    }

    for (let i = this.thrownBalls.length - 1; i >= 0; i--) {
      const ball = this.thrownBalls[i];
      ball.life += dt;
      ball.vy += 680 * dt; // Gravity
      ball.vx *= Math.pow(0.86, dt * 10); // Air drag
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;

      // Soft side bounce
      if (ball.x < ball.radius) {
        ball.x = ball.radius;
        ball.vx = Math.abs(ball.vx) * 0.45;
      } else if (ball.x > width - ball.radius) {
        ball.x = width - ball.radius;
        ball.vx = -Math.abs(ball.vx) * 0.45;
      }

      const groundY = snowMap.getSurfaceY(ball.x);
      if (ball.y + ball.radius >= groundY || ball.y > height + 40) {
        const impactY = Math.min(groundY, height - 6);
        this.spawnBurst(ball.x, impactY - 4, Math.round(16 + ball.radius * 0.8), {
          speed: 170 + Math.hypot(ball.vx, ball.vy) * 0.22,
          upwardBias: 115,
        });
        snowMap.deposit(ball.x, Math.min(11, ball.radius * 0.34), 4);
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
      p.vy += (p.isStar ? 120 : 280) * dt;
      p.vx *= Math.pow(0.92, dt * 10);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const t = p.life / p.maxLife;
      p.alpha = (1 - t) * (1 - t * 0.25);
    }
  }

  private drawBall(ctx: CanvasRenderingContext2D, ball: Snowball): void {
    ctx.save();
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(
      ball.x - ball.radius * 0.32,
      ball.y - ball.radius * 0.35,
      ball.radius * 0.12,
      ball.x,
      ball.y,
      ball.radius
    );
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.62, '#E4F2FC');
    grad.addColorStop(1, '#9CC2E2');
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(201, 233, 255, 0.55)';
    ctx.shadowBlur = ball.held ? 14 : 8;
    ctx.fill();

    // Subtle icy catchlight rim
    ctx.beginPath();
    ctx.arc(ball.x - ball.radius * 0.28, ball.y - ball.radius * 0.28, ball.radius * 0.26, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.fill();
    ctx.restore();
  }

  render(ctx: CanvasRenderingContext2D): void {
    if (this.activeBall) {
      this.drawBall(ctx, this.activeBall);
    }
    for (let i = 0; i < this.thrownBalls.length; i++) {
      this.drawBall(ctx, this.thrownBalls[i]);
    }
    ctx.save();
    for (let i = 0; i < this.burstPool.length; i++) {
      const p = this.burstPool[i];
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.fillStyle = p.color;
      if (p.isStar) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.beginPath();
        const r = p.radius * 1.45;
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.28, -r * 0.28);
        ctx.lineTo(r, 0);
        ctx.lineTo(r * 0.28, r * 0.28);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.28, r * 0.28);
        ctx.lineTo(-r, 0);
        ctx.lineTo(-r * 0.28, -r * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
