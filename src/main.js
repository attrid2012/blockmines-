import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { World } from './world.js';
import { EntityManager } from './entities.js';
import { UIManager } from './ui.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 18, 55);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(0, 8, 6);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

scene.add(new THREE.AmbientLight(0xffffff, 0.7));
const sun = new THREE.DirectionalLight(0xffffff, 0.8);
sun.position.set(20, 40, 20);
scene.add(sun);

const world = new World(scene);
const entities = new EntityManager(scene, world);
const ui = new UIManager();

world.updateChunks(camera.position);
entities.spawnInitialOverworldMobs();

const controls = new PointerLockControls(camera, document.body);
const craftMenu = document.getElementById('crafting-menu');

document.body.addEventListener('click', () => {
  if (craftMenu.classList.contains('hidden') && !controls.isLocked) {
    controls.lock();
  }
});

let playerHp = 10;
const keys = {};

document.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.key >= '1' && e.key <= '6') {
    ui.selectedSlot = Number(e.key) - 1;
    ui.renderHotbar();
  }
  if (e.code === 'KeyC') {
    const opening = craftMenu.classList.contains('hidden');
    craftMenu.classList.toggle('hidden');
    if (opening) controls.unlock();
  }
  if (e.code === 'KeyE' && world.dimension === 'overworld') {
    // Enter The End Dimension
    scene.background = new THREE.Color(0x0b0014);
    scene.fog = new THREE.Fog(0x0b0014, 15, 50);
    world.loadEndDimension();
    entities.spawnEnderDragon();
    camera.position.set(0, 5, 10);
    ui.setDimensionUI(true, 200);
  }
});
document.addEventListener('keyup', (e) => (keys[e.code] = false));

const raycaster = new THREE.Raycaster();
raycaster.far = 7;

window.addEventListener('mousedown', (e) => {
  if (!controls.isLocked) return;
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);

  // Check Mob / Dragon Hits first
  const targets = [
    ...entities.mobs.map(m => m.mesh),
    ...(entities.dragon ? entities.dragon.mesh.children : [])
  ];
  const entityHits = raycaster.intersectObjects(targets);

  if (e.button === 0 && entityHits.length > 0) {
    const hitObj = entityHits[0].object;
    if (hitObj.userData.entity) {
      hitObj.userData.entity.hp -= 5;
    } else if (hitObj.userData.dragon) {
      hitObj.userData.dragon.hp -= 20;
      ui.setDimensionUI(true, hitObj.userData.dragon.hp);
      if (hitObj.userData.dragon.hp <= 0) {
        scene.remove(hitObj.userData.dragon.mesh);
        entities.dragon = null;
        alert('Ender Dragon Defeated! You beat the game!');
      }
    }
    return;
  }

  // Block Break / Place
  const blockHits = raycaster.intersectObjects(world.meshes);
  if (!blockHits.length) return;
  const hit = blockHits[0];

  if (e.button === 0) {
    const brokenId = world.removeBlock(hit.object);
    ui.addItem(brokenId, 1);
  } else if (e.button === 2) {
    const blockId = ui.getSelectedBlock();
    if (!blockId) return;
    const pos = hit.object.position.clone().add(hit.face.normal);
    world.setBlock(Math.round(pos.x), Math.round(pos.y), Math.round(pos.z), blockId);
    ui.consumeSelected();
  }
});

window.addEventListener('contextmenu', (e) => e.preventDefault());

let velY = 0;
let canJump = false;
const clock = new THREE.Clock();

function isSolid(x, y, z) {
  return world.blocks.has(world.key(Math.round(x), Math.round(y), Math.round(z)));
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (controls.isLocked) {
    const speed = 6 * dt;
    if (keys['KeyW']) controls.moveForward(speed);
    if (keys['KeyS']) controls.moveForward(-speed);
    if (keys['KeyA']) controls.moveRight(-speed);
    if (keys['KeyD']) controls.moveRight(speed);

    if (keys['Space'] && canJump) {
      velY = 7.5;
      canJump = false;
    }

    velY -= 20 * dt;
    camera.position.y += velY * dt;

    const footY = camera.position.y - 1.6;
    if (isSolid(camera.position.x, footY, camera.position.z)) {
      camera.position.y = Math.round(footY) + 2.1;
      velY = 0;
      canJump = true;
    }

    if (camera.position.y < -15) {
      camera.position.set(0, 10, 0);
      velY = 0;
    }

    world.updateChunks(camera.position);
  }

  entities.update(dt, camera.position, (dmg) => {
    playerHp -= dmg;
    ui.updateHealth(playerHp);
    if (playerHp <= 0) {
      playerHp = 10;
      ui.updateHealth(playerHp);
      camera.position.set(0, 10, 0);
    }
  });

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
