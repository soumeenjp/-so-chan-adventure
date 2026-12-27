// 池のまわりの公園、小道、魚屋とゲームセンター前の飾り
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeFish } from './fish.js';

export function buildScenery(scene, block) {
  const parts = new Map();
  const add = (color, geometry, x, y, z) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.translate(x, y, z);
    if (!parts.has(color)) parts.set(color, []);
    parts.get(color).push(g);
  };
  const box = (c, w, h, d, x, y, z) => add(c, new THREE.BoxGeometry(w, h, d), x, y, z);
  const ball = (c, r, x, y, z) => add(c, new THREE.IcosahedronGeometry(r, 1), x, y, z);
  const rod = (c, r1, r2, h, x, y, z) => add(c, new THREE.CylinderGeometry(r1, r2, h, 12), x, y, z);
  const STONE = 0x9c978c, WOOD = 0x8a5c3a, WHITE = 0xfbf8f1, BLUE = 0x2467a8, GREEN = 0x4f8a45, DARK = 0x2c3034;
  const FLOWERS = [0xe85d75, 0xf2c230, 0xffffff, 0xa77bd1];

  // 大通りから池への石畳の小道（飛び石）
  for (let z = 6.2; z < 22; z += 0.75) box(0xc9c2b4, 1.3, 0.02, 0.6, -7.8, 0.01, z);
  for (let x = -20.5; x <= -7.8; x += 0.75) box(0xc9c2b4, 0.6, 0.02, 1.2, x, 0.011, 20.8);
  // 花だんとベンチ（ゲームセンターと池の間）
  for (const x of [-19, -15.5, -12]) {
    box(WOOD, 2.2, 0.18, 0.8, x, 0.09, 18.4);
    for (let k = 0; k < 16; k++) {
      ball(GREEN, 0.12, x - 0.9 + (k % 8) * 0.26, 0.22, 18.2 + Math.floor(k / 8) * 0.4);
      ball(FLOWERS[(k + Math.abs(Math.round(x))) % 4], 0.08, x - 0.9 + (k % 8) * 0.26, 0.34, 18.2 + Math.floor(k / 8) * 0.4);
    }
    block(x, 18.4, 2.2, 0.8, false, -1, 0.2);
  }
  // 柳の木
  for (const [x, z] of [[-21.8, 22.2], [-8.6, 23], [-8.6, 33], [-21.8, 33.2]]) {
    rod(0x6b4a32, 0.16, 0.26, 2.2, x, 1.1, z);
    ball(0x6f9a4a, 0.95, x, 2.6, z);
    for (let k = 0; k < 14; k++) {
      const a = k * 0.45;
      add(k % 2 ? 0x7faa52 : 0x6f9a4a, new THREE.ConeGeometry(0.09, 1.3, 5).rotateX(Math.PI), x + Math.cos(a) * 0.85, 1.95 + (k % 3) * 0.12, z + Math.sin(a) * 0.85);
    }
    block(x, z, 0.45, 0.45);
  }
  // 石灯籠
  for (const [x, z] of [[-21.4, 28], [-8.9, 28], [-9, 20.8]]) {
    rod(STONE, 0.14, 0.22, 0.2, x, 0.1, z);
    rod(STONE, 0.07, 0.07, 0.55, x, 0.47, z);
    box(STONE, 0.34, 0.06, 0.34, x, 0.77, z);
    box(0xffe2a0, 0.2, 0.2, 0.2, x, 0.9, z);
    add(STONE, new THREE.ConeGeometry(0.34, 0.22, 4).rotateY(Math.PI / 4), x, 1.11, z);
    block(x, z, 0.35, 0.35);
  }
  // 魚屋: のれん、発泡の箱、のぼり
  const FX = -27.3, FZ = 6.75;
  for (let k = 0; k < 7; k++) {
    box(BLUE, 0.4, 0.42, 0.03, FX - 1.29 + k * 0.43, 1.55, FZ - 0.95);
    ball(WHITE, 0.07, FX - 1.29 + k * 0.43, 1.55, FZ - 0.98);
  }
  for (const [dx, y] of [[-2.2, 0.15], [-2.2, 0.45], [2.3, 0.15]]) {
    box(WHITE, 0.6, 0.28, 0.45, FX + dx, y, FZ - 0.75);
    box(0xbfe6f5, 0.5, 0.04, 0.36, FX + dx, y + 0.15, FZ - 0.75);
  }
  for (const s of [-1, 1]) {
    rod(DARK, 0.025, 0.025, 2.4, FX + s * 2.75, 1.2, FZ - 0.3);
    box(s < 0 ? 0xc7402f : BLUE, 0.4, 1.5, 0.03, FX + s * 2.75 + 0.21, 1.6, FZ - 0.3);
    for (let k = 0; k < 3; k++) ball(WHITE, 0.09, FX + s * 2.75 + 0.21, 1.15 + k * 0.45, FZ - 0.33);
  }
  // ゲームセンター前の植木と旗
  for (const x of [-20.4, -18, -13, -10.6]) {
    rod(0xc4714a, 0.24, 0.18, 0.4, x, 0.2, 6.6);
    ball(GREEN, 0.3, x, 0.62, 6.6);
    ball(FLOWERS[Math.abs(Math.round(x)) % 4], 0.12, x, 0.88, 6.6);
    block(x, 6.6, 0.45, 0.45);
  }
  for (let k = 0; k < 22; k++) add(FLOWERS[k % 4], new THREE.ConeGeometry(0.14, 0.28, 3).rotateX(Math.PI), -20.7 + k * 0.49, 2.5 - Math.sin((k % 11) / 10 * Math.PI) * 0.18, 6.9);

  for (const [color, list] of parts) {
    const mesh = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  // 魚屋の屋根の大きな魚
  const fish = makeFish(0.75, 0xe4655f);
  fish.position.set(FX, 5, 8);
  fish.rotation.y = Math.PI;
  scene.add(fish);
}
