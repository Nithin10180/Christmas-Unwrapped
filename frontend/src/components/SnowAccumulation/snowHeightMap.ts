/**
 * Phase 4 substantial interactive snow height-map:
 * - Rich visible snowbank (45–80px desktop, 35–65px mobile)
 * - Carved depressions, pushed side mounds, natural angle-of-repose relaxation
 * - Subtle tactile snow grain, cool alpine shadows, warm golden lamp reflection, icy sheen
 * - Slow organic refill so cleared grooves remain visible before recovering
 */

export class SnowHeightMap {
  private heights: Float32Array;
  private temp: Float32Array;
  private baseHeights: Float32Array;
  private width = 1280;
  private height = 720;
  private segments = 160;
  private maxHeight = 80;
  private minBaseHeight = 45;
  private grainPattern: CanvasPattern | null = null;

  constructor(width: number, height: number) {
    this.heights = new Float32Array(160);
    this.temp = new Float32Array(160);
    this.baseHeights = new Float32Array(160);
    this.resize(width, height, true);
  }

  private ensureGrain(ctx: CanvasRenderingContext2D): CanvasPattern | null {
    if (this.grainPattern) return this.grainPattern;
    const tile = document.createElement('canvas');
    tile.width = 96;
    tile.height = 96;
    const t = tile.getContext('2d');
    if (!t) return null;
    for (let i = 0; i < 720; i++) {
      const x = Math.random() * 96;
      const y = Math.random() * 96;
      const r = Math.random();
      if (r < 0.42) {
        t.fillStyle = 'rgba(84,112,144,0.09)';
      } else if (r < 0.88) {
        t.fillStyle = 'rgba(255,255,255,0.13)';
      } else {
        // Rare faint crystalline icy sparkle glint
        t.fillStyle = 'rgba(232,246,255,0.34)';
      }
      t.fillRect(x, y, r > 0.88 ? 2 : 1.5, r > 0.88 ? 2 : 1.5);
    }
    this.grainPattern = ctx.createPattern(tile, 'repeat');
    return this.grainPattern;
  }

  resize(width: number, height: number, initial = false): void {
    const newWidth = Math.max(240, width);
    const newHeight = Math.max(320, height);
    const isMobile = newWidth < 768;
    const newSegments = Math.max(80, Math.min(220, Math.round(newWidth / 7)));
    // Substantial organic snowbank that visibly grows over time without covering controls:
    // Mobile: starts ~36-48px, max ~11-14% screen height
    // Desktop: starts ~48-66px, max ~12-16% screen height
    const newMax = isMobile
      ? Math.max(66, Math.min(112, newHeight * 0.13))
      : Math.max(92, Math.min(130, newHeight * 0.15));
    const newBaseMin = isMobile
      ? Math.max(36, Math.min(48, newHeight * 0.056))
      : Math.max(48, Math.min(62, newHeight * 0.072));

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
      const ridgeA = Math.sin(t * Math.PI * 2.4 + 0.35) * (isMobile ? 6.5 : 8.5);
      const ridgeB = Math.sin(t * Math.PI * 6.2 - 1.1) * 2.8;
      const edgeLift = Math.pow(Math.abs(t - 0.5) * 2, 2.0) * (isMobile ? 10 : 14);
      this.baseHeights[i] = Math.min(
        this.maxHeight * 0.86,
        Math.max(this.minBaseHeight, this.minBaseHeight + 5 + ridgeA + ridgeB + edgeLift)
      );

      if (initial || prevSegments === 0) {
        this.heights[i] = this.baseHeights[i];
      } else {
        const srcIdx = Math.min(prevSegments - 1, Math.round(t * (prevSegments - 1)));
        this.heights[i] = Math.max(6, Math.min(this.maxHeight, prevHeights[srcIdx] || this.baseHeights[i]));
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
      this.heights[idx] = Math.min(this.maxHeight * 1.15, this.heights[idx] + amount * weight);
    }
  }

  /** Carve snow sideways leaving a real groove and pushing displaced snow into side mounds. */
  swipeSnow(x: number, dx: number, strength = 1): number {
    if (Math.abs(dx) < 0.7) return 0;
    const center = this.xToIndex(x);
    const dir = dx > 0 ? 1 : -1;
    const radius = 7;
    let moved = 0;

    for (let d = -radius; d <= radius; d++) {
      const idx = center + d;
      if (idx < 0 || idx >= this.segments) continue;
      const falloff = 1 - Math.abs(d) / (radius + 1);
      const take = Math.min(Math.max(0, this.heights[idx] - 4.5), falloff * 2.1 * strength);
      if (take > 0) {
        this.heights[idx] -= take;
        moved += take;
      }
    }

    if (moved > 0) {
      const moundCenter = Math.max(0, Math.min(this.segments - 1, center + dir * 9));
      for (let d = -6; d <= 6; d++) {
        const idx = moundCenter + d;
        if (idx < 0 || idx >= this.segments) continue;
        const w = Math.exp(-(d * d) / 8.5) * 0.36;
        this.heights[idx] = Math.min(this.maxHeight * 1.15, this.heights[idx] + moved * w);
      }
    }
    return moved;
  }

  /** Scoop real snow leaving a visible depression (used while rolling/growing a snowball). */
  scoop(x: number, amount: number, radius = 5): number {
    const center = this.xToIndex(x);
    let scooped = 0;
    for (let d = -radius; d <= radius; d++) {
      const idx = center + d;
      if (idx < 0 || idx >= this.segments) continue;
      const avail = Math.max(0, this.heights[idx] - 4.0);
      const take = Math.min(avail, amount * Math.exp(-(d * d) / (radius * 1.15 + 1)));
      this.heights[idx] -= take;
      scooped += take;
    }
    return scooped;
  }

  /** Deposit a natural rounded mound when a snowman collapses. */
  depositMound(x: number, mass: number): void {
    const spread = 13;
    const center = this.xToIndex(x);
    for (let d = -spread; d <= spread; d++) {
      const idx = center + d;
      if (idx < 0 || idx >= this.segments) continue;
      const profile = Math.exp(-(d * d) / 34);
      this.heights[idx] = Math.min(this.maxHeight * 1.24, this.heights[idx] + mass * profile);
    }
  }

  step(dt: number, wind: number): void {
    const n = this.segments;
    const smoothRate = Math.min(0.22, dt * 0.95);
    for (let i = 0; i < n; i++) {
      const h = this.heights[i];
      const left = this.heights[Math.max(0, i - 1)];
      const right = this.heights[Math.min(n - 1, i + 1)];
      const avg = (left + h + right) * (1 / 3);
      let next = h + (avg - h) * smoothRate;

      // Gentle organic snow refill + slow steady natural accumulation while open
      if (next < this.baseHeights[i]) {
        next += Math.min(this.baseHeights[i] - next, dt * 0.55);
      } else if (next < this.maxHeight * 0.72) {
        next += dt * 0.065;
      }
      this.temp[i] = Math.max(3.5, Math.min(this.maxHeight * 1.15, next));
    }

    if (Math.abs(wind) > 15) {
      const driftAmt = Math.min(0.055, Math.abs(wind) * dt * 0.0012);
      const dir = wind > 0 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const dst = i + dir;
        if (dst >= 0 && dst < n && this.temp[i] > this.minBaseHeight * 0.65) {
          const transfer = this.temp[i] * driftAmt;
          this.temp[i] -= transfer;
          this.temp[dst] = Math.min(this.maxHeight * 1.18, this.temp[dst] + transfer);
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
    // Subtle dark atmospheric drop shadow behind the crest for crisp foreground separation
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

    // Rich deep-winter alpine snowbank gradient (bright moonlit top -> slate blue shadow base)
    const grad = ctx.createLinearGradient(0, this.height - this.maxHeight, 0, this.height);
    grad.addColorStop(0, 'rgba(238, 243, 249, 0.96)');
    grad.addColorStop(0.24, 'rgba(202, 215, 230, 0.94)');
    grad.addColorStop(0.68, 'rgba(116, 138, 166, 0.92)');
    grad.addColorStop(1, 'rgba(32, 48, 72, 0.96)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Warm golden ambient light spill from village lamps onto right-side snowbank
    const warmSpill = ctx.createRadialGradient(
      this.width * 0.78,
      this.height - this.minBaseHeight * 0.8,
      10,
      this.width * 0.78,
      this.height - this.minBaseHeight * 0.8,
      Math.min(340, this.width * 0.34)
    );
    warmSpill.addColorStop(0, 'rgba(236, 200, 128, 0.22)');
    warmSpill.addColorStop(1, 'rgba(236, 200, 128, 0)');
    ctx.fillStyle = warmSpill;
    ctx.fill();

    // Subtle organic grain & icy sparkles
    const pat = this.ensureGrain(ctx);
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fill();
    }

    // Back-layer gentle secondary crest highlight for plush depth
    ctx.beginPath();
    prevX = 0;
    prevY = this.height - this.heights[0] + 6;
    ctx.moveTo(prevX, prevY);
    for (let i = 1; i < n; i++) {
      const x = i * stepX;
      const y = this.height - this.heights[i] + 6 + Math.sin(i * 0.25) * 1.4;
      ctx.quadraticCurveTo(prevX, prevY, (prevX + x) * 0.5, (prevY + y) * 0.5);
      prevX = x;
      prevY = y;
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Primary crisp cool-to-warm moonlit crest line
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
    rimGrad.addColorStop(0, 'rgba(220, 234, 248, 0.58)');
    rimGrad.addColorStop(0.62, 'rgba(248, 251, 255, 0.94)');
    rimGrad.addColorStop(0.84, 'rgba(238, 214, 168, 0.72)');
    rimGrad.addColorStop(1, 'rgba(220, 234, 248, 0.52)');
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.restore();
  }
}
