import * as THREE from 'three';

/**
 * Builds distinct 3D environments for each chapter:
 * - 'earth_ruins' / 'earth_crash' / 'earth_citadel': Ruined Earth battleground with buildings, cover walls, sky, glowing beacons
 * - 'space_hq' / 'space_hq_rebuild' / 'space_hq_defense': Orbital Space Station Hangar with viewport looking out at Earth & stars
 * - 'earth_orbit': 3D Outer Space above Earth with massive Earth globe, atmosphere glow, starfield, asteroid belt
 * - 'deep_space_pirates': Deep purple-nebula space with pirate asteroids, glowing warp rings, and distant galaxies
 */
export function buildEnvironment(scene, envName) {
  const group = new THREE.Group();
  const colliders = []; // { minX, maxX, minZ, maxZ, maxY } for ground movement
  const animated = [];  // callback(t, dt)

  // Clear old background/fog
  scene.fog = null;

  if (envName === 'earth_ruins' || envName === 'earth_crash' || envName === 'earth_citadel') {
    const isCitadel = envName === 'earth_citadel';
    const isCrash = envName === 'earth_crash';

    scene.background = new THREE.Color(isCitadel ? 0x161c2e : isCrash ? 0x261515 : 0x1c2233);
    scene.fog = new THREE.FogExp2(isCrash ? 0x2a1414 : 0x1c2233, 0.0085);

    // Lighting
    const hemi = new THREE.HemisphereLight(isCrash ? 0xff9966 : 0x8fb8ff, 0x2b241d, 1.0);
    group.add(hemi);
    const dir = new THREE.DirectionalLight(isCrash ? 0xffaa77 : 0xfff0dd, 1.5);
    dir.position.set(40, 75, 30);
    group.add(dir);

    // Ground terrain
    const groundMat = new THREE.MeshStandardMaterial({
      color: isCitadel ? 0x2e3340 : 0x3b3835,
      roughness: 0.92,
      metalness: 0.1
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240, 24, 24), groundMat);
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    // Tactical grid / road lines
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x242730, roughness: 0.85 });
    const road1 = new THREE.Mesh(new THREE.PlaneGeometry(14, 180), roadMat);
    road1.rotation.x = -Math.PI / 2;
    road1.position.y = 0.03;
    group.add(road1);

    const road2 = new THREE.Mesh(new THREE.PlaneGeometry(180, 14), roadMat);
    road2.rotation.x = -Math.PI / 2;
    road2.position.y = 0.03;
    group.add(road2);

    // Launchpad circle at z = -42 (for Escape Ship in Ch1 or Citadel Core in Ch5)
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(11, 12, 0.5, 24),
      new THREE.MeshStandardMaterial({ color: 0x454e5e, roughness: 0.6, metalness: 0.5 })
    );
    pad.position.set(0, 0.25, -42);
    group.add(pad);

    const padRing = new THREE.Mesh(
      new THREE.RingGeometry(8.5, 9.6, 32),
      new THREE.MeshBasicMaterial({
        color: isCitadel ? 0xff3344 : 0x38e8ff,
        side: THREE.DoubleSide
      })
    );
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.set(0, 0.52, -42);
    group.add(padRing);

    // Ruined City Buildings & Tactical Cover Barriers
    const bMat = new THREE.MeshStandardMaterial({ color: 0x434a58, roughness: 0.78 });
    const winMat = new THREE.MeshBasicMaterial({ color: isCrash ? 0xff5522 : 0x3377aa });
    const buildings = [
      [-28, -22, 14, 22, 14], [28, -22, 14, 26, 14],
      [-32, 18, 16, 18, 14], [32, 18, 16, 20, 14],
      [-45, -48, 18, 30, 16], [45, -48, 18, 28, 16],
      [-24, 42, 14, 16, 12], [24, 42, 14, 19, 12],
      // Low tactical cover walls
      [-11, -12, 5, 2.2, 1.8], [11, -12, 5, 2.2, 1.8],
      [-12, 10, 5, 2.2, 1.8], [12, 10, 5, 2.2, 1.8],
      [0, -24, 7, 2.2, 1.8]
    ];

    for (const [x, z, w, h, d] of buildings) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bMat);
      b.position.set(x, h / 2, z);
      group.add(b);

      if (h > 10) {
        const glow = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 0.8, d + 0.15), winMat);
        glow.position.set(x, h * 0.65, z);
        group.add(glow);
      }

      colliders.push({
        minX: x - w / 2 - 0.8,
        maxX: x + w / 2 + 0.8,
        minZ: z - d / 2 - 0.8,
        maxZ: z + d / 2 + 0.8,
        maxY: h
      });
    }

    // Smoking crashed ship wreckage in Chapter 4
    if (isCrash) {
      const wreck = new THREE.Mesh(
        new THREE.ConeGeometry(2.2, 7.5, 4),
        new THREE.MeshStandardMaterial({ color: 0x3a4a78, roughness: 0.8 })
      );
      wreck.rotation.set(0.4, 0.8, 1.1);
      wreck.position.set(-8, 1.2, 8);
      group.add(wreck);

      const fireLight = new THREE.PointLight(0xff5511, 4, 24);
      fireLight.position.set(-8, 3.5, 8);
      group.add(fireLight);
      animated.push((t) => {
        fireLight.intensity = 3 + Math.sin(t * 14) * 1.4;
      });
    }

    // Sky stars + distant invading robot dreadnoughts in the clouds
    const stars = createStarfield(450, 180, 320);
    group.add(stars);

    for (let i = 0; i < 4; i++) {
      const skyShip = new THREE.Mesh(
        new THREE.BoxGeometry(16, 4, 28),
        new THREE.MeshStandardMaterial({ color: 0x1b1e28, emissive: 0x330505 })
      );
      const angle = (i / 4) * Math.PI * 2;
      skyShip.position.set(Math.cos(angle) * 95, 58 + i * 7, Math.sin(angle) * 95);
      skyShip.lookAt(0, 58, 0);
      group.add(skyShip);
      animated.push((t) => {
        skyShip.position.y = 58 + i * 7 + Math.sin(t * 0.7 + i) * 2.5;
      });
    }
  } else if (envName === 'space_hq' || envName === 'space_hq_rebuild' || envName === 'space_hq_defense') {
    scene.background = new THREE.Color(0x050914);
    scene.fog = new THREE.FogExp2(0x081022, 0.005);

    const hemi = new THREE.HemisphereLight(0xaad8ff, 0x1d2638, 1.1);
    group.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(15, 30, 10);
    group.add(keyLight);

    // Hangar metallic deck
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(74, 1, 74),
      new THREE.MeshStandardMaterial({ color: 0x263145, roughness: 0.45, metalness: 0.65 })
    );
    deck.position.y = -0.5;
    group.add(deck);

    // Glowing runway guide strips
    const stripMat = new THREE.MeshBasicMaterial({ color: 0x2ce8ff });
    for (const side of [-10, 10]) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 56), stripMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(side, 0.03, 0);
      group.add(strip);
    }

    // Center Ship Assembly Platform
    const bay = new THREE.Mesh(
      new THREE.CylinderGeometry(8.5, 9.5, 0.45, 24),
      new THREE.MeshStandardMaterial({ color: 0x384a68, metalness: 0.7, roughness: 0.35 })
    );
    bay.position.set(0, 0.22, -4);
    group.add(bay);

    const bayRing = new THREE.Mesh(
      new THREE.RingGeometry(7.2, 8.2, 32),
      new THREE.MeshBasicMaterial({ color: 0x38e8ff, side: THREE.DoubleSide })
    );
    bayRing.rotation.x = -Math.PI / 2;
    bayRing.position.set(0, 0.46, -4);
    group.add(bayRing);

    // Hangar side walls & ceiling ribs (open front at -Z looking out into space!)
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x1f2838, roughness: 0.5, metalness: 0.6 });
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(2, 22, 74), wallMat);
    leftWall.position.set(-36, 11, 0);
    group.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(2, 22, 74), wallMat);
    rightWall.position.set(36, 11, 0);
    group.add(rightWall);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(74, 22, 2), wallMat);
    backWall.position.set(0, 11, 36);
    group.add(backWall);

    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(74, 1.5, 74), wallMat);
    ceiling.position.set(0, 22, 0);
    group.add(ceiling);

    // Force-field shimmer across front hangar launch bay (-Z)
    const shield = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 21),
      new THREE.MeshBasicMaterial({
        color: 0x1eaaff,
        transparent: true,
        opacity: 0.1,
        side: THREE.DoubleSide
      })
    );
    shield.position.set(0, 10.5, -36);
    group.add(shield);

    // Hangar tactical crates for cover (especially useful during Ch6 Pirate defense)
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x3e5272, metalness: 0.5, roughness: 0.5 });
    const crates = [
      [-16, -16, 4, 2.2, 2], [16, -16, 4, 2.2, 2],
      [-18, 12, 4, 2.2, 2], [18, 12, 4, 2.2, 2]
    ];
    for (const [x, z, w, h, d] of crates) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), crateMat);
      c.position.set(x, h / 2, z);
      group.add(c);
      colliders.push({
        minX: x - w / 2 - 0.7,
        maxX: x + w / 2 + 0.7,
        minZ: z - d / 2 - 0.7,
        maxZ: z + d / 2 + 0.7,
        maxY: h
      });
    }

    // Outside the Hangar: Glowing Planet Earth + Starfield!
    const earth = createEarthGlobe(46);
    earth.position.set(0, -14, -135);
    group.add(earth);
    animated.push((_t, dt) => {
      earth.rotation.y += dt * 0.06;
    });

    group.add(createStarfield(900, 110, 360));
  } else if (envName === 'earth_low_altitude') {
    // Low-altitude planetary strafing run over occupied Earth metropolis!
    scene.background = new THREE.Color(0x232d48);
    scene.fog = new THREE.FogExp2(0x28304a, 0.0026);

    const hemi = new THREE.HemisphereLight(0xffb580, 0x262936, 1.15);
    group.add(hemi);
    const sun = new THREE.DirectionalLight(0xffcfa0, 1.75);
    sun.position.set(160, 180, 90);
    group.add(sun);

    // Massive city terrain (720 x 720)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(760, 760, 32, 32),
      new THREE.MeshStandardMaterial({ color: 0x333742, roughness: 0.92, metalness: 0.1 })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    // Main avenues & battle cross-highways
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x1f232c, roughness: 0.85 });
    for (const offset of [-110, 0, 110]) {
      const r1 = new THREE.Mesh(new THREE.PlaneGeometry(18, 680), roadMat);
      r1.rotation.x = -Math.PI / 2;
      r1.position.set(offset, 0.08, 0);
      group.add(r1);

      const r2 = new THREE.Mesh(new THREE.PlaneGeometry(680, 18), roadMat);
      r2.rotation.x = -Math.PI / 2;
      r2.position.set(0, 0.08, offset);
      group.add(r2);
    }

    // Ruined skyscrapers & industrial towers spaced along city blocks so the pilot can weave low between them!
    const bMat = new THREE.MeshStandardMaterial({ color: 0x3e4759, roughness: 0.72, metalness: 0.25 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x2a3140, roughness: 0.75 });
    const winMat = new THREE.MeshBasicMaterial({ color: 0xff6b38 });

    const blockCoords = [
      [-165, -165], [-55, -165], [55, -165], [165, -165],
      [-165, -55],  [-55, -55],  [55, -55],  [165, -55],
      [-165, 55],   [-55, 55],   [55, 55],   [165, 55],
      [-165, 165],  [-55, 165],  [55, 165],  [165, 165]
    ];

    blockCoords.forEach(([bx, bz], idx) => {
      // Leave central Citadel square mostly open for strafing runs
      if (Math.abs(bx) < 70 && Math.abs(bz) < 70 && idx % 2 === 0) return;
      const w = 22 + (idx % 3) * 6;
      const d = 22 + ((idx + 1) % 3) * 6;
      const h = 24 + ((idx * 17) % 38);
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), idx % 2 === 0 ? bMat : darkMat);
      b.position.set(bx, h / 2, bz);
      group.add(b);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 1.4, d + 0.3), winMat);
      strip.position.set(bx, h * 0.72, bz);
      group.add(strip);

      colliders.push({
        minX: bx - w / 2 - 3.5,
        maxX: bx + w / 2 + 3.5,
        minZ: bz - d / 2 - 3.5,
        maxZ: bz + d / 2 + 3.5,
        maxY: h + 2.5
      });
    });

    // High cloud/haze layer & distant stars
    group.add(createStarfield(600, 300, 620));

    // Distant horizon fire glow rings
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(14, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xff5522, transparent: true, opacity: 0.25 })
      );
      glow.position.set(Math.cos(ang) * 240, 4, Math.sin(ang) * 240);
      group.add(glow);
    }
  } else {
    // Space flight environments: 'earth_orbit' or 'deep_space_pirates'
    const isPirate = envName === 'deep_space_pirates';
    scene.background = new THREE.Color(isPirate ? 0x0b0518 : 0x030714);

    const amb = new THREE.AmbientLight(isPirate ? 0x8b68c4 : 0x7799cc, 1.0);
    group.add(amb);
    const sun = new THREE.DirectionalLight(0xffffff, 1.7);
    sun.position.set(120, 90, 60);
    group.add(sun);

    // Dense 3D starfield
    group.add(createStarfield(1800, 140, 720));

    if (!isPirate) {
      // Giant 3D Planet Earth below/ahead in orbit!
      const earth = createEarthGlobe(130);
      earth.position.set(0, -150, -220);
      group.add(earth);
      animated.push((_t, dt) => {
        earth.rotation.y += dt * 0.03;
      });

      // Space HQ Orbital Station visible in the distance
      const hq = createSpaceStationModel();
      hq.position.set(160, 75, -140);
      group.add(hq);
      animated.push((_t, dt) => {
        hq.rotation.y -= dt * 0.12;
      });
    } else {
      // Deep Space Pirate Sector: Glowing purple nebula rings + asteroid belt
      const nebula = new THREE.Mesh(
        new THREE.TorusGeometry(210, 14, 12, 48),
        new THREE.MeshBasicMaterial({ color: 0x5c1899, transparent: true, opacity: 0.25 })
      );
      nebula.position.set(0, 20, -240);
      nebula.rotation.x = 0.6;
      group.add(nebula);

      const hq = createSpaceStationModel();
      hq.position.set(-140, 45, 110);
      group.add(hq);
    }

    // Floating space asteroids for depth and spatial awareness
    const rockMat = new THREE.MeshStandardMaterial({
      color: isPirate ? 0x45355a : 0x555b66,
      roughness: 0.9,
      metalness: 0.15
    });
    for (let i = 0; i < 42; i++) {
      const r = 3 + Math.random() * 8;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
      const angle = Math.random() * Math.PI * 2;
      const dist = 70 + Math.random() * 230;
      rock.position.set(
        Math.cos(angle) * dist,
        (Math.random() - 0.5) * 140,
        Math.sin(angle) * dist - 60
      );
      group.add(rock);
      const rotSpeed = (Math.random() - 0.5) * 0.6;
      animated.push((_t, dt) => {
        rock.rotation.x += dt * rotSpeed;
        rock.rotation.y += dt * rotSpeed * 0.7;
      });
    }
  }

  scene.add(group);
  return { group, colliders, animated };
}

function createStarfield(count, minRadius, maxRadius) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = minRadius + Math.random() * (maxRadius - minRadius);
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({ color: 0xe8f4ff, size: 1.5, sizeAttenuation: true });
  return new THREE.Points(geom, mat);
}

function createEarthGlobe(radius) {
  const g = new THREE.Group();
  const ocean = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 32, 24),
    new THREE.MeshStandardMaterial({ color: 0x1656b8, roughness: 0.65, metalness: 0.1 })
  );
  g.add(ocean);

  // Stylized continents
  const landMat = new THREE.MeshStandardMaterial({ color: 0x2d8a4e, roughness: 0.85 });
  for (let i = 0; i < 14; i++) {
    const patch = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.28, 10, 8), landMat);
    const lat = (Math.random() - 0.5) * 2.1;
    const lon = Math.random() * Math.PI * 2;
    patch.position.set(
      radius * 0.86 * Math.cos(lat) * Math.cos(lon),
      radius * 0.86 * Math.sin(lat),
      radius * 0.86 * Math.cos(lat) * Math.sin(lon)
    );
    patch.scale.set(1.2, 0.6, 1.0);
    g.add(patch);
  }

  // Glowing atmosphere halo
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.06, 28, 20),
    new THREE.MeshBasicMaterial({
      color: 0x4cc2ff,
      transparent: true,
      opacity: 0.16,
      side: THREE.BackSide
    })
  );
  g.add(atmo);
  return g;
}

function createSpaceStationModel() {
  const st = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x9aa9c4, metalness: 0.7, roughness: 0.35 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(28, 3.2, 10, 32), mat);
  ring.rotation.x = Math.PI / 2;
  st.add(ring);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 26, 12), mat);
  st.add(hub);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(4, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0x38e8ff })
  );
  beacon.position.y = 15;
  st.add(beacon);
  return st;
}
