import * as THREE from 'three';

export interface ReindeerRig {
  group: THREE.Group;
  neck: THREE.Group;
  frontL: THREE.Group;
  frontR: THREE.Group;
  backL: THREE.Group;
  backR: THREE.Group;
  hoofL: THREE.Object3D;
  hoofR: THREE.Object3D;
  phase: number;
  baseY: number;
}

export interface SantaSleighRig {
  root: THREE.Group;
  santaHead: THREE.Group;
  rightArmPivot: THREE.Group;
  hatTip: THREE.Group;
  beardGroup: THREE.Group;
  reindeerTeam: ReindeerRig[];
  trailPoints: THREE.Points;
  trailPositions: Float32Array;
  trailMat: THREE.PointsMaterial;
  hoofSparks: THREE.Points;
  hoofSparkMat: THREE.PointsMaterial;
  coatSparkles: THREE.Points;
  lanternHalo: THREE.Sprite;
  rudolphHalo: THREE.Sprite | null;
  updateAnimation: (elapsed: number, waveAmount: number, gallopSpeed: number) => void;
  dispose: () => void;
}

/**
 * Phase 5 Cinematic 3D Santa Claus, polished mahogany & gold sleigh, wrapped mini gifts,
 * sparkling red velvet coat (tiny golden highlights across back & shoulders), BOTH hands
 * holding connected leather/gold reins, and 4–8 articulated galloping reindeer in an
 * ascending formation with warm golden rim-lighting, glowing hoof-sparkle particles,
 * curved golden runner magic wake, and Rudolph's warm red guiding beacon!
 * Zero extra shader PointLights — uses additive halo sprites for silky mobile FPS.
 */
export function buildSantaSleighRig(
  moteTex: THREE.Texture,
  options?: { reindeerCount?: 4 | 6 | 8; magicIntensity?: number }
): SantaSleighRig {
  const reindeerCount = options?.reindeerCount ?? 8;
  const magicIntensity = options?.magicIntensity ?? 1.0;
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

  const mahoganyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#3E1A16', roughness: 0.28, metalness: 0.18 })
  );
  const mahoganyDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#200B09', roughness: 0.42, metalness: 0.12 })
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E0BA72',
      emissive: '#6E4A14',
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.92,
    })
  );
  const velvetRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#821828',
      emissive: '#2A060B',
      emissiveIntensity: 0.18,
      roughness: 0.76,
      metalness: 0.08,
    })
  );
  const furMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F8F4EE',
      emissive: '#3D3426',
      emissiveIntensity: 0.16,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1B1410', roughness: 0.44, metalness: 0.18 })
  );
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#E8BFA0', roughness: 0.66, metalness: 0.02 })
  );
  const cheekMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#D9867C', roughness: 0.78, metalness: 0.0 })
  );
  const beardMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F2EFEA', roughness: 0.92, metalness: 0.02 })
  );
  // Warm golden-rimmed reindeer coats matching uploaded reference (keeps natural fur visible!)
  const deerCoatMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#7A5034',
      emissive: '#4E3010',
      emissiveIntensity: 0.28 * magicIntensity,
      roughness: 0.76,
      metalness: 0.08,
    })
  );
  const deerBellyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#9C7352',
      emissive: '#4B3212',
      emissiveIntensity: 0.22 * magicIntensity,
      roughness: 0.82,
      metalness: 0.04,
    })
  );
  const antlerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#C9A46B',
      emissive: '#7E5A22',
      emissiveIntensity: 0.55 * magicIntensity,
      roughness: 0.45,
      metalness: 0.35,
    })
  );
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFF4CE',
      emissive: '#F2C15A',
      emissiveIntensity: 2.3,
      roughness: 0.18,
    })
  );
  const fairyBulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFF0C2',
      emissive: '#E8B85C',
      emissiveIntensity: 2.0,
      roughness: 0.2,
    })
  );
  const giftGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#144434', roughness: 0.62, metalness: 0.12 })
  );
  const giftIvoryMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#EFE5D6', roughness: 0.7, metalness: 0.06 })
  );
  const giftBlueMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1A345C', roughness: 0.56, metalness: 0.22 })
  );
  const reinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#C79652',
      emissive: '#6E4C1B',
      emissiveIntensity: 0.45 * magicIntensity,
      roughness: 0.42,
      metalness: 0.45,
    })
  );
  const redNoseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FF4646',
      emissive: '#FF2A2A',
      emissiveIntensity: 2.2,
      roughness: 0.2,
    })
  );

  // ==================== 1) SLEIGH (faces +Z forward!) ====================
  const sleighGroup = new THREE.Group();
  root.add(sleighGroup);

  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.05, 0.26);
  hullShape.lineTo(0.95, 0.26);
  hullShape.quadraticCurveTo(1.36, 0.3, 1.46, 0.88);
  hullShape.quadraticCurveTo(1.18, 0.66, 0.85, 0.58);
  hullShape.lineTo(-0.22, 0.58);
  hullShape.quadraticCurveTo(-0.76, 0.62, -1.16, 1.18);
  hullShape.quadraticCurveTo(-1.3, 0.72, -1.05, 0.26);

  const sideGeo = trackGeo(
    new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.09,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 2,
    })
  );
  sideGeo.rotateY(-Math.PI * 0.5);

  [-0.58, 0.67].forEach((xOff) => {
    const side = new THREE.Mesh(sideGeo, mahoganyMat);
    side.position.set(xOff, 0, 0);
    side.castShadow = true;
    sleighGroup.add(side);
  });

  [-0.635, 0.635].forEach((xOff) => {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xOff, 1.14, -1.12),
      new THREE.Vector3(xOff, 0.72, -0.58),
      new THREE.Vector3(xOff, 0.59, 0.22),
      new THREE.Vector3(xOff, 0.65, 0.92),
      new THREE.Vector3(xOff, 0.88, 1.4),
    ]);
    const rail = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(railCurve, 26, 0.026, 8, false)),
      goldMat
    );
    sleighGroup.add(rail);

    for (let i = 0; i < 6; i++) {
      const pt = railCurve.getPoint(0.1 + i * 0.16);
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 8, 8)), fairyBulbMat);
      bulb.position.set(pt.x + (xOff > 0 ? 0.02 : -0.02), pt.y - 0.02, pt.z);
      sleighGroup.add(bulb);
    }

    const scroll = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.015, 6, 16)), goldMat);
    scroll.rotation.y = Math.PI * 0.5;
    scroll.position.set(xOff + (xOff > 0 ? 0.025 : -0.025), 0.44, 0.18);
    sleighGroup.add(scroll);
  });

  const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.09, 2.02)), mahoganyDarkMat);
  floor.position.set(0, 0.3, -0.02);
  sleighGroup.add(floor);

  const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.46, 0.085)), mahoganyMat);
  back.position.set(0, 0.54, -1.04);
  back.rotation.x = -0.26;
  sleighGroup.add(back);

  const backTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.25, 0.042, 0.1)), goldMat);
  backTrim.position.set(0, 0.77, -1.1);
  backTrim.rotation.x = -0.26;
  sleighGroup.add(backTrim);

  // Brass front handlebar rail matching rear-camera reference
  const dashBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 1.24, 8)), goldMat);
  dashBar.rotation.z = Math.PI * 0.5;
  dashBar.position.set(0, 0.88, 1.08);
  sleighGroup.add(dashBar);

  const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.25, 0.62)), leatherMat);
  bench.position.set(0, 0.48, -0.22);
  sleighGroup.add(bench);

  [-0.58, 0.58].forEach((xOff) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xOff, 0.02, -1.32),
      new THREE.Vector3(xOff, 0.0, 0.92),
      new THREE.Vector3(xOff, 0.09, 1.38),
      new THREE.Vector3(xOff, 0.38, 1.62),
      new THREE.Vector3(xOff, 0.58, 1.44),
      new THREE.Vector3(xOff, 0.52, 1.3),
    ]);
    const runner = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(curve, 30, 0.038, 10, false)),
      goldMat
    );
    sleighGroup.add(runner);

    [-0.72, 0.0, 0.68].forEach((zOff) => {
      const strut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.32, 8)), goldMat);
      strut.position.set(xOff, 0.15, zOff);
      strut.rotation.x = zOff === 0.68 ? 0.18 : -0.06;
      sleighGroup.add(strut);
    });
  });

  const lanternFrame = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.075, 0.2, 8)), goldMat);
  lanternFrame.position.set(0, 0.9, 1.36);
  sleighGroup.add(lanternFrame);
  const lanternCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.068, 12, 10)), lanternGlowMat);
  lanternCore.position.set(0, 0.9, 1.36);
  sleighGroup.add(lanternCore);

  const lanternHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: moteTex,
      color: '#FAD78A',
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const lanternHalo = new THREE.Sprite(lanternHaloMat);
  lanternHalo.position.set(0, 0.92, 1.38);
  lanternHalo.scale.set(1.3, 1.3, 1);
  sleighGroup.add(lanternHalo);

  // Gift sack tucked low & snug inside the rear compartment (clear of Santa's back!)
  const sack = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 16, 12)), velvetRedMat);
  sack.scale.set(1.05, 0.86, 0.72);
  sack.position.set(-0.34, 0.64, -0.78);
  sleighGroup.add(sack);
  const sackTie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.025, 8, 16)), goldMat);
  sackTie.rotation.x = Math.PI * 0.5;
  sackTie.position.set(-0.34, 0.88, -0.78);
  sleighGroup.add(sackTie);

  const miniGifts: Array<{ pos: [number, number, number]; dims: [number, number, number]; rot: number; mat: THREE.Material }> = [
    { pos: [0.38, 0.68, -0.74], dims: [0.24, 0.22, 0.24], rot: 0.28, mat: giftGreenMat },
    { pos: [0.16, 0.66, -0.84], dims: [0.21, 0.19, 0.21], rot: -0.25, mat: giftIvoryMat },
    { pos: [0.34, 0.86, -0.79], dims: [0.19, 0.16, 0.19], rot: 0.14, mat: giftBlueMat },
  ];
  miniGifts.forEach((mg) => {
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(...mg.dims)), mg.mat);
    box.position.set(...mg.pos);
    box.rotation.set(0.08, mg.rot, -0.05);
    const ribA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mg.dims[0] + 0.014, mg.dims[1] + 0.014, 0.042)), goldMat);
    const ribB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.042, mg.dims[1] + 0.014, mg.dims[2] + 0.014)), goldMat);
    box.add(ribA, ribB);
    sleighGroup.add(box);
  });

  // ==================== 2) SANTA CLAUS (with sparkling velvet coat!) ====================
  const santa = new THREE.Group();
  santa.position.set(0.02, 0.62, -0.06);
  sleighGroup.add(santa);

  const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26, 0.37, 0.68, 18)), velvetRedMat);
  torso.position.y = 0.36;
  santa.add(torso);

  const shoulders = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 16, 12)), velvetRedMat);
  shoulders.scale.set(1.28, 0.56, 0.88);
  shoulders.position.set(0, 0.62, 0);
  santa.add(shoulders);

  const coatHem = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.35, 0.058, 8, 22)), furMat);
  coatHem.rotation.x = Math.PI * 0.5;
  coatHem.position.y = 0.06;
  santa.add(coatHem);

  const belt = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.315, 0.04, 8, 22)), leatherMat);
  belt.rotation.x = Math.PI * 0.5;
  belt.position.y = 0.25;
  santa.add(belt);

  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.125, 0.1, 0.032)), goldMat);
  buckle.position.set(0, 0.25, 0.325);
  santa.add(buckle);

  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.225, 0.065, 10, 22)), furMat);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.y = 0.68;
  santa.add(collar);

  // Subtle golden magical glitter sparkles across Santa's red velvet back & shoulders (rear camera hero detail!)
  const coatSparkCount = 34;
  const coatSparkPos = new Float32Array(coatSparkCount * 3);
  for (let i = 0; i < coatSparkCount; i++) {
    const theta = Math.PI + (Math.random() - 0.5) * 2.2;
    const rad = 0.31 + Math.random() * 0.05;
    coatSparkPos[i * 3] = Math.sin(theta) * rad;
    coatSparkPos[i * 3 + 1] = 0.24 + Math.random() * 0.4;
    coatSparkPos[i * 3 + 2] = Math.cos(theta) * rad * 0.92;
  }
  const coatSparkGeo = trackGeo(new THREE.BufferGeometry());
  coatSparkGeo.setAttribute('position', new THREE.BufferAttribute(coatSparkPos, 3));
  const coatSparkMat = trackMat(
    new THREE.PointsMaterial({
      map: moteTex,
      color: '#FCE3A0',
      size: 0.075,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const coatSparkles = new THREE.Points(coatSparkGeo, coatSparkMat);
  santa.add(coatSparkles);

  [-0.14, 0.14].forEach((lx) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.085, 0.42, 12)), velvetRedMat);
    leg.rotation.x = Math.PI * 0.48;
    leg.position.set(lx, 0.04, 0.24);
    santa.add(leg);
    const boot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.125, 0.16, 0.22)), leatherMat);
    boot.position.set(lx, -0.07, 0.46);
    santa.add(boot);
  });

  const santaHead = new THREE.Group();
  santaHead.position.y = 0.87;
  santa.add(santaHead);
  const headMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.175, 18, 16)), skinMat);
  santaHead.add(headMesh);
  const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 10, 8)), cheekMat);
  nose.position.set(0, -0.005, 0.172);
  santaHead.add(nose);
  [-0.062, 0.062].forEach((ex) => {
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.017, 8, 8)), leatherMat);
    eye.position.set(ex, 0.045, 0.155);
    santaHead.add(eye);
  });
  const backHair = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.165, 12, 10)), beardMat);
  backHair.scale.set(1.06, 0.78, 0.78);
  backHair.position.set(0, 0.01, -0.065);
  santaHead.add(backHair);

  const beardGroup = new THREE.Group();
  beardGroup.position.set(0, -0.06, 0.11);
  santaHead.add(beardGroup);
  const beardMain = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.165, 16, 14)), beardMat);
  beardMain.scale.set(0.95, 1.28, 0.66);
  beardMain.position.set(0, -0.11, 0);
  beardGroup.add(beardMain);
  const beardTip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.105, 0.24, 12)), beardMat);
  beardTip.rotation.x = Math.PI + 0.14;
  beardTip.position.set(0, -0.25, -0.015);
  beardGroup.add(beardTip);

  const hatBrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.172, 0.046, 8, 20)), furMat);
  hatBrim.rotation.x = Math.PI * 0.5;
  hatBrim.position.y = 0.105;
  santaHead.add(hatBrim);

  const hatTip = new THREE.Group();
  hatTip.position.set(0, 0.13, -0.02);
  const hatCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.165, 0.4, 16)), velvetRedMat);
  hatCone.position.set(0, 0.17, -0.06);
  hatCone.rotation.x = -0.5;
  const pom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 10, 8)), furMat);
  pom.position.set(0, 0.32, -0.2);
  hatTip.add(hatCone, pom);
  santaHead.add(hatTip);

  // Symmetric anatomically natural arms extending forward (+Z) with shoulder caps, perpendicular fur cuffs & gloves gripping reins!
  const makeReinArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.3, 0.57, 0.02);

    const shoulderCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.092, 12, 10)), velvetRedMat);
    pivot.add(shoulderCap);

    // Upper sleeve angled forward & slightly outward toward sleigh brass rail
    const upperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.09, -0.06, 0.24),
      new THREE.Vector3(side * 0.14, -0.1, 0.49),
    ]);
    const sleeveMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(upperCurve, 12, 0.074, 10, false)),
      velvetRedMat
    );
    pivot.add(sleeveMesh);

    const cuff = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.072, 0.032, 8, 14)), furMat);
    cuff.position.set(side * 0.14, -0.1, 0.5);
    cuff.rotation.y = side * -0.18;
    pivot.add(cuff);

    const glove = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.066, 10, 8)), leatherMat);
    glove.scale.set(0.92, 0.85, 1.18);
    glove.position.set(side * 0.15, -0.1, 0.56);
    pivot.add(glove);

    return pivot;
  };

  const leftArm = makeReinArm(-1);
  santa.add(leftArm);

  // Right arm matches left arm when gripping reins (waveAmount=0), lifts forward-up cleanly to wave when waveAmount>0!
  const rightArmPivot = makeReinArm(1);
  santa.add(rightArmPivot);

  // ==================== 3) 4–8 GOLDEN-RIMMED ARTICULATED REINDEER ====================
  let rudolphHalo: THREE.Sprite | null = null;

  const buildReindeer = (phase: number, baseY: number, isRudolph: boolean): ReindeerRig => {
    const group = new THREE.Group();

    const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 16, 12)), deerCoatMat);
    body.scale.set(0.76, 0.84, 2.08);
    body.position.set(0, 0.64, 0.0);
    group.add(body);

    const chest = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.165, 12, 10)), deerBellyMat);
    chest.scale.set(0.86, 0.94, 0.95);
    chest.position.set(0, 0.65, 0.34);
    group.add(chest);

    const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.046, 0.13, 8)), deerBellyMat);
    tail.position.set(0, 0.7, -0.45);
    tail.rotation.x = -0.85;
    group.add(tail);

    // Subtle glowing gold back-saddle rim harness
    const hCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.165, 0.024, 8, 16)), goldMat);
    hCollar.position.set(0, 0.69, 0.31);
    hCollar.rotation.x = 0.5;
    group.add(hCollar);
    const saddleStrap = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.19, 0.018, 6, 14)), velvetRedMat);
    saddleStrap.position.set(0, 0.66, 0.02);
    group.add(saddleStrap);

    const neck = new THREE.Group();
    neck.position.set(0, 0.7, 0.34);
    const neckMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.072, 0.125, 0.46, 12)), deerCoatMat);
    neckMesh.position.set(0, 0.2, 0.09);
    neckMesh.rotation.x = 0.4;
    neck.add(neckMesh);

    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.105, 12, 10)), deerCoatMat);
    head.scale.set(0.84, 0.84, 1.44);
    head.position.set(0, 0.41, 0.25);
    neck.add(head);

    const snout = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.048, 10, 8)),
      isRudolph ? redNoseMat : deerBellyMat
    );
    snout.position.set(0, 0.39, 0.39);
    neck.add(snout);

    if (isRudolph) {
      const rHaloMat = trackMat(
        new THREE.SpriteMaterial({
          map: moteTex,
          color: '#FF524E',
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      );
      rudolphHalo = new THREE.Sprite(rHaloMat);
      rudolphHalo.position.set(0, 0.41, 0.44);
      rudolphHalo.scale.set(1.5, 1.5, 1);
      neck.add(rudolphHalo);
    }

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.032, 0.13, 6)), deerCoatMat);
      ear.position.set(side * 0.095, 0.47, 0.17);
      ear.rotation.z = -side * 0.76;
      neck.add(ear);

      const mainAntler = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.02, 0.44, 6)), antlerMat);
      mainAntler.position.set(side * 0.08, 0.63, 0.16);
      mainAntler.rotation.z = -side * 0.38;
      mainAntler.rotation.x = -0.24;
      neck.add(mainAntler);

      const tineA = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.007, 0.011, 0.18, 6)), antlerMat);
      tineA.position.set(side * 0.15, 0.67, 0.21);
      tineA.rotation.z = -side * 0.88;
      neck.add(tineA);

      const tineB = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.006, 0.01, 0.15, 6)), antlerMat);
      tineB.position.set(side * 0.165, 0.76, 0.13);
      tineB.rotation.z = -side * 0.55;
      tineB.rotation.x = -0.45;
      neck.add(tineB);
    });
    group.add(neck);

    const makeLeg = (lx: number, lz: number) => {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 0.56, lz);
      const upper = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.044, 0.03, 0.3, 8)), deerCoatMat);
      upper.position.y = -0.15;
      const lower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.022, 0.28, 8)), deerCoatMat);
      lower.position.set(0, -0.4, 0.02);
      lower.rotation.x = -0.12;
      const hoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.034, 0.068, 6)), goldMat);
      hoof.position.set(0, -0.54, 0.04);
      pivot.add(upper, lower, hoof);
      group.add(pivot);
      return { pivot, hoof };
    };

    const fl = makeLeg(-0.115, 0.28);
    const fr = makeLeg(0.115, 0.28);
    const bl = makeLeg(-0.115, -0.28);
    const br = makeLeg(0.115, -0.28);

    return {
      group,
      neck,
      frontL: fl.pivot,
      frontR: fr.pivot,
      backL: bl.pivot,
      backR: br.pivot,
      hoofL: bl.hoof,
      hoofR: br.hoof,
      phase,
      baseY,
    };
  };

  // Ascending V/pair formation matching uploaded reference image (Rudolph leads at center front!)
  const deerRows: Array<[number, number, number, boolean]> =
    reindeerCount === 8
      ? [
          [-0.68, 0.08, 2.5, false],
          [0.68, 0.08, 2.5, false],
          [-0.58, 0.22, 4.05, false],
          [0.58, 0.22, 4.05, false],
          [-0.46, 0.36, 5.55, false],
          [0.46, 0.36, 5.55, false],
          [0.0, 0.56, 7.15, true], // Rudolph leading center front!
          [-0.95, 0.28, 4.9, false],
        ]
      : reindeerCount === 6
        ? [
            [-0.52, 0.04, 2.45, false],
            [0.52, 0.04, 2.45, false],
            [-0.48, 0.16, 4.05, false],
            [0.48, 0.16, 4.05, false],
            [-0.42, 0.3, 5.6, false],
            [0.42, 0.3, 5.6, true],
          ]
        : [
            [-0.46, 0.0, 2.35, false],
            [0.46, 0.0, 2.35, false],
            [-0.44, 0.1, 3.9, false],
            [0.44, 0.1, 3.9, true],
          ];

  const reindeerTeam: ReindeerRig[] = deerRows.map(([x, y, z, isLead], idx) => {
    const rig = buildReindeer(idx * 0.72, y, isLead);
    rig.group.position.set(x, y, z);
    root.add(rig.group);
    return rig;
  });

  // Glowing golden-leather reins stretching taut from Santa's gloved hands through the reindeer team!
  [-1, 1].forEach((side) => {
    const pts = [
      new THREE.Vector3(side * 0.47 + 0.02, 1.08, 0.52),
      new THREE.Vector3(side * 0.54, 0.94, 1.48),
      ...deerRows
        .filter(([dx]) => (side < 0 ? dx <= 0 : dx >= 0))
        .sort((a, b) => a[2] - b[2])
        .slice(0, 3)
        .map(([dx, dy, dz]) => new THREE.Vector3(dx, dy + 0.76, dz + 0.25)),
    ];
    const reinCurve = new THREE.CatmullRomCurve3(pts);
    const reinMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(reinCurve, 30, 0.014, 6, false)),
      reinMat
    );
    root.add(reinMesh);
  });

  // Primary golden stardust ribbon trailing beneath sleigh runners
  const trailCount = Math.round((reindeerCount >= 6 ? 110 : 60) * magicIntensity);
  const trailPositions = new Float32Array(trailCount * 3);
  for (let i = 0; i < trailCount; i++) {
    trailPositions[i * 3] = (Math.random() - 0.5) * 1.45;
    trailPositions[i * 3 + 1] = 0.05 + Math.random() * 0.65;
    trailPositions[i * 3 + 2] = -1.2 - (i / trailCount) * 8.5;
  }
  const trailGeo = trackGeo(new THREE.BufferGeometry());
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  const trailMat = trackMat(
    new THREE.PointsMaterial({
      map: moteTex,
      color: '#FAD78A',
      size: 0.3,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const trailPoints = new THREE.Points(trailGeo, trailMat);
  root.add(trailPoints);

  // Live hoof sparkle trails streaming straight back from every reindeer's golden hooves!
  const sparksPerDeer = 18;
  const hoofSparkCount = reindeerTeam.length * sparksPerDeer;
  const hoofSparkPositions = new Float32Array(hoofSparkCount * 3);
  const hoofSparkGeo = trackGeo(new THREE.BufferGeometry());
  hoofSparkGeo.setAttribute('position', new THREE.BufferAttribute(hoofSparkPositions, 3));
  const hoofSparkMat = trackMat(
    new THREE.PointsMaterial({
      map: moteTex,
      color: '#FFE7A8',
      size: 0.22,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const hoofSparks = new THREE.Points(hoofSparkGeo, hoofSparkMat);
  root.add(hoofSparks);

  const updateAnimation = (elapsed: number, waveAmount: number, gallopSpeed: number) => {
    reindeerTeam.forEach((r, rIdx) => {
      const t = elapsed * gallopSpeed + r.phase;
      r.frontL.rotation.x = -0.34 + Math.sin(t) * 0.72;
      r.frontR.rotation.x = -0.34 + Math.sin(t + 0.5) * 0.72;
      r.backL.rotation.x = 0.36 - Math.sin(t + 0.18) * 0.68;
      r.backR.rotation.x = 0.36 - Math.sin(t + 0.68) * 0.68;
      r.neck.rotation.x = Math.sin(t - 0.42) * 0.13;
      r.group.position.y = r.baseY + Math.sin(t) * 0.08;

      // Update trailing hoof sparkle stream behind each galloping reindeer
      for (let s = 0; s < sparksPerDeer; s++) {
        const idx = (rIdx * sparksPerDeer + s) * 3;
        const frac = ((elapsed * 2.2 + s / sparksPerDeer) % 1);
        hoofSparkPositions[idx] =
          r.group.position.x + Math.sin(elapsed * 5 + s + rIdx) * 0.16;
        hoofSparkPositions[idx + 1] =
          r.group.position.y + 0.08 - frac * 0.28 + Math.cos(elapsed * 4 + s) * 0.05;
        hoofSparkPositions[idx + 2] =
          r.group.position.z - 0.35 - frac * 3.6;
      }
    });
    (hoofSparkGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;

    sleighGroup.rotation.x = Math.sin(elapsed * 2.2) * 0.025;
    hatTip.rotation.x = Math.sin(elapsed * 5.2) * 0.14 - 0.14;
    hatTip.rotation.z = Math.sin(elapsed * 3.8 + 0.7) * 0.08;
    beardGroup.rotation.x = Math.sin(elapsed * 4.6) * 0.055 + 0.05;

    if (waveAmount > 0.01) {
      // Lift right arm naturally upward-forward to wave during close pass!
      rightArmPivot.rotation.x = -1.12 * waveAmount;
      rightArmPivot.rotation.z = -(0.24 + Math.sin(elapsed * 8.2) * 0.28) * waveAmount;
      santaHead.rotation.y = 0.34 * waveAmount;
      santaHead.rotation.z = Math.sin(elapsed * 2.4) * 0.05 * waveAmount;
    } else {
      // Both arms rest naturally forward gripping the taut golden reins!
      rightArmPivot.rotation.x = 0;
      rightArmPivot.rotation.z = 0;
      santaHead.rotation.y = Math.sin(elapsed * 0.85) * 0.06;
      santaHead.rotation.z = 0;
    }

    // Subtle twinkle on Santa's velvet coat sparkles
    coatSparkMat.opacity = 0.65 + Math.sin(elapsed * 6.5) * 0.25;

    const attr = trailGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < trailCount; i++) {
      const z = trailPositions[i * 3 + 2];
      trailPositions[i * 3 + 1] =
        0.16 + Math.sin(elapsed * 3.4 + i * 0.62) * 0.16 + Math.abs(z) * 0.032;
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
    hatTip,
    beardGroup,
    reindeerTeam,
    trailPoints,
    trailPositions,
    trailMat,
    hoofSparks,
    hoofSparkMat,
    coatSparkles,
    lanternHalo,
    rudolphHalo,
    updateAnimation,
    dispose,
  };
}
