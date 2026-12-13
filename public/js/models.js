import * as THREE from 'three';

function makeStripedSpineMaterial() {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: 0xbac4d4, roughness: 0.3, metalness: 0.75 });
  }
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  // Metallic silver-white base with bold horizontal dark-black ribbed stripes (just like reference!)
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, '#444854');
  grad.addColorStop(0.5, '#f2f5fa');
  grad.addColorStop(1, '#3a3e4a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  for (let y = 0; y < 256; y += 36) {
    ctx.fillStyle = '#0e1016';
    ctx.fillRect(0, y, 128, 15);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(0, y + 15, 128, 4);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32, metalness: 0.65 });
}

function makeVenomWingMaterial(isPirate = false) {
  if (typeof document === 'undefined') {
    return new THREE.MeshStandardMaterial({ color: isPirate ? 0x8b1d8f : 0xc94f8f, roughness: 0.4, metalness: 0.35 });
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Rich magenta-pink metallic gradient with dark panel veins matching the uploaded Venomian fighter
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  if (isPirate) {
    grad.addColorStop(0, '#5a1478');
    grad.addColorStop(0.45, '#b82ec9');
    grad.addColorStop(1, '#3d0c54');
  } else {
    grad.addColorStop(0, '#7d2658');
    grad.addColorStop(0.42, '#e272ad');
    grad.addColorStop(0.72, '#b94482');
    grad.addColorStop(1, '#4c1736');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Dark metallic geometric wing panel seams
  ctx.strokeStyle = 'rgba(25, 10, 24, 0.72)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(130, 120);
  ctx.lineTo(256, 40);
  ctx.moveTo(130, 120);
  ctx.lineTo(220, 256);
  ctx.moveTo(45, 256);
  ctx.lineTo(95, 75);
  ctx.stroke();

  // Dark metallic leading-edge border
  ctx.fillStyle = 'rgba(20, 22, 30, 0.75)';
  ctx.fillRect(0, 0, 256, 20);

  const tex = new THREE.CanvasTexture(canvas);
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.38,
    metalness: 0.35,
    side: THREE.DoubleSide
  });
}

const MAT = {
  furOrange: new THREE.MeshStandardMaterial({ color: 0xd98434, roughness: 0.75 }),
  furCream: new THREE.MeshStandardMaterial({ color: 0xf4e8d1, roughness: 0.8 }),
  furDark: new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.7 }),
  jacketWhite: new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.45, metalness: 0.15 }),
  jacketBlue: new THREE.MeshStandardMaterial({ color: 0x2f88e8, roughness: 0.35, metalness: 0.3 }),
  scarfRed: new THREE.MeshStandardMaterial({ color: 0xc92a35, roughness: 0.7 }),
  pantsGreen: new THREE.MeshStandardMaterial({ color: 0x2e7d3c, roughness: 0.7 }),
  metalSilver: new THREE.MeshStandardMaterial({ color: 0xbac4d4, roughness: 0.3, metalness: 0.75 }),
  metalDark: new THREE.MeshStandardMaterial({ color: 0x20252e, roughness: 0.4, metalness: 0.65 }),
  bootRed: new THREE.MeshStandardMaterial({ color: 0xc2383e, roughness: 0.45, metalness: 0.25 }),
  visorGreen: new THREE.MeshStandardMaterial({
    color: 0x30ff78,
    emissive: 0x10d855,
    emissiveIntensity: 0.9,
    transparent: true,
    opacity: 0.8
  }),
  venomHull: new THREE.MeshStandardMaterial({ color: 0x7e83a8, roughness: 0.35, metalness: 0.65 }),
  venomDark: new THREE.MeshStandardMaterial({ color: 0x1a1d26, roughness: 0.4, metalness: 0.75 }),
  venomEyeGreen: new THREE.MeshStandardMaterial({
    color: 0x2aff66,
    emissive: 0x00e64d,
    emissiveIntensity: 2.2
  }),
  venomSpine: makeStripedSpineMaterial(),
  venomWing: makeVenomWingMaterial(false),
  venomWingPirate: makeVenomWingMaterial(true),
  gunBlack: new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.35, metalness: 0.6 }),
  gunRed: new THREE.MeshStandardMaterial({ color: 0xd92b2b, roughness: 0.35, metalness: 0.2 }),
  electricCyan: new THREE.MeshStandardMaterial({
    color: 0x56f4ff,
    emissive: 0x00d9ff,
    emissiveIntensity: 2.0
  }),
  shipWhite: new THREE.MeshStandardMaterial({ color: 0xecf2fa, roughness: 0.28, metalness: 0.35 }),
  shipBlue: new THREE.MeshStandardMaterial({ color: 0x2052e8, roughness: 0.25, metalness: 0.45 }),
  shipYellow: new THREE.MeshStandardMaterial({ color: 0xf6d32d, emissive: 0x705800, roughness: 0.35 }),
  cockpitGlass: new THREE.MeshStandardMaterial({
    color: 0x162436,
    roughness: 0.1,
    metalness: 0.85,
    transparent: true,
    opacity: 0.72
  }),
  thrusterGlow: new THREE.MeshBasicMaterial({ color: 0x38d8ff }),
  rustMetal: new THREE.MeshStandardMaterial({ color: 0x7a482c, roughness: 0.85, metalness: 0.45 }),
  rustGrey: new THREE.MeshStandardMaterial({ color: 0x545961, roughness: 0.8, metalness: 0.4 }),
  robotMetal: new THREE.MeshStandardMaterial({ color: 0x373e4c, roughness: 0.35, metalness: 0.8 }),
  robotArmor: new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.4, metalness: 0.7 }),
  robotRed: new THREE.MeshStandardMaterial({
    color: 0xff2838,
    emissive: 0xff1122,
    emissiveIntensity: 1.8
  }),
  piratePurple: new THREE.MeshStandardMaterial({ color: 0x4b1b6e, roughness: 0.3, metalness: 0.65 }),
  pirateGlow: new THREE.MeshStandardMaterial({
    color: 0xd938ff,
    emissive: 0xb400ff,
    emissiveIntensity: 1.9
  }),
  rescueGreen: new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.35, metalness: 0.4 }),
  goldCommander: new THREE.MeshStandardMaterial({
    color: 0xffc42e,
    emissive: 0x6b4800,
    roughness: 0.25,
    metalness: 0.85
  })
};

/**
 * Electric Blaster Pistol matching the uploaded black sci-fi blaster reference
 * - Blocky black upper slide with diagonal vents
 * - Silver breech/ejection block
 * - Red side switch
 * - Under-barrel electric capacitor with 3 glowing cyan LEDs
 * - Angled futuristic grip + crackling electric muzzle core
 */
export function createElectricBlasterModel(isCommander = false) {
  const gun = new THREE.Group();

  // Main upper slide
  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.54), MAT.gunBlack);
  slide.position.set(0, 0.08, -0.06);
  gun.add(slide);

  // Rear ridged housing
  const rear = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.135, 0.18), MAT.gunBlack);
  rear.position.set(0, 0.085, 0.14);
  gun.add(rear);

  // Silver breech window
  const breech = new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.075, 0.12), MAT.metalSilver);
  breech.position.set(0, 0.105, -0.01);
  gun.add(breech);

  // Front & rear iron sights
  const fSight = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.035, 0.04), MAT.gunBlack);
  fSight.position.set(0, 0.155, -0.28);
  gun.add(fSight);

  const rSight = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.04), MAT.gunBlack);
  rSight.position.set(0, 0.165, 0.19);
  gun.add(rSight);

  // Under-barrel electric capacitor block
  const capBlock = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.09, 0.22), MAT.gunBlack);
  capBlock.position.set(0, -0.015, -0.14);
  gun.add(capBlock);

  // Cylindrical lower electric emitter barrel
  const lowerBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.14, 12), MAT.metalDark);
  lowerBarrel.rotation.x = Math.PI / 2;
  lowerBarrel.position.set(0, -0.015, -0.29);
  gun.add(lowerBarrel);

  // Glowing electric core inside muzzle
  const muzzleCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.034, 10, 10),
    isCommander ? MAT.goldCommander : MAT.electricCyan
  );
  muzzleCore.position.set(0, 0.06, -0.34);
  muzzleCore.name = 'muzzleCore';
  gun.add(muzzleCore);

  // 3 glowing cyan LED indicators on both sides of capacitor
  for (let i = 0; i < 3; i++) {
    for (const side of [-1, 1]) {
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.024), MAT.electricCyan);
      led.position.set(side * 0.05, -0.015, -0.18 + i * 0.042);
      gun.add(led);
    }
  }

  // Red side button (on both sides)
  for (const side of [-1, 1]) {
    const btn = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.032, 0.075), MAT.gunRed);
    btn.position.set(side * 0.056, 0.03, 0.0);
    gun.add(btn);

    // Silver Fox emblem plate near nose
    const badge = new THREE.Mesh(
      new THREE.BoxGeometry(0.008, 0.03, 0.065),
      isCommander ? MAT.goldCommander : MAT.metalSilver
    );
    badge.position.set(side * 0.057, 0.095, -0.23);
    gun.add(badge);
  }

  // Trigger guard & silver trigger
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.16), MAT.gunBlack);
  guard.position.set(0, -0.075, 0.03);
  gun.add(guard);

  const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.065, 0.025), MAT.metalSilver);
  trigger.position.set(0, -0.035, 0.04);
  trigger.rotation.x = 0.25;
  gun.add(trigger);

  // Angled futuristic handle grip
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.28, 0.11), MAT.gunBlack);
  grip.position.set(0, -0.14, 0.16);
  grip.rotation.x = -0.32;
  gun.add(grip);

  const pommel = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.06, 0.14), MAT.gunBlack);
  pommel.position.set(0, -0.27, 0.21);
  pommel.rotation.x = -0.32;
  gun.add(pommel);

  // Invisible muzzle point reference
  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0.06, -0.38);
  muzzlePoint.name = 'muzzlePoint';
  gun.add(muzzlePoint);

  return gun;
}

/**
 * Fox Pilot Character matching the uploaded character images:
 * - Orange fox head with white muzzle, forehead stripe, pointed ears
 * - Green tactical eyepiece/scouter on right eye + silver communicator headset
 * - White pilot jacket with blue trim, red scarf, green pants, metallic/red boots
 * - Fluffy white-tipped tail + electric blaster in right hand
 */
export function createFoxPilotModel(options = {}) {
  const { isCommander = false, isAlly = false } = options;
  const root = new THREE.Group();

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.17, 0.82, 0);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.17, 0.82, 0);

  for (const leg of [leftLeg, rightLeg]) {
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 0.24), MAT.pantsGreen);
    thigh.position.y = -0.22;
    leg.add(thigh);

    const bootShin = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.34, 0.25), MAT.metalSilver);
    bootShin.position.y = -0.58;
    leg.add(bootShin);

    const bootToe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.36), MAT.bootRed);
    bootToe.position.set(0, -0.74, 0.07);
    leg.add(bootToe);
  }
  root.add(leftLeg, rightLeg);

  // Torso (White pilot jacket + green belt + red scarf)
  const torso = new THREE.Group();
  torso.position.y = 1.18;
  root.add(torso);

  const jacket = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.62, 0.32),
    isAlly ? MAT.jacketBlue : MAT.jacketWhite
  );
  torso.add(jacket);

  // Blue shoulder pads / commander gold epaulettes
  const shoulderMat = isCommander ? MAT.goldCommander : MAT.jacketBlue;
  for (const side of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.34), shoulderMat);
    pad.position.set(side * 0.28, 0.28, 0);
    torso.add(pad);
  }

  // Red scarf around neck
  const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.15, 10), MAT.scarfRed);
  scarf.position.y = 0.33;
  torso.add(scarf);

  // Belt & reflector hexagon on hip
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 0.34), MAT.furDark);
  belt.position.y = -0.32;
  torso.add(belt);

  const reflector = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 6), MAT.metalSilver);
  reflector.rotation.z = Math.PI / 2;
  reflector.position.set(0.31, -0.3, 0.04);
  torso.add(reflector);

  // Fluffy Fox Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.25, -0.18);
  const tailBase = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 8), MAT.furOrange);
  tailBase.rotation.x = -Math.PI * 0.68;
  tailBase.position.set(0, -0.05, -0.25);
  tailPivot.add(tailBase);

  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 8), MAT.furCream);
  tailTip.rotation.x = Math.PI * 0.32;
  tailTip.position.set(0, -0.18, -0.52);
  tailPivot.add(tailTip);
  torso.add(tailPivot);

  // Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.37, 0.22, 0);
  const lSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.18), MAT.jacketWhite);
  lSleeve.position.y = -0.18;
  leftArm.add(lSleeve);
  const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 0.15), MAT.metalDark);
  lHand.position.y = -0.45;
  leftArm.add(lHand);
  torso.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.37, 0.22, 0);
  const rSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.18), MAT.jacketWhite);
  rSleeve.position.y = -0.18;
  rightArm.add(rSleeve);
  const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.16, 0.15), MAT.metalDark);
  rHand.position.y = -0.45;
  rightArm.add(rHand);

  // Attach Electric Blaster to right hand (pointing forward +Z in local model space, wait: character faces -Z!)
  const blaster = createElectricBlasterModel(isCommander);
  blaster.scale.setScalar(0.85);
  blaster.position.set(0, -0.46, -0.22);
  rightArm.add(blaster);
  rightArm.rotation.x = 0.72; // Aim forward
  torso.add(rightArm);

  // Fox Head
  const head = new THREE.Group();
  head.position.set(0, 0.56, 0);
  torso.add(head);

  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.44), MAT.furOrange);
  head.add(cranium);

  // Cheek fluff (cream)
  const cheeks = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.18, 0.34), MAT.furCream);
  cheeks.position.set(0, -0.1, -0.02);
  head.add(cheeks);

  // White forehead stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.04), MAT.furCream);
  stripe.position.set(0, 0.1, -0.22);
  head.add(stripe);

  // Fox muzzle + black nose (facing -Z)
  const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.24), MAT.furCream);
  muzzle.position.set(0, -0.07, -0.28);
  head.add(muzzle);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.06), MAT.gunBlack);
  nose.position.set(0, -0.02, -0.41);
  head.add(nose);

  // Eyes (green)
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x22d64b });
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.03), eyeMat);
    eye.position.set(side * 0.11, 0.04, -0.22);
    head.add(eye);
  }

  // Pointed Fox Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 4), MAT.furOrange);
    ear.position.set(side * 0.17, 0.32, 0.02);
    ear.rotation.z = -side * 0.18;
    head.add(ear);
  }

  // Silver headset + Green targeting scouter visor over right eye
  const headsetBand = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.12), MAT.metalSilver);
  headsetBand.position.set(0, 0.22, 0);
  head.add(headsetBand);

  for (const side of [-1, 1]) {
    const earCup = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.18, 0.16), MAT.metalSilver);
    earCup.position.set(side * 0.26, 0.05, 0);
    head.add(earCup);
  }

  const scouter = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.1, 0.04), MAT.visorGreen);
  scouter.position.set(0.12, 0.05, -0.25);
  head.add(scouter);

  // Commander golden crest if Commander rank achieved
  if (isCommander) {
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.08), MAT.goldCommander);
    crest.position.set(0, 0.31, -0.06);
    head.add(crest);
  }

  root.userData = { leftLeg, rightLeg, leftArm, rightArm, tailPivot, head, blaster };
  return root;
}

/**
 * Hero Blue-White Star Fighter matching the uploaded Arwing reference photo!
 * Supports progressive build stages (stage 0..4) for Chapter 2 & Chapter 5 hangar assembly!
 */
export function createStarFighterModel(options = {}) {
  const { isCommander = false, buildStage = 4 } = options;
  const ship = new THREE.Group();

  // Part 1: Main White-Grey Pointed Fuselage & Straight Sleek Nose (facing -Z)
  const partHull = new THREE.Group();
  partHull.name = 'part_hull';

  // Straight 4-sided aerodynamic nose cone (geometry rotated cleanly: Y first, then X -> points straight along -Z!)
  const noseGeom = new THREE.ConeGeometry(1.0, 5.4, 4);
  noseGeom.rotateY(Math.PI / 4);
  noseGeom.rotateX(-Math.PI / 2);
  noseGeom.scale(1.02, 0.58, 1.0);
  const nose = new THREE.Mesh(noseGeom, MAT.shipWhite);
  nose.position.set(0, 0.0, -3.9);
  partHull.add(nose);

  // Sharp metallic nose tip
  const tipGeom = new THREE.ConeGeometry(0.24, 0.85, 4);
  tipGeom.rotateY(Math.PI / 4);
  tipGeom.rotateX(-Math.PI / 2);
  tipGeom.scale(1.0, 0.65, 1.0);
  const noseTip = new THREE.Mesh(tipGeom, MAT.metalSilver);
  noseTip.position.set(0, 0.0, -6.7);
  partHull.add(noseTip);

  // Main center fuselage seamlessly aligned with nose base (width ~1.44, height ~0.82)
  const midBody = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.82, 3.6), MAT.shipWhite);
  midBody.position.set(0, 0, 0.55);
  partHull.add(midBody);

  // Flush dark top stripe sloping down the nose
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 3.0), MAT.metalDark);
  stripe.position.set(0, 0.25, -2.55);
  stripe.rotation.x = 0.085;
  partHull.add(stripe);

  // Sleek sloped Cockpit Glass Canopy + Fox Pilot inside
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.56, 2.05), MAT.cockpitGlass);
  canopy.position.set(0, 0.58, -0.05);
  canopy.rotation.x = 0.12;
  partHull.add(canopy);

  // Rear dorsal cowling behind cockpit
  const cowling = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.72, 1.65), MAT.shipWhite);
  cowling.position.set(0, 0.62, 1.55);
  cowling.rotation.x = -0.18;
  partHull.add(cowling);

  // Mini Fox head visible inside cockpit
  const pilotHead = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), MAT.furOrange);
  pilotHead.position.set(0, 0.5, -0.08);
  partHull.add(pilotHead);
  const pilotVisor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.05), MAT.visorGreen);
  pilotVisor.position.set(0.1, 0.54, -0.31);
  partHull.add(pilotVisor);

  ship.add(partHull);

  // Part 2: Iconic Swept Cobalt-Blue Side Fins (G-Diffuser) & Swept White-Yellow Delta Wings
  const partWings = new THREE.Group();
  partWings.name = 'part_wings';

  const finMat = isCommander ? MAT.goldCommander : MAT.shipBlue;

  // Custom sleek Arwing-style blue blade silhouette (in local Y-Z plane, pointing forward -Z)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.25);     // front lower tip
  bladeShape.lineTo(3.6, 1.85);    // tall rear upper peak
  bladeShape.lineTo(4.6, 1.1);     // rear upper tail
  bladeShape.lineTo(4.0, -0.25);   // rear base
  bladeShape.closePath();

  const bladeGeom = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2
  });
  // Rotate so shape's +X runs from front (-Z) to rear (+Z) and depth is along X
  bladeGeom.rotateY(-Math.PI / 2);
  bladeGeom.translate(0.12, 0, -2.9);

  // Helper for symmetric swept-back white delta wings (proper outward normals on both sides)
  const makeWingGeom = (side) => {
    const s = new THREE.Shape();
    if (side > 0) {
      s.moveTo(0, 0.95);
      s.lineTo(4.4, -0.55);
      s.lineTo(4.6, -0.98);
      s.lineTo(0, -0.92);
    } else {
      s.moveTo(0, -0.92);
      s.lineTo(-4.6, -0.98);
      s.lineTo(-4.4, -0.55);
      s.lineTo(0, 0.95);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 1
    });
    // rotateX(-PI/2) maps +Y -> -Z (front) and -Y -> +Z (swept backward!)
    g.rotateX(-Math.PI / 2);
    return g;
  };

  for (const side of [-1, 1]) {
    // Tall swept cobalt-blue G-Diffuser blade flanking the hull (symmetric!)
    const blueFin = new THREE.Mesh(bladeGeom, finMat);
    blueFin.position.set(side * 1.18, 0.05, 0.0);
    blueFin.rotation.z = -side * 0.22;
    partWings.add(blueFin);

    // Swept-back white main delta wing (outward normals on left & right)
    const wing = new THREE.Mesh(makeWingGeom(side), MAT.shipWhite);
    wing.position.set(side * 1.25, -0.06, 1.05);
    wing.rotation.z = -side * 0.05;
    partWings.add(wing);

    // Yellow wingtip accent aligned with swept-back wingtip
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.42), MAT.shipYellow);
    tip.position.set(side * 5.75, -0.24, 1.82);
    tip.rotation.y = -side * 0.32;
    partWings.add(tip);
  }
  ship.add(partWings);

  // Part 3: Dual Plasma Engines & Thruster Glow
  const partEngines = new THREE.Group();
  partEngines.name = 'part_engines';

  const thrusterCones = [];
  for (const side of [-0.55, 0.55]) {
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 0.9, 10), MAT.metalDark);
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(side, 0, 2.55);
    partEngines.add(nozzle);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.8, 10), MAT.thrusterGlow);
    flame.rotation.x = Math.PI / 2;
    flame.position.set(side, 0, 3.6);
    partEngines.add(flame);
    thrusterCones.push(flame);
  }
  ship.add(partEngines);

  // Part 4: Twin Laser Cannons
  const partWeapons = new THREE.Group();
  partWeapons.name = 'part_weapons';

  for (const side of [-1, 1]) {
    const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.9, 8), MAT.metalSilver);
    cannon.rotation.x = Math.PI / 2;
    cannon.position.set(side * 1.85, -0.24, -0.85);
    partWeapons.add(cannon);

    const tipGlow = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), MAT.electricCyan);
    tipGlow.position.set(side * 1.85, -0.24, -1.82);
    partWeapons.add(tipGlow);
  }
  ship.add(partWeapons);

  ship.userData = {
    parts: [partHull, partWings, partEngines, partWeapons],
    thrusterCones,
    setBuildStage(stage) {
      this.parts.forEach((p, idx) => {
        p.visible = idx < stage;
      });
    }
  };
  ship.userData.setBuildStage(buildStage);
  return ship;
}

/**
 * Old Rusty Escape Ship (Chapter 1 - Escaping Earth)
 */
export function createOldEscapeShipModel() {
  const ship = new THREE.Group();

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.3, 4.6), MAT.rustMetal);
  ship.add(body);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.95, 1.8), MAT.rustGrey);
  nose.position.set(0, -0.1, -3.0);
  ship.add(nose);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 1.3), MAT.cockpitGlass);
  glass.position.set(0, 0.62, -1.6);
  ship.add(glass);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 2.1), MAT.rustGrey);
    wing.position.set(side * 2.1, -0.15, 0.6);
    wing.rotation.z = side * 0.12;
    ship.add(wing);

    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 1.5, 8), MAT.metalDark);
    engine.rotation.x = Math.PI / 2;
    engine.position.set(side * 1.1, 0, 2.5);
    ship.add(engine);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.35, 1.5, 8),
      new THREE.MeshBasicMaterial({ color: 0xff8822 })
    );
    flame.rotation.x = Math.PI / 2;
    flame.position.set(side * 1.1, 0, 3.6);
    ship.add(flame);
  }
  return ship;
}

/**
 * Friendly Rescue Ship (Chapter 4 - Rescuing the wounded Fox Pilot!)
 */
export function createRescueShipModel() {
  const ship = new THREE.Group();

  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.1, 8.5), MAT.shipWhite);
  ship.add(hull);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.55, 7.6), MAT.rescueGreen);
  stripe.position.y = 0.25;
  ship.add(stripe);

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.0, 2.5), MAT.cockpitGlass);
  bridge.position.set(0, 1.2, -2.2);
  ship.add(bridge);

  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.85, 3.6), MAT.metalSilver);
    pod.position.set(side * 3.2, -0.2, 1.0);
    ship.add(pod);
  }

  // Downward tractor rescue beam
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(3.8, 18, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x38ffaa,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide
    })
  );
  beam.position.set(0, -10, 0);
  beam.name = 'rescueBeam';
  ship.add(beam);

  return ship;
}

/**
 * Enemy Ground Robot Soldier (and Giant Boss Mech)
 */
export function createRobotSoldierModel(isBoss = false, isPirate = false) {
  const scale = isBoss ? 2.8 : 1.0;
  const root = new THREE.Group();

  const mainMat = isPirate ? MAT.piratePurple : MAT.venomHull;
  const accentMat = isPirate ? MAT.venomWingPirate : MAT.venomWing;
  const glowMat = isPirate ? MAT.pirateGlow : MAT.venomEyeGreen;

  // Legs
  for (const side of [-0.24, 0.24]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 0.28), MAT.venomDark);
    leg.position.set(side, 0.48, 0);
    root.add(leg);
  }

  // Armored chest (lavender-steel with black-silver striped crest & magenta shoulder blades!)
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 0.56), mainMat);
  body.position.y = 1.4;
  root.add(body);

  // Glowing green sensor core on chest (matching Venomian drone eye)
  const coreRing = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 12), MAT.venomDark);
  coreRing.rotation.x = Math.PI / 2;
  coreRing.position.set(0, 1.45, 0.28);
  root.add(coreRing);

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), glowMat);
  core.position.set(0, 1.45, 0.32);
  root.add(core);

  // Angular head + striped crest + glowing green eye
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.4, 0.46), mainMat);
  head.position.y = 2.1;
  root.add(head);

  const headCrest = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.65, 4), MAT.venomSpine);
  headCrest.position.set(0, 2.52, -0.1);
  headCrest.rotation.x = -0.35;
  root.add(headCrest);

  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), glowMat);
  eye.position.set(0, 2.12, 0.23);
  root.add(eye);

  // Swept downward magenta-pink shoulder armor blades + laser arms
  for (const side of [-1, 1]) {
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 3), accentMat);
    sh.position.set(side * 0.68, 1.68, -0.05);
    sh.rotation.z = side * 2.55;
    root.add(sh);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.65, 0.22), MAT.venomDark);
    arm.position.set(side * 0.58, 1.32, 0.18);
    arm.rotation.x = -0.5;
    root.add(arm);
  }

  // Heavy cannon on right arm
  const rifle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.9, 8), MAT.metalDark);
  rifle.rotation.x = Math.PI / 2;
  rifle.position.set(0.58, 1.25, 0.65);
  root.add(rifle);

  if (isBoss) {
    // Twin shoulder rocket pods
    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.65), glowMat);
      pod.position.set(side * 0.62, 2.15, -0.05);
      root.add(pod);
    }
  }

  root.scale.setScalar(scale);
  return root;
}

/**
 * Enemy Venomian Invader Space Fighter / Pirate Invader / Capital Cruiser
 * Closely matches the uploaded reference:
 * - Faceted lavender-steel central prism hull with dark gunmetal ribs
 * - Glowing green circular sensor eye on the angled front face (+Z forward for lookAt)
 * - Tall black-and-silver striped dorsal spine/crest sweeping up and back
 * - Iconic steeply downward-angled sharp triangular magenta-pink gull-wings!
 */
export function createEnemySpaceShipModel(variant = 'robot') {
  const ship = new THREE.Group();
  const isPirate = variant === 'pirate' || variant === 'pirate_boss';
  const isBoss = variant === 'robot_cruiser' || variant === 'pirate_boss';

  const hullMat = isPirate ? MAT.piratePurple : MAT.venomHull;
  const wingMat = isPirate ? MAT.venomWingPirate : MAT.venomWing;
  const eyeMat = isPirate ? MAT.pirateGlow : MAT.venomEyeGreen;

  // Build sharp triangular wing geometry (sweeping outward & sharply DOWNWARD like an inverted V!)
  const makeDownwardWing = (side, span, drop, depth) => {
    const geom = new THREE.BufferGeometry();
    // 4 vertices forming a sharp 3D thick-rooted triangular blade pointing out & down
    const s = side;
    const verts = new Float32Array([
      // Outer upper face
      s * 0.85,  0.65,  depth * 0.35,   // shoulder top front
      s * 0.85, -0.35, -depth * 0.55,   // shoulder bottom rear
      s * span, -drop,  depth * 0.05,   // razor downward outer tip!

      // Outer rear/upper slope
      s * 0.85,  0.65,  depth * 0.35,
      s * span, -drop,  depth * 0.05,
      s * 0.72,  0.55, -depth * 0.65,   // shoulder top rear

      // Inner dark underside face
      s * 0.85, -0.35, -depth * 0.55,
      s * 0.85,  0.65,  depth * 0.35,
      s * 0.72,  0.55, -depth * 0.65,

      // Lower front leading-edge bevel
      s * 0.85, -0.35,  depth * 0.45,
      s * span, -drop,  depth * 0.05,
      s * 0.85,  0.65,  depth * 0.35
    ]);
    const uvs = new Float32Array([
      0, 1,  0, 0,  1, 0.2,
      0, 1,  1, 0.2, 0.2, 0,
      0, 0,  0, 1,  0.5, 0.5,
      0, 0.5, 1, 0.2, 0, 1
    ]);
    geom.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.computeVertexNormals();
    return geom;
  };

  if (isBoss) {
    // Massive Venomian Flagship / Cruiser in the exact same style!
    const coreHull = new THREE.Mesh(new THREE.OctahedronGeometry(6.8, 0), hullMat);
    coreHull.scale.set(1.05, 0.72, 2.6);
    ship.add(coreHull);

    // Huge black-and-silver striped dorsal fin sweeping up and back
    const spireGeom = new THREE.ConeGeometry(4.2, 16, 4);
    spireGeom.rotateY(Math.PI / 4);
    const spire = new THREE.Mesh(spireGeom, MAT.venomSpine);
    spire.position.set(0, 6.2, -3.5);
    spire.rotation.x = -0.52;
    spire.scale.set(0.75, 1.0, 1.2);
    ship.add(spire);

    // Glowing green main sensor eye facing forward (+Z)
    const eyeSocket = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 1.2, 12), MAT.venomDark);
    eyeSocket.rotation.x = Math.PI / 2;
    eyeSocket.position.set(0, 0.8, 12.2);
    ship.add(eyeSocket);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(2.0, 14, 14), eyeMat);
    eye.position.set(0, 0.8, 12.8);
    ship.add(eye);

    // Massive downward-angled triangular magenta wings
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(makeDownwardWing(side, 18.5, 9.5, 12), wingMat);
      wing.position.set(side * 2.2, 0.5, 0);
      ship.add(wing);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 13), MAT.venomDark);
      trim.position.set(side * 4.5, 0.2, 0);
      ship.add(trim);
    }
    return ship;
  }

  // Standard Agile Venomian Invader Fighter (matches uploaded screenshot!)
  // 1. Angular faceted lavender-steel central body (+Z is forward toward player!)
  const bodyGeom = new THREE.CylinderGeometry(0.95, 1.25, 3.1, 6);
  bodyGeom.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeom, hullMat);
  body.scale.set(1.05, 0.88, 1.0);
  ship.add(body);

  // Angled front armor nose plate (+Z)
  const frontFace = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.2, 1.1), hullMat);
  frontFace.position.set(0, -0.05, 1.35);
  frontFace.rotation.x = 0.25;
  ship.add(frontFace);

  // Dark gunmetal intake vents flanking the nose
  for (const side of [-1, 1]) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 1.4), MAT.venomDark);
    vent.position.set(side * 0.88, -0.1, 0.9);
    vent.rotation.z = side * 0.25;
    ship.add(vent);

    // Small lower-side glowing green sensor dot
    const subEye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), eyeMat);
    subEye.position.set(side * 0.62, -0.45, 1.75);
    ship.add(subEye);
  }

  // Main Glowing Bright Green Sensor Eye on front-upper nose face!
  const eyeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.2, 12), MAT.venomDark);
  eyeRing.rotation.x = Math.PI / 2 - 0.22;
  eyeRing.position.set(0, 0.22, 1.88);
  ship.add(eyeRing);

  const mainEye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), eyeMat);
  mainEye.position.set(0, 0.25, 1.98);
  ship.add(mainEye);

  // 2. Tall razor-sharp black-and-silver striped dorsal spire rising up and back!
  const spireGeom = new THREE.ConeGeometry(1.15, 4.4, 4);
  spireGeom.rotateY(Math.PI / 4);
  const dorsalSpire = new THREE.Mesh(spireGeom, MAT.venomSpine);
  dorsalSpire.position.set(0, 1.65, -0.85);
  dorsalSpire.rotation.x = -0.58; // Swept sharply backward and upward!
  dorsalSpire.scale.set(0.68, 1.0, 1.15);
  ship.add(dorsalSpire);

  // 3. Iconic steeply downward-angled sharp triangular magenta-pink wings!
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(makeDownwardWing(side, 4.9, 2.7, 3.6), wingMat);
    ship.add(wing);

    // Dark gunmetal inner wing hinge strut
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.25, 2.6), MAT.venomDark);
    strut.position.set(side * 1.15, 0.05, -0.1);
    strut.rotation.z = side * 0.42;
    ship.add(strut);
  }

  // Rear thruster glow (-Z)
  const thruster = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.2, 8),
    new THREE.MeshBasicMaterial({ color: isPirate ? 0xd938ff : 0x30ff78 })
  );
  thruster.rotation.x = -Math.PI / 2;
  thruster.position.set(0, -0.05, -2.0);
  ship.add(thruster);

  return ship;
}

/**
 * Heavy Robot Anti-Air Defense Tower (for Low-Altitude Earth Air-to-Ground Battle!)
 */
export function createAATurretModel() {
  const tower = new THREE.Group();

  // Armored octagonal bunker base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.4, 4.2, 8), MAT.robotArmor);
  base.position.y = 2.1;
  tower.add(base);

  // Mid glowing red energy ring
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.5, 0.7, 12), MAT.robotRed);
  ring.position.y = 4.2;
  tower.add(ring);

  // Rotating turret head aimed up into the sky
  const head = new THREE.Group();
  head.position.y = 5.4;
  head.name = 'turretHead';

  const dome = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.2, 3.8), MAT.robotMetal);
  head.add(dome);

  const eye = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 0.4), MAT.robotRed);
  eye.position.set(0, 0.2, 1.9);
  head.add(eye);

  // Twin heavy anti-air laser barrels angled upward
  for (const side of [-1.2, 1.2]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 5.2, 8), MAT.metalDark);
    barrel.rotation.x = Math.PI / 3;
    barrel.position.set(side, 1.1, 2.2);
    head.add(barrel);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), MAT.robotRed);
    tip.position.set(side, 2.35, 4.35);
    head.add(tip);
  }

  tower.add(head);

  // Tall red target beacon above turret so pilots can spot AA towers from the air
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 22, 6),
    new THREE.MeshBasicMaterial({ color: 0xff2838, transparent: true, opacity: 0.32 })
  );
  beacon.position.y = 17;
  tower.add(beacon);

  tower.userData = { head };
  return tower;
}
