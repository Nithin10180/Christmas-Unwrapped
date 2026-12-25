import type { GiftId } from '../config/gifts';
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

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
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
  for (let i = 1; i <= 10; i++) {
    const t = i / 11;
    const bx = t * 90;
    const by = -Math.sin(t * Math.PI) * 10 - t * 6;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - 10, by - 16);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx - 8, by + 16);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(212, 175, 117, 0.78)';
  ctx.beginPath();
  ctx.arc(14, -4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGiftEmblem(ctx: CanvasRenderingContext2D, giftId: GiftId, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx, cy);
  switch (giftId) {
    case 'gift_01': {
      // Plush teddy silhouette
      ctx.fillStyle = '#8B5E3C';
      ctx.beginPath(); ctx.arc(-28, -32, 14, 0, Math.PI * 2); ctx.arc(28, -32, 14, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -10, 34, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#DFC4A6';
      ctx.beginPath(); ctx.ellipse(0, 2, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1D1410';
      ctx.beginPath(); ctx.arc(-13, -15, 4, 0, Math.PI * 2); ctx.arc(13, -15, 4, 0, Math.PI * 2); ctx.arc(0, -3, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#781C2D';
      ctx.fillRect(-30, 22, 60, 14);
      break;
    }
    case 'gift_02': {
      // Deep-red roses
      [[-24, -10], [24, -10], [0, -24], [0, 8]].forEach(([rx, ry]) => {
        ctx.fillStyle = '#8C1B2F';
        ctx.beginPath(); ctx.arc(rx, ry, 20, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#C93850';
        ctx.beginPath(); ctx.arc(rx, ry, 10, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#184A36';
      ctx.beginPath(); ctx.ellipse(-42, 0, 16, 8, -0.4, 0, Math.PI * 2); ctx.ellipse(42, 0, 16, 8, 0.4, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'gift_03': {
      // Velvet chocolate box
      ctx.fillStyle = '#5E1626';
      drawRoundedRect(ctx, -48, -28, 96, 56, 10); ctx.fill();
      ctx.strokeStyle = '#D4AF75'; ctx.lineWidth = 2.5; ctx.stroke();
      [-26, 0, 26].forEach((x) => {
        ctx.fillStyle = x === 0 ? '#EDE4D6' : '#4A281A';
        ctx.beginPath(); ctx.arc(x, -10, 9, 0, Math.PI * 2); ctx.arc(x, 12, 9, 0, Math.PI * 2); ctx.fill();
      });
      break;
    }
    case 'gift_04': {
      // Snow globe
      ctx.fillStyle = '#162C4A';
      ctx.beginPath(); ctx.arc(0, -10, 42, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#9BB8D4'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#F5EFE5';
      ctx.beginPath(); ctx.arc(0, -10, 38, 0.4, Math.PI - 0.4); ctx.fill();
      ctx.fillStyle = '#4B2C1D';
      drawRoundedRect(ctx, -34, 26, 68, 20, 6); ctx.fill();
      break;
    }
    case 'gift_05': {
      // Layered cake & candle
      ctx.fillStyle = '#4A2516';
      drawRoundedRect(ctx, -42, -8, 84, 38, 8); ctx.fill();
      ctx.fillStyle = '#FAF4EB';
      drawRoundedRect(ctx, -42, -12, 84, 14, 6); ctx.fill();
      ctx.fillStyle = '#F4B247';
      ctx.beginPath(); ctx.ellipse(0, -34, 6, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F5EFE5'; ctx.fillRect(-3, -24, 6, 14);
      break;
    }
    case 'gift_06': {
      // Illuminated candle
      ctx.fillStyle = 'rgba(245, 200, 108, 0.28)';
      ctx.beginPath(); ctx.arc(0, -28, 38, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F7EFE2'; drawRoundedRect(ctx, -18, -10, 36, 48, 4); ctx.fill();
      ctx.fillStyle = '#F4B247'; ctx.beginPath(); ctx.ellipse(0, -24, 8, 16, 0, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'gift_07': {
      // Golden compass star
      ctx.fillStyle = '#D4AF75';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI / 4) * i - Math.PI / 2;
        const r = i % 2 === 0 ? 44 : 15;
        if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
        else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
      }
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'gift_08': {
      // Illuminated golden cross & star
      ctx.fillStyle = 'rgba(212, 175, 117, 0.24)';
      ctx.beginPath(); ctx.arc(0, -6, 44, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#D4AF75';
      drawRoundedRect(ctx, -8, -40, 16, 84, 3); ctx.fill();
      drawRoundedRect(ctx, -30, -18, 60, 14, 3); ctx.fill();
      break;
    }
    case 'gift_09': {
      // Burgundy hot chocolate mug
      ctx.fillStyle = '#781C2D';
      drawRoundedRect(ctx, -30, -12, 60, 50, 10); ctx.fill();
      ctx.strokeStyle = '#781C2D'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(32, 12, 14, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      ctx.fillStyle = '#FAF5EC';
      ctx.fillRect(-16, -18, 12, 8); ctx.fillRect(2, -18, 12, 8);
      break;
    }
    case 'gift_10':
    default: {
      // Mahogany & royal-gold Christmas treasure chest + rising crystal star + golden butterflies!
      ctx.fillStyle = '#4B1D17';
      drawRoundedRect(ctx, -40, -10, 80, 44, 6); ctx.fill();
      ctx.strokeStyle = '#D4AF75'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#D4AF75';
      ctx.fillRect(-20, -10, 8, 44); ctx.fillRect(12, -10, 8, 44);
      ctx.beginPath(); ctx.arc(0, 10, 7, 0, Math.PI * 2); ctx.fill();
      // Rising star
      ctx.fillStyle = '#F5DA92';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI / 4) * i - Math.PI / 2;
        const r = i % 2 === 0 ? 18 : 6;
        if (i === 0) ctx.moveTo(Math.cos(ang) * r, -30 + Math.sin(ang) * r);
        else ctx.lineTo(Math.cos(ang) * r, -30 + Math.sin(ang) * r);
      }
      ctx.closePath(); ctx.fill();
      [[-46, -24, -0.25], [48, -28, 0.25]].forEach(([bx, by, rot]) => {
        ctx.save(); ctx.translate(bx, by); ctx.rotate(rot);
        ctx.beginPath(); ctx.ellipse(-10, 0, 12, 8, -0.35, 0, Math.PI * 2); ctx.ellipse(10, 0, 12, 8, 0.35, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      break;
    }
  }
  ctx.restore();
}

export interface GiftCardPngInput {
  giftId: GiftId;
  giftNumber: string;
  giftTitle: string;
  headline: string;
  paragraphs: string[];
  senderName: string;
  personalMessage: string | null;
}

/**
 * Generates a unique high-resolution downloadable greeting card PNG per gift
 * (1080x1350 normal, 1080x1620 for Gift 10 long letter). Zero PII in filename.
 */
export async function generateGiftCardPng(input: GiftCardPngInput): Promise<Blob> {
  if (document.fonts?.ready) {
    try { await document.fonts.ready; } catch { /* fallback fonts */ }
  }

  const isLong = input.giftId === 'gift_10';
  const width = 1080;
  const height = isLong ? 1620 : 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Background
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#050A12'); bg.addColorStop(0.5, '#0B1628'); bg.addColorStop(1, '#050A12');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, height * 0.45, 80, width / 2, height * 0.45, 720);
  glow.addColorStop(0, 'rgba(212, 175, 117, 0.16)'); glow.addColorStop(1, 'rgba(5, 10, 18, 0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, width, height);

  const pad = 64;
  const cardX = pad;
  const cardY = 64;
  const cardW = width - pad * 2;
  const cardH = height - 128;

  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.58)'; ctx.shadowBlur = 46; ctx.shadowOffsetY = 20;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24);
  const paper = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  paper.addColorStop(0, '#F8F3EA'); paper.addColorStop(0.56, '#F5EFE5'); paper.addColorStop(1, '#EDE2CF');
  ctx.fillStyle = paper; ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.strokeStyle = '#D4AF75'; ctx.lineWidth = 2.6; ctx.stroke();
  drawRoundedRect(ctx, cardX + 20, cardY + 20, cardW - 40, cardH - 40, 15);
  ctx.strokeStyle = 'rgba(182, 144, 82, 0.45)'; ctx.lineWidth = 1.2; ctx.stroke();

  drawBotanicalSprig(ctx, cardX + 46, cardY + 62, 1, 0.14);
  drawBotanicalSprig(ctx, cardX + cardW - 46, cardY + 62, -1, -0.14);

  // Badge
  ctx.textAlign = 'center';
  const pillText = `GIFT NO. ${input.giftNumber} · ${input.giftTitle.toUpperCase()}`;
  ctx.font = '600 17px "Manrope", system-ui, sans-serif';
  const pillW = Math.min(cardW - 140, ctx.measureText(pillText).width + 64);
  drawRoundedRect(ctx, width / 2 - pillW / 2, cardY + 72, pillW, 44, 22);
  ctx.fillStyle = 'rgba(120, 28, 45, 0.08)'; ctx.fill();
  ctx.strokeStyle = 'rgba(185, 146, 82, 0.65)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#781C2D';
  ctx.fillText(pillText, width / 2, cardY + 100);

  // Emblem
  drawGiftEmblem(ctx, input.giftId, width / 2, cardY + 196);

  // Headline
  let y = cardY + 294;
  ctx.fillStyle = isLong ? '#781C2D' : '#1B2230';
  ctx.font = isLong ? '400 66px "Alex Brush", Georgia, serif' : '500 54px "Cormorant Garamond", Georgia, serif';
  for (const line of wrapCanvasText(ctx, input.headline, cardW - 140)) {
    ctx.fillText(line, width / 2, y);
    y += isLong ? 74 : 64;
  }

  if (input.personalMessage?.trim()) {
    y += 12;
    ctx.fillStyle = '#5B352C';
    ctx.font = 'italic 27px "Cormorant Garamond", Georgia, serif';
    for (const line of wrapCanvasText(ctx, `"${input.personalMessage.trim()}"`, cardW - 180).slice(0, 4)) {
      ctx.fillText(line, width / 2, y);
      y += 38;
    }
    y += 12;
  }

  y += 18;
  ctx.fillStyle = '#2F2A26';
  ctx.font = '400 28px "Cormorant Garamond", Georgia, serif';
  const maxBodyY = cardY + cardH - 210;
  for (const para of input.paragraphs) {
    for (const line of wrapCanvasText(ctx, para, cardW - 160)) {
      if (y > maxBodyY) break;
      ctx.fillText(line, width / 2, y);
      y += 40;
    }
    y += 20;
  }

  const sigY = cardY + cardH - 134;
  ctx.fillStyle = '#6B5D51';
  ctx.font = 'italic 26px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('With love,', width / 2, sigY);
  ctx.fillStyle = '#781C2D';
  ctx.font = '400 60px "Alex Brush", Georgia, serif';
  ctx.fillText(`${input.senderName} ❤️`, width / 2, sigY + 62);

  ctx.fillStyle = 'rgba(107, 93, 81, 0.65)';
  ctx.font = '500 15px "Manrope", system-ui, sans-serif';
  ctx.fillText('CHRISTMAS UNWRAPPED', width / 2, cardY + cardH - 36);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('PNG export failed'))), 'image/png');
  });
}

/** Backwards-compatible wrapper used by the returning visitor screen direct download. */
export function generateGreetingCardPng(greeting: FestivalGreeting, giftNumber?: string | null): Promise<Blob> {
  const num = giftNumber || '01';
  const gid = (`gift_${num}` as GiftId);
  return generateGiftCardPng({
    giftId: gid,
    giftNumber: num,
    giftTitle: greeting.eyebrow,
    headline: greeting.headline,
    paragraphs: greeting.bodyParagraphs,
    senderName: greeting.signatureName,
    personalMessage: greeting.personalMessage,
  });
}
