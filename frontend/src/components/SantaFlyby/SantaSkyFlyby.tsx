import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { prefersReducedMotion } from '../../utils/device';
import { buildSantaSleighRig } from '../GiftCarousel3D/santaSleigh';
import { createGoldenMoteTexture, createLuxuryEnvMap } from '../GiftCarousel3D/textures';

interface SantaSkyFlybyProps {
  /** Only active on welcome screen so there are NEVER two Santas simultaneously! */
  active: boolean;
  onNearPass?: (screenX: number, screenY: number) => void;
}

type FlightPathId = 'A' | 'B' | 'C';

function buildFlightCurve(pathId: FlightPathId, isMobile: boolean): THREE.CatmullRomCurve3 {
  if (pathId === 'B') {
    // Path B: Distant graceful silhouette crossing upper moonlit clouds
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(isMobile ? -11 : -20, isMobile ? 5.2 : 5.6, -24),
      new THREE.Vector3(isMobile ? -3.5 : -6.5, isMobile ? 6.0 : 6.4, -22),
      new THREE.Vector3(isMobile ? 2.8 : 5.2, isMobile ? 5.8 : 6.1, -20),
      new THREE.Vector3(isMobile ? 11 : 20, isMobile ? 6.6 : 6.9, -24),
    ]);
  }
  if (pathId === 'C') {
    // Path C: Wide sweeping circular arc across tree & village sky with smooth upward exit
    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(isMobile ? 12 : 20, 4.0, -24),
      new THREE.Vector3(isMobile ? 4.5 : 8.2, 2.2, -13),
      new THREE.Vector3(isMobile ? -1.8 : -2.6, 2.0, -8.5),
      new THREE.Vector3(isMobile ? -3.8 : -6.2, 3.6, -11.5),
      new THREE.Vector3(isMobile ? 2.8 : 5.4, 5.8, -16.5),
      new THREE.Vector3(isMobile ? 12.5 : 22, 8.2, -26),
    ]);
  }
  // Path A (Signature 15s Opening Flyby!):
  // Distant upper-left (small via real perspective!) -> diagonal approach -> banking curve ->
  // close foreground pass (waving!) -> curve right & soar into upper-right distance!
  if (isMobile) {
    // Keep Santa cleanly in upper sky above title & form on mobile portrait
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
  // Desktop Path A: Soars majestically in the OPEN starry sky clear of the left-side welcome text & form!
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(-18.0, 8.6, -34.0),
    new THREE.Vector3(-7.0, 7.2, -23.0),
    new THREE.Vector3(0.4, 5.2, -12.8),
    new THREE.Vector3(4.2, 4.35, -7.8), // Hero close waving pass right over the alpine village sky!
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
 * Dedicated opening-screen 3D Santa Flyby layer.
 * Uses pointer-events: none so visitor registration inputs & interactive snow remain 100% responsive.
 * Perspective distance creates realistic size change from distant silhouette to close waving pass!
 */
export function SantaSkyFlyby({ active, onNearPass }: SantaSkyFlybyProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const onNearPassRef = useRef(onNearPass);

  useEffect(() => {
    onNearPassRef.current = onNearPass;
  }, [onNearPass]);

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
    renderer.toneMappingExposure = 1.12;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const envMap = createLuxuryEnvMap(renderer);
    scene.environment = envMap;

    const camera = new THREE.PerspectiveCamera(isMobile ? 48 : 42, width / height, 0.2, 95);
    camera.position.set(0, 1.4, 5.2);
    camera.lookAt(0, 3.1, -14);

    // Moon rim + soft ambient + warm golden front fill for rich velvet & mahogany sheen on close pass
    const hemi = new THREE.HemisphereLight('#A8C9EE', '#0A1220', 1.1);
    const moonRim = new THREE.DirectionalLight('#D9EBFF', 1.8);
    moonRim.position.set(-8, 12, -16);
    const warmFill = new THREE.DirectionalLight('#F6DAB0', 1.4);
    warmFill.position.set(6, 5, 10);
    scene.add(hemi, moonRim, warmFill);

    const moteTex = createGoldenMoteTexture();
    const reindeerCount: 4 | 6 = isMobile ? 4 : 6;
    const rig = buildSantaSleighRig(moteTex, { reindeerCount });
    // Fixed consistent physical scale — apparent size change comes from real perspective distance!
    rig.root.scale.setScalar(isMobile ? 0.88 : 1.0);
    scene.add(rig.root);

    const pathOrder: FlightPathId[] = ['A', 'B', 'C'];
    let pathIndex = 0;
    let currentCurve = buildFlightCurve('A', isMobile);
    let flightDuration = 15.0;
    let flightElapsed = 0;
    let inFlight = true;
    let waitTimer = 0;
    let totalElapsed = 0;
    let lastDisturb = 0;

    const targetQuat = new THREE.Quaternion();
    const lookMatrix = new THREE.Matrix4();
    const bankQuat = new THREE.Quaternion();
    const zAxis = new THREE.Vector3(0, 0, 1);
    const upVec = new THREE.Vector3(0, 1, 0);
    const projected = new THREE.Vector3();

    let flightStartTs: number | null = null;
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
      camera.fov = isMobile ? 48 : 42;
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

      if (!inFlight) {
        waitTimer -= dt;
        if (waitTimer <= 0) startNextFlight();
        renderer.render(scene, camera);
        return;
      }

      if (flightStartTs === null) flightStartTs = ts;
      flightElapsed = (ts - flightStartTs) / 1000;
      const u = Math.min(1, flightElapsed / flightDuration);
      // Gentle ease for organic majestic momentum (never teleporting)
      const smoothU = u < 0.1 ? u * (0.85 + 1.5 * u) : u > 0.9 ? 1 - (1 - u) * (0.85 + 1.5 * (1 - u)) : u;
      const t = Math.max(0, Math.min(1, smoothU));

      const pos = currentCurve.getPointAt(t);
      const ahead = currentCurve.getPointAt(Math.min(1, t + 0.025));
      const behind = currentCurve.getPointAt(Math.max(0, t - 0.025));
      const tan = ahead.clone().sub(behind);
      // Damp pitch softly so sleigh always looks majestic
      tan.y *= 0.3;

      rig.root.position.copy(pos);

      // Compute smooth curvature banking angle from lateral change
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

      // Wave warmly during close foreground pass (~8-11s on 15s Path A, i.e., t in 0.44..0.72)
      const currentPid = pathOrder[pathIndex];
      const waveWindow =
        currentPid === 'A' && t > 0.38 && t < 0.72
          ? Math.sin(((t - 0.38) / 0.34) * Math.PI)
          : currentPid === 'C' && t > 0.35 && t < 0.6
            ? Math.sin(((t - 0.35) / 0.25) * Math.PI) * 0.75
            : 0;

      // Softly fade trail opacity at start/end of flight so disappearance is silky
      const fadeEnvelope =
        u < 0.08 ? u / 0.08 : u > 0.88 ? Math.max(0, (1 - u) / 0.12) : 1.0;
      rig.trailMat.opacity = 0.66 * fadeEnvelope;

      rig.updateAnimation(totalElapsed, waveWindow, 9.2);

      // Gently nudge nearby snowfall particles during close pass
      if (currentPid === 'A' && t > 0.34 && t < 0.74 && totalElapsed - lastDisturb > 0.14) {
        lastDisturb = totalElapsed;
        projected.copy(pos).project(camera);
        const sx = (projected.x * 0.5 + 0.5) * width;
        const sy = (-projected.y * 0.5 + 0.5) * height;
        onNearPassRef.current?.(sx, sy);
      }

      renderer.render(scene, camera);

      if (flightElapsed >= flightDuration) {
        inFlight = false;
        rig.root.visible = false;
        // Repeated appearances every 30–50 seconds
        waitTimer = 32 + Math.random() * 18;
      }
    };

    rig.root.visible = true;
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', onVis);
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
