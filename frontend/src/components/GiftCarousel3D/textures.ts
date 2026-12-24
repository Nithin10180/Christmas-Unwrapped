import * as THREE from 'three';
import type { GiftFabricTexture } from '../../config/gifts';

/**
 * Generates a subtle luxury studio + moonlight environment texture for metallic
 * gold/silver reflections without any external HDR downloads.
 */
export function createLuxuryEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Cool midnight winter dome
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#0E1C32');
  sky.addColorStop(0.45, '#1D3354');
  sky.addColorStop(0.7, '#122036');
  sky.addColorStop(1, '#080F1C');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);

  // Soft warm key softbox (champagne reflection band)
  const warmKey = ctx.createRadialGradient(135, 86, 6, 135, 86, 95);
  warmKey.addColorStop(0, 'rgba(255, 238, 200, 0.96)');
  warmKey.addColorStop(0.35, 'rgba(222, 186, 122, 0.55)');
  warmKey.addColorStop(1, 'rgba(222, 186, 122, 0)');
  ctx.fillStyle = warmKey;
  ctx.fillRect(0, 0, 512, 256);

  // Cool silver moonlight rim softbox
  const moonRim = ctx.createRadialGradient(380, 68, 4, 380, 68, 84);
  moonRim.addColorStop(0, 'rgba(224, 238, 255, 0.92)');
  moonRim.addColorStop(0.4, 'rgba(138, 178, 224, 0.42)');
  moonRim.addColorStop(1, 'rgba(138, 178, 224, 0)');
  ctx.fillStyle = moonRim;
  ctx.fillRect(0, 0, 512, 256);

  // Secondary warm tree-light bounce near horizon
  const bounce = ctx.createRadialGradient(256, 150, 8, 256, 150, 120);
  bounce.addColorStop(0, 'rgba(232, 202, 142, 0.42)');
  bounce.addColorStop(1, 'rgba(232, 202, 142, 0)');
  ctx.fillStyle = bounce;
  ctx.fillRect(0, 0, 512, 256);

  const eqTex = new THREE.CanvasTexture(canvas);
  eqTex.mapping = THREE.EquirectangularReflectionMapping;
  eqTex.colorSpace = THREE.SRGBColorSpace;
  const envTarget = pmrem.fromEquirectangular(eqTex);
  eqTex.dispose();
  pmrem.dispose();
  return envTarget.texture;
}

/**
 * Generates seamless tactile bump + color grain maps matching luxury wrapping materials.
 */
export function createWrappingMaps(
  baseHex: string,
  lightHex: string,
  darkHex: string,
  textureType: GiftFabricTexture
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  cCtx.fillStyle = baseHex;
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  if (textureType === 'velvet') {
    const grad = cCtx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, lightHex);
    grad.addColorStop(0.5, baseHex);
    grad.addColorStop(1, darkHex);
    cCtx.globalAlpha = 0.24;
    cCtx.fillStyle = grad;
    cCtx.fillRect(0, 0, size, size);
    cCtx.globalAlpha = 1;
    // Fine suede/velvet nap noise
    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const bright = Math.random() > 0.5;
      cCtx.fillStyle = bright ? 'rgba(255,248,238,0.03)' : 'rgba(0,0,0,0.05)';
      cCtx.fillRect(x, y, 2, 2);
      bCtx.fillStyle = bright ? 'rgba(220,220,220,0.16)' : 'rgba(50,50,50,0.16)';
      bCtx.fillRect(x, y, 2, 2);
    }
  } else if (textureType === 'linen') {
    cCtx.globalAlpha = 0.08;
    for (let i = 0; i < size; i += 4) {
      cCtx.fillStyle = i % 8 === 0 ? lightHex : darkHex;
      cCtx.fillRect(i, 0, 1.5, size);
      cCtx.fillRect(0, i, size, 1.5);
      bCtx.fillStyle = i % 8 === 0 ? '#A8A8A8' : '#626262';
      bCtx.fillRect(i, 0, 1.5, size);
      bCtx.fillRect(0, i, size, 1.5);
    }
    cCtx.globalAlpha = 1;
  } else if (textureType === 'foil') {
    // Brushed metallic champagne grain
    for (let y = 0; y < size; y += 2) {
      cCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,246,222,0.08)' : 'rgba(90,64,20,0.08)';
      cCtx.fillRect(0, y, size, 1.5);
      bCtx.fillStyle = Math.random() > 0.5 ? '#969696' : '#6C6C6C';
      bCtx.fillRect(0, y, size, 1);
    }
    // Delicate diagonal embossing hairline
    cCtx.strokeStyle = 'rgba(255,248,230,0.09)';
    cCtx.lineWidth = 1;
    for (let d = -size; d < size * 2; d += 24) {
      cCtx.beginPath();
      cCtx.moveTo(d, 0);
      cCtx.lineTo(d + size, size);
      cCtx.stroke();
    }
  } else if (textureType === 'pearl') {
    const sheen = cCtx.createRadialGradient(size * 0.35, size * 0.35, 8, size * 0.5, size * 0.5, size * 0.72);
    sheen.addColorStop(0, '#FFFFFF');
    sheen.addColorStop(0.55, baseHex);
    sheen.addColorStop(1, darkHex);
    cCtx.globalAlpha = 0.25;
    cCtx.fillStyle = sheen;
    cCtx.fillRect(0, 0, size, size);
    cCtx.globalAlpha = 1;
    for (let i = 0; i < 1600; i++) {
      cCtx.fillStyle = 'rgba(255,255,255,0.04)';
      cCtx.fillRect(Math.random() * size, Math.random() * size, 2, 1);
    }
  } else {
    // Matte art paper grain
    for (let i = 0; i < 2800; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const bright = Math.random() > 0.5;
      cCtx.fillStyle = bright ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.035)';
      cCtx.fillRect(x, y, 2, 2);
      bCtx.fillStyle = bright ? 'rgba(180,180,180,0.12)' : 'rgba(90,90,90,0.12)';
      bCtx.fillRect(x, y, 1.5, 1.5);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  return { map, bumpMap };
}

/**
 * Generates crisp soft-sparkling snow texture for the turntable & lid snow cushions.
 */
export function createSnowTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#E8F0F8';
  ctx.fillRect(0, 0, size, size);

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const glint = Math.random() > 0.96;
    ctx.fillStyle = glint ? '#FFFFFF' : Math.random() > 0.5 ? 'rgba(255,255,255,0.28)' : 'rgba(155,180,210,0.22)';
    ctx.fillRect(x, y, glint ? 2 : 3, glint ? 2 : 3);
    bCtx.fillStyle = Math.random() > 0.5 ? 'rgba(220,220,220,0.2)' : 'rgba(70,70,70,0.2)';
    bCtx.fillRect(x, y, 3, 3);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  return { map, bumpMap };
}

/**
 * Generates radial golden mote sprite for understated luxury unwrapping particles.
 */
export function createGoldenMoteTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 248, 224, 1)');
  g.addColorStop(0.28, 'rgba(232, 211, 170, 0.78)');
  g.addColorStop(0.62, 'rgba(212, 175, 117, 0.25)');
  g.addColorStop(1, 'rgba(212, 175, 117, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
