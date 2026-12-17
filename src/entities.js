import * as THREE from 'three';

export class EntityManager {
  constructor(scene, world) {
    this.scene = scene;
    this.world = world;
    this.mobs = [];
    this.dragon = null;
  }

  clear() {
    for (const m of this.mobs) this.scene.remove(m.mesh);
    this.mobs = [];
    if (this.dragon) {
      this.scene.remove(this.dragon.mesh);
      this.dragon = null;
    }
  }

  spawnMob(type, x, y, z) {
    const colors = { pig: 0xf48fb1, villager: 0x8d6e63, zombie: 0x388e3c };
    const geo = new THREE.BoxGeometry(0.8, type === 'pig' ? 0.7 : 1.7, 0.8);
    const mat = new THREE.MeshLambertMaterial({ color: colors[type] || 0xffffff });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);

    const mob = {
      type,
      mesh,
      hp: type === 'zombie' ? 20 : 10,
      hostile: type === 'zombie',
      timer: 0,
      dir: new THREE.Vector3(1, 0, 0)
    };
    mesh.userData = { entity: mob };
    this.mobs.push(mob);
  }

  spawnInitialOverworldMobs() {
    this.clear();
    this.spawnMob('pig', 4, 6, 4);
    this.spawnMob('villager', -5, 6, 5);
    this.spawnMob('zombie', 9, 6, -8);
  }

  spawnEnderDragon() {
    this.clear();
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 1.5, 5),
      new THREE.MeshLambertMaterial({ color: 0x111111 })
    );
    const wingL = new THREE.Mesh(
      new THREE.BoxGeometry(4, 0.2, 2),
      new THREE.MeshLambertMaterial({ color: 0x222222 })
    );
    wingL.position.x = -3;
    const wingR = wingL.clone();
    wingR.position.x = 3;

    group.add(body, wingL, wingR);
    group.position.set(0, 12, 0);
    this.scene.add(group);

    this.dragon = {
      mesh: group,
      wingL,
      wingR,
      hp: 200,
      angle: 0
    };
    body.userData = { dragon: this.dragon };
  }

  update(dt, playerPos, onPlayerHit) {
    for (let i = this.mobs.length - 1; i >= 0; i--) {
      const m = this.mobs[i];
      if (m.hp <= 0) {
        this.scene.remove(m.mesh);
        this.mobs.splice(i, 1);
        continue;
      }

      const dist = m.mesh.position.distanceTo(playerPos);
      if (m.hostile && dist < 14) {
        m.dir.subVectors(playerPos, m.mesh.position).setY(0).normalize();
        m.mesh.position.addScaledVector(m.dir, 2.5 * dt);
        if (dist < 1.6 && Math.random() < dt * 1.5) onPlayerHit(1);
      } else {
        m.timer -= dt;
        if (m.timer <= 0) {
          m.timer = 2 + Math.random() * 3;
          const a = Math.random() * Math.PI * 2;
          m.dir.set(Math.cos(a), 0, Math.sin(a));
        }
        m.mesh.position.addScaledVector(m.dir, 1.2 * dt);
      }

      const groundY = this.world.noise(Math.round(m.mesh.position.x), Math.round(m.mesh.position.z));
      m.mesh.position.y = groundY + 1.2;
    }

    if (this.dragon && this.dragon.hp > 0) {
      this.dragon.angle += dt * 0.8;
      this.dragon.mesh.position.x = Math.cos(this.dragon.angle) * 10;
      this.dragon.mesh.position.z = Math.sin(this.dragon.angle) * 10;
      this.dragon.mesh.position.y = 8 + Math.sin(this.dragon.angle * 2) * 3;
      this.dragon.mesh.lookAt(0, 8, 0);
      const flap = Math.sin(this.dragon.angle * 8) * 0.4;
      this.dragon.wingL.rotation.z = flap;
      this.dragon.wingR.rotation.z = -flap;
    }
  }
}
