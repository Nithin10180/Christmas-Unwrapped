import { useEffect, useRef, useState } from 'react';
import { prefersReducedMotion } from '../../utils/device';

interface GiftVisualProps {
  recipientName: string;
  senderName: string;
  replayNonce: number;
}

interface GlobeFlake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

export function SnowGlobe({ recipientName, replayNonce }: GiftVisualProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const shakeRef = useRef(1.0);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);
  const [shakenCount, setShakenCount] = useState(0);

  const triggerShake = (power = 1.6) => {
    shakeRef.current = Math.min(2.6, Math.max(shakeRef.current, power));
    setShakenCount((c) => c + 1);
  };

  useEffect(() => {
    shakeRef.current = 1.7;
  }, [replayNonce]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 240;
    canvas.width = size;
    canvas.height = size;
    const cx = size / 2;
    const cy = size / 2;
    const radius = 92;

    const flakes: GlobeFlake[] = Array.from({ length: 54 }, () => ({
      x: cx + (Math.random() - 0.5) * radius * 1.5,
      y: cy - Math.random() * radius * 0.7,
      vx: (Math.random() - 0.5) * 18,
      vy: 14 + Math.random() * 24,
      r: 0.9 + Math.random() * 1.8,
    }));

    let raf = 0;
    let last = performance.now();
    const render = (ts: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.min(0.05, Math.max(0.008, (ts - last) / 1000));
      last = ts;

      ctx.clearRect(0, 0, size, size);

      // Clip inside crystal glass dome
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip();

      // Winter sky inside globe
      const sky = ctx.createLinearGradient(0, cy - radius, 0, cy + radius);
      sky.addColorStop(0, '#071426');
      sky.addColorStop(0.58, '#162C4A');
      sky.addColorStop(1, '#243F63');
      ctx.fillStyle = sky;
      ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

      // Distant snowy mountain peak
      ctx.fillStyle = '#334C6B';
      ctx.beginPath();
      ctx.moveTo(cx - 88, cy + 56);
      ctx.lineTo(cx - 24, cy - 26);
      ctx.lineTo(cx + 32, cy + 56);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#D7E3F0';
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy - 26);
      ctx.lineTo(cx - 38, cy - 5);
      ctx.lineTo(cx - 10, cy - 3);
      ctx.closePath();
      ctx.fill();

      // Tiny snowy ground
      ctx.fillStyle = '#E8F0F8';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 72, 98, 42, 0, 0, Math.PI * 2);
      ctx.fill();

      // Miniature pine trees
      [cx - 48, cx - 34, cx + 44].forEach((tx, idx) => {
        const ty = cy + (idx === 1 ? 30 : 38);
        ctx.fillStyle = '#12372A';
        ctx.beginPath();
        ctx.moveTo(tx, ty - 34);
        ctx.lineTo(tx - 14, ty);
        ctx.lineTo(tx + 14, ty);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#EEF4FA';
        ctx.beginPath();
        ctx.moveTo(tx, ty - 34);
        ctx.lineTo(tx - 6, ty - 18);
        ctx.lineTo(tx + 6, ty - 18);
        ctx.closePath();
        ctx.fill();
      });

      // Miniature cozy cottage with warm glowing windows
      ctx.fillStyle = '#4E3122';
      ctx.fillRect(cx - 16, cy + 16, 40, 26);
      ctx.fillStyle = '#F2ECE2';
      ctx.beginPath();
      ctx.moveTo(cx - 22, cy + 17);
      ctx.lineTo(cx + 4, cy - 4);
      ctx.lineTo(cx + 30, cy + 17);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#F4CE7C';
      ctx.fillRect(cx - 9, cy + 25, 9, 9);
      ctx.fillRect(cx + 8, cy + 25, 9, 9);

      // Interactive swirling snow inside dome
      const stir = prefersReducedMotion() ? 0 : shakeRef.current;
      shakeRef.current = Math.max(0, shakeRef.current - dt * 0.45);
      for (const f of flakes) {
        if (stir > 0.05) {
          f.vx += (Math.random() - 0.5) * 95 * stir * dt;
          f.vy -= (18 + Math.random() * 55) * stir * dt;
        } else {
          f.vy = Math.min(34, f.vy + 18 * dt);
          f.vx *= Math.pow(0.55, dt);
        }
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        if (f.y > cy + 48) {
          if (stir > 0.15) {
            f.y = cy - 40 - Math.random() * 35;
            f.x = cx + (Math.random() - 0.5) * 140;
          } else {
            f.y = cy + 48;
            f.vy = 0;
          }
        }
        const dx = f.x - cx;
        const dy = f.y - cy;
        if (dx * dx + dy * dy > (radius - 6) * (radius - 6)) {
          f.vx *= -0.7;
          f.vy *= 0.8;
          f.x = cx + dx * 0.9;
        }
        ctx.fillStyle = 'rgba(245, 249, 255, 0.88)';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Crystal glass rim & specular highlight arc
      ctx.strokeStyle = 'rgba(220, 236, 255, 0.48)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, radius - 12, Math.PI * 1.12, Math.PI * 1.44);
      ctx.stroke();
    };
    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  const safeEngraving = (recipientName.trim() || 'Friend').slice(0, 20);

  return (
    <div className="flex flex-col items-center">
      <div
        className="relative flex flex-col items-center select-none touch-none cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          draggingRef.current = true;
          lastXRef.current = e.clientX;
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          if (Math.abs(e.clientX - lastXRef.current) > 10) {
            triggerShake(1.8);
            lastXRef.current = e.clientX;
          }
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onClick={() => triggerShake(1.75)}
      >
        <canvas ref={canvasRef} className="h-[212px] w-[212px] drop-shadow-[0_14px_28px_rgba(0,0,0,0.55)] sm:h-[234px] sm:w-[234px]" />

        {/* Polished walnut wooden base + engraved gold nameplate */}
        <div
          className="-mt-6 flex h-[48px] w-[166px] flex-col items-center justify-center rounded-b-[16px] rounded-t-[8px] border border-[#D4AF75]/55 shadow-2xl"
          style={{ background: 'linear-gradient(180deg, #4B2C1D 0%, #24130C 100%)' }}
        >
          <div className="rounded border border-[#D4AF75]/80 bg-gradient-to-r from-[#B89050] via-[#F2DFB4] to-[#AE8646] px-4 py-0.5 shadow-inner">
            <span className="font-display text-[12px] font-semibold italic tracking-wide text-[#24130C]">
              {safeEngraving}
            </span>
          </div>
        </div>
      </div>

      <p className="mt-2 text-[11px] font-light tracking-wide text-[#E8D3AA]/75">
        {shakenCount > 0 ? 'Tap or swipe across the globe to swirl the snow again' : 'Tap or drag across the globe to shake the snow'}
      </p>
    </div>
  );
}
