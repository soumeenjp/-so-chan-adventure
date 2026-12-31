// 都市とモールの飾り。色ごとに形をまとめて、描画を軽くしています
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { block } from './map.js';

function builder(parent, base) {
  const parts = new Map();
  const add = (c, g, x, y, z) => {
    g = g.index ? g.toNonIndexed() : g;
    g.translate(x, base + y, z);
    if (!parts.has(c)) parts.set(c, []);
    parts.get(c).push(g);
  };
  return {
    add,
    box: (c, w, h, d, x, y, z) => add(c, new THREE.BoxGeometry(w, h, d), x, y, z),
    ball: (c, r, x, y, z) => add(c, new THREE.IcosahedronGeometry(r, 1), x, y, z),
    rod: (c, r1, r2, h, x, y, z) => add(c, new THREE.CylinderGeometry(r1, r2, h, 14), x, y, z),
    solid: (x, z, w, d, h = 1) => block(x, z, w, d, false, base - 0.5, base + h),
    finish() {
      for (const [color, list] of parts) {
        const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ color, roughness: 0.65 }));
        m.receiveShadow = m.castShadow = true;
        parent.add(m);
      }
    },
  };
}
const WHITE = 0xfbf8f1, DARK = 0x2c3034, GREEN = 0x4f8a45, WOOD = 0x8a5c3a, GLASS = 0x86b8d6, GOLD = 0xf2c230;
const BRIGHT = [0xe85d75, 0xf2c230, 0x3f78b5, 0x4f9a63, 0x7b5aa6, 0xf08a3c];

export function decorate(city, mall, Y, M) {
  // ===== 街 =====
  const c = builder(city, Y);
  const tree = (x, z) => {
    c.box(0x8d8880, 0.8, 0.25, 0.8, x, 0.12, z);
    c.rod(0x6b4a32, 0.07, 0.11, 1.1, x, 0.75, z);
    c.ball(GREEN, 0.55, x, 1.55, z);
    c.ball(0x6fa84c, 0.35, x + 0.25, 1.85, z + 0.1);
    c.solid(x, z, 0.8, 0.8);
  };
  const lamp = (x, z) => {
    c.rod(DARK, 0.04, 0.07, 2.4, x, 1.2, z);
    c.box(DARK, 0.5, 0.05, 0.08, x, 2.4, z);
    for (const s of [-0.25, 0.25]) c.ball(0xfff0c0, 0.11, x + s, 2.3, z);
    c.solid(x, z, 0.15, 0.15);
  };
  for (const s of [-1, 1]) {
    c.box(0xcfc4b0, 1.2, 0.02, 28, s * 3.6, 0.015, 113);          // 歩道
    for (let z = 101; z <= 125; z += 6) { tree(s * 4.4, z); lamp(s * 3.3, z + 2); }
  }
  // 横道と横断歩道
  c.box(0x45464c, 60, 0.02, 3, 0, 0.02, 110.5);
  for (let x = -29; x < 30; x += 2.5) c.box(WHITE, 1.1, 0.01, 0.1, x, 0.036, 110.5);
  for (let z = 109.3; z < 112; z += 0.5) for (const x of [-3, 3]) c.box(WHITE, 0.9, 0.01, 0.25, x, 0.04, z);
  // ビルの1階の店と屋上
  let n = 0;
  for (const x of [-24, -16, -8, 8, 16, 24]) for (const z of [106, 115, 124]) {
    const h = 8 + (n * 7) % 13, color = BRIGHT[n % 6], front = x < 0 ? 1 : -1, fx = x + front * 2.33;
    c.box(DARK, 0.08, 1.5, 3.8, fx, 0.75, z);
    c.box(GLASS, 0.06, 1.1, 3.3, fx + front * 0.04, 0.7, z);
    for (let k = 0; k < 8; k++) c.box(k % 2 ? WHITE : color, 0.55, 0.08, 0.5, fx + front * 0.25, 1.7, z - 1.75 + k * 0.5);
    c.box(color, 0.12, 0.45, 3.8, fx, 2.1, z);
    c.box(WHITE, 4.8, 0.12, 4.8, x, 2.55, z);
    c.box(0xb9c0c6, 1.6, 0.8, 1.6, x - 0.8, h + 0.7, z - 0.6);
    c.rod(DARK, 0.03, 0.05, 2.2, x + 1.2, h + 1.4, z + 1);
    c.ball(0xe0433a, 0.11, x + 1.2, h + 2.55, z + 1);
    n++;
  }
  // 駅: 点字ブロック、ベンチ、自販機、時計
  c.box(GOLD, 36, 0.01, 0.2, 0, 0.31, 95.4);
  for (const x of [-12, -6, 6, 12]) {
    c.box(WOOD, 1.6, 0.1, 0.45, x, 0.65, 98.7);
    c.box(WOOD, 1.6, 0.4, 0.08, x, 0.95, 98.95);
    for (const s of [-0.65, 0.65]) c.box(DARK, 0.08, 0.3, 0.4, x + s, 0.48, 98.7);
  }
  for (const x of [-14.5, 14.5]) {
    c.box(0xc7402f, 0.8, 1.5, 0.5, x, 1.05, 98.7);
    for (let k = 0; k < 6; k++) c.box(BRIGHT[k], 0.14, 0.25, 0.04, x - 0.22 + (k % 3) * 0.22, 1.5 - Math.floor(k / 3) * 0.35, 98.43);
    c.solid(x, 98.7, 0.8, 0.5, 2);
  }
  c.add(WHITE, new THREE.CylinderGeometry(0.7, 0.7, 0.12, 32).rotateX(Math.PI / 2), 0, 6.9, 98.9);
  c.box(DARK, 0.07, 0.5, 0.05, 0, 7.1, 98.98);
  c.box(DARK, 0.4, 0.07, 0.05, 0.17, 6.9, 98.98);
  // モール正面: ガラス、柱、ひさし、植え込み
  for (let x = -7; x <= 7; x += 2) for (const y of [1.2, 3, 5.2]) if (Math.abs(x) > 2 || y > 4.5) c.box(GLASS, 1.6, 1.3, 0.08, x, y, 126.97);
  for (const x of [-8, -2, 2, 8]) c.box(WHITE, 0.35, 6.2, 0.35, x, 3.1, 126.85);
  c.box(0xa8432f, 16.6, 0.35, 6.6, 0, 6.15, 130);
  c.box(0xa8432f, 4.4, 0.18, 1.4, 0, 2.7, 126.4);
  for (const x of [-6, -4, 4, 6]) {
    c.box(WOOD, 1.4, 0.4, 0.7, x, 0.2, 126.2);
    for (let k = -2; k <= 2; k++) { c.ball(GREEN, 0.18, x + k * 0.27, 0.45, 126.2); c.ball(BRIGHT[(k + 2) % 5], 0.09, x + k * 0.27, 0.65, 126.1); }
    c.solid(x, 126.2, 1.4, 0.7, 0.5);
  }
  // 噴水（駅前の西側）
  c.rod(WHITE, 1.5, 1.6, 0.35, -12, 0.18, 101);
  c.rod(0x57b5d6, 1.3, 1.3, 0.05, -12, 0.37, 101);
  c.rod(WHITE, 0.12, 0.2, 1, -12, 0.8, 101);
  c.solid(-12, 101, 3, 3);
  c.finish();

  // ===== モール =====
  const m = builder(mall, M);
  for (let x = -9; x < 10; x += 2) for (let z = 101; z < 120; z += 2) m.box(0xd3c8b4, 1, 0.01, 1, x, 0.006, z + ((x + 9) / 2) % 2);
  m.box(0xa8432f, 2.2, 0.012, 9, 0, 0.014, 114.5);
  for (const x of [-9.6, -1.7, 3.6, 9.6]) { m.box(WHITE, 0.3, 2.8, 0.3, x, 1.4, 107.9); m.solid(x, 107.9, 0.3, 0.3, 2.8); }
  for (const x of [-7, -3.5, 0, 6.8]) for (const z of [102, 106]) m.ball(0xfff2cc, 0.14, x, 2.75, z);
  // 冷蔵ケースと飲み物
  for (let x = -8.6; x <= 3; x += 1.45) {
    m.box(0xe9eef2, 1.35, 1.8, 0.5, x, 0.9, 100.4);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) m.rod(BRIGHT[(r + k) % 6], 0.07, 0.07, 0.3, x - 0.46 + k * 0.23, 0.45 + r * 0.5, 100.7);
  }
  m.solid(-2.8, 100.45, 13, 0.7, 2);
  // 果物と野菜の台、レジ、カート
  [0xe0433a, 0xf08a3c, 0xf6d348, 0x5a9a3f].forEach((color, i) => {
    const x = -8 + i * 1.7;
    m.box(WOOD, 1.3, 0.55, 1, x, 0.28, 115);
    for (let k = 0; k < 20; k++) m.ball(color, 0.11, x - 0.48 + (k % 5) * 0.24, 0.66, 114.65 + Math.floor(k / 5) * 0.23);
    m.solid(x, 115, 1.3, 1);
  });
  for (const x of [-7, -4]) {
    m.box(0x6e6a66, 1.8, 0.7, 0.7, x, 0.35, 110.5);
    m.box(DARK, 0.4, 0.35, 0.08, x + 0.5, 0.9, 110.4);
    m.box(GOLD, 0.25, 0.25, 0.05, x - 0.7, 1.6, 110.5);
    m.box(DARK, 0.05, 0.9, 0.05, x - 0.7, 1.1, 110.5);
    m.solid(x, 110.5, 1.8, 0.7);
  }
  for (let k = 0; k < 4; k++) {
    m.box(0x9aa3a6, 0.7, 0.35, 0.45, -9.1, 0.55, 117 + k * 0.5);
    for (const s of [-0.25, 0.25]) m.ball(DARK, 0.09, -9.1 + s, 0.09, 117 + k * 0.5);
  }
  m.solid(-9.1, 117.8, 0.8, 2.1);
  // ベンチと観葉植物
  for (const [x, z] of [[-9.3, 108.8], [9.3, 118.8], [-3, 119.2], [3.2, 116]]) {
    m.rod(0xc4714a, 0.3, 0.22, 0.5, x, 0.25, z);
    m.ball(GREEN, 0.42, x, 0.85, z);
    m.ball(0x6fa84c, 0.28, x + 0.1, 1.25, z);
    m.solid(x, z, 0.6, 0.6);
  }
  for (const z of [117.2]) { m.box(WOOD, 0.6, 0.3, 1.6, 4.5, 0.18, z); m.solid(4.5, z, 0.6, 1.6, 0.35); }
  // エスカレーターのガラス
  for (const x of [4.45, 6.35, 7.25, 9.15]) for (let k = 0; k < 12; k++) m.box(GLASS, 0.03, 0.45, 0.42, x, 3.05 - k * 0.25, 108.25 + k * 0.5);
  // 2階: マネキン、試着室、レジ、鏡
  for (let i = 0; i < 4; i++) {
    const x = -8.4 + i * 2.6, color = BRIGHT[(i + 2) % 6];
    m.rod(WHITE, 0.4, 0.45, 0.15, x, 3.08, 100.9);
    m.rod(DARK, 0.03, 0.03, 0.6, x, 3.45, 100.9);
    m.rod(color, 0.16, 0.3, 0.75, x, 4.05, 100.9);
    m.ball(0xf0d9c0, 0.17, x, 4.65, 100.9);
    m.solid(x, 100.9, 0.9, 0.9, 5);
  }
  for (const x of [6, 7.6]) {
    m.box(WOOD, 0.1, 2, 1.4, x - 0.7, 4, 100.8);
    for (let k = 0; k < 5; k++) m.rod(0x8a3b5e, 0.1, 0.12, 1.7, x - 0.45 + k * 0.23, 3.95, 101.5);
  }
  m.box(WOOD, 0.1, 2, 1.4, 8.3, 4, 100.8);
  m.box(0x6a4a8a, 1.8, 0.75, 0.7, 2.6, 3.38, 102.5);
  for (const x of [-9.85, 9.85]) { m.box(GOLD, 0.08, 1.9, 1.3, x, 4.1, 103); m.box(0xbfe4f5, 0.1, 1.75, 1.15, x, 4.1, 103); }
  for (const x of [-7, -3.5, 0, 4]) m.ball(0xfff2cc, 0.16, x, 5.7, 104);
  m.finish();
  const mm = builder(mall, M + 3);
  mm.solid(6.8, 100.9, 2.8, 1.6, 2);
  mm.solid(2.6, 102.5, 1.8, 0.7);

  // ===== 動くもの: 車と噴水 =====
  const cars = [0, 1, 2, 3, 4].map((i) => {
    const g = new THREE.Group(), v = builder(g, 0), dir = i % 2 ? -1 : 1;
    v.box(BRIGHT[i], 1.8, 0.45, 0.95, 0, 0.45, 0);
    v.box(GLASS, 1, 0.38, 0.9, -0.1, 0.86, 0);
    v.box(BRIGHT[i], 1.05, 0.08, 0.96, -0.1, 1.08, 0);
    for (const x of [-0.6, 0.6]) for (const z of [-0.45, 0.45]) v.add(DARK, new THREE.CylinderGeometry(0.22, 0.22, 0.14, 16).rotateX(Math.PI / 2), x, 0.25, z);
    for (const z of [-0.3, 0.3]) v.ball(0xfff2b0, 0.09, dir * 0.9, 0.48, z);
    v.finish();
    g.position.set(0, Y, 110.5 - dir * 0.75);
    city.add(g);
    return { g, dir, offset: i * 12.4 };
  });
  const drops = Array.from({ length: 24 }, (_, i) => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xbfefff }));
    city.add(d);
    return d;
  });
  return (time) => {
    for (const car of cars) car.g.position.x = car.dir * (((time * 4 + car.offset) % 62) - 31);
    drops.forEach((d, i) => {
      const t = (time * 0.9 + i / 24) % 1, a = i * 2.4;
      d.position.set(-12 + Math.cos(a) * t, Y + 1.3 + t * 2 - t * t * 2.9, 101 + Math.sin(a) * t);
    });
  };
}
