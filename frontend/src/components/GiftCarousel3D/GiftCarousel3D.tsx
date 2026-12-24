import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import * as THREE from 'three';
import { GIFT_WRAPPINGS, type GiftId, type GiftWrappingVisual } from '../../config/gifts';
import { prefersReducedMotion } from '../../utils/device';
import {
  createGoldenMoteTexture,
  createLuxuryEnvMap,
  createSnowTexture,
  createWrappingMaps,
} from './textures';

interface GiftCarousel3DProps {
  openedGifts: GiftId[];
  spinTarget: { giftId: GiftId; slotIndex: number; requestId: string } | null;
  unwrapping: boolean;
  onSpinStart?: (centerX: number, centerY: number) => void;
  onSpinComplete: (result: { giftId: GiftId; slotIndex: number; requestId: string }) => void;
  onUnwrapComplete: () => void;
  onGoldenBurst?: (centerX: number, centerY: number) => void;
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
  sealMesh: THREE.Mesh;
  innerGlowLight: THREE.PointLight;
  baseAngle: number;
  baseRadius: number;
  lidBaseY: number;
  bowBaseY: number;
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

/**
 * Builds a single distinctly-proportioned luxury 3D gift box with bevelled lid,
 * crossed satin ribbons, sculpted 4-loop couture bow, snow dusting & antique seal.
 */
function buildGiftAssembly(
  visual: GiftWrappingVisual,
  snowMat: THREE.MeshStandardMaterial,
  sealMat: THREE.MeshStandardMaterial,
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

  const { map, bumpMap } = createWrappingMaps(
    visual.wrapBase,
    visual.wrapLight,
    visual.wrapDark,
    visual.texture
  );
  texturesToDispose.push(map, bumpMap);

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
  materialsToDispose.push(bodyMat, lidMat, ribbonMat, darkInsideMat);

  const root = new THREE.Group();

  // Body
  const bodyGeo = isRound
    ? new THREE.CylinderGeometry(w * 0.5, w * 0.5, h, 36)
    : new THREE.BoxGeometry(w, h, d);
  geometriesToDispose.push(bodyGeo);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.position.y = h * 0.5;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  // Subtle dark recessed interior cavity (visible only when lid lifts!)
  const innerGeo = isRound
    ? new THREE.CylinderGeometry(w * 0.44, w * 0.44, 0.03, 28)
    : new THREE.BoxGeometry(w * 0.88, 0.03, d * 0.88);
  geometriesToDispose.push(innerGeo);
  const innerPlate = new THREE.Mesh(innerGeo, darkInsideMat);
  innerPlate.position.y = h + 0.002;
  root.add(innerPlate);

  // Warm gold interior light (intensifies during gift unwrapping!)
  const innerGlowLight = new THREE.PointLight('#F2CFA0', 0, 5.2, 1.8);
  innerGlowLight.position.set(0, h + 0.18, 0);
  root.add(innerGlowLight);

  // Crossed Satin Ribbon Group on Body (slides off gently on unwrapping)
  const ribbonGroup = new THREE.Group();
  if (isRound) {
    const rBand1 = new THREE.BoxGeometry(w + ribbonThick * 1.9, h + 0.005, ribbonW);
    const rBand2 = new THREE.BoxGeometry(ribbonW, h + 0.005, w + ribbonThick * 1.9);
    geometriesToDispose.push(rBand1, rBand2);
    const m1 = new THREE.Mesh(rBand1, ribbonMat);
    const m2 = new THREE.Mesh(rBand2, ribbonMat);
    m1.position.y = h * 0.5;
    m2.position.y = h * 0.5;
    m1.castShadow = true;
    m2.castShadow = true;
    ribbonGroup.add(m1, m2);
  } else {
    const rBandX = new THREE.BoxGeometry(w + ribbonThick * 1.8, h + 0.004, ribbonW);
    const rBandZ = new THREE.BoxGeometry(ribbonW, h + 0.004, d + ribbonThick * 1.8);
    geometriesToDispose.push(rBandX, rBandZ);
    const mX = new THREE.Mesh(rBandX, ribbonMat);
    const mZ = new THREE.Mesh(rBandZ, ribbonMat);
    mX.position.y = h * 0.5;
    mZ.position.y = h * 0.5;
    mX.castShadow = true;
    mZ.castShadow = true;
    ribbonGroup.add(mX, mZ);
  }
  root.add(ribbonGroup);

  // Overhanging Beveled Lid Group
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

  // Lid ribbon cross straps
  const lr1Geo = new THREE.BoxGeometry((isRound ? w : w) + lidPad * 2 + ribbonThick * 1.5, lidH + 0.012, ribbonW);
  const lr2Geo = new THREE.BoxGeometry(ribbonW, lidH + 0.012, (isRound ? w : d) + lidPad * 2 + ribbonThick * 1.5);
  geometriesToDispose.push(lr1Geo, lr2Geo);
  const lr1 = new THREE.Mesh(lr1Geo, ribbonMat);
  const lr2 = new THREE.Mesh(lr2Geo, ribbonMat);
  lr1.position.y = lidH * 0.5 + 0.004;
  lr2.position.y = lidH * 0.5 + 0.004;
  lidGroup.add(lr1, lr2);

  // Delicate snow cushion resting naturally on lid corner
  const snowGeo = new THREE.SphereGeometry(Math.min(w, d) * 0.24, 14, 10);
  geometriesToDispose.push(snowGeo);
  const snowCap = new THREE.Mesh(snowGeo, snowMat);
  snowCap.scale.set(1.25, 0.24, 0.9);
  snowCap.position.set(w * 0.2, lidH + 0.015, d * 0.16);
  snowCap.receiveShadow = true;
  lidGroup.add(snowCap);

  root.add(lidGroup);

  // Sculpted 4-loop couture satin bow (separate group so it can gently separate on unwrap!)
  const bowGroup = new THREE.Group();
  const bowBaseY = lidBaseY + lidH + 0.012;
  bowGroup.position.y = bowBaseY;

  const loopRadius = Math.min(w, d) * 0.14;
  const loopGeo = new THREE.TorusGeometry(loopRadius, loopRadius * 0.34, 10, 20);
  geometriesToDispose.push(loopGeo);
  const loopAngles = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5];
  loopAngles.forEach((ang, idx) => {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    const tilt = idx % 2 === 0 ? 0.45 : 0.6;
    loop.scale.set(1.38, 0.72, 0.58);
    loop.position.set(Math.cos(ang) * loopRadius * 1.15, loopRadius * 0.52, Math.sin(ang) * loopRadius * 1.15);
    loop.rotation.y = -ang;
    loop.rotation.z = tilt;
    loop.castShadow = true;
    bowGroup.add(loop);
  });

  // Bow center satin knot
  const knotGeo = new THREE.SphereGeometry(loopRadius * 0.48, 12, 10);
  geometriesToDispose.push(knotGeo);
  const knot = new THREE.Mesh(knotGeo, ribbonMat);
  knot.scale.set(1.1, 0.78, 1.1);
  knot.position.y = loopRadius * 0.45;
  bowGroup.add(knot);

  // Draped ribbon tails over front corner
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

  // Discreet antique-gold wax seal pin indicating already-opened status in current cycle
  const sealGeo = new THREE.CylinderGeometry(0.085, 0.09, 0.024, 18);
  geometriesToDispose.push(sealGeo);
  const sealMesh = new THREE.Mesh(sealGeo, sealMat);
  sealMesh.rotation.x = Math.PI * 0.5;
  sealMesh.position.set(0, h * 0.55, (isRound ? w * 0.5 : d * 0.5) + 0.026);
  sealMesh.visible = false;
  root.add(sealMesh);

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
    sealMesh,
    innerGlowLight,
    baseAngle: visual.slotIndex * SLOT_STEP_RAD,
    baseRadius: CAROUSEL_RADIUS,
    lidBaseY,
    bowBaseY,
  };
}

/**
 * Creates a realistic fluted alpine fir bough tier geometry with organic branch
 * tips and vertex-colored deep forest interior -> frosted snow-dusted outer tips.
 */
function createOrganicFirTierGeometry(radius: number, height: number, branchCount: number, seed: number): THREE.BufferGeometry {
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
    const normH = (y + height * 0.5) / height; // 0 = bottom, 1 = apex

    if (r > 0.02) {
      const ang = Math.atan2(z, x);
      const flute = Math.sin(ang * branchCount + seed) * 0.5 + 0.5;
      const irregularity = 0.92 + Math.sin(ang * 5.0 + seed * 1.7) * 0.09;
      const skirtFlare = (1 - normH) * 0.22 * (flute - 0.35);
      const scale = irregularity + skirtFlare;
      pos.setX(i, x * scale);
      pos.setZ(i, z * scale);
      // Slight graceful downward droop at outer branch tips
      pos.setY(i, y - (1 - normH) * flute * 0.09);

      tmpColor.copy(deepPine).lerp(outerPine, 0.35 + normH * 0.45);
      const snowMix = Math.pow(flute, 2.2) * (0.18 + normH * 0.32) * (normH > 0.22 ? 1 : 0.45);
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

/**
 * Builds an understated, realistic alpine evergreen centerpiece Christmas tree
 * with organic fluted snow-dusted fir tiers, micro champagne fairy lights & burgundy/gold baubles.
 */
function buildCenterpieceTree(
  _snowMat: THREE.MeshStandardMaterial,
  geometriesToDispose: THREE.BufferGeometry[],
  materialsToDispose: THREE.Material[]
): { group: THREE.Group; innerTreeLight: THREE.PointLight; fairyMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();

  const barkMat = new THREE.MeshStandardMaterial({ color: '#281C15', roughness: 0.96 });
  const firMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.04,
    flatShading: false,
  });
  const goldOrnMat = new THREE.MeshStandardMaterial({ color: '#D4AF75', metalness: 0.88, roughness: 0.22 });
  const burgOrnMat = new THREE.MeshStandardMaterial({ color: '#6E1828', metalness: 0.55, roughness: 0.24 });
  const fairyMat = new THREE.MeshStandardMaterial({
    color: '#FFF1CF',
    emissive: '#E5BF78',
    emissiveIntensity: 1.55,
    roughness: 0.2,
  });
  materialsToDispose.push(barkMat, firMat, goldOrnMat, burgOrnMat, fairyMat);

  // Trunk
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.22, 1.0, 12);
  geometriesToDispose.push(trunkGeo);
  const trunk = new THREE.Mesh(trunkGeo, barkMat);
  trunk.position.y = 0.5;
  trunk.castShadow = true;
  group.add(trunk);

  // 8 sculpted organic fluted snow-dusted alpine fir tiers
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

  // Instanced warm champagne micro fairy lights spiraling elegantly up the tree
  const lightCount = 92;
  const bulbGeo = new THREE.SphereGeometry(0.028, 8, 8);
  geometriesToDispose.push(bulbGeo);
  const bulbs = new THREE.InstancedMesh(bulbGeo, fairyMat, lightCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < lightCount; i++) {
    const u = i / (lightCount - 1);
    const y = 0.65 + u * 2.86;
    const rad = (1.36 * (1 - u * 0.85)) + 0.04;
    const ang = u * Math.PI * 13.5 + (i % 3) * 0.22;
    dummy.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
    const sc = 0.78 + (i % 4) * 0.14;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
  }
  bulbs.instanceMatrix.needsUpdate = true;
  group.add(bulbs);

  // Understated matte gold & deep burgundy glass baubles
  const ornGeo = new THREE.SphereGeometry(0.072, 12, 12);
  geometriesToDispose.push(ornGeo);
  const ornCount = 24;
  for (let i = 0; i < ornCount; i++) {
    const u = (i + 0.5) / ornCount;
    const y = 0.75 + u * 2.28;
    const rad = 1.24 * (1 - u * 0.78) + 0.04;
    const ang = i * 2.399; // golden angle spacing
    const m = new THREE.Mesh(ornGeo, i % 2 === 0 ? goldOrnMat : burgOrnMat);
    m.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
    m.castShadow = true;
    group.add(m);
  }

  // Sculpted sleek champagne-brass star finial (never a bulky cartoon star!)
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

export function GiftCarousel3D({
  openedGifts,
  spinTarget,
  unwrapping,
  onSpinStart,
  onSpinComplete,
  onUnwrapComplete,
  onGoldenBurst,
}: GiftCarousel3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglOk, setWebglOk] = useState(true);
  const openedSet = useMemo(() => new Set(openedGifts), [openedGifts]);

  // Refs synced to Three.js animation loop without React re-renders
  const sceneCtxRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    turntable: THREE.Group;
    tree: { group: THREE.Group; innerTreeLight: THREE.PointLight; fairyMat: THREE.MeshStandardMaterial };
    gifts: GiftAssembly[];
    frontSpot: THREE.SpotLight;
    motePoints: THREE.Points;
    motePositions: Float32Array;
    moteVelocities: Float32Array;
    moteMat: THREE.PointsMaterial;
    motesActive: boolean;
    moteOrigin: THREE.Vector3;
    rotY: number;
    velocityY: number;
    isSpinning: boolean;
    isUnwrapping: boolean;
    dragActive: boolean;
    unwrappedGift: GiftAssembly | null;
    handledSpinId: string | null;
    handledUnwrapId: string | null;
  } | null>(null);

  const callbacksRef = useRef({ onSpinStart, onSpinComplete, onUnwrapComplete, onGoldenBurst });
  useEffect(() => {
    callbacksRef.current = { onSpinStart, onSpinComplete, onUnwrapComplete, onGoldenBurst };
  }, [onSpinStart, onSpinComplete, onUnwrapComplete, onGoldenBurst]);

  // Sync opened wax-seal badges on the 3D gift boxes
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx) return;
    ctx.gifts.forEach((g) => {
      g.sealMesh.visible = openedSet.has(g.visual.id);
    });
  }, [openedSet]);

  // Initialize Three.js PBR 3D scene once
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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.6 : 2));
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

    const camera = new THREE.PerspectiveCamera(isMobile ? 42 : 36, width / height, 0.1, 60);
    camera.position.set(0, isMobile ? 2.85 : 2.65, isMobile ? 12.1 : 10.25);
    camera.lookAt(0, 1.05, 0);

    // Cinematic 3-point winter lighting
    const hemi = new THREE.HemisphereLight('#8CB2DC', '#0C1524', 0.85);
    scene.add(hemi);

    const moonKey = new THREE.DirectionalLight('#C8DCF2', 1.25);
    moonKey.position.set(5.5, 9.2, 4.2);
    moonKey.castShadow = true;
    moonKey.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
    moonKey.shadow.camera.near = 2;
    moonKey.shadow.camera.far = 22;
    const sBound = 4.6;
    moonKey.shadow.camera.left = -sBound;
    moonKey.shadow.camera.right = sBound;
    moonKey.shadow.camera.top = sBound;
    moonKey.shadow.camera.bottom = -sBound;
    moonKey.shadow.bias = -0.0005;
    scene.add(moonKey);

    // Warm champagne front spotlight highlighting the front-center gift!
    // (Single shadow pass on moonKey keeps Android smartphones silky smooth.)
    const frontSpot = new THREE.SpotLight('#F3D9A4', 24, 22, Math.PI * 0.24, 0.65, 1.35);
    frontSpot.position.set(0.6, 5.2, 6.4);
    frontSpot.target.position.set(0, 0.65, CAROUSEL_RADIUS);
    frontSpot.castShadow = false;
    scene.add(frontSpot, frontSpot.target);

    // Subtle cool rim backlight outlining silhouettes against the winter night
    const rimBack = new THREE.DirectionalLight('#6A98CC', 0.82);
    rimBack.position.set(-4.5, 3.6, -6.5);
    scene.add(rimBack);

    // Turntable platform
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
    const sealMat = new THREE.MeshStandardMaterial({
      color: '#D4AF75',
      metalness: 0.86,
      roughness: 0.22,
      emissive: '#6E4C1B',
      emissiveIntensity: 0.28,
    });
    materialsToDispose.push(snowMat, plinthMat, brassTrimMat, sealMat);

    // Dark beveled stone/metal circular stage base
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

    // Centerpiece Christmas tree
    const tree = buildCenterpieceTree(snowMat, geometriesToDispose, materialsToDispose);
    tree.group.position.y = 0.04;
    turntable.add(tree.group);

    // Exact 10 luxury gifts arranged radially at 36° intervals
    const gifts: GiftAssembly[] = GIFT_WRAPPINGS.map((visual) => {
      const assembly = buildGiftAssembly(
        visual,
        snowMat,
        sealMat,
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
      assembly.sealMesh.visible = openedSet.has(visual.id);
      turntable.add(assembly.root);
      return assembly;
    });

    // Subtle rising golden motes for unwrapping sequence
    const moteCount = 65;
    const motePositions = new Float32Array(moteCount * 3);
    const moteVelocities = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePositions[i * 3] = 0;
      motePositions[i * 3 + 1] = -20;
      motePositions[i * 3 + 2] = 0;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
    const moteTex = createGoldenMoteTexture();
    texturesToDispose.push(moteTex);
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
      frontSpot,
      motePoints,
      motePositions,
      moteVelocities,
      moteMat,
      motesActive: false,
      moteOrigin: new THREE.Vector3(0, 1.3, 4.4),
      rotY: 0,
      velocityY: 0,
      isSpinning: false,
      isUnwrapping: false,
      dragActive: false,
      unwrappedGift: null as GiftAssembly | null,
      handledSpinId: null as string | null,
      handledUnwrapId: null as string | null,
    };
    sceneCtxRef.current = ctxObj;

    // Direct touch/mouse drag exploration (never influences backend selection!)
    let lastDragX = 0;
    let lastDragTs = 0;
    const onPointerDown = (e: PointerEvent) => {
      if (ctxObj.isSpinning || ctxObj.isUnwrapping) return;
      ctxObj.dragActive = true;
      lastDragX = e.clientX;
      lastDragTs = performance.now();
      ctxObj.velocityY = 0;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!ctxObj.dragActive || ctxObj.isSpinning || ctxObj.isUnwrapping) return;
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
      camera.position.set(0, mob ? 2.85 : 2.65, mob ? 12.1 : 10.25);
      camera.lookAt(0, 1.05, 0);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mob ? 1.6 : 2));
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

      // Subtle living ambient idle breathing on tree lights
      tree.fairyMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 1.8) * 0.22;

      if (!ctxObj.isSpinning && !ctxObj.isUnwrapping) {
        if (!ctxObj.dragActive) {
          if (Math.abs(ctxObj.velocityY) > 0.002) {
            ctxObj.rotY += ctxObj.velocityY * dt;
            ctxObj.velocityY *= Math.pow(0.18, dt);
          } else if (!prefersReducedMotion()) {
            // Very serene slow showcase orbit
            ctxObj.rotY += dt * 0.11;
          }
        }
        turntable.rotation.y = ctxObj.rotY;
      }

      // Animate rising golden motes during gift unwrapping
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
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVis);
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
      renderer.dispose();
      if (domEl.parentNode === host) host.removeChild(domEl);
      sceneCtxRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Trigger precision 3D carousel spin when backend returns winning gift
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx || !spinTarget || unwrapping) return;
    if (ctx.handledSpinId === spinTarget.requestId) return;
    ctx.handledSpinId = spinTarget.requestId;
    ctx.isSpinning = true;
    ctx.velocityY = 0;
    gsap.ticker.lagSmoothing(0);

    const hostRect = hostRef.current?.getBoundingClientRect();
    if (hostRect && callbacksRef.current.onSpinStart) {
      callbacksRef.current.onSpinStart(
        hostRect.left + hostRect.width * 0.5,
        hostRect.top + hostRect.height * 0.42
      );
    }

    // Gently shake loose snow caps on gifts & illuminate tree slightly
    ctx.gifts.forEach((g) => {
      gsap.to(g.snowCap.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.55, ease: 'power2.in' });
    });
    gsap.to(ctx.tree.innerTreeLight, { intensity: 4.0, duration: 0.7, ease: 'power2.out' });

    // Compute exact angle bringing slotIndex to front-center (+Z)
    const twoPi = Math.PI * 2;
    const targetMod = (((-spinTarget.slotIndex * SLOT_STEP_RAD) % twoPi) + twoPi) % twoPi;
    const currentMod = ((ctx.rotY % twoPi) + twoPi) % twoPi;
    const delta = ((targetMod - currentMod) + twoPi) % twoPi;
    const reduced = prefersReducedMotion();
    const revolutions = reduced ? 1 : 3;
    const finalRotY = ctx.rotY + revolutions * twoPi + delta;

    const proxy = { rot: ctx.rotY };
    gsap.to(proxy, {
      rot: finalRotY,
      duration: reduced ? 1.0 : 4.5,
      ease: reduced ? 'power2.out' : 'power3.inOut',
      onUpdate: () => {
        ctx.rotY = proxy.rot;
        ctx.turntable.rotation.y = proxy.rot;
      },
      onComplete: () => {
        ctx.rotY = finalRotY;
        ctx.turntable.rotation.y = finalRotY;

        // Soft golden spotlight onto the selected gift; subtly dim remaining 9 gifts
        gsap.to(ctx.frontSpot, { intensity: 42, duration: 0.55, ease: 'power2.out' });
        ctx.gifts.forEach((g) => {
          if (g.visual.slotIndex === spinTarget.slotIndex) {
            gsap.to(g.innerGlowLight, { intensity: 1.4, duration: 0.5 });
          } else {
            gsap.to(g.bodyMat, { envMapIntensity: 0.25, duration: 0.5 });
            gsap.to(g.lidMat, { envMapIntensity: 0.25, duration: 0.5 });
            gsap.to(g.ribbonMat, { envMapIntensity: 0.35, duration: 0.5 });
          }
        });

        window.setTimeout(() => {
          ctx.isSpinning = false;
          callbacksRef.current.onSpinComplete(spinTarget);
        }, reduced ? 280 : 800);
      },
    });
  }, [spinTarget, unwrapping]);

  // Trigger true-3D gift unwrapping animation!
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx || !unwrapping || !spinTarget) return;
    if (ctx.handledUnwrapId === spinTarget.requestId) return;
    ctx.handledUnwrapId = spinTarget.requestId;
    ctx.isUnwrapping = true;

    const gift = ctx.gifts.find((g) => g.visual.id === spinTarget.giftId) ?? ctx.gifts[0];
    ctx.unwrappedGift = gift;
    gift.sealMesh.visible = false;

    // Reparent selected gift into scene root preserving world transform so it glides forward cleanly!
    const worldPos = new THREE.Vector3();
    const worldQuat = new THREE.Quaternion();
    gift.root.getWorldPosition(worldPos);
    gift.root.getWorldQuaternion(worldQuat);
    ctx.scene.attach(gift.root);
    gift.root.position.copy(worldPos);
    gift.root.quaternion.copy(worldQuat);

    const reduced = prefersReducedMotion();
    const tl = gsap.timeline();

    // Softly push turntable & tree back into atmospheric darkness
    tl.to(ctx.turntable.position, { z: -3.2, y: -0.5, duration: reduced ? 0.3 : 1.0, ease: 'power3.out' }, 0)
      .to(ctx.tree.innerTreeLight, { intensity: 0.6, duration: 0.9, ease: 'power2.out' }, 0)
      .to(ctx.frontSpot, { intensity: 34, duration: 0.8 }, 0)
      // Move winning gift smoothly to center stage facing camera
      .to(
        gift.root.position,
        { x: 0, y: 0.85, z: 4.55, duration: reduced ? 0.35 : 1.15, ease: 'power3.out' },
        0
      )
      .to(
        gift.root.rotation,
        { x: 0.14, y: 0.24, z: 0, duration: reduced ? 0.35 : 1.15, ease: 'power3.out' },
        0
      )
      .to(
        gift.root.scale,
        { x: 1.55, y: 1.55, z: 1.55, duration: reduced ? 0.35 : 1.15, ease: 'power3.out' },
        0
      )
      // 1) Satin ribbon loosens & slides outward
      .to(
        gift.ribbonGroup.scale,
        { x: 1.14, y: 1.0, z: 1.14, duration: reduced ? 0.2 : 0.55, ease: 'power2.out' },
        reduced ? '+=0.1' : '+=0.15'
      )
      .to(
        gift.ribbonGroup.position,
        { y: -0.55, duration: reduced ? 0.2 : 0.5, ease: 'power2.in' },
        '<'
      )
      // 2) Bow lifts gently & separates
      .to(
        gift.bowGroup.position,
        { y: gift.bowBaseY + 0.85, duration: reduced ? 0.2 : 0.65, ease: 'power2.out' },
        '-=0.35'
      )
      .to(
        gift.bowGroup.scale,
        { x: 1.18, y: 1.18, z: 1.18, duration: reduced ? 0.2 : 0.6 },
        '<'
      )
      // 3) Box lid slowly tilts open and rises
      .to(
        gift.lidGroup.position,
        { y: gift.lidBaseY + 1.15, z: -0.55, duration: reduced ? 0.25 : 0.95, ease: 'power3.out' },
        '-=0.45'
      )
      .to(
        gift.lidGroup.rotation,
        { x: -0.62, z: -0.14, duration: reduced ? 0.25 : 0.95, ease: 'power3.out' },
        '<'
      )
      // 4) Warm golden light blooms inside cavity + gentle rising golden motes
      .call(() => {
        ctx.motesActive = true;
        const count = ctx.motePositions.length / 3;
        for (let i = 0; i < count; i++) {
          ctx.motePositions[i * 3] = (Math.random() - 0.5) * 0.72;
          ctx.motePositions[i * 3 + 1] = 1.45 + Math.random() * 0.25;
          ctx.motePositions[i * 3 + 2] = 4.55 + (Math.random() - 0.5) * 0.6;
          ctx.moteVelocities[i * 3] = (Math.random() - 0.5) * 0.65;
          ctx.moteVelocities[i * 3 + 1] = 0.75 + Math.random() * 1.15;
          ctx.moteVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
        }
        callbacksRef.current.onGoldenBurst?.(window.innerWidth * 0.5, window.innerHeight * 0.44);
      })
      .to(gift.innerGlowLight, { intensity: 7.5, duration: 0.7, ease: 'power2.out' }, '<')
      .to(ctx.moteMat, { opacity: 0.95, duration: 0.55, ease: 'power2.out' }, '<')
      .to(gift.root.rotation, { y: -0.06, duration: 0.75, ease: 'sine.inOut' }, '-=0.2')
      .to(ctx.moteMat, { opacity: 0, duration: 0.6, ease: 'power2.in' }, '+=0.18')
      .call(() => {
        callbacksRef.current.onUnwrapComplete();
      });

    return () => {
      tl.kill();
    };
  }, [unwrapping, spinTarget]);

  // Reset carousel seamlessly when returning from greeting card ("Discover Another Gift")
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx || unwrapping || !ctx.unwrappedGift) return;
    const gift = ctx.unwrappedGift;
    ctx.unwrappedGift = null;
    ctx.isUnwrapping = false;
    ctx.motesActive = false;

    // Reattach gift cleanly back into its carousel slot
    ctx.turntable.attach(gift.root);
    const ang = gift.baseAngle;
    gift.root.position.set(Math.sin(ang) * gift.baseRadius, 0.04, Math.cos(ang) * gift.baseRadius);
    gift.root.rotation.set(0, ang, 0);
    gift.root.scale.set(1, 1, 1);
    gift.lidGroup.position.set(0, gift.lidBaseY, 0);
    gift.lidGroup.rotation.set(0, 0, 0);
    gift.ribbonGroup.position.set(0, 0, 0);
    gift.ribbonGroup.scale.set(1, 1, 1);
    gift.bowGroup.position.set(0, gift.bowBaseY, 0);
    gift.bowGroup.scale.set(1, 1, 1);
    gift.innerGlowLight.intensity = 0;
    gift.sealMesh.visible = openedSet.has(gift.visual.id);

    ctx.gifts.forEach((g) => {
      gsap.to(g.snowCap.scale, { x: 1.25, y: 0.24, z: 0.9, duration: 1.0, ease: 'power2.out' });
      gsap.to(g.bodyMat, { envMapIntensity: g.visual.metalness > 0.4 ? 1.35 : 0.72, duration: 0.6 });
      gsap.to(g.lidMat, { envMapIntensity: g.visual.metalness > 0.4 ? 1.35 : 0.72, duration: 0.6 });
      gsap.to(g.ribbonMat, { envMapIntensity: 1.25, duration: 0.6 });
    });
    gsap.to(ctx.turntable.position, { z: 0, y: 0, duration: 0.85, ease: 'power3.out' });
    gsap.to(ctx.tree.innerTreeLight, { intensity: 2.4, duration: 0.8 });
    gsap.to(ctx.frontSpot, { intensity: 24, duration: 0.8 });
    ctx.moteMat.opacity = 0;
  }, [unwrapping, openedSet]);

  if (!webglOk) {
    // Graceful lightweight fallback for devices without WebGL support
    return (
      <WebGLFallbackCarousel
        openedSet={openedSet}
        spinTarget={spinTarget}
        onSpinComplete={onSpinComplete}
        unwrapping={unwrapping}
        onUnwrapComplete={onUnwrapComplete}
      />
    );
  }

  return (
    <div
      ref={hostRef}
      data-snow-ignore="true"
      className="relative h-[clamp(330px,52vh,500px)] w-full max-w-[960px] select-none sm:h-[clamp(400px,58vh,560px)]"
      aria-label="Interactive three-dimensional Christmas gift carousel"
    />
  );
}

function WebGLFallbackCarousel({
  openedSet,
  spinTarget,
  onSpinComplete,
  unwrapping,
  onUnwrapComplete,
}: {
  openedSet: Set<GiftId>;
  spinTarget: { giftId: GiftId; slotIndex: number; requestId: string } | null;
  onSpinComplete: (r: { giftId: GiftId; slotIndex: number; requestId: string }) => void;
  unwrapping: boolean;
  onUnwrapComplete: () => void;
}) {
  useEffect(() => {
    if (!spinTarget || unwrapping) return;
    const t = window.setTimeout(() => onSpinComplete(spinTarget), 1400);
    return () => window.clearTimeout(t);
  }, [spinTarget, unwrapping, onSpinComplete]);

  useEffect(() => {
    if (!unwrapping) return;
    const t = window.setTimeout(onUnwrapComplete, 900);
    return () => window.clearTimeout(t);
  }, [unwrapping, onUnwrapComplete]);

  return (
    <div className="mx-auto grid max-w-md grid-cols-5 gap-3 px-4 py-6">
      {GIFT_WRAPPINGS.map((g) => (
        <div
          key={g.id}
          className={`relative flex aspect-square items-center justify-center rounded-xl border transition ${
            spinTarget?.giftId === g.id
              ? 'scale-110 border-[#D4AF75] shadow-[0_0_24px_rgba(212,175,117,0.45)]'
              : 'border-[#D4AF75]/30'
          }`}
          style={{ background: `linear-gradient(145deg, ${g.wrapLight}, ${g.wrapBase}, ${g.wrapDark})` }}
        >
          <div className="absolute inset-x-0 h-2" style={{ backgroundColor: g.ribbonBase }} />
          <div className="absolute inset-y-0 w-2" style={{ backgroundColor: g.ribbonBase }} />
          {openedSet.has(g.id) && (
            <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full border border-white/60 bg-[#D4AF75]" />
          )}
        </div>
      ))}
    </div>
  );
}
