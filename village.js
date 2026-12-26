// 海辺の地中海風の住宅街（入れない）
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const WHITE = 0xfbf8f1, BLUE = 0x2467a8, TERRA = 0xc4683f, STONE = 0xd8cdb8, PINK = 0xd94a86, GREEN = 0x4f8a45, DARK = 0x23394d;
// [x, z]  玄関は南（海側）
const LOTS = [[13.8, 103.5], [17.4, 103.5], [21, 103.5], [35, 103.5], [38.6, 103.5], [42.4, 103.5],
  [13.8, 108.6], [42.6, 108.6], [13.8, 113.7], [42.6, 113.7]];

export function buildVillage(parent, block, blockers) {
  const parts = new Map();
  let X = 0, Z = 0;
  const add = (color, geometry, x, y, z) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.translate(X + x, y, Z + z);
    if (!parts.has(color)) parts.set(color, []);
    parts.get(color).push(g);
  };
  const box = (c, w, h, d, x, y, z) => add(c, new THREE.BoxGeometry(w, h, d), x, y, z);
  const ball = (c, r, x, y, z) => add(c, new THREE.IcosahedronGeometry(r, 1), x, y, z);
  const arch = (c, r, x, y, z) => add(c, new THREE.CylinderGeometry(r, r, 0.06, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), x, y, z);

  LOTS.forEach(([x, z], i) => {
    X = x; Z = z;
    const h = 2.1 + (i % 3) * 0.5, F = 1.35;
    const wall = [WHITE, WHITE, 0xf6dfc0, WHITE, 0xf3c9b0][i % 5];
    box(STONE, 3.2, 0.03, 3.6, 0, 0.015, 0.3);                  // 石畳
    box(wall, 2.8, h, 2.7, 0, h / 2, 0);
    if (i % 3 === 0) {                                          // 青いドーム
      add(WHITE, new THREE.CylinderGeometry(0.85, 0.85, 0.35, 24), 0, h + 0.17, 0);
      add(BLUE, new THREE.SphereGeometry(0.85, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0, h + 0.34, 0);
      ball(WHITE, 0.12, 0, h + 1.25, 0);
    } else if (i % 3 === 1) {                                   // オレンジのかわら屋根
      add(TERRA, new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).scale(3.2, 0.9, 3.1), 0, h + 0.45, 0);
    } else {                                                    // 屋上テラスと塔屋
      for (const s of [-1, 1]) { box(wall, 2.8, 0.3, 0.14, 0, h + 0.15, s * 1.28); box(wall, 0.14, 0.3, 2.7, s * 1.33, h + 0.15, 0); }
      box(wall, 1.3, 0.9, 1.2, -0.6, h + 0.45, -0.6);
      box(BLUE, 1.4, 0.1, 1.3, -0.6, h + 0.95, -0.6);
    }
    // アーチの青い扉
    box(STONE, 0.84, 1.15, 0.05, -0.6, 0.58, F + 0.02); arch(STONE, 0.42, -0.6, 1.15, F + 0.02);
    box(BLUE, 0.66, 1.1, 0.06, -0.6, 0.57, F + 0.05); arch(BLUE, 0.33, -0.6, 1.12, F + 0.05);
    ball(0xf2c230, 0.04, -0.4, 0.65, F + 0.1);
    // 窓とよろい戸
    for (const [wx, wy] of [[0.65, 0.95], [0.65, h - 0.45]]) {
      box(DARK, 0.5, 0.55, 0.05, wx, wy, F + 0.02);
      arch(DARK, 0.25, wx, wy + 0.27, F + 0.02);
      for (const s of [-1, 1]) box(BLUE, 0.22, 0.62, 0.06, wx + s * 0.37, wy, F + 0.04);
      box(TERRA, 0.6, 0.12, 0.18, wx, wy - 0.36, F + 0.1);
      for (let k = -2; k <= 2; k++) ball(k % 2 ? PINK : GREEN, 0.08, wx + k * 0.12, wy - 0.27, F + 0.12);
    }
    // ブーゲンビリアと植木鉢
    for (let k = 0; k < 22; k++) ball(k % 4 ? PINK : GREEN, 0.09 + (k % 3) * 0.03, (i % 2 ? 1 : -1) * (1.4 - (k % 5) * 0.13 * (k > 11 ? 1 : 0.3)), k > 11 ? h - 0.1 - (k % 3) * 0.12 : k * 0.17 + 0.2, F + 0.08);
    for (const px of [-1.2, 0.1]) {
      add(TERRA, new THREE.CylinderGeometry(0.16, 0.11, 0.3, 12), px, 0.15, F + 0.35);
      ball(GREEN, 0.18, px, 0.4, F + 0.35);
    }
    block(x, z, 2.9, 2.8);
    const proxy = new THREE.Mesh(new THREE.BoxGeometry(2.8, h + 0.6, 2.7));
    proxy.position.set(x, (h + 0.6) / 2, z);
    proxy.updateMatrixWorld();
    blockers.push(proxy);
  });

  for (const [color, list] of parts) {
    const mesh = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
  }
}
