// 海辺の地中海風の住宅街（入れない）
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const WHITE = 0xfbf8f1, BLUE = 0x2467a8, TERRA = 0xc4683f, STONE = 0xd8cdb8, PINK = 0xd94a86, GREEN = 0x4f8a45, DARK = 0x23394d;
// [x, z, 北向き]  通りをはさんで家が向かい合う
const XS = [13.8, 17.2, 20.6, 24, 32, 35.4, 38.8, 42.2];
const LOTS = [...XS.filter((x) => x < 37).map((x) => [x, 103.5, false]), ...XS.map((x) => [x, 109.3, true])];

export function buildVillage(parent, block, blockers) {
  const parts = new Map();
  let X = 0, Z = 0, flip = false;
  const add = (color, geometry, x, y, z) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.translate(x, y, z);
    if (flip) g.rotateY(Math.PI);
    g.translate(X, 0, Z);
    if (!parts.has(color)) parts.set(color, []);
    parts.get(color).push(g);
  };
  const box = (c, w, h, d, x, y, z) => add(c, new THREE.BoxGeometry(w, h, d), x, y, z);
  const ball = (c, r, x, y, z) => add(c, new THREE.IcosahedronGeometry(r, 1), x, y, z);
  const arch = (c, r, x, y, z) => add(c, new THREE.CylinderGeometry(r, r, 0.06, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), x, y, z);

  // ===== 石畳の街、遊歩道、噴水 =====
  box(0xbfb3a0, 33, 0.012, 11.8, 28, 0.004, 106.4);
  box(STONE, 33, 0.014, 2.4, 28, 0.008, 106.4);                 // 中央の通り
  box(STONE, 4, 0.016, 11.8, 28, 0.008, 106.4);                 // 海へ下りる道
  for (let x = 12.5; x <= 43.5; x += 0.8) {                     // 海沿いの手すり
    if (Math.abs(x - 28) < 2.2) continue;
    box(WHITE, 0.14, 0.3, 0.14, x, 0.15, 112.2);
    box(WHITE, 0.8, 0.07, 0.2, x, 0.32, 112.2);
    block(x, 112.2, 0.8, 0.2, false, -1, 0.36);                 // ジャンプで越えられる
  }
  add(WHITE, new THREE.CylinderGeometry(0.9, 1, 0.3, 24), 28, 0.15, 106.4);
  add(0x57b5d6, new THREE.CylinderGeometry(0.75, 0.75, 0.05, 24), 28, 0.31, 106.4);
  add(WHITE, new THREE.CylinderGeometry(0.1, 0.16, 0.8, 12), 28, 0.6, 106.4);
  ball(0x57b5d6, 0.2, 28, 1.1, 106.4);
  block(28, 106.4, 1.8, 1.8);
  for (const x of [15.5, 22.3, 33.7, 36.6]) for (const z of [105.3, 107.5]) {   // 街灯
    box(DARK, 0.07, 1.5, 0.07, x, 0.75, z);
    ball(0xfff0c0, 0.12, x, 1.56, z);
    block(x, z, 0.1, 0.1);
  }

  LOTS.forEach(([x, z, north], i) => {
    X = x; Z = z; flip = north;
    const h = 2.1 + (i % 3) * 0.5, F = 1.35;
    const wall = [WHITE, WHITE, 0xf6dfc0, WHITE, 0xf3c9b0][i % 5];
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
