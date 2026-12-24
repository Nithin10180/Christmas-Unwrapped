/**
 * Height-map snow accumulation engine for realistic bottom snowbanks.
 * Supports falling deposits, angle-of-repose smoothing, wind redistribution,
 * sideways swiping, scooping snowballs, gradual natural refill, and safe max height.
 */

export class SnowHeightMap {
  private heights: Float32Array;
  private temp: Float32Array;
  private baseHeights: Float32Array;
  private width = 1280;
  private height = 720;
  private segments = 120;
  private maxHeight = 58;
  private minBaseHeight = 14;

  constructor(width: number, height: number) {
    this.heights = new Float32Array(120);
    this.temp = new Float32Array(120);
    this.baseHeights = new Float32Array(120);
    this.resize(width, height, true);
  }

  resize(width: number, height: number, initial = false): void {
    const newWidth = Math.max(240, width);
    const newHeight = Math.max(320, height);
    const newSegments = Math.max(64, Math.min(180, Math.round(newWidth / 9)));
    const newMax = Math.max(32, Math.min(62, newHeight * 0.085));
    const newBaseMin = Math.max(11, Math.min(20, newHeight * 0.025));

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

    // Build graceful rolling natural baseline snowbank profile
    for (let i = 0; i < newSegments; i++) {
      const t = i / (newSegments - 1);
      const ridgeA = Math.sin(t * Math.PI * 2.15 + 0.35) * 6.5;
      const ridgeB = Math.sin(t * Math.PI * 5.2 - 0.8) * 2.8;
      const edgeLift = Math.pow(Math.abs(t - 0.5) * 2, 2.2) * 14;
      this.baseHeights[i] = Math.min(
        this.maxHeight * 0.76,
        Math.max(this.minBaseHeight, this.minBaseHeight + 9 + ridgeA + ridgeB + edgeLift)
      );

      if (initial || prevSegments === 0) {
        this.heights[i] = this.baseHeights[i];
      } else {
        const srcIdx = Math.min(prevSegments - 1, Math.round(t * (prevSegments - 1)));
        const preserved = prevHeights[srcIdx] || this.baseHeights[i];
        this.heights[i] = Math.max(4, Math.min(this.maxHeight, preserved));
      }
    }
  }

  getHeightAtX(x: number): number {
    const idx = this.xToIndex(x);
    return this.heights[idx];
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

  private xToIndex(x: number): number {
    const t = Math.max(0, Math.min(1, x / this.width));
    return Math.round(t * (this.segments - 1));
  }

  deposit(x: number, amount: number, spread = 2): void {
    const center = this.xToIndex(x);
    for (let d = -spread; d <= spread; d++) {
      const idx = center + d;
      if (idx < 0 || idx >= this.segments) continue;
      const weight = Math.exp(-(d * d) / (spread * 0.95 + 0.5));
      this.heights[idx] = Math.min(this.maxHeight, this.heights[idx] + amount * weight);
    }
  }

  /** Push snow sideways when user swipes along the lower snowbank */
  swipeSnow(x: number, dx: number, strength = 1): void {
    if (Math.abs(dx) < 0.8) return;
    const center = this.xToIndex(x);
    const dir = dx > 0 ? 1 : -1;
    const radius = 5;
    let moved = 0;

    for (let d = -radius; d <= radius; d++) {
      const idx = center + d;
      if (idx < 0 || idx >= this.segments) continue;
      const falloff = 1 - Math.abs(d) / (radius + 1);
      const take = Math.min(this.heights[idx] - 3, Math.max(0, falloff * 1.45 * strength));
      if (take > 0) {
        this.heights[idx] -= take;
        moved += take;
      }
    }

    if (moved > 0) {
      const moundCenter = Math.max(0, Math.min(this.segments - 1, center + dir * 7));
      for (let d = -4; d <= 4; d++) {
        const idx = moundCenter + d;
        if (idx < 0 || idx >= this.segments) continue;
        const w = Math.exp(-(d * d) / 6.5) * 0.34;
        this.heights[idx] = Math.min(this.maxHeight, this.heights[idx] + moved * w);
      }
    }
  }

  /** Scoop snow while forming a snowball near the ground */
  scoop(x: number, amount: number): number {
    const center = this.xToIndex(x);
    let scooped = 0;
    for (let d = -3; d <= 3; d++) {
      const idx = center + d;
      if (idx < 0 || idx >= this.segments) continue;
      const avail = Math.max(0, this.heights[idx] - 3.5);
      const take = Math.min(avail, amount * Math.exp(-(d * d) / 4.2));
      this.heights[idx] -= take;
      scooped += take;
    }
    return scooped;
  }

  step(dt: number, wind: number): void {
    const n = this.segments;
    // Diffusion / angle-of-repose relaxation creates smooth natural snow curves
    const smoothRate = Math.min(0.28, dt * 1.6);
    for (let i = 0; i < n; i++) {
      const h = this.heights[i];
      const left = this.heights[Math.max(0, i - 1)];
      const right = this.heights[Math.min(n - 1, i + 1)];
      const avg = (left + h + right) / 3;
      let next = h + (avg - h) * smoothRate;

      // Very gentle refill toward baseline in cleared pockets so snow stays lush
      if (next < this.baseHeights[i]) {
        next += Math.min(this.baseHeights[i] - next, dt * 0.38);
      }
      this.temp[i] = Math.max(2.5, Math.min(this.maxHeight, next));
    }

    // Wind redistribution when gusting
    if (Math.abs(wind) > 16) {
      const driftAmt = Math.min(0.08, Math.abs(wind) * dt * 0.0018);
      const dir = wind > 0 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const dst = i + dir;
        if (dst >= 0 && dst < n && this.temp[i] > this.minBaseHeight * 0.65) {
          const transfer = this.temp[i] * driftAmt;
          this.temp[i] -= transfer;
          this.temp[dst] = Math.min(this.maxHeight, this.temp[dst] + transfer);
        }
      }
    }

    this.heights.set(this.temp);
  }

  render(ctx: CanvasRenderingContext2D): void {
    const n = this.segments;
    if (n < 2) return;
    const stepX = this.width / (n - 1);

    // 1) Distant secondary soft blue-white drift ridge for atmospheric depth
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    for (let i = 0; i < n; i++) {
      const x = i * stepX;
      const y = this.height - (this.heights[i] * 0.72 + Math.sin(i * 0.17 + 1.2) * 5 + 8);
      if (i === 0) {
        ctx.lineTo(x, y);
      } else {
        const prevX = (i - 1) * stepX;
        const midX = (prevX + x) * 0.5;
        const prevY = this.height - (this.heights[i - 1] * 0.72 + Math.sin((i - 1) * 0.17 + 1.2) * 5 + 8);
        ctx.quadraticCurveTo(prevX, prevY, midX, (prevY + y) * 0.5);
      }
    }
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    const backGrad = ctx.createLinearGradient(0, this.height - this.maxHeight - 16, 0, this.height);
    backGrad.addColorStop(0, 'rgba(186, 220, 246, 0.56)');
    backGrad.addColorStop(0.55, 'rgba(143, 184, 218, 0.45)');
    backGrad.addColorStop(1, 'rgba(84, 124, 166, 0.35)');
    ctx.fillStyle = backGrad;
    ctx.fill();

    // 2) Main foreground interactive accumulated snowbank
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    let prevX = 0;
    let prevY = this.height - this.heights[0];
    ctx.lineTo(prevX, prevY);
    for (let i = 1; i < n; i++) {
      const x = i * stepX;
      const y = this.height - this.heights[i];
      const midX = (prevX + x) * 0.5;
      const midY = (prevY + y) * 0.5;
      ctx.quadraticCurveTo(prevX, prevY, midX, midY);
      prevX = x;
      prevY = y;
    }
    ctx.lineTo(this.width, prevY);
    ctx.lineTo(this.width, this.height);
    ctx.closePath();

    const mainGrad = ctx.createLinearGradient(0, this.height - this.maxHeight, 0, this.height);
    mainGrad.addColorStop(0, 'rgba(248, 252, 255, 0.96)');
    mainGrad.addColorStop(0.32, 'rgba(224, 240, 253, 0.95)');
    mainGrad.addColorStop(0.75, 'rgba(176, 209, 236, 0.94)');
    mainGrad.addColorStop(1, 'rgba(130, 168, 205, 0.96)');
    ctx.fillStyle = mainGrad;
    ctx.fill();

    // 3) Crisp moonlit crest highlight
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
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }
}
