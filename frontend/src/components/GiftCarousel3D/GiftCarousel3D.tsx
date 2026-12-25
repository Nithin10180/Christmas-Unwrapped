import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import * as THREE from 'three';
import { GIFT_WRAPPINGS, type GiftId, type GiftWrappingVisual } from '../../config/gifts';
import type { ExperiencePhase } from '../../types/experience';
import { prefersReducedMotion } from '../../utils/device';
import { createNumberTagTexture, createPersonalGiftTagTexture } from './giftTagTextures';
import { buildSantaSleighRig, type SantaSleighRig } from './santaSleigh';
import {
  createGoldenMoteTexture,
  createLuxuryEnvMap,
  createSnowTexture,
  createWrappingMaps,
} from './textures';

interface GiftCarousel3DProps {
  assignedGiftId: GiftId | null;
  deliveryRunId: number;
  recipientName: string;
  senderName: string;
  skipNonce: number;
  shakeImpulse: { id: number; strength: number } | null;
  onPhaseChange: (phase: ExperiencePhase) => void;
  onSpinStart?: (centerX: number, centerY: number) => void;
  onGoldenBurst?: (centerX: number, centerY: number) => void;
  onDeliveryComplete: () => void;
}

interface GiftAssembly {
  visual: GiftWrappingVisual;
  root: THREE.Group;
  bodyMesh: THREE.Mesh;
  bodyMat: THREE.MeshStandardMaterial;
  lidGroup: THREE.Group;
  lidMat: THREE.MeshStandardMaterial;
  ribbonGroup: THREE.Group;
  ribbonMat: THREE.MeshStandardMaterial;
  bowGroup: THREE.Group;
  snowCap: THREE.Mesh;
  numberTagMesh: THREE.Mesh;
  numberTagMat: THREE.MeshStandardMaterial;
  personalTagMesh: THREE.Mesh;
  personalTagMat: THREE.MeshStandardMaterial;
  baseAngle: number;
  baseRadius: number;
  lidBaseY: number;
  bowBaseY: number;
  frontZ: number;
  bodyHeight: number;
}

const TOTAL_SLOTS = 10;
const SLOT_STEP_RAD = (Math.PI * 2) / TOTAL_SLOTS;
const CAROUSEL_RADIUS = 2.85;

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function buildGiftAssembly(
  visual: GiftWrappingVisual,
  snowMat: THREE.MeshStandardMaterial,
  texturesToDispose: THREE.Texture[],
  geometriesToDispose: THREE.BufferGeometry[],
  materialsToDispose: THREE.Material[]
): GiftAssembly {
  const [w, h, d] = visual.dims;
  const isRound = visual.shape === 'hatbox';
  const lidH = Math.max(0.13, h * 0.24);
  const lidPad = isRound ? 0.035 : 0.045;
  const ribbonW = Math.min(w, d) * 0.145;
  const ribbonThick = 0.018;
  const frontZ = (isRound ? w * 0.5 : d * 0.5) + ribbonThick;

  const { map, bumpMap } = createWrappingMaps(
    visual.wrapBase,
    visual.wrapLight,
    visual.wrapDark,
    visual.texture
  );
  const numTex = createNumberTagTexture(visual.number);
  texturesToDispose.push(map, bumpMap, numTex);

  const bodyMat = new THREE.MeshStandardMaterial({
    map,
    bumpMap,
    bumpScale: visual.texture === 'velvet' ? 0.012 : 0.016,
    metalness: visual.metalness,
    roughness: visual.roughness,
    envMapIntensity: visual.metalness > 0.4 ? 1.35 : 0.72,
  });
  const lidMat = bodyMat.clone();
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(visual.ribbonBase),
    metalness: visual.ribbonMetalness,
    roughness: visual.ribbonRoughness,
    envMapIntensity: 1.25,
  });
  const darkInsideMat = new THREE.MeshStandardMaterial({
    color: '#1A110E',
    roughness: 0.9,
    metalness: 0.05,
  });
  const numberTagMat = new THREE.MeshStandardMaterial({
    map: numTex,
    metalness: 0.45,
    roughness: 0.28,
    emissive: new THREE.Color('#9A7840'),
    emissiveMap: numTex,
    emissiveIntensity: 0.42,
  });
  const personalTagMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.72,
    metalness: 0.05,
    emissive: new THREE.Color('#2B2014'),
    emissiveIntensity: 0.18,
  });
  materialsToDispose.push(bodyMat, lidMat, ribbonMat, darkInsideMat, numberTagMat, personalTagMat);

  const root = new THREE.Group();

  const bodyGeo = isRound
    ? new THREE.CylinderGeometry(w * 0.5, w * 0.5, h, 36)
    : new THREE.BoxGeometry(w, h, d);
  geometriesToDispose.push(bodyGeo);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.position.y = h * 0.5;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  const innerGeo = isRound
    ? new THREE.CylinderGeometry(w * 0.44, w * 0.44, 0.03, 28)
    : new THREE.BoxGeometry(w * 0.88, 0.03, d * 0.88);
  geometriesToDispose.push(innerGeo);
  const innerPlate = new THREE.Mesh(innerGeo, darkInsideMat);
  innerPlate.position.y = h + 0.002;
  root.add(innerPlate);

  // Crossed satin ribbons
  const ribbonGroup = new THREE.Group();
  const rBandX = new THREE.BoxGeometry(
    (isRound ? w : w) + ribbonThick * 1.9,
    h + 0.005,
    ribbonW
  );
  const rBandZ = new THREE.BoxGeometry(
    ribbonW,
    h + 0.005,
    (isRound ? w : d) + ribbonThick * 1.9
  );
  geometriesToDispose.push(rBandX, rBandZ);
  const mX = new THREE.Mesh(rBandX, ribbonMat);
  const mZ = new THREE.Mesh(rBandZ, ribbonMat);
  mX.position.y = h * 0.5;
  mZ.position.y = h * 0.5;
  mX.castShadow = true;
  mZ.castShadow = true;
  ribbonGroup.add(mX, mZ);
  root.add(ribbonGroup);

  // Overhanging lid
  const lidGroup = new THREE.Group();
  const lidBaseY = h - lidH * 0.14;
  lidGroup.position.y = lidBaseY;

  const lidGeo = isRound
    ? new THREE.CylinderGeometry(w * 0.5 + lidPad, w * 0.5 + lidPad, lidH, 36)
    : new THREE.BoxGeometry(w + lidPad * 2, lidH, d + lidPad * 2);
  geometriesToDispose.push(lidGeo);
  const lidMesh = new THREE.Mesh(lidGeo, lidMat);
  lidMesh.position.y = lidH * 0.5;
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  lidGroup.add(lidMesh);

  const lr1Geo = new THREE.BoxGeometry(
    w + lidPad * 2 + ribbonThick * 1.5,
    lidH + 0.012,
    ribbonW
  );
  const lr2Geo = new THREE.BoxGeometry(
    ribbonW,
    lidH + 0.012,
    (isRound ? w : d) + lidPad * 2 + ribbonThick * 1.5
  );
  geometriesToDispose.push(lr1Geo, lr2Geo);
  const lr1 = new THREE.Mesh(lr1Geo, ribbonMat);
  const lr2 = new THREE.Mesh(lr2Geo, ribbonMat);
  lr1.position.y = lidH * 0.5 + 0.004;
  lr2.position.y = lidH * 0.5 + 0.004;
  lidGroup.add(lr1, lr2);

  // Snow cushion on lid corner
  const snowGeo = new THREE.SphereGeometry(Math.min(w, d) * 0.24, 14, 10);
  geometriesToDispose.push(snowGeo);
  const snowCap = new THREE.Mesh(snowGeo, snowMat);
  snowCap.scale.set(1.25, 0.24, 0.9);
  snowCap.position.set(w * 0.2, lidH + 0.015, d * 0.16);
  snowCap.receiveShadow = true;
  lidGroup.add(snowCap);
  root.add(lidGroup);

  // Couture 4-loop bow
  const bowGroup = new THREE.Group();
  const bowBaseY = lidBaseY + lidH + 0.012;
  bowGroup.position.y = bowBaseY;

  const loopRadius = Math.min(w, d) * 0.14;
  const loopGeo = new THREE.TorusGeometry(loopRadius, loopRadius * 0.34, 10, 20);
  geometriesToDispose.push(loopGeo);
  [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((ang, idx) => {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    loop.scale.set(1.38, 0.72, 0.58);
    loop.position.set(
      Math.cos(ang) * loopRadius * 1.15,
      loopRadius * 0.52,
      Math.sin(ang) * loopRadius * 1.15
    );
    loop.rotation.y = -ang;
    loop.rotation.z = idx % 2 === 0 ? 0.45 : 0.6;
    loop.castShadow = true;
    bowGroup.add(loop);
  });

  const knotGeo = new THREE.SphereGeometry(loopRadius * 0.48, 12, 10);
  geometriesToDispose.push(knotGeo);
  const knot = new THREE.Mesh(knotGeo, ribbonMat);
  knot.scale.set(1.1, 0.78, 1.1);
  knot.position.y = loopRadius * 0.45;
  bowGroup.add(knot);

  const tailGeo = new THREE.BoxGeometry(ribbonW * 0.72, 0.014, loopRadius * 2.1);
  geometriesToDispose.push(tailGeo);
  [-1, 1].forEach((side) => {
    const tail = new THREE.Mesh(tailGeo, ribbonMat);
    tail.position.set(side * loopRadius * 0.7, 0.02, loopRadius * 1.35);
    tail.rotation.y = side * 0.35;
    tail.rotation.x = 0.2;
    bowGroup.add(tail);
  });
  root.add(bowGroup);

  // Crisp brushed champagne-gold hanging metallic number tag ("01".."10")
  const tagGeo = new THREE.BoxGeometry(0.26, 0.32, 0.022);
  geometriesToDispose.push(tagGeo);
  const numberTagMesh = new THREE.Mesh(tagGeo, numberTagMat);
  numberTagMesh.position.set(0.0, h * 0.38, frontZ + 0.016);
  numberTagMesh.rotation.z = visual.slotIndex % 2 === 0 ? 0.03 : -0.03;
  numberTagMesh.castShadow = true;
  root.add(numberTagMesh);

  // Ivory handwritten delivery gift tag ("To: ... / From: ...") cleanly offset above-right so it never covers NO. XX
  const pTagGeo = new THREE.BoxGeometry(0.56, 0.28, 0.018);
  geometriesToDispose.push(pTagGeo);
  const personalTagMesh = new THREE.Mesh(pTagGeo, personalTagMat);
  personalTagMesh.position.set(w * 0.42, h * 0.9, frontZ + 0.048);
  personalTagMesh.rotation.z = -0.1;
  personalTagMesh.visible = false;
  root.add(personalTagMesh);

  return {
    visual,
    root,
    bodyMesh,
    bodyMat,
    lidGroup,
    lidMat,
    ribbonGroup,
    ribbonMat,
    bowGroup,
    snowCap,
    numberTagMesh,
    numberTagMat,
    personalTagMesh,
    personalTagMat,
    baseAngle: visual.slotIndex * SLOT_STEP_RAD,
    baseRadius: CAROUSEL_RADIUS,
    lidBaseY,
    bowBaseY,
    frontZ,
    bodyHeight: h,
  };
}

function createOrganicFirTierGeometry(
  radius: number,
  height: number,
  branchCount: number,
  seed: number
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, branchCount * 2, 4, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const deepPine = new THREE.Color('#091E16');
  const outerPine = new THREE.Color('#164030');
  const snowTip = new THREE.Color('#BFD0E0');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const normH = (y + height * 0.5) / height;

    if (r > 0.02) {
      const ang = Math.atan2(z, x);
      const flute = Math.sin(ang * branchCount + seed) * 0.5 + 0.5;
      const irregularity = 0.92 + Math.sin(ang * 5.0 + seed * 1.7) * 0.09;
      const skirtFlare = (1 - normH) * 0.22 * (flute - 0.35);
      const scale = irregularity + skirtFlare;
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
      pos.setY(i, y - (1 - normH) * flute * 0.09);

      tmpColor.copy(deepPine).lerp(outerPine, 0.35 + normH * 0.45);
      const snowMix =
        Math.pow(flute, 2.2) * (0.18 + normH * 0.32) * (normH > 0.22 ? 1 : 0.45);
      tmpColor.lerp(snowTip, Math.min(0.68, snowMix));
    } else {
      tmpColor.copy(outerPine).lerp(snowTip, normH > 0.8 ? 0.35 : 0.08);
    }

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildCenterpieceTree(
  geometriesToDispose: THREE.BufferGeometry[],
  materialsToDispose: THREE.Material[]
): {
  group: THREE.Group;
  innerTreeLight: THREE.PointLight;
  fairyMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({ color: '#281C15', roughness: 0.96 });
  const firMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.04,
  });
  const goldOrnMat = new THREE.MeshStandardMaterial({
    color: '#D4AF75',
    metalness: 0.88,
    roughness: 0.22,
  });
  const burgOrnMat = new THREE.MeshStandardMaterial({
    color: '#6E1828',
    metalness: 0.55,
    roughness: 0.24,
  });
  const fairyMat = new THREE.MeshStandardMaterial({
    color: '#FFF1CF',
    emissive: '#E5BF78',
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });
  materialsToDispose.push(barkMat, firMat, goldOrnMat, burgOrnMat, fairyMat);

  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 1.0, 12);
  geometriesToDispose.push(trunkGeo);
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.position.y = 0.5;
  trunk.castShadow = true;
  group.add(trunk);

  const tiers = [
    { y: 0.92, r: 1.44, h: 0.92, b: 14 },
    { y: 1.38, r: 1.24, h: 0.88, b: 13 },
    { y: 1.82, r: 1.06, h: 0.82, b: 12 },
    { y: 2.22, r: 0.88, h: 0.76, b: 11 },
    { y: 2.58, r: 0.7, h: 0.68, b: 10 },
    { y: 2.92, r: 0.53, h: 0.6, b: 9 },
    { y: 3.22, r: 0.37, h: 0.52, b: 8 },
    { y: 3.48, r: 0.22, h: 0.42, b: 7 },
  ];

  tiers.forEach((t, idx) => {
    const tierGeo = createOrganicFirTierGeometry(t.r, t.h, t.b, idx * 1.13);
    geometriesToDispose.push(tierGeo);
    const cone = new THREE.Mesh(tierGeo, firMat);
    cone.position.y = t.y;
    cone.rotation.y = idx * 0.48;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);
  });

  const lightCount = 92;
  const bulbGeo = new THREE.SphereGeometry(0.028, 8, 8);
  geometriesToDispose.push(bulbGeo);
  const bulbs = new THREE.InstancedMesh(bulbGeo, fairyMat, lightCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < lightCount; i++) {
    const u = i / (lightCount - 1);
    const y = 0.65 + u * 2.86;
    const rad = 1.36 * (1 - u * 0.85) + 0.04;
    const ang = u * Math.PI * 13.5 + (i % 3) * 0.22;
    dummy.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
    const sc = 0.78 + (i % 4) * 0.14;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
  }
  bulbs.instanceMatrix.needsUpdate = true;
  group.add(bulbs);

  const ornGeo = new THREE.SphereGeometry(0.072, 12, 12);
  geometriesToDispose.push(ornGeo);
  for (let i = 0; i < 24; i++) {
    const u = (i + 0.5) / 24;
    const y = 0.75 + u * 2.28;
    const rad = 1.24 * (1 - u * 0.78) + 0.04;
    const ang = i * 2.399;
    const m = new THREE.Mesh(ornGeo, i % 2 === 0 ? goldOrnMat : burgOrnMat);
    m.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
    m.castShadow = true;
    group.add(m);
  }

  const starGroup = new THREE.Group();
  starGroup.position.y = 3.74;
  const barVGeo = new THREE.OctahedronGeometry(0.11, 0);
  const barHGeo = new THREE.OctahedronGeometry(0.09, 0);
  geometriesToDispose.push(barVGeo, barHGeo);
  const vStar = new THREE.Mesh(barVGeo, goldOrnMat);
  vStar.scale.set(0.32, 2.1, 0.24);
  const hStar = new THREE.Mesh(barHGeo, goldOrnMat);
  hStar.scale.set(1.85, 0.3, 0.24);
  const dStarA = new THREE.Mesh(barHGeo, goldOrnMat);
  dStarA.scale.set(1.25, 0.22, 0.2);
  dStarA.rotation.z = Math.PI * 0.25;
  const dStarB = new THREE.Mesh(barHGeo, goldOrnMat);
  dStarB.scale.set(1.25, 0.22, 0.2);
  dStarB.rotation.z = -Math.PI * 0.25;
  starGroup.add(vStar, hStar, dStarA, dStarB);
  group.add(starGroup);

  const innerTreeLight = new THREE.PointLight('#E8C78B', 2.4, 8.5, 1.5);
  innerTreeLight.position.set(0, 2.1, 0.45);
  group.add(innerTreeLight);

  return { group, innerTreeLight, fairyMat };
}

/**
 * Helper to move the Santa sleigh gracefully along a CatmullRomCurve3 while keeping
 * pitch natural & serene (never nose-diving vertically!).
 */
function positionOnCurve(
  rig: THREE.Object3D,
  curve: THREE.CatmullRomCurve3,
  t: number,
  bankAngle = 0
) {
  const clamped = Math.max(0, Math.min(1, t));
  const pos = curve.getPointAt(clamped);
  const ahead = curve.getPointAt(Math.min(1, clamped + 0.02));
  const behind = curve.getPointAt(Math.max(0, clamped - 0.02));
  const dir = ahead.clone().sub(behind);
  if (dir.lengthSq() > 0.00001) {
    // Damp vertical pitch so the sleigh always glides majestically & horizontally
    dir.y *= 0.22;
    const target = pos.clone().add(dir);
    rig.position.copy(pos);
    rig.up.set(0, 1, 0);
    rig.lookAt(target);
    rig.rotateZ(bankAngle * 0.5);
  } else {
    rig.position.copy(pos);
  }
}

export function GiftCarousel3D({
  assignedGiftId,
  deliveryRunId,
  recipientName,
  senderName,
  skipNonce,
  shakeImpulse,
  onPhaseChange,
  onSpinStart,
  onGoldenBurst,
  onDeliveryComplete,
}: GiftCarousel3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglOk, setWebglOk] = useState(true);

  const assignedVisual = useMemo(
    () => (assignedGiftId ? GIFT_WRAPPINGS.find((g) => g.id === assignedGiftId) ?? null : null),
    [assignedGiftId]
  );

  const callbacksRef = useRef({
    onPhaseChange,
    onSpinStart,
    onGoldenBurst,
    onDeliveryComplete,
  });
  useEffect(() => {
    callbacksRef.current = { onPhaseChange, onSpinStart, onGoldenBurst, onDeliveryComplete };
  }, [onPhaseChange, onSpinStart, onGoldenBurst, onDeliveryComplete]);

  const propsRef = useRef({ recipientName, senderName });
  useEffect(() => {
    propsRef.current = { recipientName, senderName };
  }, [recipientName, senderName]);

  const sceneCtxRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    turntable: THREE.Group;
    tree: { group: THREE.Group; innerTreeLight: THREE.PointLight; fairyMat: THREE.MeshStandardMaterial };
    gifts: GiftAssembly[];
    santa: SantaSleighRig;
    frontSpot: THREE.SpotLight;
    revealLight: THREE.PointLight;
    motePoints: THREE.Points;
    motePositions: Float32Array;
    moteVelocities: Float32Array;
    moteMat: THREE.PointsMaterial;
    motesActive: boolean;
    rotY: number;
    velocityY: number;
    isAnimatingDelivery: boolean;
    dragActive: boolean;
    santaWave: number;
    santaGallopSpeed: number;
    ambientActive: boolean;
    ambientCurve: THREE.CatmullRomCurve3 | null;
    ambientProgress: number;
    ambientDuration: number;
    nextAmbientTimer: number;
    activeTimeline: gsap.core.Timeline | null;
    activeGift: GiftAssembly | null;
    activePersonalTex: THREE.CanvasTexture | null;
    handledRunId: number;
    handledSkipNonce: number;
    handledShakeId: number;
  } | null>(null);

  const resetGiftToSlot = (ctx: NonNullable<typeof sceneCtxRef.current>) => {
    if (ctx.activeGift) {
      const g = ctx.activeGift;
      ctx.turntable.attach(g.root);
      const ang = g.baseAngle;
      g.root.position.set(Math.sin(ang) * g.baseRadius, 0.04, Math.cos(ang) * g.baseRadius);
      g.root.rotation.set(0, ang, 0);
      g.root.scale.set(1, 1, 1);
      g.lidGroup.position.set(0, g.lidBaseY, 0);
      g.lidGroup.rotation.set(0, 0, 0);
      g.ribbonGroup.position.set(0, 0, 0);
      g.ribbonGroup.scale.set(1, 1, 1);
      g.bowGroup.position.set(0, g.bowBaseY, 0);
      g.bowGroup.scale.set(1, 1, 1);
      g.personalTagMesh.visible = false;
      ctx.activeGift = null;
    }
    ctx.revealLight.intensity = 0;
    if (ctx.activePersonalTex) {
      ctx.activePersonalTex.dispose();
      ctx.activePersonalTex = null;
    }
    ctx.gifts.forEach((g) => {
      g.snowCap.scale.set(1.25, 0.24, 0.9);
      g.bodyMat.envMapIntensity = g.visual.metalness > 0.4 ? 1.35 : 0.72;
      g.lidMat.envMapIntensity = g.visual.metalness > 0.4 ? 1.35 : 0.72;
      g.ribbonMat.envMapIntensity = 1.25;
      g.numberTagMat.emissiveIntensity = 0.42;
    });
    ctx.turntable.position.set(0, 0, 0);
    ctx.tree.innerTreeLight.intensity = 2.4;
    ctx.frontSpot.intensity = 24;
    ctx.moteMat.opacity = 0;
    ctx.motesActive = false;
    ctx.santa.root.visible = false;
    ctx.santaWave = 0;
  };

  // Initialize Three.js PBR scene + Santa Claus & 4 reindeer once
  useEffect(() => {
    if (!detectWebGL()) {
      setWebglOk(false);
      return;
    }
    const host = hostRef.current;
    if (!host) return;

    const width = Math.max(280, host.clientWidth);
    const height = Math.max(280, host.clientHeight);
    const isMobile = window.innerWidth < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglOk(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.55 : 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const texturesToDispose: THREE.Texture[] = [];
    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];

    const envMap = createLuxuryEnvMap(renderer);
    scene.environment = envMap;
    texturesToDispose.push(envMap);

    const camera = new THREE.PerspectiveCamera(isMobile ? 42 : 36, width / height, 0.1, 75);
    camera.position.set(0, isMobile ? 2.9 : 2.7, isMobile ? 12.2 : 10.35);
    camera.lookAt(0, 1.05, 0);

    const hemi = new THREE.HemisphereLight('#8CB2DC', '#0C1524', 0.88);
    scene.add(hemi);

    const moonKey = new THREE.DirectionalLight('#C8DCF2', 1.25);
    moonKey.position.set(5.5, 9.2, 4.2);
    moonKey.castShadow = true;
    moonKey.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
    moonKey.shadow.camera.near = 2;
    moonKey.shadow.camera.far = 24;
    const sBound = 4.6;
    moonKey.shadow.camera.left = -sBound;
    moonKey.shadow.camera.right = sBound;
    moonKey.shadow.camera.top = sBound;
    moonKey.shadow.camera.bottom = -sBound;
    moonKey.shadow.bias = -0.0005;
    scene.add(moonKey);

    const frontSpot = new THREE.SpotLight('#F3D9A4', 24, 24, Math.PI * 0.25, 0.65, 1.35);
    frontSpot.position.set(0.6, 5.2, 6.6);
    frontSpot.target.position.set(0, 0.65, CAROUSEL_RADIUS);
    frontSpot.castShadow = false;
    scene.add(frontSpot, frontSpot.target);

    // Single shared interior golden reveal light (10x lighter on mobile GPUs than 10 per-box PointLights!)
    const revealLight = new THREE.PointLight('#F2CFA0', 0, 6.5, 1.6);
    revealLight.position.set(0, 1.4, CAROUSEL_RADIUS);
    scene.add(revealLight);

    const rimBack = new THREE.DirectionalLight('#6A98CC', 0.85);
    rimBack.position.set(-4.5, 3.6, -6.5);
    scene.add(rimBack);

    const turntable = new THREE.Group();
    scene.add(turntable);

    const snowTex = createSnowTexture();
    texturesToDispose.push(snowTex.map, snowTex.bumpMap);
    const snowMat = new THREE.MeshStandardMaterial({
      map: snowTex.map,
      bumpMap: snowTex.bumpMap,
      bumpScale: 0.025,
      color: '#EDF3F9',
      roughness: 0.72,
      metalness: 0.04,
      envMapIntensity: 0.65,
    });
    const plinthMat = new THREE.MeshStandardMaterial({
      color: '#0D1726',
      roughness: 0.42,
      metalness: 0.58,
      envMapIntensity: 0.9,
    });
    const brassTrimMat = new THREE.MeshStandardMaterial({
      color: '#D4AF75',
      metalness: 0.88,
      roughness: 0.24,
      envMapIntensity: 1.4,
    });
    materialsToDispose.push(snowMat, plinthMat, brassTrimMat);

    const baseGeo = new THREE.CylinderGeometry(3.68, 3.92, 0.36, 64);
    const snowTopGeo = new THREE.CylinderGeometry(3.62, 3.65, 0.14, 64);
    const brassRingTopGeo = new THREE.TorusGeometry(3.65, 0.036, 12, 80);
    const brassRingBotGeo = new THREE.TorusGeometry(3.86, 0.028, 10, 80);
    geometriesToDispose.push(baseGeo, snowTopGeo, brassRingTopGeo, brassRingBotGeo);

    const baseMesh = new THREE.Mesh(baseGeo, plinthMat);
    baseMesh.position.y = -0.22;
    baseMesh.receiveShadow = true;
    const snowTop = new THREE.Mesh(snowTopGeo, snowMat);
    snowTop.position.y = -0.02;
    snowTop.receiveShadow = true;
    const brassRingTop = new THREE.Mesh(brassRingTopGeo, brassTrimMat);
    brassRingTop.rotation.x = Math.PI * 0.5;
    brassRingTop.position.y = 0.01;
    const brassRingBot = new THREE.Mesh(brassRingBotGeo, brassTrimMat);
    brassRingBot.rotation.x = Math.PI * 0.5;
    brassRingBot.position.y = -0.34;
    turntable.add(baseMesh, snowTop, brassRingTop, brassRingBot);

    const tree = buildCenterpieceTree(geometriesToDispose, materialsToDispose);
    tree.group.position.y = 0.04;
    turntable.add(tree.group);

    const gifts: GiftAssembly[] = GIFT_WRAPPINGS.map((visual) => {
      const assembly = buildGiftAssembly(
        visual,
        snowMat,
        texturesToDispose,
        geometriesToDispose,
        materialsToDispose
      );
      const ang = assembly.baseAngle;
      assembly.root.position.set(
        Math.sin(ang) * CAROUSEL_RADIUS,
        0.04,
        Math.cos(ang) * CAROUSEL_RADIUS
      );
      assembly.root.rotation.y = ang;
      turntable.add(assembly.root);
      return assembly;
    });

    const moteTex = createGoldenMoteTexture();
    texturesToDispose.push(moteTex);

    // Original upgraded 3D Santa Claus, mahogany sleigh, mini gifts & 4–6 articulated reindeer
    const santa = buildSantaSleighRig(moteTex, { reindeerCount: isMobile ? 4 : 6 });
    santa.root.visible = false;
    santa.root.scale.setScalar(0.68);
    scene.add(santa.root);

    // Golden reveal motes
    const moteCount = 65;
    const motePositions = new Float32Array(moteCount * 3);
    const moteVelocities = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3 + 1] = -20;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    geometriesToDispose.push(moteGeo);
    const moteMat = new THREE.PointsMaterial({
      map: moteTex,
      size: 0.24,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    materialsToDispose.push(moteMat);
    const motePoints = new THREE.Points(moteGeo, moteMat);
    scene.add(motePoints);

    const ctxObj = {
      renderer,
      scene,
      camera,
      turntable,
      tree,
      gifts,
      santa,
      frontSpot,
      revealLight,
      motePoints,
      motePositions,
      moteVelocities,
      moteMat,
      motesActive: false,
      rotY: 0,
      velocityY: 0,
      isAnimatingDelivery: false,
      dragActive: false,
      santaWave: 0,
      santaGallopSpeed: 8.5,
      ambientActive: false,
      ambientCurve: null as THREE.CatmullRomCurve3 | null,
      ambientProgress: 0,
      ambientDuration: 11,
      nextAmbientTimer: 35 + Math.random() * 30, // 35–65s ambient flights
      activeTimeline: null as gsap.core.Timeline | null,
      activeGift: null as GiftAssembly | null,
      activePersonalTex: null as THREE.CanvasTexture | null,
      handledRunId: 0,
      handledSkipNonce: 0,
      handledShakeId: 0,
    };
    sceneCtxRef.current = ctxObj;

    // Gentle manual carousel orbit before claiming (never changes winning selection!)
    let lastDragX = 0;
    let lastDragTs = 0;
    const onPointerDown = (e: PointerEvent) => {
      if (ctxObj.isAnimatingDelivery) return;
      ctxObj.dragActive = true;
      lastDragX = e.clientX;
      lastDragTs = performance.now();
      ctxObj.velocityY = 0;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!ctxObj.dragActive || ctxObj.isAnimatingDelivery) return;
      const now = performance.now();
      const dx = e.clientX - lastDragX;
      const dt = Math.max(8, now - lastDragTs) / 1000;
      const deltaAngle = dx * 0.0068;
      ctxObj.rotY += deltaAngle;
      ctxObj.velocityY = (deltaAngle / dt) * 0.45;
      lastDragX = e.clientX;
      lastDragTs = now;
    };
    const onPointerUp = () => {
      ctxObj.dragActive = false;
    };

    const domEl = renderer.domElement;
    domEl.style.cursor = 'grab';
    domEl.style.touchAction = 'pan-y';
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('pointercancel', onPointerUp, { passive: true });

    const onResize = () => {
      if (!host) return;
      const nw = Math.max(280, host.clientWidth);
      const nh = Math.max(280, host.clientHeight);
      const mob = window.innerWidth < 768;
      camera.aspect = nw / nh;
      camera.fov = mob ? 42 : 36;
      camera.position.set(0, mob ? 2.9 : 2.7, mob ? 12.2 : 10.35);
      camera.lookAt(0, 1.05, 0);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.55 : 2));
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let hidden = document.hidden;
    const onVis = () => {
      hidden = document.hidden;
      lastTs = performance.now();
    };
    document.addEventListener('visibilitychange', onVis);

    const animate = (ts: number) => {
      rafId = window.requestAnimationFrame(animate);
      if (hidden) {
        lastTs = ts;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      elapsed += dt;

      tree.fairyMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 1.8) * 0.22;

      if (!ctxObj.isAnimatingDelivery) {
        if (!ctxObj.dragActive) {
          if (Math.abs(ctxObj.velocityY) > 0.002) {
            ctxObj.rotY += ctxObj.velocityY * dt;
            ctxObj.velocityY *= Math.pow(0.18, dt);
          } else if (!prefersReducedMotion()) {
            ctxObj.rotY += dt * 0.11;
          }
        }
        turntable.rotation.y = ctxObj.rotY;

        // Occasional subtle ambient Santa flights high across distant sky (35–70s intervals)
        if (!prefersReducedMotion()) {
          if (ctxObj.ambientActive && ctxObj.ambientCurve) {
            ctxObj.ambientProgress += dt / ctxObj.ambientDuration;
            if (ctxObj.ambientProgress >= 1) {
              ctxObj.ambientActive = false;
              ctxObj.santa.root.visible = false;
              ctxObj.nextAmbientTimer = 35 + Math.random() * 35;
            } else {
              positionOnCurve(ctxObj.santa.root, ctxObj.ambientCurve, ctxObj.ambientProgress, 0.06);
              ctxObj.santa.updateAnimation(elapsed, 0, 7.6);
            }
          } else {
            ctxObj.nextAmbientTimer -= dt;
            if (ctxObj.nextAmbientTimer <= 0) {
              const dir = Math.random() > 0.5 ? 1 : -1;
              const alt = 5.4 + Math.random() * 1.8;
              ctxObj.ambientCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-16 * dir, alt - 0.8, -14),
                new THREE.Vector3(-6 * dir, alt + 0.5, -11.5),
                new THREE.Vector3(6 * dir, alt + 0.2, -12.5),
                new THREE.Vector3(16 * dir, alt + 1.0, -15),
              ]);
              ctxObj.santa.root.scale.setScalar(0.38);
              ctxObj.santa.root.visible = true;
              ctxObj.ambientProgress = 0;
              ctxObj.ambientDuration = 10 + Math.random() * 4;
              ctxObj.ambientActive = true;
            }
          }
        }
      } else {
        // Active cinematic delivery Santa rig update
        ctxObj.santa.updateAnimation(elapsed, ctxObj.santaWave, ctxObj.santaGallopSpeed);
      }

      if (ctxObj.motesActive) {
        const attr = moteGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < moteCount; i++) {
          motePositions[i * 3] += moteVelocities[i * 3] * dt;
          motePositions[i * 3 + 1] += moteVelocities[i * 3 + 1] * dt;
          motePositions[i * 3 + 2] += moteVelocities[i * 3 + 2] * dt;
          moteVelocities[i * 3] *= Math.pow(0.7, dt);
          moteVelocities[i * 3 + 2] *= Math.pow(0.7, dt);
        }
        attr.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };
    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      ctxObj.activeTimeline?.kill();
      if (ctxObj.activePersonalTex) ctxObj.activePersonalTex.dispose();
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      santa.dispose();
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
      renderer.dispose();
      if (domEl.parentNode === host) host.removeChild(domEl);
      sceneCtxRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Gentle branch & gift shake reaction when a thrown snowball hits the carousel area
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx || !shakeImpulse || shakeImpulse.id === ctx.handledShakeId) return;
    ctx.handledShakeId = shakeImpulse.id;
    const amp = Math.min(0.06, 0.025 + shakeImpulse.strength * 0.008);
    gsap.fromTo(
      ctx.tree.group.rotation,
      { z: amp },
      { z: 0, duration: 0.75, ease: 'elastic.out(1, 0.35)' }
    );
    gsap.fromTo(
      ctx.tree.innerTreeLight,
      { intensity: 3.6 },
      { intensity: ctx.isAnimatingDelivery ? 3.8 : 2.4, duration: 0.8 }
    );
  }, [shakeImpulse]);

  // Handle Skip Animation safely (never changes winning gift!)
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx || skipNonce === 0 || skipNonce === ctx.handledSkipNonce) return;
    ctx.handledSkipNonce = skipNonce;
    if (!ctx.isAnimatingDelivery || !assignedVisual) return;

    ctx.activeTimeline?.kill();
    ctx.activeTimeline = null;
    ctx.santa.root.visible = false;
    ctx.ambientActive = false;
    ctx.santaWave = 0;
    ctx.motesActive = false;
    ctx.moteMat.opacity = 0;
    callbacksRef.current.onPhaseChange('GIFT_REVEALED');
    callbacksRef.current.onDeliveryComplete();
  }, [skipNonce, assignedVisual]);

  // Coordinated Master GSAP Delivery Timeline:
  // Spin -> Santa arrives DURING rotation -> Winning gift stops front-center (closed) ->
  // Santa delivers same numbered gift w/ To/From tag -> Santa waves & exits skyward ->
  // ONLY THEN gift unwraps -> Greeting reveals!
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx || deliveryRunId === 0 || !assignedVisual) return;
    if (ctx.handledRunId === deliveryRunId) return;
    ctx.handledRunId = deliveryRunId;

    ctx.activeTimeline?.kill();
    ctx.ambientActive = false;
    resetGiftToSlot(ctx);
    ctx.isAnimatingDelivery = true;
    ctx.velocityY = 0;
    gsap.ticker.lagSmoothing(0);

    const gift = ctx.gifts.find((g) => g.visual.id === assignedVisual.id) ?? ctx.gifts[0];
    ctx.activeGift = gift;

    const hostRect = hostRef.current?.getBoundingClientRect();
    if (hostRect && callbacksRef.current.onSpinStart) {
      callbacksRef.current.onSpinStart(
        hostRect.left + hostRect.width * 0.5,
        hostRect.top + hostRect.height * 0.42
      );
    }

    // Prepare handwritten delivery tag for Santa's presentation
    const pTex = createPersonalGiftTagTexture(
      propsRef.current.recipientName,
      propsRef.current.senderName,
      gift.visual.number
    );
    ctx.activePersonalTex = pTex;
    gift.personalTagMat.map = pTex;
    gift.personalTagMat.needsUpdate = true;
    gift.personalTagMesh.visible = false;

    const reduced = prefersReducedMotion();
    const twoPi = Math.PI * 2;
    const targetMod = (((-gift.visual.slotIndex * SLOT_STEP_RAD) % twoPi) + twoPi) % twoPi;
    const currentMod = ((ctx.rotY % twoPi) + twoPi) % twoPi;
    const delta = ((targetMod - currentMod) + twoPi) % twoPi;
    const revolutions = reduced ? 1 : 3;
    const finalRotY = ctx.rotY + revolutions * twoPi + delta;

    // Flight splines: graceful horizontal glides behind/around tree & cleanly level hover beside gift!
    const approachCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-12.5, 4.9, -11.5),
      new THREE.Vector3(-5.2, 3.6, -6.5),
      new THREE.Vector3(4.6, 2.9, -3.2),
      new THREE.Vector3(1.8, 2.45, 2.3),
      new THREE.Vector3(-2.35, 2.2, 2.7),
      new THREE.Vector3(-2.75, 2.15, 2.95),
    ]);
    const departCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.75, 2.15, 2.95),
      new THREE.Vector3(-0.3, 2.55, 2.9),
      new THREE.Vector3(4.6, 3.65, -0.5),
      new THREE.Vector3(12.2, 5.4, -9.5),
    ]);

    const rotProxy = { rot: ctx.rotY };
    const approachProxy = { t: 0 };
    const departProxy = { t: 0 };
    const isMob = window.innerWidth < 768;

    const tl = gsap.timeline();
    ctx.activeTimeline = tl;

    // Phase: SPINNING (0s)
    tl.call(() => callbacksRef.current.onPhaseChange('SPINNING'), [], 0);

    // Shake snow loose & brighten tree
    ctx.gifts.forEach((g) => {
      tl.to(
        g.snowCap.scale,
        { x: 0.01, y: 0.01, z: 0.01, duration: reduced ? 0.3 : 0.65, ease: 'power2.in' },
        0
      );
    });
    tl.to(ctx.tree.innerTreeLight, { intensity: 4.1, duration: 0.8, ease: 'power2.out' }, 0);

    // Carousel rotation (runs across SPINNING + SANTA_APPROACHING!)
    const spinDur = reduced ? 1.4 : 6.4;
    tl.to(
      rotProxy,
      {
        rot: finalRotY,
        duration: spinDur,
        ease: reduced ? 'power2.out' : 'power3.inOut',
        onUpdate: () => {
          ctx.rotY = rotProxy.rot;
          ctx.turntable.rotation.y = rotProxy.rot;
        },
      },
      0
    );

    // Phase: SANTA_APPROACHING (starts DURING rotation!)
    const santaStart = reduced ? 0.35 : 1.7;
    const approachDur = reduced ? 1.1 : 4.9;
    tl.call(
      () => {
        callbacksRef.current.onPhaseChange('SANTA_APPROACHING');
        ctx.santa.root.scale.setScalar(isMob ? 0.56 : 0.66);
        ctx.santa.root.visible = true;
        ctx.santaGallopSpeed = 9.0;
        positionOnCurve(ctx.santa.root, approachCurve, 0, -0.06);
      },
      [],
      santaStart
    ).to(
      approachProxy,
      {
        t: 1,
        duration: approachDur,
        ease: 'sine.inOut',
        onUpdate: () => {
          positionOnCurve(
            ctx.santa.root,
            approachCurve,
            approachProxy.t,
            Math.sin(approachProxy.t * Math.PI) * -0.08
          );
        },
      },
      santaStart
    );

    // Phase: GIFT_SELECTED (winning numbered gift aligned front-center, still closed!)
    const selectedTime = Math.max(spinDur, santaStart + approachDur);
    tl.call(
      () => {
        ctx.rotY = finalRotY;
        ctx.turntable.rotation.y = finalRotY;
        callbacksRef.current.onPhaseChange('GIFT_SELECTED');
      },
      [],
      selectedTime
    )
      .to(ctx.frontSpot, { intensity: 46, duration: 0.5, ease: 'power2.out' }, selectedTime)
      .to(gift.numberTagMat, { emissiveIntensity: 0.72, duration: 0.45 }, selectedTime)
      .call(
        () => {
          ctx.revealLight.position.set(0, gift.bodyHeight + 0.35, CAROUSEL_RADIUS + 0.2);
        },
        [],
        selectedTime
      )
      .to(ctx.revealLight, { intensity: 1.6, duration: 0.45 }, selectedTime);

    ctx.gifts.forEach((g) => {
      if (g !== gift) {
        tl.to(g.bodyMat, { envMapIntensity: 0.22, duration: 0.55 }, selectedTime);
        tl.to(g.lidMat, { envMapIntensity: 0.22, duration: 0.55 }, selectedTime);
        tl.to(g.ribbonMat, { envMapIntensity: 0.3, duration: 0.55 }, selectedTime);
      }
    });

    // Phase: SANTA_DELIVERING (same single gift glides forward with handwritten To/From tag!)
    const deliverTime = selectedTime + (reduced ? 0.3 : 1.35);
    const deliverDur = reduced ? 0.65 : 1.9;
    tl.call(
      () => {
        callbacksRef.current.onPhaseChange('SANTA_DELIVERING');
        ctx.santaGallopSpeed = 3.8;
        // Reparent winning gift cleanly preserving world position (NO duplicate copy!)
        const wp = new THREE.Vector3();
        const wq = new THREE.Quaternion();
        gift.root.getWorldPosition(wp);
        gift.root.getWorldQuaternion(wq);
        ctx.scene.attach(gift.root);
        gift.root.position.copy(wp);
        gift.root.quaternion.copy(wq);
        gift.personalTagMesh.visible = true;
      },
      [],
      deliverTime
    )
      .to(
        ctx.turntable.position,
        { z: -3.2, y: -0.5, duration: deliverDur * 0.8, ease: 'power2.out' },
        deliverTime
      )
      .to(ctx.tree.innerTreeLight, { intensity: 0.75, duration: deliverDur * 0.8 }, deliverTime)
      .to(
        gift.root.position,
        { x: 0, y: 0.82, z: isMob ? 4.35 : 4.55, duration: deliverDur, ease: 'power3.out' },
        deliverTime
      )
      .to(gift.root.rotation, { x: 0.14, y: 0.18, z: 0, duration: deliverDur, ease: 'power3.out' }, deliverTime)
      .to(
        gift.root.scale,
        { x: isMob ? 1.38 : 1.54, y: isMob ? 1.38 : 1.54, z: isMob ? 1.38 : 1.54, duration: deliverDur, ease: 'power3.out' },
        deliverTime
      );

    // Phase: SANTA_DEPARTING (Santa waves right arm & flies off into sky BEFORE gift opens!)
    const departTime = deliverTime + deliverDur + (reduced ? 0.15 : 0.4);
    const waveHold = reduced ? 0.25 : 0.95;
    const flyAwayDur = reduced ? 0.6 : 1.8;

    tl.call(
      () => {
        callbacksRef.current.onPhaseChange('SANTA_DEPARTING');
        ctx.santaWave = 1.0;
        ctx.santaGallopSpeed = 5.5;
      },
      [],
      departTime
    ).to(
      departProxy,
      {
        t: 1,
        duration: flyAwayDur,
        ease: 'power2.in',
        onStart: () => {
          ctx.santaGallopSpeed = 10.5;
        },
        onUpdate: () => {
          ctx.santaWave = Math.max(0, 1 - departProxy.t * 1.4);
          positionOnCurve(ctx.santa.root, departCurve, departProxy.t, 0.08);
        },
        onComplete: () => {
          ctx.santa.root.visible = false;
          ctx.santaWave = 0;
        },
      },
      departTime + waveHold
    );

    // Phase: GIFT_UNWRAPPING (STRICTLY after Santa has completely exited!)
    const unwrapTime = departTime + waveHold + flyAwayDur + 0.15;
    tl.call(
      () => {
        callbacksRef.current.onPhaseChange('GIFT_UNWRAPPING');
        gift.personalTagMesh.visible = false;
      },
      [],
      unwrapTime
    )
      .to(gift.ribbonGroup.scale, { x: 1.15, y: 1.0, z: 1.15, duration: reduced ? 0.2 : 0.55, ease: 'power2.out' }, unwrapTime)
      .to(gift.ribbonGroup.position, { y: -0.58, duration: reduced ? 0.2 : 0.55, ease: 'power2.in' }, unwrapTime)
      .to(gift.bowGroup.position, { y: gift.bowBaseY + 0.85, duration: reduced ? 0.2 : 0.65, ease: 'power2.out' }, unwrapTime + 0.16)
      .to(gift.bowGroup.scale, { x: 1.16, y: 1.16, z: 1.16, duration: reduced ? 0.2 : 0.6 }, unwrapTime + 0.16)
      .to(gift.lidGroup.position, { y: gift.lidBaseY + 1.15, z: -0.55, duration: reduced ? 0.25 : 0.9, ease: 'power3.out' }, unwrapTime + 0.34)
      .to(gift.lidGroup.rotation, { x: -0.62, z: -0.14, duration: reduced ? 0.25 : 0.9, ease: 'power3.out' }, unwrapTime + 0.34)
      .call(
        () => {
          ctx.motesActive = true;
          const count = ctx.motePositions.length / 3;
          for (let i = 0; i < count; i++) {
            ctx.motePositions[i * 3] = (Math.random() - 0.5) * 0.72;
            ctx.motePositions[i * 3 + 1] = 1.45 + Math.random() * 0.25;
            ctx.motePositions[i * 3 + 2] = (isMob ? 4.35 : 4.55) + (Math.random() - 0.5) * 0.6;
            ctx.moteVelocities[i * 3] = (Math.random() - 0.5) * 0.65;
            ctx.moteVelocities[i * 3 + 1] = 0.75 + Math.random() * 1.15;
            ctx.moteVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
          }
          callbacksRef.current.onGoldenBurst?.(window.innerWidth * 0.5, window.innerHeight * 0.44);
          ctx.revealLight.position.set(0, 1.75, isMob ? 4.35 : 4.55);
        },
        [],
        unwrapTime + 0.48
      )
      .to(ctx.revealLight, { intensity: 7.5, duration: 0.68, ease: 'power2.out' }, unwrapTime + 0.48)
      .to(ctx.moteMat, { opacity: 0.95, duration: 0.5, ease: 'power2.out' }, unwrapTime + 0.48)
      .to(gift.root.rotation, { y: -0.04, duration: 0.75, ease: 'sine.inOut' }, unwrapTime + 0.58)
      .to(ctx.moteMat, { opacity: 0, duration: 0.55, ease: 'power2.in' }, unwrapTime + 1.18)
      .call(() => {
        ctx.isAnimatingDelivery = false;
        callbacksRef.current.onPhaseChange('GIFT_REVEALED');
        callbacksRef.current.onDeliveryComplete();
      });

    return () => {
      tl.kill();
    };
  }, [deliveryRunId, assignedVisual]);

  if (!webglOk) {
    return (
      <WebGLFallbackCarousel
        assignedGiftId={assignedGiftId}
        deliveryRunId={deliveryRunId}
        onPhaseChange={onPhaseChange}
        onDeliveryComplete={onDeliveryComplete}
      />
    );
  }

  return (
    <div
      ref={hostRef}
      data-snow-ignore="true"
      className="relative h-[clamp(330px,52vh,500px)] w-full max-w-[980px] select-none sm:h-[clamp(400px,58vh,560px)]"
      aria-label="Interactive three-dimensional Christmas gift carousel"
    />
  );
}

function WebGLFallbackCarousel({
  assignedGiftId,
  deliveryRunId,
  onPhaseChange,
  onDeliveryComplete,
}: {
  assignedGiftId: GiftId | null;
  deliveryRunId: number;
  onPhaseChange: (phase: ExperiencePhase) => void;
  onDeliveryComplete: () => void;
}) {
  useEffect(() => {
    if (deliveryRunId === 0 || !assignedGiftId) return;
    onPhaseChange('SPINNING');
    const t1 = window.setTimeout(() => onPhaseChange('SANTA_APPROACHING'), 600);
    const t2 = window.setTimeout(() => onPhaseChange('GIFT_SELECTED'), 1400);
    const t3 = window.setTimeout(() => onPhaseChange('SANTA_DELIVERING'), 2000);
    const t4 = window.setTimeout(() => onPhaseChange('SANTA_DEPARTING'), 2600);
    const t5 = window.setTimeout(() => onPhaseChange('GIFT_UNWRAPPING'), 3200);
    const t6 = window.setTimeout(() => {
      onPhaseChange('GIFT_REVEALED');
      onDeliveryComplete();
    }, 3900);
    return () => {
      [t1, t2, t3, t4, t5, t6].forEach(window.clearTimeout);
    };
  }, [deliveryRunId, assignedGiftId, onPhaseChange, onDeliveryComplete]);

  return (
    <div className="mx-auto grid max-w-md grid-cols-5 gap-3 px-4 py-6">
      {GIFT_WRAPPINGS.map((g) => (
        <div
          key={g.id}
          className={`relative flex aspect-square items-center justify-center rounded-xl border transition ${
            assignedGiftId === g.id
              ? 'scale-110 border-[#D4AF75] shadow-[0_0_24px_rgba(212,175,117,0.45)]'
              : 'border-[#D4AF75]/30'
          }`}
          style={{
            background: `linear-gradient(145deg, ${g.wrapLight}, ${g.wrapBase}, ${g.wrapDark})`,
          }}
        >
          <div className="absolute inset-x-0 h-2" style={{ backgroundColor: g.ribbonBase }} />
          <div className="absolute inset-y-0 w-2" style={{ backgroundColor: g.ribbonBase }} />
          <span className="relative z-10 rounded bg-[#D4AF75] px-1.5 py-0.5 text-[10px] font-bold text-[#1E140B]">
            {g.number}
          </span>
        </div>
      ))}
    </div>
  );
}
