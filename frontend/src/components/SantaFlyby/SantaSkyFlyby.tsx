import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { prefersReducedMotion } from '../../utils/device';
import { buildSantaSleighRig } from '../GiftCarousel3D/santaSleigh';
import { createGoldenMoteTexture, createLuxuryEnvMap } from '../GiftCarousel3D/textures';

interface SantaSkyFlybyProps {
  /** Only active on welcome screen so there are NEVER two Santas simultaneously! */
  active: boolean;
  /** Runs the ~5.0s opening cinematic sky ride ONCE immediately after 101.mp4 finishes */
  introMode?: boolean;
  /** Optional trigger to jump immediately into the cinematic rear-camera sleigh ride ("Ride With Santa"). */
  rideNonce?: number;
  onNearPass?: (screenX: number, screenY: number) => void;
  onSprinkleToStar?: (fromScreenX: number, fromScreenY: number) => void;
  onIntroComplete?: () => void;
  onRideStateChange?: (riding: boolean) => void;
}

type FlightPathId = 'A' | 'B' | 'C';

function buildFlightCurve(pathId: FlightPathId, isMobile: boolean): THREE.CatmullRomCurve3 {
  if (pathId === 'B') {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(isMobile ? -11 : -20, isMobile ? 5.8 : 6.2, -26),
      new THREE.Vector3(isMobile ? -3.5 : -6.5, isMobile ? 6.5 : 7.0, -23),
      new THREE.Vector3(isMobile ? 2.8 : 5.2, isMobile ? 6.2 : 6.7, -21),
      new THREE.Vector3(isMobile ? 11 : 20, isMobile ? 7.0 : 7.4, -26),
    ]);
  }
  if (pathId === 'C') {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(isMobile ? 12 : 20, 4.8, -26),
      new THREE.Vector3(isMobile ? 4.5 : 8.2, 3.8, -14),
      new THREE.Vector3(isMobile ? -1.8 : -2.6, 3.8, -9.5),
      new THREE.Vector3(isMobile ? -3.8 : -6.2, 5.0, -12.5),
      new THREE.Vector3(isMobile ? 2.8 : 5.4, 6.4, -17.5),
      new THREE.Vector3(isMobile ? 12.5 : 22, 8.6, -28),
    ]);
  }
  if (isMobile) {
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(-13.0, 6.8, -28.0),
      new THREE.Vector3(-5.8, 6.0, -19.0),
      new THREE.Vector3(-1.2, 5.2, -11.5),
      new THREE.Vector3(1.4, 4.9, -8.5),
      new THREE.Vector3(4.0, 5.3, -11.5),
      new THREE.Vector3(8.2, 6.4, -19.0),
      new THREE.Vector3(14.5, 7.6, -29.0),
    ]);
  }
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(-18.0, 8.6, -34.0),
    new THREE.Vector3(-7.0, 7.2, -23.0),
    new THREE.Vector3(0.4, 5.2, -12.8),
    new THREE.Vector3(4.2, 4.35, -7.8),
    new THREE.Vector3(9.4, 5.1, -11.2),
    new THREE.Vector3(15.2, 6.6, -19.5),
    new THREE.Vector3(24.0, 8.6, -31.0),
  ]);
}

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
 * Dedicated opening-screen 3D Santa Flyby + OPTIONAL Third-Person Rear Camera "Ride With Santa"
 * inspired by the uploaded reference image (`How Santa do it.webp`):
 * - Normal mode (active): curved open-sky flybys clear of welcome text/form (Path A -> B -> C).
 * - Ride mode (rideNonce bumped): ~7.5s silky rear-camera view directly behind Santa looking over
 *   his sparkling red velvet coat, hands on golden reins, 8 golden-rimmed reindeer soaring toward
 *   Rudolph's red guiding beacon, golden hoof-sparkle streams, rushing snowflakes, and an
 *   illuminated scrolling alpine village grid below — then returns gracefully to the sky!
 */
export function SantaSkyFlyby({
  active,
  introMode = false,
  rideNonce = 0,
  onNearPass,
  onSprinkleToStar,
  onIntroComplete,
  onRideStateChange,
}: SantaSkyFlybyProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const onNearPassRef = useRef(onNearPass);
  const onSprinkleRef = useRef(onSprinkleToStar);
  const onIntroCompleteRef = useRef(onIntroComplete);
  const onRideStateRef = useRef(onRideStateChange);
  const introModeRef = useRef(introMode);
  const rideTriggerRef = useRef(0);
  const handledRideRef = useRef(0);

  useEffect(() => {
    onNearPassRef.current = onNearPass;
  }, [onNearPass]);
  useEffect(() => {
    onSprinkleRef.current = onSprinkleToStar;
  }, [onSprinkleToStar]);
  useEffect(() => {
    onIntroCompleteRef.current = onIntroComplete;
  }, [onIntroComplete]);
  useEffect(() => {
    onRideStateRef.current = onRideStateChange;
  }, [onRideStateChange]);
  useEffect(() => {
    introModeRef.current = introMode;
  }, [introMode]);
  useEffect(() => {
    if (rideNonce > handledRideRef.current) {
      handledRideRef.current = rideNonce;
      rideTriggerRef.current = rideNonce;
    }
  }, [rideNonce]);

  useEffect(() => {
    if (!active || prefersReducedMotion() || !detectWebGL()) return;
    const host = hostRef.current;
    if (!host) return;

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

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.4 : 1.75));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envMap = createLuxuryEnvMap(renderer);
    scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(isMobile ? 52 : 44, width / height, 0.2, 110);
    const defaultCamPos = new THREE.Vector3(0, 1.4, 5.2);
    const defaultLook = new THREE.Vector3(0, 3.1, -14);
    camera.position.copy(defaultCamPos);
    camera.lookAt(defaultLook);

    const hemi = new THREE.HemisphereLight('#A8C9EE', '#0A1220', 1.15);
    const moonRim = new THREE.DirectionalLight('#DCEEFF', 1.85);
    moonRim.position.set(-8, 14, -18);
    const warmFill = new THREE.DirectionalLight('#FAD9A4', 1.6);
    warmFill.position.set(4, 5, 10);
    scene.add(hemi, moonRim, warmFill);

    const moteTex = createGoldenMoteTexture();
    const reindeerCount: 4 | 6 | 8 = isMobile ? 6 : 8;
    const rig = buildSantaSleighRig(moteTex, { reindeerCount, magicIntensity: 1.0 });
    rig.root.scale.setScalar(isMobile ? 0.88 : 1.0);
    scene.add(rig.root);

    // Lightweight glowing alpine village & starry night vista visible ONLY during the rear-camera ride!
    const villageGroup = new THREE.Group();
    villageGroup.visible = false;
    const vCount = isMobile ? 280 : 540;
    const vPos = new Float32Array(vCount * 3);
    const vCol = new Float32Array(vCount * 3);
    for (let i = 0; i < vCount; i++) {
      // Curve cottage clusters left & right of the bright central sleigh path!
      const side = Math.random() < 0.5 ? -1 : 1;
      const lane = 2.8 + Math.pow(Math.random(), 0.72) * 40;
      const zVal = 2 + Math.random() * 92;
      vPos[i * 3] = side * lane;
      vPos[i * 3 + 1] = -6.8 - Math.random() * 2.4 + (zVal * 0.028);
      vPos[i * 3 + 2] = zVal;
      const warm = Math.random() > 0.14;
      const bright = 0.75 + Math.random() * 0.25;
      vCol[i * 3] = warm ? 1.0 * bright : 0.7 * bright;
      vCol[i * 3 + 1] = warm ? (0.68 + Math.random() * 0.2) * bright : 0.84 * bright;
      vCol[i * 3 + 2] = warm ? (0.3 + Math.random() * 0.2) * bright : 1.0 * bright;
    }
    const vGeo = new THREE.BufferGeometry();
    vGeo.setAttribute('position', new THREE.BufferAttribute(vPos, 3));
    vGeo.setAttribute('color', new THREE.BufferAttribute(vCol, 3));
    const vMat = new THREE.PointsMaterial({
      map: moteTex,
      size: 2.35,
      vertexColors: true,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const villageLights = new THREE.Points(vGeo, vMat);
    villageGroup.add(villageLights);

    // Crisp twinkling starfield sky dome behind reindeer team during ride
    const starCount = isMobile ? 160 : 280;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 96;
      starPos[i * 3 + 1] = 2 + Math.random() * 34;
      starPos[i * 3 + 2] = 28 + Math.random() * 58;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      map: moteTex,
      color: '#E6F0FF',
      size: 0.56,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    villageGroup.add(new THREE.Points(starGeo, starMat));

    // Soft golden aurora horizon glow straight behind Rudolph
    const beaconGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: moteTex,
        color: '#FFB870',
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    beaconGlow.position.set(0, 1.8, 12.5);
    beaconGlow.scale.set(16, 10, 1);
    villageGroup.add(beaconGlow);

    // Golden aurora sky-stream mist beneath reindeer during ride!
    const streamCount = 120;
    const sPos = new Float32Array(streamCount * 3);
    for (let i = 0; i < streamCount; i++) {
      sPos[i * 3] = (Math.random() - 0.5) * 3.8;
      sPos[i * 3 + 1] = -0.35 + Math.random() * 0.9;
      sPos[i * 3 + 2] = -1.5 + (i / streamCount) * 14.5;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const sMat = new THREE.PointsMaterial({
      map: moteTex,
      color: '#FFE6A8',
      size: 0.62,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const rideStream = new THREE.Points(sGeo, sMat);
    villageGroup.add(rideStream);
    scene.add(villageGroup);

    // Night-ride dark backdrop scrim fade-in only while riding behind Santa
    const pathOrder: FlightPathId[] = ['A', 'B', 'C'];
    let pathIndex = 0;
    let currentCurve = buildFlightCurve('A', isMobile);
    let isIntroRun = introModeRef.current;
    let sprinkledDone = false;
    let introDoneFired = false;
    let flightDuration = isIntroRun ? 5.2 : 14.5;
    let flightElapsed = 0;
    let flightStartTs: number | null = null;
    let inFlight = true;
    let waitTimer = 0;
    let totalElapsed = 0;
    let lastDisturb = 0;

    // Rear-camera ride state
    let rideActive = false;
    let rideElapsed = 0;
    const rideDuration = 7.5;
    let localRideSeen = 0;

    const targetQuat = new THREE.Quaternion();
    const lookMatrix = new THREE.Matrix4();
    const bankQuat = new THREE.Quaternion();
    const zAxis = new THREE.Vector3(0, 0, 1);
    const upVec = new THREE.Vector3(0, 1, 0);
    const projected = new THREE.Vector3();

    const startNextFlight = () => {
      pathIndex = (pathIndex + 1) % pathOrder.length;
      const pid = pathOrder[pathIndex];
      currentCurve = buildFlightCurve(pid, isMobile);
      flightDuration = pid === 'A' ? 14.5 : pid === 'B' ? 12.0 : 13.5;
      flightElapsed = 0;
      flightStartTs = null;
      inFlight = true;
      rig.root.visible = true;
    };

    const handleResize = () => {
      width = Math.max(300, window.innerWidth);
      height = Math.max(400, window.innerHeight);
      isMobile = width < 768;
      camera.aspect = width / height;
      camera.fov = isMobile ? 52 : 44;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let lastTs = performance.now();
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
      totalElapsed += dt;

      // Check optional "Ride With Santa" third-person rear camera request
      if (rideTriggerRef.current > localRideSeen) {
        localRideSeen = rideTriggerRef.current;
        rideActive = true;
        rideElapsed = 0;
        rig.root.visible = true;
        villageGroup.visible = true;
        onRideStateRef.current?.(true);
      }

      if (rideActive) {
        rideElapsed += dt;
        const p = Math.min(1, rideElapsed / rideDuration);

        // Place sleigh centered pointing straight ahead (+Z away from camera) soaring over village!
        rig.root.position.set(0, 0.25 + Math.sin(totalElapsed * 1.4) * 0.14, 0);
        rig.root.rotation.set(
          -0.06 + Math.sin(totalElapsed * 1.1) * 0.03,
          Math.sin(p * Math.PI * 2) * 0.08,
          Math.sin(p * Math.PI * 2) * 0.09
        );

        // Rear over-the-shoulder perspective matching uploaded reference image!
        if (Math.abs(camera.fov - 50) > 0.5) {
          camera.fov = 50;
          camera.updateProjectionMatrix();
        }
        camera.position.set(
          Math.sin(p * Math.PI * 2) * 0.28,
          2.36 + Math.sin(totalElapsed * 0.9) * 0.06,
          -2.92
        );
        camera.lookAt(0, 1.48, 8.2);

        // Scroll glowing village lights swiftly from horizon (+Z) toward & past camera (-Z) for real flight speed!
        const va = vGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < vCount; i++) {
          vPos[i * 3 + 2] -= dt * 22;
          if (vPos[i * 3 + 2] < -8) vPos[i * 3 + 2] = 92;
        }
        va.needsUpdate = true;

        // Scroll golden dust beneath reindeer smoothly back into camera!
        const sa = sGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < streamCount; i++) {
          sPos[i * 3 + 2] -= dt * 11;
          if (sPos[i * 3 + 2] < -2) sPos[i * 3 + 2] = 13.5;
        }
        sa.needsUpdate = true;

        rig.trailMat.opacity = 0.85;
        rig.hoofSparkMat.opacity = 0.95;
        rig.updateAnimation(totalElapsed, 0, 11.2); // both hands gripping reins!
        renderer.render(scene, camera);

        if (rideElapsed >= rideDuration) {
          rideActive = false;
          villageGroup.visible = false;
          camera.fov = isMobile ? 52 : 44;
          camera.updateProjectionMatrix();
          camera.position.copy(defaultCamPos);
          camera.lookAt(defaultLook);
          flightStartTs = null;
          inFlight = true;
          pathIndex = 0;
          currentCurve = buildFlightCurve('A', isMobile);
          onRideStateRef.current?.(false);
        }
        return;
      }

      if (!inFlight) {
        waitTimer -= dt;
        if (waitTimer <= 0) startNextFlight();
        renderer.render(scene, camera);
        return;
      }

      if (flightStartTs === null) flightStartTs = ts;
      flightElapsed = (ts - flightStartTs) / 1000;
      const u = Math.min(1, flightElapsed / flightDuration);
      const smoothU =
        u < 0.1 ? u * (0.85 + 1.5 * u) : u > 0.9 ? 1 - (1 - u) * (0.85 + 1.5 * (1 - u)) : u;
      const t = Math.max(0, Math.min(1, smoothU));

      const pos = currentCurve.getPointAt(t);
      const ahead = currentCurve.getPointAt(Math.min(1, t + 0.025));
      const behind = currentCurve.getPointAt(Math.max(0, t - 0.025));
      const tan = ahead.clone().sub(behind);
      tan.y *= 0.3;

      rig.root.position.copy(pos);

      const aheadFar = currentCurve.getPointAt(Math.min(1, t + 0.06));
      const tan1 = ahead.clone().sub(pos).normalize();
      const tan2 = aheadFar.clone().sub(ahead).normalize();
      const crossY = tan1.x * tan2.z - tan1.z * tan2.x;
      const targetBank = Math.max(-0.28, Math.min(0.28, crossY * 2.2));

      lookMatrix.lookAt(pos.clone().add(tan), pos, upVec);
      targetQuat.setFromRotationMatrix(lookMatrix);
      bankQuat.setFromAxisAngle(zAxis, targetBank);
      targetQuat.multiply(bankQuat);
      rig.root.quaternion.slerp(targetQuat, Math.min(1, dt * 6.5));

      const currentPid = pathOrder[pathIndex];
      const waveWindow =
        currentPid === 'A' && t > 0.38 && t < 0.72
          ? Math.sin(((t - 0.38) / 0.34) * Math.PI)
          : currentPid === 'C' && t > 0.35 && t < 0.6
            ? Math.sin(((t - 0.35) / 0.25) * Math.PI) * 0.75
            : 0;

      const fadeEnvelope =
        u < 0.08 ? u / 0.08 : u > 0.88 ? Math.max(0, (1 - u) / 0.12) : 1.0;
      rig.trailMat.opacity = 0.74 * fadeEnvelope;
      rig.hoofSparkMat.opacity = 0.82 * fadeEnvelope;

      rig.updateAnimation(totalElapsed, waveWindow, 9.6);

      // During opening 5s intro flight, sprinkle magical golden dust toward the Christmas Tree star at ~60% progress!
      if (isIntroRun && !sprinkledDone && t >= 0.56) {
        sprinkledDone = true;
        projected.copy(pos).project(camera);
        const sx = (projected.x * 0.5 + 0.5) * width;
        const sy = (-projected.y * 0.5 + 0.5) * height;
        onSprinkleRef.current?.(sx, sy);
      }

      if (currentPid === 'A' && t > 0.34 && t < 0.74 && totalElapsed - lastDisturb > 0.14) {
        lastDisturb = totalElapsed;
        projected.copy(pos).project(camera);
        const sx = (projected.x * 0.5 + 0.5) * width;
        const sy = (-projected.y * 0.5 + 0.5) * height;
        onNearPassRef.current?.(sx, sy);
      }

      renderer.render(scene, camera);

      if (flightElapsed >= flightDuration) {
        if (isIntroRun && !introDoneFired) {
          introDoneFired = true;
          isIntroRun = false;
          onIntroCompleteRef.current?.();
        }
        inFlight = false;
        rig.root.visible = false;
        waitTimer = 28 + Math.random() * 16;
      }
    };

    rig.root.visible = true;
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', onVis);
      vGeo.dispose();
      vMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      beaconGlow.material.dispose();
      sGeo.dispose();
      sMat.dispose();
      rig.dispose();
      envMap.dispose();
      moteTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [active]);

  if (!active) return null;

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[15] overflow-hidden"
    />
  );
}
