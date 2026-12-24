export interface SnowflakeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseSpeed: number;
  size: number;
  opacity: number;
  rotation: number;
  spin: number;
  layer: 0 | 1 | 2; // 0: bg, 1: mid, 2: fg
  kind: 0 | 1 | 2; // 0: tiny (60%), 1: medium (30%), 2: detailed crystal (10%)
  swayPhase: number;
  swayFreq: number;
  swayAmp: number;
  attractFactor: number;
  spriteIdx: number;
}

export interface SnowVortex {
  x: number;
  y: number;
  strength: number;
  direction: 1 | -1; // 1 CW, -1 CCW
  radius: number;
}

export interface SnowControllerHandle {
  emitRimBurst: (centerX: number, centerY: number, radius: number) => void;
  emitGoldenBurst: (centerX: number, centerY: number) => void;
  emitSwirlTransition: () => void;
}
