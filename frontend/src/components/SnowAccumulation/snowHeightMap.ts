/**
 * Claude-reference-inspired snow height-map with carved depressions, mound pushing,
 * subtle textured matte snow grain, blue shadow shading, and gentle natural refill.
 */

export class SnowHeightMap {
  private heights: Float32Array;
  private temp: Float32Array;
  private baseHeights: Float32Array;
  private width = 1280;
  private height = 720;
  private segments = 140;
  private maxHeight = 56;
  private minBaseHeight = 14;
  private grainPattern: CanvasPattern | null = null;

  constructor(width: number, height: number) {
    this.heights = new Float32Array(140);
    this.temp = new Float32Array(140);
    this.baseHeights = new Float32Array(140);
    this.resize(width, height, true);
  }

  private ensureGrain(ctx: CanvasRenderingContext2D): CanvasPattern | null {
    if (this.grainPattern) return this.grainPattern;
    const tile = document.createElement('canvas');
    tile.width = 96;
    tile.height = 96;
    const t = tile.getContext('2d');
    if (!t) return null;
    for (let i = 0; i < 650; i++) {
      const x = Math.random() * 96;
      const y = Math.random() * 96;
      const dark = Math.random() > 0.52;
      t.fillStyle = dark ? 'rgba(92,118,148,0.08)' : 'rgba(255,255,255,0.12)';
      t.fillRect(x, y, 2, 2);
    }
    this.grainPattern = ctx.createPattern(tile, 'repeat');
    return this.grainPattern;
  }

  resize(width: number, height: number, initial = false): void {
    const newWidth = Math.max(240, width);
    const newHeight = Math.max(320, height);
    const newSegments = Math.max(72, Math.min(200, Math.round(newWidth / 8)));
    const newMax = Math.max(34, Math.min(60, newHeight * 0.08));
    const newBaseMin = Math.max(12, Math.min(22, newHeight * 0.026));

    const prevHeights = this.heights;
    const prevSegments = this.segments;

    this.width = newWidth;
    this.height = newHeight;
    this.segments = newSegments;
    this.maxHeight = newMax;
    this.minBaseHeight = newBaseMin;

    this.heights = new Float32Array(newSegments);
    this.temp = new Float32Array(newSegments);
    this.baseHeights = new Float32Array(newSegments);

    for (let i = 0; i < newSegments; i++) {
      const t = i / (newSegments - 1);
      const ridgeA = Math.sin(t * Math.PI * 2.2 + 0.4) * 5.2;
      const ridgeB = Math.sin(t * Math.PI * 5.7 - 1.2) * 2.1;
      const edgeLift = Math.pow(Math.abs(t - 0.5) * 2, 2.1) * 11;
      this.baseHeights[i] = Math.min(
        this.maxHeight * 0.68,
        Math.max(this.minBaseHeight, this.minBaseHeight + 5 + ridgeA + ridgeB + edgeLift)
      );

      if (initial || prevSegments === 0) {
        this.heights[i] = this.baseHeights[i];
      } else {
        const srcIdx = Math.min(prevSegments - 1, Math.round(t * (prevSegments - 1)));
        this.heights[i] = Math.max(2, Math.min(this.maxHeight, prevHeights[srcIdx] || this.baseHeights[i]));
      }
    }
  }

  reset(): void {
    this.heights.set(this.baseHeights);
  }

  getSurfaceY(x: number): number {
    const clampedX = Math.max(0, Math.min(this.width, x));
    const exactIdx = (clampedX / this.width) * (this.segments - 1);
    const i0 = Math.floor(exactIdx);
    const i1 = Math.min(this.segments - 1, i0 + 1);
    const frac = exactIdx - i0;
    const h = this.heights[i0] * (1 - frac) + this.heights[i1] * frac;
    return this.height - h;
  }

  getHeightAtX(x: number): number {
    return this.heights[this.xToIndex(x)];
  }

  private xToIndex(x: number): number {
    const t = Math.max(0, Math.min(1, x / this.width));
    return Math.round(t * (this.segments - 1));
  }

  deposit(x: number, amount: number, spread = 2): void {
    const center = this.xToIndex(x);
    for (let d = -spread; d <= spread; d++) {
      const idx = center + d;
      if (idx < 0 || idx >= this.segments) continue;
      const weight = Math.exp(-(d * d) / (spread * 0.9 + 0.5));
      this.heights[idx] = Math.min(this.maxHeight, this.heights[idx] + amount * weight);
    }
  }

  /** Carve snow sideways leaving a real groove and pushing displaced snow into side mounds. */
  swipeSnow(x: number, dx: number, strength = 1): number {
    if (Math.abs(dx) < 0.8) return 0;
    const center = this.xToIndex(x);
    const dir = dx > 0 ? 1 : -1;
    const radius = 6;
    let moved = 0;

    for (let d = -radius; d <= radius; d++) {
      const idx = center + d;
      if (idx < 0 || idx >= this.segments) continue;
      const falloff = 1 - Math.abs(d) / (radius + 1);
      const take = Math.min(Math.max(0, this.heights[idx] - 2.2), falloff * 1.9 * strength);
      if (take > 0) {
        this.heights[idx] -= take;
        moved += take;
      }
    }

    if (moved > 0) {
      const moundCenter = Math.max(0, Math.min(this.segments - 1, center + dir * 8));
      for (let d = -5; d <= 5; d++) {
        const idx = moundCenter + d;
        if (idx < 0 || idx >= this.segments) continue;
        const w = Math.exp(-(d * d) / 7.5) * 0.34;
        this.heights[idx] = Math.min(this.maxHeight, this.heights[idx] + moved * w);
      }
    }
    return moved;
  }

  /** Scoop real snow leaving a visible depression (used while rolling/growing a snowball). */
  scoop(x: number, amount: number, radius = 4): number {
    const center = this.xToIndex(x);
    let scooped = 0;
    for (let d = -radius; d <= radius; d++) {
      const idx = center + d;
      if (idx < 0 || idx >= this.segments) continue;
      const avail = Math.max(0, this.heights[idx] - 1.8);
      const take = Math.min(avail, amount * Math.exp(-(d * d) / (radius * 1.15 + 1)));
      this.heights[idx] -= take;
      scooped += take;
    }
    return scooped;
  }

  /** Deposit a natural rounded mound when a snowman collapses. */
  depositMound(x: number, mass: number): void {
    const spread = 11;
    const center = this.xToIndex(x);
    for (let d = -spread; d <= spread; d++) {
      const idx = center + d;
      if (idx < 0 || idx >= this.segments) continue;
      const profile = Math.exp(-(d * d) / 28);
      this.heights[idx] = Math.min(this.maxHeight * 1.18, this.heights[idx] + mass * profile);
    }
  }

  step(dt: number, wind: number): void {
    const n = this.segments;
    // Gentle angle-of-repose relaxation keeps depressions visible yet soft/organic
    const smoothRate = Math.min(0.22, dt * 1.05);
    for (let i = 0; i < n; i++) {
      const h = this.heights[i];
      const left = this.heights[Math.max(0, i - 1)];
      const right = this.heights[Math.min(n - 1, i + 1)];
      const avg = (left + h + right) * (1 / 3);
      let next = h + (avg - h) * smoothRate;

      // Very slow natural refill in deeply carved troughs so player can watch depressions stay then recover
      if (next < this.baseHeights[i]) {
        next += Math.min(this.baseHeights[i] - next, dt * 0.24);
      }
      this.temp[i] = Math.max(1.6, Math.min(this.maxHeight * 1.18, next));
    }

    if (Math.abs(wind) > 16) {
      const driftAmt = Math.min(0.06, Math.abs(wind) * dt * 0.0014);
      const dir = wind > 0 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const dst = i + dir;
        if (dst >= 0 && dst < n && this.temp[i] > this.minBaseHeight * 0.72) {
          const transfer = this.temp[i] * driftAmt;
          this.temp[i] -= transfer;
          this.temp[dst] = Math.min(this.maxHeight * 1.1, this.temp[dst] + transfer);
        }
      }
    }

    this.heights.set(this.temp);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const n = this.segments;
    if (n < 2) return;
    const stepX = this.width / (n - 1);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    let prevX = 0;
    let prevY = this.height - this.heights[0];
    ctx.lineTo(prevX, prevY);
    for (let i = 1; i < n; i++) {
      const x = i * stepX;
      const y = this.height - this.heights[i];
      ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
      prevX = x;
      prevY = y;
    }
    ctx.lineTo(this.width, prevY);
    ctx.lineTo(this.width, this.height);
    ctx.closePath();

    // Matte organic winter snow gradient matching alpine dusk atmosphere
    const grad = ctx.createLinearGradient(0, this.height - this.maxHeight, 0, this.height);
    grad.addColorStop(0, 'rgba(232, 238, 244, 0.92)');
    grad.addColorStop(0.28, 'rgba(196, 208, 222, 0.9)');
    grad.addColorStop(0.75, 'rgba(104, 126, 152, 0.88)');
    grad.addColorStop(1, 'rgba(34, 48, 70, 0.92)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Subtle organic tactile snow grain (inspired by Claude reference snow surface)
    const pat = this.ensureGrain(ctx);
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fill();
    }

    // Soft cool-to-warm moonlit rim highlight along the drift crest
    ctx.beginPath();
    prevX = 0;
    prevY = this.height - this.heights[0];
    ctx.moveTo(prevX, prevY);
    for (let i = 1; i < n; i++) {
      const x = i * stepX;
      const y = this.height - this.heights[i];
      ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
      prevX = x;
      prevY = y;
    }
    ctx.lineTo(this.width, prevY);
    const rimGrad = ctx.createLinearGradient(0, 0, this.width, 0);
    rimGrad.addColorStop(0, 'rgba(220, 232, 244, 0.5)');
    rimGrad.addColorStop(0.72, 'rgba(244, 247, 250, 0.88)');
    rimGrad.addColorStop(0.86, 'rgba(232, 211, 170, 0.62)');
    rimGrad.addColorStop(1, 'rgba(220, 232, 244, 0.45)');
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }
}
