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
  layer: 0 | 1 | 2 | 3; // 0: distant tiny, 1: mid small, 2: near medium, 3: foreground soft-focus
  kind: 0 | 1 | 2 | 3; // 0: tiny (65%), 1: medium (25%), 2: detailed crystal (8%), 3: foreground soft flake (2%)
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
  emitGoldenSnowShift: (durationMs?: number) => void;
  emitStarTrail: (fromX: number, fromY: number, toX: number, toY: number, isRoyal?: boolean) => void;
  emitSwirlTransition: () => void;
  emitWakeImpulse: (x: number, y: number) => void;
}
