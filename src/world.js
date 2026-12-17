import * as THREE from 'three';

export const BLOCKS = {
  1: { name: 'Grass', color: 0x4caf50 },
  2: { name: 'Dirt', color: 0x8d5524 },
  3: { name: 'Stone', color: 0x808080 },
  4: { name: 'Wood', color: 0x6d4c41 },
  5: { name: 'Leaves', color: 0x2e7d32 },
  6: { name: 'Planks', color: 0xc59b6d },
  7: { name: 'Obsidian', color: 0x1a0d26 },
  8: { name: 'EndStone', color: 0xdfe39a }
};

export class World {
  constructor(scene) {
    this.scene = scene;
    this.dimension = 'overworld';
    this.blocks = new Map();
    this.meshes = [];
    this.generatedChunks = new Set();
    this.chunkSize = 12;
    this.boxGeo = new THREE.BoxGeometry(1, 1, 1);
    this.materials = {};
    for (const [id, info] of Object.entries(BLOCKS)) {
      this.materials[id] = new THREE.MeshLambertMaterial({ color: info.color });
    }
  }

  key(x, y, z) { return `${x},${y},${z}`; }

  setBlock(x, y, z, id) {
    const k = this.key(x, y, z);
    if (this.blocks.has(k)) return;
    const mesh = new THREE.Mesh(this.boxGeo, this.materials[id]);
    mesh.position.set(x, y, z);
    mesh.userData = { blockId: id };
    this.scene.add(mesh);
    this.blocks.set(k, mesh);
    this.meshes.push(mesh);
  }

  removeBlock(mesh) {
    const { x, y, z } = mesh.position;
    this.blocks.delete(this.key(x, y, z));
    this.scene.remove(mesh);
    const idx = this.meshes.indexOf(mesh);
    if (idx > -1) this.meshes.splice(idx, 1);
    return mesh.userData.blockId;
  }

  clearWorld() {
    for (const m of this.meshes) this.scene.remove(m);
    this.blocks.clear();
    this.meshes = [];
    this.generatedChunks.clear();
  }

  noise(x, z) {
    return Math.floor(Math.sin(x * 0.15) * 2.5 + Math.cos(z * 0.15) * 2.5);
  }

  updateChunks(playerPos) {
    if (this.dimension !== 'overworld') return;
    const cx = Math.floor(playerPos.x / this.chunkSize);
    const cz = Math.floor(playerPos.z / this.chunkSize);

    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const key = `${cx + dx},${cz + dz}`;
        if (!this.generatedChunks.has(key)) {
          this.generatedChunks.add(key);
          this.generateChunk(cx + dx, cz + dz);
        }
      }
    }
  }

  generateChunk(cx, cz) {
    const startX = cx * this.chunkSize;
    const startZ = cz * this.chunkSize;

    for (let x = startX; x < startX + this.chunkSize; x++) {
      for (let z = startZ; z < startZ + this.chunkSize; z++) {
        const h = this.noise(x, z);
        for (let y = h - 2; y <= h; y++) {
          const id = y === h ? 1 : (y === h - 1 ? 2 : 3);
          this.setBlock(x, y, z, id);
        }

        // Procedural Trees
        if (Math.abs(x * 17 + z * 31) % 47 === 0) {
          this.buildTree(x, h + 1, z);
        }
      }
    }

    // Occasional Village House at chunk center
    if (Math.abs(cx + cz) % 3 === 1 && cx !== 0) {
      const vx = startX + 4;
      const vz = startZ + 4;
      const vh = this.noise(vx, vz) + 1;
      this.buildVillageHouse(vx, vh, vz);
    }
  }

  buildTree(x, y, z) {
    for (let i = 0; i < 4; i++) this.setBlock(x, y + i, z, 4);
    for (let lx = -1; lx <= 1; lx++) {
      for (let lz = -1; lz <= 1; lz++) {
        this.setBlock(x + lx, y + 4, z + lz, 5);
      }
    }
  }

  buildVillageHouse(x, y, z) {
    for (let dx = 0; dx < 4; dx++) {
      for (let dz = 0; dz < 4; dz++) {
        for (let dy = 0; dy < 3; dy++) {
          const isWall = dx === 0 || dx === 3 || dz === 0 || dz === 3;
          const isDoor = dx === 1 && dz === 0 && dy < 2;
          if (isWall && !isDoor) this.setBlock(x + dx, y + dy, z + dz, 6);
        }
        this.setBlock(x + dx, y + 3, z + dz, 4);
      }
    }
  }

  loadEndDimension() {
    this.clearWorld();
    this.dimension = 'end';
    // Central End Island
    for (let x = -14; x <= 14; x++) {
      for (let z = -14; z <= 14; z++) {
        if (x * x + z * z <= 196) {
          this.setBlock(x, 0, z, 8);
          this.setBlock(x, -1, z, 8);
        }
      }
    }
    // Obsidian Pillars
    const pillars = [[-8, -8], [8, -8], [-8, 8], [8, 8]];
    for (const [px, pz] of pillars) {
      for (let y = 1; y <= 7; y++) this.setBlock(px, y, pz, 7);
    }
  }
}
