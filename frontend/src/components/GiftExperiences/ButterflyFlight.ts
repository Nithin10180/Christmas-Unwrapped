/**
 * Full-viewport curved trajectory generator for large articulated butterflies.
 * Every butterfly originates physically at the opened envelope mouth (originX, originY),
 * sweeps broadly across the entire browser display (close hero pass, left/right arcs,
 * intersecting curves), then rises and exits COMPLETELY BEYOND the top edge of the
 * viewport (y < -220) — never fading out prematurely in the middle of the screen!
 */

export interface ButterflySpec {
  id: number;
  widthPx: number;
  tier: 'hero' | 'medium' | 'background';
  startDelay: number;
  duration: number;
  flapSpeed: number;
  flapPhase: number;
  /** Control points in CSS viewport px: [start, cp1, cp2, cp3, exitBeyondTop] */
  pts: Array<{ x: number; y: number; scale: number; zRot: number }>;
  isHeroPass?: boolean;
  leavesTrail?: boolean;
}

function cubicBezier(
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  t: number
): number {
  const mt = 1 - t;
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3;
}

export function sampleButterflyPath(
  pts: ButterflySpec['pts'],
  u: number
): { x: number; y: number; scale: number; bankDeg: number; headingDeg: number } {
  const clamped = Math.max(0, Math.min(1, u));
  // Piecewise smooth evaluation across 2 segments:
  // Segment 1 (0..0.62): emergence -> sweeping viewport arc
  // Segment 2 (0.62..1): sweeping return -> rising completely off top edge!
  const split = 0.62;
  let x: number;
  let y: number;
  let xNext: number;
  let yNext: number;
  let scale: number;
  const eps = 0.015;

  if (clamped <= split) {
    const t = clamped / split;
    const t2 = Math.min(1, t + eps);
    x = cubicBezier(pts[0].x, pts[1].x, pts[2].x, pts[2].x * 0.5 + pts[3].x * 0.5, t);
    y = cubicBezier(pts[0].y, pts[1].y, pts[2].y, pts[2].y * 0.5 + pts[3].y * 0.5, t);
    xNext = cubicBezier(pts[0].x, pts[1].x, pts[2].x, pts[2].x * 0.5 + pts[3].x * 0.5, t2);
    yNext = cubicBezier(pts[0].y, pts[1].y, pts[2].y, pts[2].y * 0.5 + pts[3].y * 0.5, t2);
    scale = pts[0].scale + (pts[2].scale - pts[0].scale) * Math.sin(t * Math.PI * 0.5);
  } else {
    const t = (clamped - split) / (1 - split);
    const t2 = Math.min(1, t + eps);
    const midX = pts[2].x * 0.5 + pts[3].x * 0.5;
    const midY = pts[2].y * 0.5 + pts[3].y * 0.5;
    x = cubicBezier(midX, pts[3].x, pts[3].x * 0.4 + pts[4].x * 0.6, pts[4].x, t);
    y = cubicBezier(midY, pts[3].y, pts[3].y * 0.4 + pts[4].y * 0.6, pts[4].y, t);
    xNext = cubicBezier(midX, pts[3].x, pts[3].x * 0.4 + pts[4].x * 0.6, pts[4].x, t2);
    yNext = cubicBezier(midY, pts[3].y, pts[3].y * 0.4 + pts[4].y * 0.6, pts[4].y, t2);
    scale = pts[2].scale + (pts[4].scale - pts[2].scale) * t;
  }

  const dx = xNext - x;
  const dy = yNext - y;
  const headingDeg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  const bankDeg = Math.max(-34, Math.min(34, dx * 0.65));

  return { x, y, scale, bankDeg, headingDeg };
}

export function generateButterflyFleet(opts: {
  originX: number;
  originY: number;
  vw: number;
  vh: number;
  isRoyalGold: boolean;
}): ButterflySpec[] {
  const { originX, originY, vw, vh, isRoyalGold } = opts;
  const isMobile = vw < 768;

  // Target counts per Phase 4 Section 33:
  // Normal: Desktop 8–12 (10), Mobile 5–8 (7)
  // Royal Gold Gift 10: Desktop 16–22 (18), Mobile 9–13 (11)
  const count = isRoyalGold ? (isMobile ? 11 : 18) : isMobile ? 7 : 10;

  const specs: ButterflySpec[] = [];
  for (let i = 0; i < count; i++) {
    const frac = i / Math.max(1, count - 1);
    const tier: ButterflySpec['tier'] =
      i === 0 || i === 1 || (isRoyalGold && i === 4)
        ? 'hero'
        : i % 3 === 0
          ? 'background'
          : 'medium';

    // Exact Phase 4 large realistic butterfly sizes!
    let widthPx: number;
    if (isMobile) {
      widthPx =
        tier === 'hero'
          ? 84 + Math.random() * 34 // 84–118px mobile hero
          : tier === 'medium'
            ? 50 + Math.random() * 26 // 50–76px mobile medium
            : 28 + Math.random() * 17; // 28–45px mobile background
    } else {
      widthPx =
        tier === 'hero'
          ? 122 + Math.random() * 58 // 122–180px desktop hero!
          : tier === 'medium'
            ? 74 + Math.random() * 36 // 74–110px desktop medium!
            : 38 + Math.random() * 27; // 38–65px desktop background!
    }

    // One dramatic hero close-pass butterfly zooms extra close briefly
    const isHeroPass = i === 1;
    const goLeftFirst = i % 2 === 0;
    const spreadX = isMobile ? vw * 0.44 : vw * 0.46;

    const cp1X = originX + (goLeftFirst ? -1 : 1) * (0.28 + (i % 4) * 0.2) * spreadX;
    const cp1Y = originY - vh * (0.14 + (i % 3) * 0.11);

    const sweepX = isHeroPass
      ? vw * 0.52
      : goLeftFirst
        ? Math.max(vw * 0.08, vw * (0.12 + frac * 0.28))
        : Math.min(vw * 0.92, vw * (0.62 + frac * 0.28));
    const sweepY = isHeroPass ? vh * 0.42 : vh * (0.22 + (i % 5) * 0.1);

    const crossX = goLeftFirst ? vw * (0.64 + (i % 3) * 0.12) : vw * (0.14 + (i % 3) * 0.12);
    const crossY = vh * (0.08 + (i % 4) * 0.09);

    const exitX = vw * (0.1 + frac * 0.8 + (Math.random() - 0.5) * 0.16);
    // Exit COMPLETELY beyond the top edge!
    const exitY = -widthPx - 90 - Math.random() * 60;

    specs.push({
      id: i,
      widthPx,
      tier,
      startDelay: i === 0 ? 0.02 : 0.12 + i * (isRoyalGold ? 0.1 : 0.15) + Math.random() * 0.08,
      duration: 4.5 + (tier === 'hero' ? 1.1 : tier === 'medium' ? 0.65 : 0.25) + Math.random() * 0.45,
      flapSpeed: 6.4 + Math.random() * 2.6,
      flapPhase: Math.random() * Math.PI * 2,
      isHeroPass,
      leavesTrail: i === count - 1 || isHeroPass,
      pts: [
        { x: originX + (Math.random() - 0.5) * 28, y: originY, scale: 0.46, zRot: 0 },
        { x: cp1X, y: cp1Y, scale: 0.88, zRot: goLeftFirst ? -14 : 14 },
        { x: sweepX, y: sweepY, scale: isHeroPass ? 1.35 : tier === 'hero' ? 1.12 : 0.96, zRot: 0 },
        { x: crossX, y: crossY, scale: tier === 'hero' ? 1.0 : 0.86, zRot: goLeftFirst ? 12 : -12 },
        { x: exitX, y: exitY, scale: 0.78, zRot: 0 },
      ],
    });
  }
  return specs;
}
