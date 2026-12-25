/**
 * Generates THE GOLDEN CHRISTMAS TICKET high-resolution PNG (1400×720) for Gift No. 10.
 * Purely decorative virtual keepsake — no monetary or redeemable claim. Zero PII in filename.
 */
export async function generateGoldenTicketPng(input: {
  recipientName: string;
  senderName: string;
}): Promise<Blob> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // fallback fonts
    }
  }

  const width = 1400;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Deep midnight luxury backdrop
  ctx.fillStyle = '#050A12';
  ctx.fillRect(0, 0, width, height);

  // Subtle ambient gold halo
  const halo = ctx.createRadialGradient(width / 2, height / 2, 120, width / 2, height / 2, 760);
  halo.addColorStop(0, 'rgba(232, 198, 122, 0.22)');
  halo.addColorStop(1, 'rgba(5, 10, 18, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, width, height);

  // Ticket silhouette with semicircular side notches
  const tx = 70;
  const ty = 80;
  const tw = width - 140;
  const th = height - 160;
  const notchR = 38;
  const cornerR = 26;

  const traceTicket = () => {
    ctx.beginPath();
    ctx.moveTo(tx + cornerR, ty);
    ctx.lineTo(tx + tw - cornerR, ty);
    ctx.quadraticCurveTo(tx + tw, ty, tx + tw, ty + cornerR);
    ctx.lineTo(tx + tw, ty + th / 2 - notchR);
    ctx.arc(tx + tw, ty + th / 2, notchR, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(tx + tw, ty + th - cornerR);
    ctx.quadraticCurveTo(tx + tw, ty + th, tx + tw - cornerR, ty + th);
    ctx.lineTo(tx + cornerR, ty + th);
    ctx.quadraticCurveTo(tx, ty + th, tx, ty + th - cornerR);
    ctx.lineTo(tx, ty + th / 2 + notchR);
    ctx.arc(tx, ty + th / 2, notchR, Math.PI / 2, -Math.PI / 2, true);
    ctx.lineTo(tx, ty + cornerR);
    ctx.quadraticCurveTo(tx, ty, tx + cornerR, ty);
    ctx.closePath();
  };

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetY = 18;
  traceTicket();
  const foil = ctx.createLinearGradient(tx, ty, tx + tw, ty + th);
  foil.addColorStop(0, '#F6E3B0');
  foil.addColorStop(0.28, '#DCBA71');
  foil.addColorStop(0.52, '#FAF0CE');
  foil.addColorStop(0.76, '#C89844');
  foil.addColorStop(1, '#9A6E26');
  ctx.fillStyle = foil;
  ctx.fill();
  ctx.restore();

  // Inner embossed dark mahogany hairline frame
  ctx.save();
  traceTicket();
  ctx.strokeStyle = 'rgba(255, 248, 224, 0.9)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(tx + 34, ty + 30, tw - 68, th - 60, 18);
  ctx.strokeStyle = 'rgba(74, 24, 34, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(tx + 44, ty + 40, tw - 88, th - 80, 14);
  ctx.strokeStyle = 'rgba(255, 248, 222, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([8, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Perforation stubs
  ctx.save();
  ctx.strokeStyle = 'rgba(74, 24, 34, 0.28)';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 8]);
  [tx + 170, tx + tw - 170].forEach((lx) => {
    ctx.beginPath();
    ctx.moveTo(lx, ty + 54);
    ctx.lineTo(lx, ty + th - 54);
    ctx.stroke();
  });
  ctx.setLineDash([]);
  ctx.restore();

  // Compass stars on left/right stubs
  const drawStar = (cx: number, cy: number, outer: number, inner: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#591522';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI / 4) * i - Math.PI / 2;
      const r = i % 2 === 0 ? outer : inner;
      if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawStar(tx + 108, ty + th / 2, 34, 10);
  drawStar(tx + tw - 108, ty + th / 2, 34, 10);

  // Ticket copy
  ctx.textAlign = 'center';
  ctx.fillStyle = '#591522';
  ctx.font = '700 20px "Manrope", system-ui, sans-serif';
  ctx.fillText('GIFT NO. 10  ·  EXCLUSIVE KEEPSAKE', width / 2, ty + 98);

  ctx.fillStyle = '#2B1612';
  ctx.font = '600 46px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('THE GOLDEN CHRISTMAS TICKET', width / 2, ty + 158);

  ctx.fillStyle = 'rgba(74, 24, 34, 0.72)';
  ctx.font = 'italic 24px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Presented to:', width / 2, ty + 218);

  ctx.fillStyle = '#591522';
  ctx.font = '400 76px "Alex Brush", Georgia, serif';
  ctx.fillText(input.recipientName.trim() || 'Friend', width / 2, ty + 296);

  ctx.fillStyle = '#331D15';
  ctx.font = 'italic 26px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(
    'For a year filled with happiness,',
    width / 2,
    ty + 360
  );
  ctx.fillText(
    'unexpected opportunities and beautiful memories.',
    width / 2,
    ty + 394
  );

  ctx.fillStyle = '#591522';
  ctx.font = '700 22px "Manrope", system-ui, sans-serif';
  ctx.fillText('CHRISTMAS 2026', width / 2, ty + 452);

  ctx.fillStyle = '#3B2314';
  ctx.font = 'italic 24px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('With love,', width / 2, ty + 492);
  ctx.fillStyle = '#591522';
  ctx.font = '400 42px "Alex Brush", Georgia, serif';
  ctx.fillText(input.senderName.trim() || 'Nithin', width / 2, ty + 532);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Ticket PNG export failed'))),
      'image/png'
    );
  });
}
