import * as THREE from 'three';

export interface ReindeerRig {
  group: THREE.Group;
  neck: THREE.Group;
  frontL: THREE.Group;
  frontR: THREE.Group;
  backL: THREE.Group;
  backR: THREE.Group;
  phase: number;
}

export interface SantaSleighRig {
  root: THREE.Group;
  santaHead: THREE.Group;
  rightArmPivot: THREE.Group;
  reindeerTeam: ReindeerRig[];
  trailPoints: THREE.Points;
  trailPositions: Float32Array;
  updateAnimation: (elapsed: number, waveAmount: number, gallopSpeed: number) => void;
  dispose: () => void;
}

/**
 * Builds an original, coherent, refined 3D Santa Claus, dark polished walnut & brass sleigh,
 * burgundy gift sack, glowing front lantern, and 4 articulated galloping reindeer connected by reins.
 */
export function buildSantaSleighRig(moteTex: THREE.Texture): SantaSleighRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const root = new THREE.Group();

  // Shared luxury PBR materials
  const walnutMat = trackMat(new THREE.MeshStandardMaterial({ color: '#331D15', roughness: 0.34, metalness: 0.14 }));
  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D4AF75', roughness: 0.22, metalness: 0.88 }));
  const velvetRedMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6E1826', roughness: 0.82, metalness: 0.08 }));
  const furMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F2ECE2', roughness: 0.92, metalness: 0.02 }));
  const leatherMat = trackMat(new THREE.MeshStandardMaterial({ color: '#181412', roughness: 0.48, metalness: 0.16 }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E2B698', roughness: 0.72, metalness: 0.02 }));
  const beardMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F0ECE6', roughness: 0.94, metalness: 0.02 }));
  const deerCoatMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6E4B35', roughness: 0.86, metalness: 0.04 }));
  const deerLightMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9C785C', roughness: 0.88, metalness: 0.02 }));
  const antlerMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3C2A1E', roughness: 0.85 }));
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#FFF0C2', emissive: '#E8BC68', emissiveIntensity: 2.0, roughness: 0.2 })
  );
  const reinMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4A2B18', roughness: 0.65, metalness: 0.15 }));

  // ==================== 1) SLEIGH (faces +Z forward!) ====================
  const sleighGroup = new THREE.Group();
  root.add(sleighGroup);

  // Sweeping side hull profile
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-0.95, 0.25);
  hullShape.lineTo(0.88, 0.25);
  hullShape.quadraticCurveTo(1.22, 0.28, 1.32, 0.78);
  hullShape.quadraticCurveTo(1.08, 0.62, 0.8, 0.56);
  hullShape.lineTo(-0.18, 0.56);
  hullShape.quadraticCurveTo(-0.68, 0.58, -1.04, 1.05);
  hullShape.quadraticCurveTo(-1.18, 0.62, -0.95, 0.25);

  const sideGeo = trackGeo(
    new THREE.ExtrudeGeometry(hullShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 })
  );
  sideGeo.rotateY(-Math.PI * 0.5); // align length along Z axis (+Z = front)

  [-0.54, 0.62].forEach((xOff) => {
    const side = new THREE.Mesh(sideGeo, walnutMat);
    side.position.set(xOff, 0, 0);
    side.castShadow = true;
    sleighGroup.add(side);
  });

  // Floorboard, back panel, front dash, velvet bench cushion
  const floorGeo = trackGeo(new THREE.BoxGeometry(1.16, 0.09, 1.86));
  const floor = new THREE.Mesh(floorGeo, walnutMat);
  floor.position.set(0, 0.29, -0.02);
  floor.castShadow = true;
  sleighGroup.add(floor);

  const backGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.68, 0.09));
  const back = new THREE.Mesh(backGeo, walnutMat);
  back.position.set(0, 0.68, -0.96);
  back.rotation.x = -0.18;
  sleighGroup.add(back);

  const benchGeo = trackGeo(new THREE.BoxGeometry(1.08, 0.24, 0.58));
  const bench = new THREE.Mesh(benchGeo, velvetRedMat);
  bench.position.set(0, 0.48, -0.25);
  sleighGroup.add(bench);

  // Brass runners curling gracefully up at the prow (+Z)
  [-0.56, 0.56].forEach((xOff) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xOff, 0.0, -1.18),
      new THREE.Vector3(xOff, 0.0, 0.85),
      new THREE.Vector3(xOff, 0.08, 1.28),
      new THREE.Vector3(xOff, 0.34, 1.48),
      new THREE.Vector3(xOff, 0.5, 1.35),
    ]);
    const rGeo = trackGeo(new THREE.TubeGeometry(curve, 24, 0.036, 8, false));
    const runner = new THREE.Mesh(rGeo, brassMat);
    runner.castShadow = true;
    sleighGroup.add(runner);

    // Connecting struts
    [-0.55, 0.55].forEach((zOff) => {
      const sGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.024, 0.3, 8));
      const strut = new THREE.Mesh(sGeo, brassMat);
      strut.position.set(xOff, 0.14, zOff);
      sleighGroup.add(strut);
    });
  });

  // Brass prow lantern with warm glowing bulb + lightweight additive halo sprite (zero shader light cost on mobile!)
  const lanternBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.06, 0.14, 8)), lanternGlowMat);
  lanternBody.position.set(0, 0.82, 1.24);
  sleighGroup.add(lanternBody);
  const lanternHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: moteTex,
      color: '#F6D48A',
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const lanternHalo = new THREE.Sprite(lanternHaloMat);
  lanternHalo.position.set(0, 0.84, 1.26);
  lanternHalo.scale.set(0.85, 0.85, 1);
  sleighGroup.add(lanternHalo);

  // Burgundy velvet gift sack seated behind Santa
  const sackGeo = trackGeo(new THREE.SphereGeometry(0.42, 16, 14));
  const sack = new THREE.Mesh(sackGeo, velvetRedMat);
  sack.scale.set(1.05, 1.12, 0.85);
  sack.position.set(-0.08, 0.82, -0.68);
  sack.castShadow = true;
  sleighGroup.add(sack);
  const sackRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.04, 8, 16)), brassMat);
  sackRim.rotation.x = Math.PI * 0.5;
  sackRim.position.set(-0.08, 1.16, -0.68);
  sleighGroup.add(sackRim);

  // ==================== 2) SANTA CLAUS (seated on bench, articulated waving arm!) ====================
  const santa = new THREE.Group();
  santa.position.set(0.06, 0.58, -0.1);
  sleighGroup.add(santa);

  // Torso velvet coat
  const torsoGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.34, 0.62, 16));
  const torso = new THREE.Mesh(torsoGeo, velvetRedMat);
  torso.position.y = 0.34;
  torso.castShadow = true;
  santa.add(torso);

  // Fur coat trim & black leather belt with gold buckle
  const coatHem = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.055, 8, 20)), furMat);
  coatHem.rotation.x = Math.PI * 0.5;
  coatHem.position.y = 0.06;
  santa.add(coatHem);

  const belt = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.295, 0.036, 8, 20)), leatherMat);
  belt.rotation.x = Math.PI * 0.5;
  belt.position.y = 0.25;
  santa.add(belt);

  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.09, 0.03)), brassMat);
  buckle.position.set(0, 0.25, 0.3);
  santa.add(buckle);

  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.21, 0.05, 8, 18)), furMat);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.y = 0.64;
  santa.add(collar);

  // Seated legs & leather boots
  [-0.12, 0.12].forEach((lx) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.09, 0.08, 0.38, 10)), velvetRedMat);
    leg.rotation.x = Math.PI * 0.48;
    leg.position.set(lx, 0.04, 0.22);
    santa.add(leg);
    const boot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.14, 0.2)), leatherMat);
    boot.position.set(lx, -0.08, 0.42);
    santa.add(boot);
  });

  // Head group (can gently nod/turn toward visitor!)
  const santaHead = new THREE.Group();
  santaHead.position.y = 0.82;
  santa.add(santaHead);

  const headMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.17, 16, 14)), skinMat);
  headMesh.castShadow = true;
  santaHead.add(headMesh);

  // Subtle nose & dark warm eyes
  const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.034, 10, 8)), skinMat);
  nose.position.set(0, -0.01, 0.165);
  santaHead.add(nose);
  [-0.058, 0.058].forEach((ex) => {
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 8, 8)), leatherMat);
    eye.position.set(ex, 0.04, 0.15);
    santaHead.add(eye);
  });

  // Sculpted full layered beard & mustache
  const beard = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 14, 12)), beardMat);
  beard.scale.set(0.95, 1.18, 0.68);
  beard.position.set(0, -0.14, 0.11);
  santaHead.add(beard);
  [-0.06, 0.06].forEach((mx, i) => {
    const must = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 10, 8)), beardMat);
    must.scale.set(1.25, 0.52, 0.58);
    must.position.set(mx, -0.055, 0.16);
    must.rotation.z = i === 0 ? 0.25 : -0.25;
    santaHead.add(must);
  });

  // Velvet Santa hat + fur brim + pom-pom
  const hatBrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.165, 0.042, 8, 18)), furMat);
  hatBrim.rotation.x = Math.PI * 0.5;
  hatBrim.position.y = 0.1;
  santaHead.add(hatBrim);

  const hatCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.155, 0.36, 14)), velvetRedMat);
  hatCone.position.set(0, 0.28, -0.05);
  hatCone.rotation.x = -0.35;
  santaHead.add(hatCone);

  const pom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 8)), furMat);
  pom.position.set(0, 0.42, -0.14);
  santaHead.add(pom);

  // Left arm holding reins steady
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.27, 0.56, 0.04);
  const laMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.065, 0.36, 10)), velvetRedMat);
  laMesh.rotation.x = Math.PI * 0.4;
  laMesh.position.set(0, -0.06, 0.16);
  const laCuff = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.068, 0.025, 6, 12)), furMat);
  laCuff.position.set(0, -0.11, 0.3);
  const laGlove = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.062, 10, 8)), leatherMat);
  laGlove.position.set(0, -0.12, 0.35);
  leftArm.add(laMesh, laCuff, laGlove);
  santa.add(leftArm);

  // Right arm (articulated shoulder pivot for waving goodbye!)
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.28, 0.56, 0.04);
  const raMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.065, 0.38, 10)), velvetRedMat);
  raMesh.position.set(0.12, 0.14, 0.06);
  raMesh.rotation.z = -0.68;
  const raCuff = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.068, 0.025, 6, 12)), furMat);
  raCuff.position.set(0.24, 0.25, 0.08);
  raCuff.rotation.z = -0.68;
  const raGlove = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 10, 8)), leatherMat);
  raGlove.position.set(0.29, 0.31, 0.09);
  rightArmPivot.add(raMesh, raCuff, raGlove);
  santa.add(rightArmPivot);

  // ==================== 3) FOUR ARTICULATED GALLOPING REINDEER ====================
  const buildReindeer = (phase: number): ReindeerRig => {
    const group = new THREE.Group();
    const torsoGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 0.72, 12));
    torsoGeo.rotateX(Math.PI * 0.5);
    const body = new THREE.Mesh(torsoGeo, deerCoatMat);
    body.position.y = 0.62;
    body.castShadow = true;
    group.add(body);

    const chest = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 12, 10)), deerLightMat);
    chest.position.set(0, 0.62, 0.32);
    group.add(chest);

    const tail = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), deerLightMat);
    tail.position.set(0, 0.66, -0.38);
    group.add(tail);

    // Brass harness collar
    const hCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.145, 0.018, 6, 14)), brassMat);
    hCollar.position.set(0, 0.68, 0.28);
    hCollar.rotation.x = 0.5;
    group.add(hCollar);

    // Arched neck & sculpted head with branched antlers
    const neck = new THREE.Group();
    neck.position.set(0, 0.68, 0.3);
    const neckMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.115, 0.42, 10)), deerCoatMat);
    neckMesh.position.set(0, 0.18, 0.08);
    neckMesh.rotation.x = 0.38;
    neck.add(neckMesh);

    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 12, 10)), deerCoatMat);
    head.scale.set(0.85, 0.85, 1.38);
    head.position.set(0, 0.38, 0.22);
    neck.add(head);

    const snout = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 8, 8)), deerLightMat);
    snout.position.set(0, 0.36, 0.35);
    neck.add(snout);

    // Ears + branched antlers
    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.032, 0.12, 6)), deerCoatMat);
      ear.position.set(side * 0.09, 0.44, 0.16);
      ear.rotation.z = -side * 0.72;
      neck.add(ear);

      const mainAntler = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.02, 0.34, 6)), antlerMat);
      mainAntler.position.set(side * 0.075, 0.56, 0.16);
      mainAntler.rotation.z = -side * 0.36;
      mainAntler.rotation.x = -0.22;
      neck.add(mainAntler);

      const tine = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.012, 0.16, 6)), antlerMat);
      tine.position.set(side * 0.13, 0.59, 0.2);
      tine.rotation.z = -side * 0.85;
      neck.add(tine);
    });
    group.add(neck);

    // 4 Individually pivoted galloping legs
    const makeLeg = (lx: number, lz: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.54, lz);
      const upper = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.028, 0.5, 8)), deerCoatMat);
      upper.position.y = -0.25;
      const hoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.03, 0.06, 6)), leatherMat);
      hoof.position.y = -0.5;
      pivot.add(upper, hoof);
      group.add(pivot);
      return pivot;
    };

    return {
      group,
      neck,
      frontL: makeLeg(-0.11, 0.24),
      frontR: makeLeg(0.11, 0.24),
      backL: makeLeg(-0.11, -0.26),
      backR: makeLeg(0.11, -0.26),
      phase,
    };
  };

  const deerPositions: Array<[number, number, number]> = [
    [-0.44, 0.0, 2.3],
    [0.44, 0.0, 2.3],
    [-0.42, 0.08, 3.85],
    [0.42, 0.08, 3.85],
  ];
  const reindeerTeam: ReindeerRig[] = deerPositions.map(([x, y, z], idx) => {
    const rig = buildReindeer(idx * 0.9);
    rig.group.position.set(x, y, z);
    root.add(rig.group);
    return rig;
  });

  // Curved leather reins connecting Santa's hand to the 4 reindeer collars
  [-1, 1].forEach((side) => {
    const reinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, 1.0, 0.28),
      new THREE.Vector3(side * 0.36, 0.85, 1.35),
      new THREE.Vector3(side * 0.44, 0.72, 2.48),
      new THREE.Vector3(side * 0.42, 0.78, 3.98),
    ]);
    const reinMesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(reinCurve, 22, 0.012, 6, false)), reinMat);
    root.add(reinMesh);
  });

  // Subtle golden stardust trail trailing behind sleigh runners
  const trailCount = 44;
  const trailPositions = new Float32Array(trailCount * 3);
  for (let i = 0; i < trailCount; i++) {
    trailPositions[i * 3] = (Math.random() - 0.5) * 1.1;
    trailPositions[i * 3 + 1] = 0.05 + Math.random() * 0.5;
    trailPositions[i * 3 + 2] = -1.2 - (i / trailCount) * 4.2;
  }
  const trailGeo = trackGeo(new THREE.BufferGeometry());
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  const trailMat = trackMat(
    new THREE.PointsMaterial({
      map: moteTex,
      size: 0.26,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const trailPoints = new THREE.Points(trailGeo, trailMat);
  root.add(trailPoints);

  const updateAnimation = (elapsed: number, waveAmount: number, gallopSpeed: number) => {
    // Natural galloping stride across all 4 reindeer!
    reindeerTeam.forEach((r) => {
      const t = elapsed * gallopSpeed + r.phase;
      r.frontL.rotation.x = Math.sin(t) * 0.58;
      r.frontR.rotation.x = Math.sin(t + 0.45) * 0.58;
      r.backL.rotation.x = -Math.sin(t + 0.15) * 0.56;
      r.backR.rotation.x = -Math.sin(t + 0.6) * 0.56;
      r.neck.rotation.x = Math.sin(t * 1.0 - 0.4) * 0.12;
      r.group.position.y = (r.phase > 1.5 ? 0.08 : 0.0) + Math.sin(t) * 0.06;
    });

    // Subtle sleigh pitch bob during flight
    sleighGroup.rotation.x = Math.sin(elapsed * 2.2) * 0.025;

    // Santa's right arm articulated wave!
    if (waveAmount > 0.01) {
      rightArmPivot.rotation.z = Math.sin(elapsed * 8.5) * 0.34 * waveAmount + 0.25 * waveAmount;
      santaHead.rotation.y = 0.32 * waveAmount;
    } else {
      rightArmPivot.rotation.z = 0;
      santaHead.rotation.y = Math.sin(elapsed * 0.9) * 0.08;
    }

    // Subtle drifting golden wake behind runners
    const attr = trailGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < trailCount; i++) {
      const z = trailPositions[i * 3 + 2];
      trailPositions[i * 3 + 1] = 0.15 + Math.sin(elapsed * 3.5 + i * 0.7) * 0.14 + Math.abs(z) * 0.03;
    }
    attr.needsUpdate = true;
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    root,
    santaHead,
    rightArmPivot,
    reindeerTeam,
    trailPoints,
    trailPositions,
    updateAnimation,
    dispose,
  };
}
