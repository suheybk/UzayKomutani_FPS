import * as THREE from 'three';

/**
 * Manages Electric Lightning Arcs, Laser Bolts, Explosions, Sparks, and Space Warp Stars
 */
export class EffectsManager {
  constructor(scene) {
    this.scene = scene;
    this.bolts = [];      // Lightning bolts (short-lived jagged electric lines)
    this.projectiles = []; // Ship lasers / enemy shots
    this.explosions = []; // Expanding fireball + shockwave + sparks
  }

  /**
   * Creates a realistic crackling jagged 3D electric lightning arc between start & end!
   */
  spawnElectricArc(startPos, endPos, colorHex = 0x5cf5ff, duration = 0.16) {
    const group = new THREE.Group();
    const dist = startPos.distanceTo(endPos);
    const segments = Math.max(5, Math.min(18, Math.floor(dist * 0.7)));

    const buildLine = (jitter, col) => {
      const pts = [];
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const p = new THREE.Vector3().lerpVectors(startPos, endPos, t);
        if (i > 0 && i < segments) {
          p.x += (Math.random() - 0.5) * jitter;
          p.y += (Math.random() - 0.5) * jitter;
          p.z += (Math.random() - 0.5) * jitter;
        }
        pts.push(p);
      }
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 1 });
      return new THREE.Line(geom, mat);
    };

    // Main bright white-core bolt + 2 crackling electric cyan branches
    group.add(buildLine(0.32, 0xffffff));
    group.add(buildLine(0.65, colorHex));
    group.add(buildLine(0.95, 0x0088ff));

    // Impact electric flash sphere
    const flash = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 8, 8),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 })
    );
    flash.position.copy(endPos);
    group.add(flash);

    this.scene.add(group);
    this.bolts.push({ group, life: duration, maxLife: duration });
  }

  spawnLaserBolt(origin, direction, options = {}) {
    const {
      color = 0x38f0ff,
      speed = 240,
      length = 4.5,
      radius = 0.18,
      damage = 25,
      fromPlayer = true,
      ownerId = 'local',
      isTorpedo = false
    } = options;

    const geom = isTorpedo
      ? new THREE.SphereGeometry(0.75, 10, 10)
      : new THREE.CylinderGeometry(radius, radius, length, 6);
    if (!isTorpedo) geom.rotateX(Math.PI / 2);

    const mat = new THREE.MeshBasicMaterial({ color });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.copy(origin);
    const dir = direction.clone().normalize();
    mesh.lookAt(origin.clone().add(dir));

    this.scene.add(mesh);
    const proj = {
      mesh,
      velocity: dir.multiplyScalar(speed),
      damage,
      fromPlayer,
      ownerId,
      isTorpedo,
      life: isTorpedo ? 4.5 : 2.6
    };
    this.projectiles.push(proj);
    return proj;
  }

  spawnExplosion(position, scale = 1.0, colorHex = 0xff7b22) {
    const group = new THREE.Group();
    group.position.copy(position);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.8 * scale, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xfff0aa, transparent: true, opacity: 1 })
    );
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(1.25 * scale, 12, 12),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85 })
    );
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.6 * scale, 1.1 * scale, 20),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.8,
        side: THREE.DoubleSide
      })
    );
    ring.rotation.x = Math.random() * Math.PI;
    ring.rotation.y = Math.random() * Math.PI;

    group.add(core, shell, ring);

    // Debris sparks
    const sparks = [];
    const sparkCount = Math.min(18, Math.floor(8 * scale));
    for (let i = 0; i < sparkCount; i++) {
      const sp = new THREE.Mesh(
        new THREE.BoxGeometry(0.22 * scale, 0.22 * scale, 0.22 * scale),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xffaa33 : 0x55eeff })
      );
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 18 * scale,
        (Math.random() - 0.3) * 18 * scale,
        (Math.random() - 0.5) * 18 * scale
      );
      group.add(sp);
      sparks.push({ mesh: sp, vel });
    }

    this.scene.add(group);
    this.explosions.push({
      group,
      core,
      shell,
      ring,
      sparks,
      life: 0.65 * Math.min(2.2, Math.sqrt(scale)),
      maxLife: 0.65 * Math.min(2.2, Math.sqrt(scale))
    });
  }

  clearAll() {
    for (const b of this.bolts) this.scene.remove(b.group);
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    for (const e of this.explosions) this.scene.remove(e.group);
    this.bolts = [];
    this.projectiles = [];
    this.explosions = [];
  }

  update(dt) {
    // Update electric bolts
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      const ratio = Math.max(0, b.life / b.maxLife);
      b.group.traverse((obj) => {
        if (obj.material) obj.material.opacity = ratio;
      });
      if (b.life <= 0) {
        this.scene.remove(b.group);
        this.bolts.splice(i, 1);
      }
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Update explosions
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const e = this.explosions[i];
      e.life -= dt;
      const progress = 1 - Math.max(0, e.life / e.maxLife);
      const s = 1 + progress * 2.8;
      e.core.scale.setScalar(1 + progress * 1.4);
      e.shell.scale.setScalar(s);
      e.ring.scale.setScalar(1 + progress * 4.5);
      e.core.material.opacity = Math.max(0, 1 - progress * 1.4);
      e.shell.material.opacity = Math.max(0, 0.85 * (1 - progress));
      e.ring.material.opacity = Math.max(0, 0.8 * (1 - progress));
      for (const sp of e.sparks) {
        sp.mesh.position.addScaledVector(sp.vel, dt);
      }
      if (e.life <= 0) {
        this.scene.remove(e.group);
        this.explosions.splice(i, 1);
      }
    }
  }
}
