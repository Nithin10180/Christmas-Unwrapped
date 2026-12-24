/**
 * Refined height-map snow accumulation engine blending seamlessly with the
 * dusk-lit photorealistic alpine night foreground.
 */

export class SnowHeightMap {
  private heights: Float32Array;
  private temp: Float32Array;
  private baseHeights: Float32Array;
  private width = 1280;
  private height = 720;
  private segments = 120;
  private maxHeight = 46;
  private minBaseHeight = 8;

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
    const newMax = Math.max(24, Math.min(48, newHeight * 0.062));
    const newBaseMin = Math.max(7, Math.min(12, newHeight * 0.015));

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
      const ridgeA = Math.sin(t * Math.PI * 2.0 + 0.45) * 4.5;
      const ridgeB = Math.sin(t * Math.PI * 4.8 - 1.1) * 1.9;
      const edgeLift = Math.pow(Math.abs(t - 0.5) * 2, 2.3) * 11;
      this.baseHeights[i] = Math.min(
        this.maxHeight * 0.72,
        Math.max(this.minBaseHeight, this.minBaseHeight + 5.5 + ridgeA + ridgeB + edgeLift)
      );

      if (initial || prevSegments === 0) {
        this.heights[i] = this.baseHeights[i];
      } else {
        const srcIdx = Math.min(prevSegments - 1, Math.round(t * (prevSegments - 1)));
        const preserved = prevHeights[srcIdx] || this.baseHeights[i];
        this.heights[i] = Math.max(2.5, Math.min(this.maxHeight, preserved));
      }
    }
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
      const take = Math.min(this.heights[idx] - 2, Math.max(0, falloff * 1.35 * strength));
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

  scoop(x: number, amount: number): number {
    const center = this.xToIndex(x);
    let scooped = 0;
    for (let d = -3; d <= 3; d++) {
      const idx = center + d;
      if (idx < 0 || idx >= this.segments) continue;
      const avail = Math.max(0, this.heights[idx] - 2.5);
      const take = Math.min(avail, amount * Math.exp(-(d * d) / 4.2));
      this.heights[idx] -= take;
      scooped += take;
    }
    return scooped;
  }

  step(dt: number, wind: number): void {
    const n = this.segments;
    const smoothRate = Math.min(0.28, dt * 1.6);
    for (let i = 0; i < n; i++) {
      const h = this.heights[i];
      const left = this.heights[Math.max(0, i - 1)];
      const right = this.heights[Math.min(n - 1, i + 1)];
      const avg = (left + h + right) / 3;
      let next = h + (avg - h) * smoothRate;
      if (next < this.baseHeights[i]) {
        next += Math.min(this.baseHeights[i] - next, dt * 0.35);
      }
      this.temp[i] = Math.max(2, Math.min(this.maxHeight, next));
    }

    if (Math.abs(wind) > 15) {
      const driftAmt = Math.min(0.075, Math.abs(wind) * dt * 0.0016);
      const dir = wind > 0 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const dst = i + dir;
        if (dst >= 0 && dst < n && this.temp[i] > this.minBaseHeight * 0.7) {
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

    ctx.save();
    // Subtle deep-winter nocturnal snowdrift matched to the alpine photograph lighting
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

    const grad = ctx.createLinearGradient(0, this.height - this.maxHeight, 0, this.height);
    grad.addColorStop(0, 'rgba(186, 206, 226, 0.58)');
    grad.addColorStop(0.35, 'rgba(104, 132, 164, 0.62)');
    grad.addColorStop(0.78, 'rgba(34, 54, 82, 0.76)');
    grad.addColorStop(1, 'rgba(10, 20, 36, 0.88)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Whisper-soft moonlit rim highlight along the drift crest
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
    rimGrad.addColorStop(0, 'rgba(185, 208, 232, 0.25)');
    rimGrad.addColorStop(0.68, 'rgba(220, 232, 245, 0.58)');
    rimGrad.addColorStop(0.84, 'rgba(232, 211, 170, 0.52)');
    rimGrad.addColorStop(1, 'rgba(185, 208, 232, 0.22)');
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 1.25;
    ctx.stroke();
    ctx.restore();
  }
}
