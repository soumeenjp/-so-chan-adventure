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
    if (z === 124 && Math.abs(x) === 8) continue;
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
  // 噴水（駅前の西側）
  c.rod(WHITE, 1.5, 1.6, 0.35, -12, 0.18, 101);
  c.rod(0x57b5d6, 1.3, 1.3, 0.05, -12, 0.37, 101);
  c.rod(WHITE, 0.12, 0.2, 1, -12, 0.8, 101);
  c.solid(-12, 101, 3, 3);
  c.finish();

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
