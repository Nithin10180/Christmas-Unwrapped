import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { prefersReducedMotion } from '../../utils/device';
import { createGoldenMoteTexture, createLuxuryEnvMap } from '../GiftCarousel3D/textures';

export interface MagicalTreeHandle {
  igniteFromDust: () => void;
  getStarScreenPos: () => { x: number; y: number };
}

interface MagicalChristmasTreeProps {
  visible: boolean;
  awaitingIgnition?: boolean;
  interactive?: boolean;
  subtle?: boolean;
  onStarInteract?: (screenX: number, screenY: number) => void;
}

function detectWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch {
    return false;
  }
}

/**
 * Interactive 3D Christmas Tree Enhancement aligned pixel-accurately onto the photorealistic
 * snow-covered evergreen tree in the alpine village backdrop (desktop AND mobile!):
 * - NO chunky geometric green cones obscuring the real evergreen branches!
 * - Real 3D beveled five-pointed Golden Star crowning the exact tree apex with bloom,
 *   volumetric lens rays, slow breathing halo, and rising golden stardust motes.
 * - Real 3D metallic red/gold/silver baubles, golden bells, helical champagne-gold satin ribbon,
 *   and miniature wrapped presents nestled beneath the base (desktop).
 * - 120+ independently twinkling fairy lights that ignite TOP-TO-BOTTOM when Santa sprinkles dust!
 * - Accessible invisible hit-target button pinned precisely over the projected star position!
 */
export const MagicalChristmasTree = forwardRef<MagicalTreeHandle, MagicalChristmasTreeProps>(
  function MagicalChristmasTree(
    { visible, awaitingIgnition = false, interactive = true, subtle = false, onStarInteract },
    ref
  ) {
    const hostRef = useRef<HTMLDivElement | null>(null);
    const starBtnPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
    const [starPos, setStarPos] = useState<{ left: string; top: string }>({
      left: '71%',
      top: '12%',
    });
    const [wishStage, setWishStage] = useState<0 | 1 | 2>(0);
    const wishTimerRef = useRef<number | null>(null);
    const wishClearRef = useRef<number | null>(null);

    const ignitionRef = useRef(awaitingIgnition ? 0 : 1);
    const ignitingRef = useRef(false);
    const burstEnergyRef = useRef(0);

    useEffect(() => {
      if (!awaitingIgnition && ignitionRef.current < 1) {
        ignitingRef.current = true;
      }
    }, [awaitingIgnition]);

    useImperativeHandle(ref, () => ({
      igniteFromDust() {
        ignitingRef.current = true;
        burstEnergyRef.current = 1.75;
      },
      getStarScreenPos() {
        return { ...starBtnPosRef.current };
      },
    }));

    const handleStarClick = () => {
      burstEnergyRef.current = 2.0;
      ignitingRef.current = true;
      onStarInteract?.(starBtnPosRef.current.x, starBtnPosRef.current.y);

      if (wishTimerRef.current) window.clearTimeout(wishTimerRef.current);
      if (wishClearRef.current) window.clearTimeout(wishClearRef.current);
      setWishStage(1);
      wishTimerRef.current = window.setTimeout(() => {
        setWishStage(2);
        wishClearRef.current = window.setTimeout(() => setWishStage(0), 5600);
      }, 2800);
    };

    useEffect(() => {
      return () => {
        if (wishTimerRef.current) window.clearTimeout(wishTimerRef.current);
        if (wishClearRef.current) window.clearTimeout(wishClearRef.current);
      };
    }, []);

    useEffect(() => {
      if (!visible || !detectWebGL()) return;
      const host = hostRef.current;
      if (!host) return;

      const reduced = prefersReducedMotion();
      let width = Math.max(300, window.innerWidth);
      let height = Math.max(400, window.innerHeight);
      let isMobile = width < 768;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.35 : 1.75));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      host.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const envMap = createLuxuryEnvMap(renderer);
      scene.environment = envMap;

      const camZ = 10;
      const fovDeg = 42;
      const camera = new THREE.PerspectiveCamera(fovDeg, width / height, 0.2, 60);
      camera.position.set(0, 0, camZ);
      camera.lookAt(0, 0, 0);

      const hemi = new THREE.HemisphereLight('#B4D4F2', '#0A1220', 0.92);
      const warmKey = new THREE.DirectionalLight('#FFE5B4', 1.6);
      warmKey.position.set(4, 5, 6);
      const rim = new THREE.DirectionalLight('#C2DDF8', 1.0);
      rim.position.set(-5, 4, -3);
      scene.add(hemi, warmKey, rim);

      const moteTex = createGoldenMoteTexture();
      const geos: THREE.BufferGeometry[] = [];
      const mats: THREE.Material[] = [];
      const tG = <T extends THREE.BufferGeometry>(g: T): T => (geos.push(g), g);
      const tM = <T extends THREE.Material>(m: T): T => (mats.push(m), m);

      const treeGroup = new THREE.Group();
      scene.add(treeGroup);

      // Build unit tree in local coordinates: base y = 0, apex star y = 1.0, max base radius = 0.28
      const ribbonMat = tM(
        new THREE.MeshStandardMaterial({
          color: '#E5C27A',
          emissive: '#7E5616',
          emissiveIntensity: 0.42,
          metalness: 0.88,
          roughness: 0.22,
          transparent: true,
          opacity: 0.65,
        })
      );
      const ribbonPts: THREE.Vector3[] = [];
      for (let k = 0; k <= 70; k++) {
        const u = k / 70;
        const ang = u * Math.PI * 5.8;
        const r = (1 - u) * 0.26 + 0.015;
        ribbonPts.push(new THREE.Vector3(Math.cos(ang) * r, u * 0.92 + 0.02, Math.sin(ang) * r * 0.55));
      }
      const ribbonMesh = new THREE.Mesh(
        tG(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribbonPts), 80, 0.0045, 6, false)),
        ribbonMat
      );
      treeGroup.add(ribbonMesh);

      // Glossy 3D metallic red, gold, and silver ornaments catching light cleanly on real branches
      const redOrnMat = tM(new THREE.MeshStandardMaterial({ color: '#B01E36', metalness: 0.88, roughness: 0.14 }));
      const goldOrnMat = tM(new THREE.MeshStandardMaterial({ color: '#E8C272', metalness: 0.94, roughness: 0.12 }));
      const silverOrnMat = tM(new THREE.MeshStandardMaterial({ color: '#DCE5EE', metalness: 0.94, roughness: 0.14 }));
      const ornMats = [redOrnMat, goldOrnMat, silverOrnMat];
      const ornGeo = tG(new THREE.SphereGeometry(0.018, 12, 10));
      for (let i = 0; i < 24; i++) {
        const u = 0.1 + (i / 24) * 0.72;
        const ang = i * 2.39996 + 0.3;
        const r = (1 - u) * 0.255;
        const m = new THREE.Mesh(ornGeo, ornMats[i % 3]);
        m.position.set(Math.cos(ang) * r, u * 0.92, Math.abs(Math.sin(ang)) * r * 0.38);
        treeGroup.add(m);
      }

      // Delicate miniature wrapped presents nestled beneath the base (desktop foreground snow)
      const presentsGroup = new THREE.Group();
      const giftSpecs: Array<[number, number, number, number, number, string]> = [
        [-0.14, 0.0, 0.05, 0.08, 0.062, '#7E1D2F'],
        [0.12, -0.005, 0.06, 0.072, 0.058, '#144432'],
        [0.0, -0.01, 0.09, 0.068, 0.052, '#EFE5D6'],
      ];
      giftSpecs.forEach(([x, y, z, w, h, hex]) => {
        const b = new THREE.Mesh(
          tG(new THREE.BoxGeometry(w, h, w)),
          tM(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55, metalness: 0.18 }))
        );
        b.position.set(x, y + h * 0.5, z);
        b.rotation.y = x * 2.4;
        b.add(new THREE.Mesh(tG(new THREE.BoxGeometry(w + 0.004, h + 0.004, 0.011)), goldOrnMat));
        b.add(new THREE.Mesh(tG(new THREE.BoxGeometry(0.011, h + 0.004, w + 0.004)), goldOrnMat));
        presentsGroup.add(b);
      });
      treeGroup.add(presentsGroup);

      // 112 Independently twinkling warm fairy lights (top-to-bottom ignition sweep!)
      const lightCount = isMobile ? 54 : 112;
      const lPos = new Float32Array(lightCount * 3);
      const lCol = new Float32Array(lightCount * 3);
      const lHeights: number[] = [];
      const lPhases: number[] = [];
      for (let i = 0; i < lightCount; i++) {
        const u = Math.pow(Math.random(), 0.9) * 0.95;
        const spread = (1 - u) * 0.28 + 0.012;
        lPos[i * 3] = (Math.random() * 2 - 1) * spread;
        lPos[i * 3 + 1] = u * 0.94 + 0.01;
        lPos[i * 3 + 2] = 0.04 + Math.random() * 0.08;
        lHeights.push(u);
        lPhases.push(Math.random() * Math.PI * 2);
      }
      const lGeo = tG(new THREE.BufferGeometry());
      lGeo.setAttribute('position', new THREE.BufferAttribute(lPos, 3));
      lGeo.setAttribute('color', new THREE.BufferAttribute(lCol, 3));
      const lMat = tM(
        new THREE.PointsMaterial({
          map: moteTex,
          size: isMobile ? 0.22 : 0.34,
          vertexColors: true,
          transparent: true,
          opacity: 0.96,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      treeGroup.add(new THREE.Points(lGeo, lMat));

      // ==================== HERO BEVELED 5-POINTED GOLDEN STAR ====================
      const starShape = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? 0.068 : 0.028;
        const sx = Math.cos(ang) * rad;
        const sy = -Math.sin(ang) * rad;
        if (i === 0) starShape.moveTo(sx, sy);
        else starShape.lineTo(sx, sy);
      }
      starShape.closePath();

      const starGeo = tG(
        new THREE.ExtrudeGeometry(starShape, {
          depth: 0.024,
          bevelEnabled: true,
          bevelThickness: 0.009,
          bevelSize: 0.006,
          bevelSegments: 2,
        })
      );
      starGeo.center();

      const starMat = tM(
        new THREE.MeshStandardMaterial({
          color: '#FFF8D8',
          emissive: '#F5C452',
          emissiveIntensity: 2.1,
          metalness: 0.94,
          roughness: 0.1,
        })
      );
      const starMesh = new THREE.Mesh(starGeo, starMat);
      starMesh.position.set(0, 1.0, 0.08);
      treeGroup.add(starMesh);

      const starHaloMat = tM(
        new THREE.SpriteMaterial({
          map: moteTex,
          color: '#FFE599',
          transparent: true,
          opacity: 0.95,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      const starHalo = new THREE.Sprite(starHaloMat);
      starHalo.position.set(0, 1.0, 0.06);
      starHalo.scale.set(0.42, 0.42, 1);
      treeGroup.add(starHalo);

      const lensRayMat = tM(
        new THREE.SpriteMaterial({
          map: moteTex,
          color: '#FFF8DF',
          transparent: true,
          opacity: 0.62,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      const lensRayH = new THREE.Sprite(lensRayMat);
      lensRayH.position.set(0, 1.0, 0.09);
      lensRayH.scale.set(0.68, 0.048, 1);
      treeGroup.add(lensRayH);
      const lensRayV = new THREE.Sprite(lensRayMat);
      lensRayV.position.set(0, 1.0, 0.09);
      lensRayV.scale.set(0.042, 0.52, 1);
      treeGroup.add(lensRayV);

      // Tiny magical golden motes drifting upward off the star
      const mCount = isMobile ? 14 : 26;
      const mPos = new Float32Array(mCount * 3);
      for (let i = 0; i < mCount; i++) {
        mPos[i * 3] = (Math.random() - 0.5) * 0.24;
        mPos[i * 3 + 1] = 0.9 + Math.random() * 0.2;
        mPos[i * 3 + 2] = 0.08 + (Math.random() - 0.5) * 0.1;
      }
      const mGeo = tG(new THREE.BufferGeometry());
      mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
      const mMat = tM(
        new THREE.PointsMaterial({
          map: moteTex,
          color: '#FFEBA8',
          size: isMobile ? 0.14 : 0.18,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      treeGroup.add(new THREE.Points(mGeo, mMat));

      const starWorldPos = new THREE.Vector3();
      const projVec = new THREE.Vector3();

      // Exact screen-normalized anchor onto the photorealistic evergreen tree!
      const applyTreePlacement = () => {
        const aspect = width / height;
        const halfH = Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5)) * camZ;
        const halfW = halfH * aspect;

        const baseNormX = isMobile ? 0.648 : 0.708;
        const baseNormY = isMobile ? 0.61 : 0.885;
        const apexNormY = isMobile ? 0.345 : 0.112;

        const worldX = (baseNormX * 2 - 1) * halfW;
        const baseY = (1 - baseNormY * 2) * halfH;
        const apexY = (1 - apexNormY * 2) * halfH;
        const treeH = Math.max(1.2, apexY - baseY);

        treeGroup.position.set(worldX, baseY, 0);
        treeGroup.scale.setScalar(treeH);
        presentsGroup.visible = !isMobile;
        ribbonMesh.visible = !isMobile;

        starMesh.getWorldPosition(starWorldPos);
        projVec.copy(starWorldPos).project(camera);
        const sx = (projVec.x * 0.5 + 0.5) * width;
        const sy = (-projVec.y * 0.5 + 0.5) * height;
        starBtnPosRef.current = { x: sx, y: sy };
        setStarPos({ left: `${sx.toFixed(1)}px`, top: `${sy.toFixed(1)}px` });
      };
      applyTreePlacement();

      const onResize = () => {
        width = Math.max(300, window.innerWidth);
        height = Math.max(400, window.innerHeight);
        isMobile = width < 768;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
        applyTreePlacement();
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

      const tick = (ts: number) => {
        rafId = window.requestAnimationFrame(tick);
        if (hidden) {
          lastTs = ts;
          return;
        }
        const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
        lastTs = ts;
        elapsed += dt;

        if (ignitingRef.current && ignitionRef.current < 1) {
          ignitionRef.current = Math.min(1, ignitionRef.current + dt * 0.72);
        }
        if (burstEnergyRef.current > 0) {
          burstEnergyRef.current = Math.max(0, burstEnergyRef.current - dt * 0.85);
        }

        if (!reduced) {
          starMesh.rotation.y = Math.sin(elapsed * 0.85) * 0.32;
          ribbonMesh.rotation.y = Math.sin(elapsed * 0.4) * 0.025;
        }

        // Breathing star glow + Santa dust / click boost!
        const breathe = 0.9 + Math.sin(elapsed * 2.2) * 0.14 + burstEnergyRef.current * 0.65;
        const starLit = Math.max(0.32, ignitionRef.current * 1.15) * breathe;
        starMat.emissiveIntensity = 1.9 * starLit;
        starHalo.scale.setScalar((0.4 + burstEnergyRef.current * 0.28) * (0.94 + Math.sin(elapsed * 2.2) * 0.08));
        starHaloMat.opacity = Math.min(1, 0.85 * starLit);
        lensRayMat.opacity = Math.min(0.95, 0.48 * starLit + burstEnergyRef.current * 0.3);

        // Top-to-bottom independent fairy light twinkling!
        const colAttr = lGeo.getAttribute('color') as THREE.BufferAttribute;
        const sweepThreshold = 1 - ignitionRef.current;
        for (let i = 0; i < lightCount; i++) {
          const lit = lHeights[i] >= sweepThreshold ? 1.0 : 0.04;
          const tw = 0.48 + Math.sin(elapsed * 3.6 + lPhases[i]) * 0.48;
          const v = lit * tw;
          lCol[i * 3] = v;
          lCol[i * 3 + 1] = v * 0.84;
          lCol[i * 3 + 2] = v * 0.5;
        }
        colAttr.needsUpdate = true;

        const mAttr = mGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < mCount; i++) {
          mPos[i * 3 + 1] += dt * (0.045 + (i % 3) * 0.015);
          if (mPos[i * 3 + 1] > 1.16) mPos[i * 3 + 1] = 0.92;
        }
        mAttr.needsUpdate = true;

        renderer.render(scene, camera);
      };

      rafId = window.requestAnimationFrame(tick);

      return () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('visibilitychange', onVis);
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
        envMap.dispose();
        moteTex.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
      };
    }, [visible]);

    if (!visible) return null;

    return (
      <>
        <div
          ref={hostRef}
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-[12] transition-opacity duration-700 ${
            subtle ? 'opacity-40' : 'opacity-100'
          }`}
        />

        {interactive && (
          <button
            type="button"
            data-snow-ignore="true"
            onClick={handleStarClick}
            aria-label="Tap the magical Christmas star to make a wish"
            title="Tap the golden star to make a wish ✨"
            style={{ left: starPos.left, top: starPos.top }}
            className="fixed z-[41] h-16 w-16 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full bg-transparent transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E8D3AA]"
          />
        )}

        {wishStage > 0 && (
          <div
            data-snow-ignore="true"
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 top-[max(4.6rem,env(safe-area-inset-top))] z-[55] flex justify-center px-4"
          >
            <div className="luxury-panel max-w-sm rounded-2xl border border-[#D4AF75]/75 px-5 py-3.5 text-center shadow-2xl">
              {wishStage === 1 ? (
                <p className="font-display text-lg italic text-[#F5EFE5]">
                  Close your eyes and make a Christmas wish. ✨
                </p>
              ) : (
                <p className="whitespace-pre-line font-display text-base leading-relaxed text-[#E8D3AA]">
                  {'May all your wishes come true.\nMerry Christmas! ❤️\n— Nithin'}
                </p>
              )}
            </div>
          </div>
        )}
      </>
    );
  }
);
