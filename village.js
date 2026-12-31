// 海辺の地中海風の住宅街（入れない）と、美術館・海の家・灯台の飾り
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const WHITE = 0xfbf8f1, BLUE = 0x2467a8, TERRA = 0xc4683f, TERRA2 = 0xa8522f, STONE = 0xd8cdb8, ROCK = 0xa89f8e,
  PINK = 0xd94a86, GREEN = 0x4f8a45, DARK = 0x23394d, WOOD = 0x8a5c3a, GLASS = 0x86b8d6, GOLD = 0xf2c230,
  RED = 0xc7402f, LIGHT = 0xfff0c0, STRAW = 0xc9a24a;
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
  const rod = (c, r1, r2, h, x, y, z, n = 16) => add(c, new THREE.CylinderGeometry(r1, r2, h, n), x, y, z);
  const arch = (c, r, x, y, z) => add(c, new THREE.CylinderGeometry(r, r, 0.06, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), x, y, z);
  const rail = (w, x, y, z) => {
    box(DARK, w, 0.04, 0.04, x, y + 0.38, z);
    for (let k = 0; k <= w / 0.16; k++) box(DARK, 0.025, 0.38, 0.025, x - w / 2 + k * 0.16, y + 0.19, z);
  };
  // 枠と桟のある窓
  const window_ = (x, y, z) => {
    box(STONE, 0.62, 0.67, 0.04, x, y, z); arch(STONE, 0.31, x, y + 0.33, z);
    box(GLASS, 0.5, 0.55, 0.05, x, y, z + 0.015); arch(GLASS, 0.25, x, y + 0.27, z + 0.015);
    box(WHITE, 0.035, 0.75, 0.03, x, y + 0.09, z + 0.05);
    box(WHITE, 0.5, 0.035, 0.03, x, y, z + 0.05);
    box(STONE, 0.72, 0.07, 0.16, x, y - 0.34, z + 0.05);
  };

  // ===== 石畳の街、遊歩道、噴水 =====
  box(0xbfb3a0, 33, 0.012, 11.8, 28, 0.004, 106.4);
  box(STONE, 33, 0.014, 2.4, 28, 0.008, 106.4);
  box(STONE, 4, 0.016, 11.8, 28, 0.008, 106.4);
  for (let x = 12; x < 44; x += 0.9) for (const z of [105.6, 106.4, 107.2]) box(ROCK, 0.5, 0.006, 0.35, x + (z % 1) * 0.6, 0.017, z);
  for (let x = 12.5; x <= 43.5; x += 0.8) {                     // 海沿いの手すり
    if (Math.abs(x - 28) < 2.2) continue;
    box(WHITE, 0.14, 0.3, 0.14, x, 0.15, 112.2);
    ball(BLUE, 0.07, x, 0.4, 112.2);
    box(WHITE, 0.8, 0.07, 0.2, x, 0.32, 112.2);
    block(x, 112.2, 0.8, 0.2, false, -1, 0.36);
  }
  rod(WHITE, 0.9, 1, 0.3, 28, 0.15, 106.4, 24);
  rod(0x57b5d6, 0.75, 0.75, 0.05, 28, 0.31, 106.4, 24);
  rod(WHITE, 0.1, 0.16, 0.8, 28, 0.6, 106.4);
  rod(WHITE, 0.4, 0.15, 0.14, 28, 1, 106.4);
  ball(0x57b5d6, 0.16, 28, 1.18, 106.4);
  block(28, 106.4, 1.8, 1.8);
  for (const x of [15.5, 22.3, 33.7, 36.6]) for (const z of [105.3, 107.5]) {   // 街灯
    rod(DARK, 0.09, 0.12, 0.18, x, 0.09, z);
    box(DARK, 0.07, 1.5, 0.07, x, 0.75, z);
    ball(LIGHT, 0.12, x, 1.56, z);
    add(DARK, new THREE.ConeGeometry(0.18, 0.14, 8), x, 1.73, z);
    block(x, z, 0.1, 0.1);
  }
  for (const x of [18.9, 25.7, 30.3, 37.1]) for (let k = 0; k <= 12; k++) {   // 通りの上の電飾
    const z = 104.9 + k * 0.25, y = 2.6 - Math.sin(k / 12 * Math.PI) * 0.3;
    ball(k % 3 ? LIGHT : PINK, 0.045, x, y, z);
    box(DARK, 0.012, 0.012, 0.25, x, y + 0.05, z);
  }
  // 広場のカフェ
  for (const x of [26.2, 29.8]) for (const z of [103.6, 109.4]) {
    rod(WHITE, 0.34, 0.34, 0.04, x, 0.5, z);
    box(DARK, 0.04, 1.5, 0.04, x, 0.75, z);
    add(x < 28 ? BLUE : RED, new THREE.ConeGeometry(0.65, 0.32, 10), x, 1.6, z);
    for (const s of [-0.5, 0.5]) { box(WOOD, 0.24, 0.06, 0.24, x, 0.3, z + s); box(WOOD, 0.24, 0.3, 0.04, x, 0.45, z + s * 1.22); box(DARK, 0.18, 0.28, 0.18, x, 0.14, z + s); }
    block(x, z, 0.7, 0.7);
  }

  LOTS.forEach(([x, z, north], i) => {
    X = x; Z = z; flip = north;
    const h = 2.1 + (i % 3) * 0.5, F = 1.35;
    const wall = [WHITE, WHITE, 0xf6dfc0, WHITE, 0xf3c9b0][i % 5];
    const accent = [BLUE, 0x2f7f75, BLUE, 0x8e3b46][i % 4];
    box(wall, 2.8, h, 2.7, 0, h / 2, 0);
    box(ROCK, 2.88, 0.22, 2.78, 0, 0.11, 0);                    // 腰壁
    box(STONE, 2.96, 0.1, 2.86, 0, h - 0.02, 0);                // 軒の飾り
    for (const s of [-1, 1]) for (let y = 0.35; y < h - 0.2; y += 0.3) box(STONE, y % 0.6 < 0.3 ? 0.22 : 0.15, 0.16, 0.05, s * 1.3, y, F + 0.01);
    if (i % 3 === 0) {                                          // 青いドーム
      rod(WHITE, 0.85, 0.85, 0.4, 0, h + 0.2, 0, 24);
      for (let k = 0; k < 8; k++) box(DARK, 0.14, 0.22, 0.08, Math.sin(k * 0.785) * 0.84, h + 0.2, Math.cos(k * 0.785) * 0.84);
      rod(STONE, 0.92, 0.92, 0.08, 0, h + 0.42, 0, 24);
      add(BLUE, new THREE.SphereGeometry(0.85, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), 0, h + 0.44, 0);
      rod(WHITE, 0.1, 0.14, 0.22, 0, h + 1.35, 0);
      ball(GOLD, 0.08, 0, h + 1.52, 0);
    } else if (i % 3 === 1) {                                   // かわら屋根
      for (let k = 0; k < 6; k++) {
        const s = 1 - k * 0.16;
        box(k % 2 ? TERRA2 : TERRA, 3.2 * s, 0.14, 3.1 * s, 0, h + 0.1 + k * 0.13, 0);
      }
      box(wall, 0.35, 0.8, 0.35, 0.7, h + 0.7, -0.6);
      box(TERRA2, 0.46, 0.08, 0.46, 0.7, h + 1.13, -0.6);
    } else {                                                    // 屋上テラス
      for (const s of [-1, 1]) { box(wall, 2.8, 0.3, 0.14, 0, h + 0.15, s * 1.28); box(wall, 0.14, 0.3, 2.7, s * 1.33, h + 0.15, 0); }
      box(wall, 1.3, 0.9, 1.2, -0.6, h + 0.45, -0.6);
      box(accent, 1.4, 0.1, 1.3, -0.6, h + 0.95, -0.6);
      for (const px of [0.2, 1.15]) for (const pz of [-0.1, 0.9]) box(WOOD, 0.07, 1, 0.07, px, h + 0.5, pz);
      for (let k = 0; k < 6; k++) box(WOOD, 1.1, 0.05, 0.08, 0.68, h + 1.02, -0.1 + k * 0.2);
      for (let k = 0; k < 14; k++) ball(k % 3 ? GREEN : PINK, 0.11, 0.2 + (k % 5) * 0.23, h + 1.08, -0.1 + (k % 4) * 0.3);
    }
    // アーチの扉、段、ランタン
    box(STONE, 0.84, 1.15, 0.05, -0.6, 0.58, F + 0.02); arch(STONE, 0.42, -0.6, 1.15, F + 0.02);
    box(accent, 0.66, 1.1, 0.06, -0.6, 0.57, F + 0.05); arch(accent, 0.33, -0.6, 1.12, F + 0.05);
    box(DARK, 0.02, 1.1, 0.02, -0.6, 0.57, F + 0.09);
    ball(GOLD, 0.04, -0.5, 0.65, F + 0.11);
    box(ROCK, 0.95, 0.07, 0.3, -0.6, 0.035, F + 0.15);
    box(DARK, 0.05, 0.04, 0.16, -0.07, 1.42, F + 0.08);
    ball(LIGHT, 0.08, -0.07, 1.32, F + 0.16);
    // 正面の窓、よろい戸、花箱
    for (const [wx, wy] of [[0.65, 0.85], [0.65, h - 0.5]]) {
      window_(wx, wy, F + 0.02);
      for (const s of [-1, 1]) {
        box(accent, 0.2, 0.62, 0.05, wx + s * 0.42, wy, F + 0.04);
        for (let k = -2; k <= 2; k++) box(WHITE, 0.15, 0.018, 0.02, wx + s * 0.42, wy + k * 0.11, F + 0.075);
      }
      box(TERRA, 0.6, 0.12, 0.18, wx, wy - 0.42, F + 0.12);
      for (let k = -2; k <= 2; k++) ball(k % 2 ? PINK : GREEN, 0.08, wx + k * 0.12, wy - 0.33, F + 0.14);
    }
    if (i % 2) {                                                // ベランダ
      window_(-0.6, h - 0.45, F + 0.02);
      box(STONE, 1, 0.08, 0.4, -0.6, h - 0.82, F + 0.2);
      rail(1, -0.6, h - 0.8, F + 0.38);
    } else for (let k = 0; k < 6; k++) box(k % 2 ? WHITE : accent, 0.16, 0.05, 0.4, -1 + k * 0.16, 1.68, F + 0.2);   // 日よけ
    // 横と後ろの窓
    for (const turn of [Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const g = (c, w, hh, d, y, out) => add(c, new THREE.BoxGeometry(w, hh, d).translate(0, 0, out).rotateY(turn), 0, y, 0);
      const out = turn === Math.PI ? F : 1.4;
      g(STONE, 0.6, 0.65, 0.04, h - 0.6, out + 0.01);
      g(GLASS, 0.48, 0.53, 0.05, h - 0.6, out + 0.02);
      g(accent, 0.035, 0.53, 0.02, h - 0.6, out + 0.05);
    }
    // ブーゲンビリアと植木鉢
    for (let k = 0; k < 22; k++) ball(k % 4 ? PINK : GREEN, 0.09 + (k % 3) * 0.03, (i % 2 ? 1 : -1) * (1.4 - (k % 5) * 0.13 * (k > 11 ? 1 : 0.3)), k > 11 ? h - 0.1 - (k % 3) * 0.12 : k * 0.09 + 0.2, F + 0.08);
    for (const px of [-1.2, 0.1]) {
      rod(TERRA, 0.16, 0.11, 0.3, px, 0.15, F + 0.35, 12);
      ball(GREEN, 0.18, px, 0.4, F + 0.35);
      ball(PINK, 0.06, px + 0.08, 0.54, F + 0.4);
    }
    block(x, z, 2.9, 2.8);
    const proxy = new THREE.Mesh(new THREE.BoxGeometry(2.8, h + 0.6, 2.7));
    proxy.position.set(x, (h + 0.6) / 2, z);
    proxy.updateMatrixWorld();
    blockers.push(proxy);
  });
  X = 0; Z = 0; flip = false;

  // ===== 美術館の飾り =====
  for (const dx of [-2.6, -1.4, 1.4, 2.6]) {
    box(STONE, 0.48, 0.18, 0.48, 40.5 + dx, 0.09, 105);
    box(STONE, 0.48, 0.14, 0.48, 40.5 + dx, 2.76, 105);
    for (const s of [-0.09, 0, 0.09]) box(STONE, 0.025, 2.4, 0.02, 40.5 + dx + s, 1.43, 105.16);
  }
  for (const s of [-1, 1]) {
    box(s < 0 ? RED : BLUE, 0.55, 1.6, 0.04, 40.5 + s * 2, 1.65, 104.87);
    ball(GOLD, 0.15, 40.5 + s * 2, 1.9, 104.9);
    box(STONE, 0.4, 0.5, 0.4, 40.5 + s * 1.9, 0.25, 105.6);      // ねこの像
    ball(ROCK, 0.18, 40.5 + s * 1.9, 0.66, 105.6);
    ball(ROCK, 0.13, 40.5 + s * 1.9, 0.91, 105.64);
    for (const e of [-0.07, 0.07]) add(ROCK, new THREE.ConeGeometry(0.05, 0.11, 4), 40.5 + s * 1.9 + e, 1.06, 105.64);
    block(40.5 + s * 1.9, 105.6, 0.4, 0.4);
  }
  box(STONE, 2.4, 0.03, 0.9, 40.5, 0.02, 105.45);
  ball(GOLD, 0.2, 40.5, 4.45, 103.4);

  // ===== 海の家 =====
  for (let i = 0; i < 16; i++) box(i % 2 ? 0x9a7048 : WOOD, 0.3, 0.03, 1.5, 36.75 + i * 0.3, 0.015, 115);
  for (const x of [36.8, 41.2]) for (const z of [115.4, 118.6]) box(WOOD, 0.14, 2.1, 0.14, x, 1.05, z);
  for (let k = 0; k < 4; k++) box(k % 2 ? STRAW : 0xb08a3c, 4.8 - k * 0.9, 0.18, 3.6 - k * 0.7, 39, 2.28 + k * 0.17, 117);
  for (let i = 0; i < 6; i++) {
    rod([RED, GOLD, BLUE][i % 3], 0.07, 0.07, 0.28, 38 + i * 0.4, 1.45, 115.55);
    ball(i % 2 ? RED : WHITE, 0.14, 37 + i * 0.8, 1.95, 115.25);
  }
  [BLUE, RED, GOLD].forEach((c, i) => {
    add(c, new THREE.SphereGeometry(1, 16, 12).scale(0.2, 0.8, 0.06), 41.5, 0.8, 115.9 + i * 0.5);
    add(WHITE, new THREE.BoxGeometry(0.05, 1.3, 0.14), 41.5, 0.8, 115.9 + i * 0.5);
  });
  block(41.5, 116.4, 0.4, 1.4);

  // ===== 灯台 =====
  rod(ROCK, 1.15, 1.3, 0.35, 14.5, 0.17, 124, 20);
  box(DARK, 0.5, 0.9, 0.12, 14.5, 0.7, 123.08);
  arch(DARK, 0.25, 14.5, 1.15, 123.08);
  for (const y of [2.2, 3.9]) box(GLASS, 0.3, 0.38, 0.1, 14.5, y, 124 - (0.93 - y * 0.075));
  rod(DARK, 0.9, 0.9, 0.12, 14.5, 5.38, 124, 20);
  for (let k = 0; k < 16; k++) box(DARK, 0.04, 0.35, 0.04, 14.5 + Math.sin(k * 0.393) * 0.85, 5.6, 124 + Math.cos(k * 0.393) * 0.85);
  add(DARK, new THREE.TorusGeometry(0.85, 0.025, 6, 32).rotateX(Math.PI / 2), 14.5, 5.78, 124);
  ball(GOLD, 0.1, 14.5, 6.72, 124);

  for (const [color, list] of parts) {
    const glow = color === LIGHT ? { emissive: 0xffc860, emissiveIntensity: 0.7 } : {};
    const mesh = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ color, roughness: color === GLASS ? 0.2 : 0.8, ...glow }));
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
  }
}
