import type { FestivalGreeting } from './festivalDate';

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function loadCakeImage(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = '/assets/illustrations/cake_slice.webp';
  });
}

function drawBotanicalSprig(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scaleX: number,
  rotateRad: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotateRad);
  ctx.scale(scaleX, 1);
  ctx.strokeStyle = 'rgba(18, 55, 42, 0.42)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(42, -16, 98, -8);
  ctx.stroke();

  for (let i = 1; i <= 11; i++) {
    const t = i / 12;
    const bx = t * 92;
    const by = -Math.sin(t * Math.PI) * 10 - t * 6;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - 10, by - 16);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - 8, by + 16);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(212, 175, 117, 0.72)';
  ctx.beginPath();
  ctx.arc(14, -4, 4.5, 0, Math.PI * 2);
  ctx.arc(24, 5, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Generates a high-resolution (1080x1350) luxury editorial Christmas letter PNG
 * sized cleanly for WhatsApp and Instagram sharing, with zero PII in filename.
 */
export async function generateGreetingCardPng(
  greeting: FestivalGreeting,
  giftNumber?: string | null
): Promise<Blob> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback fonts apply
    }
  }
  const cakeImg = await loadCakeImage();

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // 1) Deep midnight editorial backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#050A12');
  bg.addColorStop(0.5, '#0B1628');
  bg.addColorStop(1, '#050A12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, height * 0.48, 80, width / 2, height * 0.48, 680);
  glow.addColorStop(0, 'rgba(212, 175, 117, 0.14)');
  glow.addColorStop(1, 'rgba(5, 10, 18, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // 2) Textured ivory stationery sheet
  const pad = 64;
  const cardX = pad;
  const cardY = 64;
  const cardW = width - pad * 2;
  const cardH = height - 128;

  const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 20;
  roundRect(cardX, cardY, cardW, cardH, 22);
  const paper = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  paper.addColorStop(0, '#F8F3EA');
  paper.addColorStop(0.56, '#F5EFE5');
  paper.addColorStop(1, '#EDE2CF');
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.restore();

  roundRect(cardX, cardY, cardW, cardH, 22);
  ctx.strokeStyle = '#D4AF75';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  roundRect(cardX + 20, cardY + 20, cardW - 40, cardH - 40, 14);
  ctx.strokeStyle = 'rgba(182, 144, 82, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  drawBotanicalSprig(ctx, cardX + 46, cardY + 62, 1, 0.14);
  drawBotanicalSprig(ctx, cardX + cardW - 46, cardY + 62, -1, -0.14);

  // Lucky gift badge
  let y = cardY + 104;
  ctx.textAlign = 'center';
  if (giftNumber) {
    const pillW = 280;
    const pillH = 44;
    roundRect(width / 2 - pillW / 2, y - 30, pillW, pillH, 22);
    ctx.fillStyle = 'rgba(120, 28, 45, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(185, 146, 82, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#781C2D';
    ctx.font = '600 18px "Manrope", system-ui, sans-serif';
    ctx.fillText(`YOUR LUCKY GIFT · NO. ${giftNumber}`, width / 2, y - 2);
    y += 56;
  }

  // Eyebrow & hairline divider
  ctx.fillStyle = '#781C2D';
  ctx.font = '500 18px "Manrope", system-ui, sans-serif';
  ctx.fillText(greeting.eyebrow.toUpperCase(), width / 2, y);

  ctx.strokeStyle = 'rgba(212, 175, 117, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 48, y + 20);
  ctx.lineTo(width / 2 + 48, y + 20);
  ctx.stroke();

  // Headline
  ctx.fillStyle = '#1B2230';
  ctx.font = '500 54px "Cormorant Garamond", Georgia, serif';
  y += 86;
  for (const line of wrapCanvasText(ctx, greeting.headline, cardW - 140)) {
    ctx.fillText(line, width / 2, y);
    y += 64;
  }

  // Optional personal message from a friend invitation
  if (greeting.personalMessage) {
    y += 10;
    ctx.fillStyle = '#5B392E';
    ctx.font = 'italic 27px "Cormorant Garamond", Georgia, serif';
    const quoted = `"${greeting.personalMessage}"`;
    for (const line of wrapCanvasText(ctx, quoted, cardW - 190).slice(0, 4)) {
      ctx.fillText(line, width / 2, y);
      y += 38;
    }
    y += 12;
  }

  y += 12;
  // Body paragraphs
  ctx.fillStyle = '#2F2A26';
  ctx.font = '400 26px "Cormorant Garamond", Georgia, serif';
  const bodyLimitY = cardY + cardH - 365;
  for (const para of greeting.bodyParagraphs) {
    for (const line of wrapCanvasText(ctx, para, cardW - 170)) {
      if (y > bodyLimitY) break;
      ctx.fillText(line, width / 2, y);
      y += 36;
    }
    y += 16;
  }

  // Fine-art cake slice with feathered oval clip
  if (cakeImg) {
    const cSize = 185;
    const drawY = Math.min(Math.max(y - 4, cardY + cardH - 375), cardY + cardH - 340);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(width / 2, drawY + cSize * 0.5, cSize * 0.44, cSize * 0.44, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(cakeImg, width / 2 - cSize / 2, drawY, cSize, cSize);
    ctx.restore();
  }

  // Signature block anchored gracefully near bottom
  const sigY = cardY + cardH - 134;
  ctx.fillStyle = '#6B5D51';
  ctx.font = 'italic 26px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(greeting.signatureLabel, width / 2, sigY);
  ctx.fillStyle = '#781C2D';
  ctx.font = '400 60px "Alex Brush", "Cormorant Garamond", cursive';
  ctx.fillText(`${greeting.signatureName} ${greeting.signatureEmoji}`, width / 2, sigY + 62);

  ctx.fillStyle = 'rgba(107, 93, 81, 0.65)';
  ctx.font = '500 15px "Manrope", system-ui, sans-serif';
  ctx.fillText('CHRISTMAS UNWRAPPED', width / 2, cardY + cardH - 36);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not export greeting card PNG.'));
    }, 'image/png');
  });
}
