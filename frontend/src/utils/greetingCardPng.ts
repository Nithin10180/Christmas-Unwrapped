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

/**
 * Generates a high-resolution (1080x1350) downloadable PNG Christmas greeting card.
 */
export async function generateGreetingCardPng(greeting: FestivalGreeting): Promise<Blob> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts
    }
  }

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // 1) Deep midnight navy festive surround
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, '#07152E');
  bg.addColorStop(0.55, '#0F2B4F');
  bg.addColorStop(1, '#07152E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle background golden sparkles
  ctx.save();
  for (let i = 0; i < 48; i++) {
    const sx = ((i * 239) % width);
    const sy = ((i * 317) % height);
    const sr = 1.5 + (i % 4) * 1.1;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(244,213,141,0.45)' : 'rgba(244,250,255,0.45)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 2) Warm ivory card inset
  const pad = 64;
  const cardX = pad;
  const cardY = 82;
  const cardW = width - pad * 2;
  const cardH = height - 164;

  const drawRoundRect = (x: number, y: number, w: number, h: number, r: number) => {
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
  ctx.shadowColor = 'rgba(0,0,0,0.48)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 18;
  drawRoundRect(cardX, cardY, cardW, cardH, 34);
  const paper = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  paper.addColorStop(0, '#FFFDF9');
  paper.addColorStop(0.55, '#FCF4E5');
  paper.addColorStop(1, '#F3E3C7');
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.restore();

  // Double gold frame
  drawRoundRect(cardX, cardY, cardW, cardH, 34);
  ctx.strokeStyle = '#DFB968';
  ctx.lineWidth = 4;
  ctx.stroke();

  drawRoundRect(cardX + 20, cardY + 20, cardW - 40, cardH - 40, 24);
  ctx.strokeStyle = 'rgba(196, 152, 68, 0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Top hanging ornament accents
  const ornamentPositions = [cardX + 165, cardX + cardW - 165];
  ornamentPositions.forEach((ox, idx) => {
    ctx.strokeStyle = '#C99B44';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ox, cardY + 20);
    ctx.lineTo(ox, cardY + 95);
    ctx.stroke();

    ctx.fillStyle = idx === 0 ? '#C62838' : '#124B38';
    ctx.beginPath();
    ctx.arc(ox, cardY + 120, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F4D58D';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(ox - 8, cardY + 111, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  // Top Christmas brand crest
  ctx.textAlign = 'center';
  ctx.fillStyle = '#941D2E';
  ctx.font = '600 22px "DM Sans", sans-serif';
  ctx.fillText('CHRISTMAS UNWRAPPED', width / 2, cardY + 96);

  // Small festive star divider
  ctx.fillStyle = '#C99B44';
  ctx.font = '28px Georgia, serif';
  ctx.fillText('✦   ❄   ✦', width / 2, cardY + 140);

  // Main Headline
  ctx.fillStyle = '#8F1B2B';
  ctx.font = '400 62px "Berkshire Swash", "Playfair Display", Georgia, serif';
  const headlineLines = wrapCanvasText(ctx, greeting.headline, cardW - 130);
  let y = cardY + 240;
  for (const line of headlineLines) {
    ctx.fillText(line, width / 2, y);
    y += 76;
  }

  y += 28;
  // Body paragraphs
  ctx.fillStyle = '#2B1F1B';
  ctx.font = '400 32px "Playfair Display", Georgia, serif';
  for (const para of greeting.bodyParagraphs) {
    const lines = wrapCanvasText(ctx, para, cardW - 160);
    for (const line of lines) {
      ctx.fillText(line, width / 2, y);
      y += 48;
    }
    y += 28;
  }

  // Drawn miniature Christmas cake slice with glowing candle
  const cakeX = width / 2;
  const cakeY = y + 66;
  // Plate
  ctx.fillStyle = '#EDE4D4';
  ctx.strokeStyle = '#C99B44';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(cakeX, cakeY + 28, 92, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Sponge body
  ctx.fillStyle = '#C98A54';
  ctx.beginPath();
  ctx.moveTo(cakeX - 58, cakeY + 22);
  ctx.lineTo(cakeX + 58, cakeY + 22);
  ctx.lineTo(cakeX + 58, cakeY - 14);
  ctx.lineTo(cakeX - 18, cakeY - 34);
  ctx.lineTo(cakeX - 58, cakeY - 12);
  ctx.closePath();
  ctx.fill();
  // Cream filling layer
  ctx.fillStyle = '#FFF8EB';
  ctx.fillRect(cakeX - 58, cakeY + 1, 116, 7);
  // Frosting cap
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(cakeX - 60, cakeY - 12);
  ctx.lineTo(cakeX - 18, cakeY - 36);
  ctx.lineTo(cakeX + 60, cakeY - 14);
  ctx.lineTo(cakeX + 42, cakeY - 4);
  ctx.quadraticCurveTo(cakeX + 18, cakeY + 4, cakeX, cakeY - 6);
  ctx.quadraticCurveTo(cakeX - 24, cakeY + 4, cakeX - 60, cakeY - 12);
  ctx.closePath();
  ctx.fill();
  // Holly berry on cake
  ctx.fillStyle = '#C62838';
  ctx.beginPath();
  ctx.arc(cakeX + 20, cakeY - 22, 6, 0, Math.PI * 2);
  ctx.fill();
  // Candle
  ctx.fillStyle = '#C62838';
  ctx.fillRect(cakeX - 5, cakeY - 66, 10, 34);
  ctx.fillStyle = '#FFE89A';
  ctx.beginPath();
  ctx.ellipse(cakeX, cakeY - 78, 7, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  y = cakeY + 86;
  ctx.fillStyle = '#4E382F';
  ctx.font = 'italic 28px "Playfair Display", Georgia, serif';
  for (const line of wrapCanvasText(ctx, greeting.cakeLine, cardW - 180)) {
    ctx.fillText(line, width / 2, y);
    y += 40;
  }

  y += 28;
  ctx.fillStyle = '#124B38';
  ctx.font = '500 29px "DM Sans", sans-serif';
  for (const line of wrapCanvasText(ctx, greeting.newYearLine, cardW - 160)) {
    ctx.fillText(line, width / 2, y);
    y += 42;
  }

  // Signature block anchored near bottom
  const sigY = cardY + cardH - 135;
  ctx.fillStyle = '#6B584C';
  ctx.font = 'italic 28px "Playfair Display", Georgia, serif';
  ctx.fillText(greeting.signatureLabel, width / 2, sigY);
  ctx.fillStyle = '#941D2E';
  ctx.font = '400 58px "Great Vibes", "Playfair Display", cursive';
  ctx.fillText(greeting.signatureName, width / 2, sigY + 62);

  // Small evergreen trees framing bottom corners of the ivory card
  [cardX + 95, cardX + cardW - 95].forEach((tx) => {
    const ty = cardY + cardH - 42;
    ctx.fillStyle = '#124B38';
    ctx.beginPath();
    ctx.moveTo(tx, ty - 84);
    ctx.lineTo(tx - 34, ty - 18);
    ctx.lineTo(tx + 34, ty - 18);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(tx, ty - 102);
    ctx.lineTo(tx - 24, ty - 52);
    ctx.lineTo(tx + 24, ty - 52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#F4D58D';
    ctx.beginPath();
    ctx.arc(tx, ty - 105, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not export greeting card PNG.'));
    }, 'image/png');
  });
}
