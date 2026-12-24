import * as THREE from 'three';

/**
 * Generates crisp brushed champagne-gold metallic hanging gift tag textures
 * displaying gift numbers "01".."10" in Cormorant Garamond serif typography.
 */
export function createNumberTagTexture(giftNumber: string): THREE.CanvasTexture {
  const w = 192;
  const h = 240;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Brushed metallic champagne gold background
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#F0DFBA');
  grad.addColorStop(0.35, '#D4AF75');
  grad.addColorStop(0.7, '#B58D4E');
  grad.addColorStop(1, '#E6CEA0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle metallic micro-grain
  for (let y = 0; y < h; y += 2) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,250,238,0.08)' : 'rgba(65,45,15,0.07)';
    ctx.fillRect(0, y, w, 1);
  }

  // Fine recessed dark border
  ctx.strokeStyle = 'rgba(42, 28, 16, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  // Hanging eyelet dot
  ctx.fillStyle = '#332215';
  ctx.beginPath();
  ctx.arc(w / 2, 42, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#F5EAD2';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Crisp engraved gift number
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#140C05';
  ctx.font = '700 108px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(giftNumber, w / 2, 138);

  // Subtle engraved label below
  ctx.fillStyle = 'rgba(20, 12, 5, 0.82)';
  ctx.font = '700 20px "Manrope", system-ui, sans-serif';
  ctx.fillText('NO.', w / 2, 80);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Generates an ivory handwritten gift tag ("To: {recipient} / From: {sender}")
 * attached subtly during Santa's personal delivery sequence.
 */
export function createPersonalGiftTagTexture(
  recipientName: string,
  senderName: string,
  giftNumber: string
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const paper = ctx.createLinearGradient(0, 0, w, h);
  paper.addColorStop(0, '#FBF7F0');
  paper.addColorStop(1, '#EFE4D1');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#C8A366';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = 'rgba(120, 28, 45, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(20, 20, w - 40, h - 40);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#781C2D';
  ctx.font = '600 20px "Manrope", system-ui, sans-serif';
  ctx.fillText(`GIFT NO. ${giftNumber}`, 44, 58);

  ctx.fillStyle = '#1E1A17';
  ctx.font = 'italic 38px "Cormorant Garamond", Georgia, serif';
  const safeTo = recipientName.trim().slice(0, 24) || 'Friend';
  ctx.fillText(`To: ${safeTo}`, 44, 128);

  ctx.fillStyle = '#4E3930';
  ctx.font = 'italic 34px "Cormorant Garamond", Georgia, serif';
  const safeFrom = senderName.trim().slice(0, 24) || 'Nithin';
  ctx.fillText(`From: ${safeFrom}`, 44, 188);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
