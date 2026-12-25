import * as THREE from 'three';

export interface ReindeerRig {
  group: THREE.Group;
  neck: THREE.Group;
  frontL: THREE.Group;
  frontR: THREE.Group;
  backL: THREE.Group;
  backR: THREE.Group;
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
  lanternHalo: THREE.Sprite;
  updateAnimation: (elapsed: number, waveAmount: number, gallopSpeed: number) => void;
  dispose: () => void;
}

/**
 * Upgraded original 3D Santa Claus, carved mahogany & champagne-gold sleigh
 * with wrapped miniature gifts, warm garland bulbs, glowing prow lantern,
 * wind-responsive beard & velvet hat, articulated waving arm, and 4–6 galloping
 * anatomically-proportioned reindeer connected by leather harnesses & reins.
 * Zero extra shader PointLights — uses additive halo sprites for silky mobile FPS.
 */
export function buildSantaSleighRig(
  moteTex: THREE.Texture,
  options?: { reindeerCount?: 4 | 6 }
): SantaSleighRig {
  const reindeerCount = options?.reindeerCount ?? 6;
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
  const mahoganyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#3E1A16', roughness: 0.3, metalness: 0.16 })
  );
  const mahoganyDarkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#240E0C', roughness: 0.42, metalness: 0.12 })
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D8B472',
      emissive: '#3D2A10',
      emissiveIntensity: 0.25,
      roughness: 0.2,
      metalness: 0.9,
    })
  );
  const velvetRedMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#781626', roughness: 0.78, metalness: 0.08 })
  );
  const furMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F6F1EA', roughness: 0.92, metalness: 0.02 })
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
  const deerCoatMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#6E472E', roughness: 0.84, metalness: 0.04 })
  );
  const deerBellyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#8C6549', roughness: 0.88, metalness: 0.02 })
  );
  const antlerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#473325', roughness: 0.82, metalness: 0.04 })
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
      emissiveIntensity: 1.9,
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
    new THREE.MeshStandardMaterial({ color: '#5A341C', roughness: 0.62, metalness: 0.15 })
  );
  const redNoseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#C83434',
      emissive: '#A81E1E',
      emissiveIntensity: 0.9,
      roughness: 0.25,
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

  // Engraved champagne-gold side trim rail
  [-0.635, 0.635].forEach((xOff) => {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xOff, 1.14, -1.12),
      new THREE.Vector3(xOff, 0.72, -0.58),
      new THREE.Vector3(xOff, 0.59, 0.22),
      new THREE.Vector3(xOff, 0.65, 0.92),
      new THREE.Vector3(xOff, 0.88, 1.4),
    ]);
    const rail = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(railCurve, 26, 0.024, 8, false)), goldMat);
    sleighGroup.add(rail);

    // Subtle miniature warm garland lights along top rail
    for (let i = 0; i < 6; i++) {
      const pt = railCurve.getPoint(0.1 + i * 0.16);
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 8, 8)), fairyBulbMat);
      bulb.position.set(pt.x + (xOff > 0 ? 0.02 : -0.02), pt.y - 0.02, pt.z);
      sleighGroup.add(bulb);
    }

    // Gold decorative flourish scroll on hull flank
    const scroll = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.11, 0.015, 6, 16)), goldMat);
    scroll.rotation.y = Math.PI * 0.5;
    scroll.position.set(xOff + (xOff > 0 ? 0.025 : -0.025), 0.44, 0.18);
    sleighGroup.add(scroll);
  });

  const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.24, 0.09, 2.02)), mahoganyDarkMat);
  floor.position.set(0, 0.3, -0.02);
  floor.castShadow = true;
  sleighGroup.add(floor);

  const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.26, 0.78, 0.1)), mahoganyMat);
  back.position.set(0, 0.74, -1.06);
  back.rotation.x = -0.22;
  sleighGroup.add(back);

  const backTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.055, 0.13)), goldMat);
  backTrim.position.set(0, 1.12, -1.14);
  backTrim.rotation.x = -0.22;
  sleighGroup.add(backTrim);

  // Tufted leather seat cushion
  const bench = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.25, 0.62)), leatherMat);
  bench.position.set(0, 0.48, -0.22);
  sleighGroup.add(bench);
  const benchLip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.125, 0.125, 1.16, 12)), leatherMat);
  benchLip.rotation.z = Math.PI * 0.5;
  benchLip.position.set(0, 0.48, 0.08);
  sleighGroup.add(benchLip);

  // Sweeping metallic gold runners curving dramatically at the prow (+Z)
  [-0.58, 0.58].forEach((xOff) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(xOff, 0.02, -1.32),
      new THREE.Vector3(xOff, 0.0, 0.92),
      new THREE.Vector3(xOff, 0.09, 1.38),
      new THREE.Vector3(xOff, 0.38, 1.62),
      new THREE.Vector3(xOff, 0.58, 1.44),
      new THREE.Vector3(xOff, 0.52, 1.3),
    ]);
    const rGeo = trackGeo(new THREE.TubeGeometry(curve, 30, 0.038, 10, false));
    const runner = new THREE.Mesh(rGeo, goldMat);
    runner.castShadow = true;
    sleighGroup.add(runner);

    [-0.72, 0.0, 0.68].forEach((zOff) => {
      const strut = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.32, 8)), goldMat);
      strut.position.set(xOff, 0.15, zOff);
      strut.rotation.x = zOff === 0.68 ? 0.18 : -0.06;
      sleighGroup.add(strut);
    });
  });

  // Brass prow lantern with warm glowing core + soft additive halo sprite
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
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const lanternHalo = new THREE.Sprite(lanternHaloMat);
  lanternHalo.position.set(0, 0.92, 1.38);
  lanternHalo.scale.set(1.25, 1.25, 1);
  sleighGroup.add(lanternHalo);

  // Burgundy velvet sack overflowing with wrapped mini gift boxes
  const sack = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.46, 18, 14)), velvetRedMat);
  sack.scale.set(1.12, 1.12, 0.88);
  sack.position.set(-0.08, 0.86, -0.72);
  sack.castShadow = true;
  sleighGroup.add(sack);
  const sackTie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.042, 8, 18)), goldMat);
  sackTie.rotation.x = Math.PI * 0.5;
  sackTie.position.set(-0.08, 1.24, -0.72);
  sleighGroup.add(sackTie);

  // Mini wrapped gift boxes tucked inside the sleigh behind Santa
  const miniGifts: Array<{ pos: [number, number, number]; dims: [number, number, number]; rot: number; mat: THREE.Material }> = [
    { pos: [0.3, 1.12, -0.68], dims: [0.3, 0.28, 0.3], rot: 0.28, mat: giftGreenMat },
    { pos: [-0.34, 1.1, -0.62], dims: [0.26, 0.24, 0.24], rot: -0.32, mat: giftIvoryMat },
    { pos: [0.06, 1.28, -0.82], dims: [0.28, 0.22, 0.26], rot: 0.14, mat: giftBlueMat },
  ];
  miniGifts.forEach((mg) => {
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(...mg.dims)), mg.mat);
    box.position.set(...mg.pos);
    box.rotation.set(0.08, mg.rot, -0.05);
    const ribA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(mg.dims[0] + 0.014, mg.dims[1] + 0.014, 0.045)), goldMat);
    const ribB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, mg.dims[1] + 0.014, mg.dims[2] + 0.014)), goldMat);
    box.add(ribA, ribB);
    sleighGroup.add(box);
  });

  // ==================== 2) SANTA CLAUS (detailed adult proportions + wind flutter!) ====================
  const santa = new THREE.Group();
  santa.position.set(0.05, 0.62, -0.06);
  sleighGroup.add(santa);

  // Velvet coat torso with natural chest taper
  const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.25, 0.37, 0.68, 18)), velvetRedMat);
  torso.position.y = 0.36;
  torso.castShadow = true;
  santa.add(torso);

  const shoulders = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.27, 14, 12)), velvetRedMat);
  shoulders.scale.set(1.24, 0.56, 0.85);
  shoulders.position.set(0, 0.62, 0);
  santa.add(shoulders);

  const coatHem = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.35, 0.056, 8, 22)), furMat);
  coatHem.rotation.x = Math.PI * 0.5;
  coatHem.position.y = 0.06;
  santa.add(coatHem);

  const frontPlacket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.085, 0.62, 0.045)), furMat);
  frontPlacket.position.set(0, 0.36, 0.31);
  santa.add(frontPlacket);

  const belt = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.315, 0.04, 8, 22)), leatherMat);
  belt.rotation.x = Math.PI * 0.5;
  belt.position.y = 0.25;
  santa.add(belt);

  const buckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.125, 0.1, 0.032)), goldMat);
  buckle.position.set(0, 0.25, 0.325);
  santa.add(buckle);

  const collar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.22, 0.055, 8, 20)), furMat);
  collar.rotation.x = Math.PI * 0.5;
  collar.position.y = 0.68;
  santa.add(collar);

  // Seated legs & leather boots
  [-0.14, 0.14].forEach((lx) => {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.085, 0.42, 12)), velvetRedMat);
    leg.rotation.x = Math.PI * 0.48;
    leg.position.set(lx, 0.04, 0.24);
    santa.add(leg);
    const bootCuff = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.088, 0.028, 6, 12)), furMat);
    bootCuff.position.set(lx, 0.02, 0.41);
    santa.add(bootCuff);
    const boot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.125, 0.16, 0.22)), leatherMat);
    boot.position.set(lx, -0.07, 0.46);
    santa.add(boot);
  });

  // Head group (nods & smiles toward camera during close pass!)
  const santaHead = new THREE.Group();
  santaHead.position.y = 0.87;
  santa.add(santaHead);

  const headMesh = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.175, 18, 16)), skinMat);
  headMesh.castShadow = true;
  santaHead.add(headMesh);

  // Warm cheeks, nose, eyes, brow tufts
  const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 10, 8)), cheekMat);
  nose.position.set(0, -0.005, 0.172);
  santaHead.add(nose);
  [-0.062, 0.062].forEach((ex) => {
    const cheek = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.038, 10, 8)), cheekMat);
    cheek.scale.set(1.15, 0.72, 0.42);
    cheek.position.set(ex * 1.48, -0.025, 0.145);
    santaHead.add(cheek);

    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.017, 8, 8)), leatherMat);
    eye.position.set(ex, 0.045, 0.155);
    santaHead.add(eye);

    const brow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.046, 0.018, 0.02)), beardMat);
    brow.position.set(ex, 0.078, 0.155);
    brow.rotation.z = ex < 0 ? 0.15 : -0.15;
    santaHead.add(brow);
  });

  // White flowing hair at back/sides
  const backHair = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.165, 12, 10)), beardMat);
  backHair.scale.set(1.06, 0.78, 0.78);
  backHair.position.set(0, 0.01, -0.065);
  santaHead.add(backHair);

  // Wind-responsive sculpted beard + mustache group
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
  [-0.062, 0.062].forEach((mx, i) => {
    const must = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.056, 10, 8)), beardMat);
    must.scale.set(1.3, 0.52, 0.56);
    must.position.set(mx, 0.005, 0.055);
    must.rotation.z = i === 0 ? 0.28 : -0.28;
    beardGroup.add(must);
  });

  // Velvet Santa hat + fur trim + wind-fluttering hat tail
  const hatBrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.172, 0.044, 8, 20)), furMat);
  hatBrim.rotation.x = Math.PI * 0.5;
  hatBrim.position.y = 0.105;
  santaHead.add(hatBrim);

  const hatTip = new THREE.Group();
  hatTip.position.set(0, 0.13, -0.02);
  const hatCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.16, 0.38, 16)), velvetRedMat);
  hatCone.position.set(0, 0.16, -0.05);
  hatCone.rotation.x = -0.45;
  const pom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.05, 10, 8)), furMat);
  pom.position.set(0, 0.31, -0.17);
  hatTip.add(hatCone, pom);
  santaHead.add(hatTip);

  // Left arm holding reins steady
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.29, 0.58, 0.04);
  const laMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.078, 0.066, 0.38, 12)), velvetRedMat);
  laMesh.rotation.x = Math.PI * 0.4;
  laMesh.position.set(0, -0.06, 0.17);
  const laCuff = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.072, 0.026, 6, 12)), furMat);
  laCuff.position.set(0, -0.12, 0.32);
  const laGlove = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.064, 10, 8)), leatherMat);
  laGlove.position.set(0, -0.12, 0.38);
  leftArm.add(laMesh, laCuff, laGlove);
  santa.add(leftArm);

  // Right arm (articulated shoulder pivot for waving!)
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.3, 0.58, 0.04);
  const raMesh = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.078, 0.066, 0.42, 12)), velvetRedMat);
  raMesh.position.set(0.14, 0.16, 0.06);
  raMesh.rotation.z = -0.68;
  const raCuff = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.072, 0.026, 6, 12)), furMat);
  raCuff.position.set(0.27, 0.28, 0.09);
  raCuff.rotation.z = -0.68;
  const raGlove = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.066, 10, 8)), leatherMat);
  raGlove.position.set(0.33, 0.35, 0.1);
  rightArmPivot.add(raMesh, raCuff, raGlove);
  santa.add(rightArmPivot);

  // ==================== 3) 4–6 ARTICULATED GALLOPING REINDEER ====================
  const buildReindeer = (phase: number, baseY: number, isLead: boolean): ReindeerRig => {
    const group = new THREE.Group();

    // Sleek sculpted aerodynamic torso (no blunt cylinder caps!)
    const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 16, 12)), deerCoatMat);
    body.scale.set(0.76, 0.84, 2.08);
    body.position.set(0, 0.64, 0.0);
    body.castShadow = true;
    group.add(body);

    const chest = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.165, 12, 10)), deerBellyMat);
    chest.scale.set(0.86, 0.94, 0.95);
    chest.position.set(0, 0.65, 0.34);
    group.add(chest);

    const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.046, 0.13, 8)), deerBellyMat);
    tail.position.set(0, 0.7, -0.45);
    tail.rotation.x = -0.85;
    group.add(tail);

    // Ornate leather & gold harness collar + bell
    const hCollar = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.155, 0.022, 8, 16)), goldMat);
    hCollar.position.set(0, 0.69, 0.31);
    hCollar.rotation.x = 0.5;
    group.add(hCollar);
    const bell = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.026, 8, 8)), goldMat);
    bell.position.set(0, 0.54, 0.38);
    group.add(bell);

    // Arched neck & sculpted head with branched multi-tine antlers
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
      trackGeo(new THREE.SphereGeometry(0.045, 10, 8)),
      isLead ? redNoseMat : deerBellyMat
    );
    snout.position.set(0, 0.39, 0.39);
    neck.add(snout);

    [-1, 1].forEach((side) => {
      const ear = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.032, 0.13, 6)), deerCoatMat);
      ear.position.set(side * 0.095, 0.47, 0.17);
      ear.rotation.z = -side * 0.76;
      neck.add(ear);

      const mainAntler = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.02, 0.42, 6)), antlerMat);
      mainAntler.position.set(side * 0.08, 0.62, 0.16);
      mainAntler.rotation.z = -side * 0.38;
      mainAntler.rotation.x = -0.24;
      neck.add(mainAntler);

      const tineA = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.007, 0.011, 0.18, 6)), antlerMat);
      tineA.position.set(side * 0.145, 0.66, 0.21);
      tineA.rotation.z = -side * 0.88;
      neck.add(tineA);

      const tineB = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.006, 0.01, 0.14, 6)), antlerMat);
      tineB.position.set(side * 0.16, 0.74, 0.13);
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
      const hoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.032, 0.065, 6)), leatherMat);
      hoof.position.set(0, -0.54, 0.04);
      pivot.add(upper, lower, hoof);
      group.add(pivot);
      return pivot;
    };

    return {
      group,
      neck,
      frontL: makeLeg(-0.115, 0.28),
      frontR: makeLeg(0.115, 0.28),
      backL: makeLeg(-0.115, -0.28),
      backR: makeLeg(0.115, -0.28),
      phase,
      baseY,
    };
  };

  const deerRows: Array<[number, number, number]> =
    reindeerCount === 6
      ? [
          [-0.46, 0.0, 2.35],
          [0.46, 0.0, 2.35],
          [-0.45, 0.06, 3.88],
          [0.45, 0.06, 3.88],
          [-0.42, 0.14, 5.42],
          [0.42, 0.14, 5.42],
        ]
      : [
          [-0.46, 0.0, 2.35],
          [0.46, 0.0, 2.35],
          [-0.44, 0.08, 3.9],
          [0.44, 0.08, 3.9],
        ];

  const reindeerTeam: ReindeerRig[] = deerRows.map(([x, y, z], idx) => {
    const isLead = idx === deerRows.length - 1;
    const rig = buildReindeer(idx * 0.78, y, isLead);
    rig.group.position.set(x, y, z);
    root.add(rig.group);
    return rig;
  });

  // Curved leather reins connecting Santa's hand through every harness collar cleanly
  [-1, 1].forEach((side) => {
    const pts = [
      new THREE.Vector3(-0.24, 1.04, 0.3),
      new THREE.Vector3(side * 0.38, 0.88, 1.38),
      ...deerRows
        .filter(([dx]) => Math.sign(dx) === side)
        .map(([dx, dy, dz]) => new THREE.Vector3(dx, dy + 0.76, dz + 0.25)),
    ];
    const reinCurve = new THREE.CatmullRomCurve3(pts);
    const reinMesh = new THREE.Mesh(
      trackGeo(new THREE.TubeGeometry(reinCurve, reindeerCount === 6 ? 32 : 24, 0.013, 6, false)),
      reinMat
    );
    root.add(reinMesh);
  });

  // Shimmering golden stardust trail trailing behind the sleigh runners
  const trailCount = reindeerCount === 6 ? 72 : 48;
  const trailPositions = new Float32Array(trailCount * 3);
  for (let i = 0; i < trailCount; i++) {
    trailPositions[i * 3] = (Math.random() - 0.5) * 1.25;
    trailPositions[i * 3 + 1] = 0.08 + Math.random() * 0.65;
    trailPositions[i * 3 + 2] = -1.3 - (i / trailCount) * 6.2;
  }
  const trailGeo = trackGeo(new THREE.BufferGeometry());
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  const trailMat = trackMat(
    new THREE.PointsMaterial({
      map: moteTex,
      size: 0.28,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const trailPoints = new THREE.Points(trailGeo, trailMat);
  root.add(trailPoints);

  const updateAnimation = (elapsed: number, waveAmount: number, gallopSpeed: number) => {
    reindeerTeam.forEach((r) => {
      const t = elapsed * gallopSpeed + r.phase;
      // Dynamic majestic aerial gallop stride!
      r.frontL.rotation.x = -0.32 + Math.sin(t) * 0.72;
      r.frontR.rotation.x = -0.32 + Math.sin(t + 0.5) * 0.72;
      r.backL.rotation.x = 0.34 - Math.sin(t + 0.18) * 0.68;
      r.backR.rotation.x = 0.34 - Math.sin(t + 0.68) * 0.68;
      r.neck.rotation.x = Math.sin(t - 0.42) * 0.13;
      r.group.position.y = r.baseY + Math.sin(t) * 0.075;
    });

    // Subtle wind flutter in Santa's hat & beard + gentle sleigh bob
    sleighGroup.rotation.x = Math.sin(elapsed * 2.2) * 0.025;
    hatTip.rotation.x = Math.sin(elapsed * 5.2) * 0.12 - 0.12;
    hatTip.rotation.z = Math.sin(elapsed * 3.8 + 0.7) * 0.06;
    beardGroup.rotation.x = Math.sin(elapsed * 4.6) * 0.055 + 0.05;

    // Articulated waving greeting!
    if (waveAmount > 0.01) {
      rightArmPivot.rotation.z = Math.sin(elapsed * 8.2) * 0.38 * waveAmount + 0.28 * waveAmount;
      santaHead.rotation.y = 0.34 * waveAmount;
      santaHead.rotation.z = Math.sin(elapsed * 2.4) * 0.05 * waveAmount;
    } else {
      rightArmPivot.rotation.z = 0;
      santaHead.rotation.y = Math.sin(elapsed * 0.85) * 0.08;
      santaHead.rotation.z = 0;
    }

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
    lanternHalo,
    updateAnimation,
    dispose,
  };
}
