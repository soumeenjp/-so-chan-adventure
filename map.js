// 交差点と公園のマップ。画像の上方向が -Z、右方向が +X です。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { buildHouse } from './house.js';
import { buildHouses } from './houses.js';

export const cameraBlockers = [];
const colliders = [];        // 通れない範囲
const surfaces = [];         // 乗れる場所
const materials = {};
const mat = (color) => materials[color] ||= new THREE.MeshStandardMaterial({ color, roughness: 0.9 });

function add(scene, geometry, color, x, y, z, shadow = true) {
  const mesh = new THREE.Mesh(geometry, mat(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
const box = (scene, w, h, d, color, x, y, z, shadow) =>
  add(scene, new THREE.BoxGeometry(w, h, d), color, x, y, z, shadow);
const pole = (scene, r, h, color, x, z, y = h / 2) =>
  add(scene, new THREE.CylinderGeometry(r, r, h, 8), color, x, y, z);

// 地面に貼る平らな面（y を少しずつ変えて、ちらつきを防ぐ）
function flat(scene, w, d, color, x, z, y) {
  const mesh = add(scene, new THREE.PlaneGeometry(w, d), color, x, y, z, false);
  mesh.rotation.x = -Math.PI / 2;
}
// crawl: true は「くぐる」ときだけ通れる
export function block(x, z, w, d, crawl = false, y1 = -1, y2 = 100) {
  colliders.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, crawl, y1, y2 });
}

// 乗れる面。y は高さ。y2 を指定すると x1 側から x2 側へ傾く坂になる
export function surface(x, z, w, d, y, y2 = y, slide = false, base = 0) {
  const s = { x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, y, y2, slide, base };
  surfaces.push(s);
  return s;
}

// ===== 道路 =====
function roads(scene) {
  flat(scene, 100, 100, 0x6f8a4e, 0, 0, -0.01);            // 草地
  const ASPHALT = 0x4a4a50, WALK = 0xb08a7c, WHITE = 0xe8e4da, YELLOW = 0xd6a53a;
  flat(scene, 100, 8, ASPHALT, 0, 0, 0.004);               // 横の道
  flat(scene, 7, 100, ASPHALT, 0, 0, 0.006);               // 縦の道

  // 歩道（交差点を除いた4方向）
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    flat(scene, 46.5, 1.8, WALK, sx * 26.75, sz * 4.9, 0.008);
    flat(scene, 1.8, 44.2, WALK, sx * 4.4, sz * 27.9, 0.008);
  }
  // 横断歩道
  for (const s of [-1, 1]) {
    for (let x = -3; x <= 3; x += 1) flat(scene, 0.5, 2.4, WHITE, x, s * 5.6, 0.012);
    for (let z = -3.5; z <= 3.5; z += 1) flat(scene, 2.4, 0.5, WHITE, s * 5.2, z, 0.012);
  }
  // 停止線と中央線
  for (const s of [-1, 1]) {
    flat(scene, 0.3, 4, WHITE, s * 7, -s * 2, 0.012);
    flat(scene, 3.5, 0.3, WHITE, s * 1.75, s * 7.4, 0.012);
    for (let p = 9; p < 49; p += 3) {
      flat(scene, 1.6, 0.14, YELLOW, s * p, 0, 0.012);
      flat(scene, 0.14, 1.6, WHITE, 0, s * p, 0.012);
    }
  }
}

// ===== 公園の道具 =====
function tree(scene, x, z) {
  pole(scene, 0.3, 2.4, 0x6b4a32, x, z);
  for (const [dx, y, dz, r] of [[0, 3.3, 0, 1.5], [0.8, 2.8, 0.4, 0.9], [-0.7, 2.9, -0.5, 1.0]]) {
    add(scene, new THREE.IcosahedronGeometry(r, 1), 0x4f7a35, x + dx, y, z + dz);
  }
  block(x, z, 0.7, 0.7);
}

function bench(scene, x, z) {
  const WOOD = 0x8a5536;
  box(scene, 2.4, 0.15, 0.8, WOOD, x, 0.65, z);
  box(scene, 2.4, 0.5, 0.12, WOOD, x, 1.1, z - 0.4);
  for (const s of [-1, 1]) box(scene, 0.15, 0.65, 0.7, 0x333338, x + s, 0.32, z);
  surface(x, z, 2.4, 0.8, 0.73);
}

function lamp(scene, x, z) {
  pole(scene, 0.09, 3.6, 0x2c3034, x, z);
  const bulb = add(scene, new THREE.SphereGeometry(0.25, 12, 8), 0xfff0c0, x, 3.7, z, false);
  bulb.material.emissive.set(0xffd27a);
  block(x, z, 0.25, 0.25);
}

function gazebo(scene, x, z) {                              // 東屋
  flat(scene, 5.4, 5.4, 0xa9897a, x, z, 0.016);
  for (const sx of [-2, 2]) for (const sz of [-2, 2]) {
    pole(scene, 0.16, 3, 0x5b3a28, x + sx, z + sz);
    block(x + sx, z + sz, 0.35, 0.35);
  }
  const roof = add(scene, new THREE.ConeGeometry(4, 1.5, 4), 0x4a4c57, x, 3.7, z);
  roof.rotation.y = Math.PI / 4;
  box(scene, 2, 0.15, 1.2, 0x6e4630, x, 0.9, z);           // テーブル
  pole(scene, 0.15, 0.85, 0x5b3a28, x, z);
  surface(x, z, 2, 1.2, 0.98);
}

function slide(scene, x, z) {                               // すべり台
  const BLUE = 0x2f78c4, RED = 0xc7402f;
  for (const sx of [-0.9, 0.9]) for (const sz of [-0.9, 0.9]) pole(scene, 0.11, 3.4, BLUE, x + sx, z + sz);
  box(scene, 2.1, 0.18, 2.1, BLUE, x, 2, z);
  const roof = add(scene, new THREE.ConeGeometry(1.7, 0.8, 4), BLUE, x, 3.8, z);
  roof.rotation.y = Math.PI / 4;
  const chute = box(scene, 3.6, 0.15, 0.9, RED, x - 2.5, 1.1, z);
  chute.rotation.z = Math.atan2(1.8, 3);
  for (let i = 1; i <= 5; i++) box(scene, 0.12, 0.08, 1.2, BLUE, x + 1.1 + (5 - i) * 0.22, i * 0.35 - 0.04, z);
  surface(x, z, 2.1, 2.1, 2.09);                              // 上の台
  surface(x - 2.5, z, 3.1, 0.9, 0.2, 2.09, true);             // すべる面
  for (let i = 1; i <= 5; i++) surface(x + 1.12 + (5 - i) * 0.22, z, 0.24, 1.2, i * 0.35);
}

// まっすぐなフェンス（x1,z1 から x2,z2 まで）
function fence(scene, x1, z1, x2, z2) {
  const horizontal = z1 === z2;
  const length = Math.abs(horizontal ? x2 - x1 : z2 - z1);
  const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
  const COLOR = 0x9aa3a6;
  for (const y of [0.5, 1.0]) {
    box(scene, horizontal ? length : 0.08, 0.08, horizontal ? 0.08 : length, COLOR, cx, y, cz);
  }
  const count = Math.ceil(length / 1.2);
  for (let i = 0; i <= count; i++) {
    pole(scene, 0.06, 1.1, COLOR, x1 + (x2 - x1) * i / count, z1 + (z2 - z1) * i / count);
  }
  block(cx, cz, horizontal ? length : 0.2, horizontal ? 0.2 : length);
}

function park(scene) {
  flat(scene, 26, 23, 0xc9a374, 19, 17.6, 0.01);           // 土の広場
  // フェンス（道路側と下側は入口あり）
  fence(scene, 6, 6.1, 16, 6.1);
  fence(scene, 20, 6.1, 32, 6.1);
  fence(scene, 6, 29, 16, 29);
  fence(scene, 20, 29, 32, 29);
  fence(scene, 32, 6.1, 32, 29);
  fence(scene, 6, 6.1, 6, 13);
  fence(scene, 6, 14.8, 6, 29);
  // ねこの抜け穴（「くぐる」で通れる）
  box(scene, 0.25, 0.14, 1.8, 0x8a5536, 6, 0.36, 13.9);
  block(6, 13.9, 0.2, 1.8, true);

  gazebo(scene, 13, 22);
  slide(scene, 24, 16);
  bench(scene, 11, 9);
  bench(scene, 23, 9);
  bench(scene, 28, 19);
  bench(scene, 23, 25);
  for (const [x, z] of [[8.5, 9], [8.5, 18], [9, 26.5], [29, 9], [30, 23.5], [15, 8.5]]) tree(scene, x, z);
  for (const [x, z] of [[21, 8], [19, 24], [29, 27]]) lamp(scene, x, z);
}

// ===== マンホール =====
function manholes(scene) {
  for (const [x, z] of [[1.6, -12], [-1.6, 15], [12, 1.9], [-15, -1.9], [0.9, 0.8], [28, -1.8], [-1.5, -30]]) {
    for (const [r, color, y] of [[0.42, 0x2b2c30, 0.014], [0.36, 0x6d6e72, 0.016]]) {
      const lid = add(scene, new THREE.CircleGeometry(r, 24), color, x, y, z, false);
      lid.rotation.x = -Math.PI / 2;
    }
    for (const d of [-0.18, 0, 0.18]) {                    // すべり止めの模様
      flat(scene, 0.5, 0.05, 0x45464a, x, z + d, 0.018);
    }
  }
}

// ===== 家の塀（ジャンプして上を歩ける） =====
function gardenWall(scene, x, z, w, d) {
  box(scene, w, 0.82, d, 0xb9b4aa, x, 0.41, z);
  box(scene, w + 0.06, 0.08, d + 0.06, 0x77736c, x, 0.86, z);
  surface(x, z, w, d, 0.9);
}
function houseWalls(scene) {
  gardenWall(scene, -13, -17.8, 13.8, 0.22);               // 奥
  gardenWall(scene, -19.8, -12.2, 0.22, 11.2);             // 左
  gardenWall(scene, -6.2, -12.2, 0.22, 11.2);              // 右
  gardenWall(scene, -14.55, -6.6, 10.5, 0.22);             // 手前（門の左）
  gardenWall(scene, -6.9, -6.6, 1.4, 0.22);                // 手前（門の右）
}

// ===== コンビニの駐車場（店の右どなり） =====
function car(scene, x, z, color) {
  box(scene, 1.8, 0.55, 3.8, color, x, 0.52, z);
  box(scene, 1.6, 0.5, 1.9, color, x, 1.04, z - 0.2);
  box(scene, 1.62, 0.32, 1.7, 0x2a3442, x, 1.06, z - 0.2);
  for (const sx of [-0.85, 0.85]) for (const sz of [-1.25, 1.25]) {
    const wheel = add(scene, new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16), 0x17181b, x + sx, 0.32, z + sz);
    wheel.rotation.z = Math.PI / 2;
  }
  surface(x, z, 1.8, 3.8, 0.8);                            // ボンネット
  surface(x, z - 0.2, 1.6, 1.9, 1.29);                     // 屋根
}
function parking(scene) {
  flat(scene, 13, 11.4, 0x55555b, 28.5, -11.5, 0.012);
  for (let x = 22.6; x <= 34.5; x += 2.9) flat(scene, 0.1, 4.6, 0xe8e4da, x, -14.6, 0.016);
  for (let i = 0; i < 4; i++) box(scene, 1.6, 0.12, 0.2, 0xd8d4c8, 24.05 + i * 2.9, 0.06, -16.4);
  car(scene, 24.05, -14.4, 0xdedfe3);
  car(scene, 29.85, -14.4, 0xb8433a);
  pole(scene, 0.07, 2.6, 0x8d9296, 34, -7);
  box(scene, 0.8, 0.8, 0.08, 0x2468be, 34, 2.8, -7);
  for (const [w, h, x, y] of [[0.1, 0.5, 33.86, 2.8], [0.3, 0.09, 34, 3.0], [0.3, 0.09, 34, 2.82], [0.09, 0.27, 34.15, 2.91]]) {
    box(scene, w, h, 0.02, 0xffffff, x, y, -6.95);          // 「P」の文字
  }
  block(34, -7, 0.2, 0.2);
}

// ===== ブランコ（座面に飛び乗るとゆれる） =====
export const SWING = { x: 13.5, z: 13.5, top: 2.2, length: 1.75 };
export const seats = [];
function swings(scene) {
  const { x, z, top, length } = SWING;
  for (const sx of [-1.6, 1.6]) {
    for (const s of [-1, 1]) {
      const leg = pole(scene, 0.07, 2.35, 0x2f78c4, x + sx, z + s * 0.4, 1.1);
      leg.rotation.x = -s * 0.35;
    }
    block(x + sx, z, 0.2, 1.6);
  }
  box(scene, 3.4, 0.12, 0.12, 0x2f78c4, x, top, z);
  for (const dx of [-0.75, 0.75]) {
    const pivot = new THREE.Group();
    pivot.position.set(x + dx, top, z);
    scene.add(pivot);
    for (const s of [-0.28, 0.28]) add(pivot, new THREE.CylinderGeometry(0.015, 0.015, length, 6), 0x55585e, s, -length / 2, 0);
    box(pivot, 0.65, 0.08, 0.35, 0xc7402f, 0, -length, 0);
    const area = surface(x + dx, z, 0.65, 0.35, top - length + 0.04);
    seats.push({ pivot, area, x: x + dx, angle: 0, power: 0, time: 0, offset: 0 });
  }
}
function updateSwings(delta, position) {
  for (const s of seats) {
    const riding = Math.abs(position.x - s.x) < 0.42 &&
      Math.abs(position.z - (SWING.z + s.offset)) < 0.3 && Math.abs(position.y - s.area.y) < 0.12;
    if (s.locked) s.power += (s.target - s.power) * Math.min(1, delta * 2);   // ミニゲーム中
    else s.power = Math.max(0, s.power + (riding ? (s.power < 0.4 ? 0.12 : -0.15) : -0.15) * delta);
    s.time += delta * 2.4;
    s.angle = Math.sin(s.time) * s.power;
    const offset = -Math.sin(s.angle) * SWING.length;
    if (riding && !s.locked) position.z += offset - s.offset;            // いっしょに動く
    s.offset = offset;
    s.pivot.rotation.x = s.angle;
    s.area.z1 = SWING.z + offset - 0.175;
    s.area.z2 = SWING.z + offset + 0.175;
    s.area.y = s.area.y2 = SWING.top - Math.cos(s.angle) * SWING.length + 0.04;
  }
}

// ===== 外から使う関数 =====
export function buildMap(scene) {
  roads(scene);
  park(scene);
  manholes(scene);
  houseWalls(scene);
  parking(scene);
  swings(scene);
  loadMart(scene);
  cameraBlockers.push(...buildHouse(scene, block, surface));
  cameraBlockers.push(...buildHouses(scene, block, surface));
}

// ===== そうちゃんマート =====
const MART = { x: 14, z: -12 };
let mart = null;
let doorOpen = 0;

function loadMart(scene) {
  new GLTFLoader().load('./models/so_chanmart.glb', (gltf) => {
    mart = gltf.scene;
    mart.position.set(MART.x, 0.02, MART.z);
    mart.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = !o.material.transparent;
      o.receiveShadow = true;
    });
    scene.add(mart);

    const X = MART.x, Z = MART.z;
    block(X, Z - 5, 14.2, 0.2);                       // 奥の壁
    for (const s of [-1, 1]) {
      block(X + s * 7, Z, 0.2, 10);                   // 横の壁
      block(X + s * 4.25, Z + 5, 5.5, 0.2);           // 正面のガラス
    }
    block(X, Z + 5, 3, 0.2);                          // ドア（閉まっている間）
    colliders[colliders.length - 1].door = true;
    for (const x of [-1.8, 1.2, 4.2]) block(X + x, Z - 0.5, 0.9, 4);
    block(X, Z - 4.55, 12, 0.7);                      // 冷蔵庫
    surface(X - 4.8, Z + 2.6, 2.7, 1.1, 1.0);         // レジ台
  }, undefined, (error) => console.error('mart.glb を読み込めません:', error));
}

// 毎フレーム: 自動ドアと屋根
export function updateMap(delta, position) {
  updateSwings(delta, position);
  if (!mart) return;
  const dx = position.x - MART.x;
  const dz = position.z - MART.z;
  const near = Math.abs(dx) < 2.5 && Math.abs(dz - 5) < 2.8;
  doorOpen = THREE.MathUtils.clamp(doorOpen + (near ? 2 : -1.5) * delta, 0, 1);
  const left = mart.getObjectByName('DoorL');
  const right = mart.getObjectByName('DoorR');
  if (left) left.position.x = -1.4 * doorOpen;
  if (right) right.position.x = 1.4 * doorOpen;
  const roof = mart.getObjectByName('Roof');
  if (roof) roof.visible = !(Math.abs(dx) < 7 && Math.abs(dz) < 5.5);
}

const RADIUS = 0.13;   // そうちゃんの当たり判定の大きさ

const STEP = 0.36;     // この高さまでは歩いて上がれる
const BODY = 0.4;      // そうちゃんの背の高さ

const inside = (c, x, z, r = RADIUS) =>
  x > c.x1 - r && x < c.x2 + r && z > c.z1 - r && z < c.z2 + r;
// alongZ の坂は z2 側から z1 側へ上る
const heightOf = (s, x, z) => {
  const t = s.alongZ ? (s.z2 - z) / (s.z2 - s.z1) : (x - s.x1) / (s.x2 - s.x1);
  return s.y + (s.y2 - s.y) * THREE.MathUtils.clamp(t, 0, 1);
};

// 足の高さ y のときに、(x, z) で立てる面
export function floorAt(x, z, y) {
  let best = { height: 0, slide: false };
  for (const s of surfaces) {
    if (!inside(s, x, z, 0.1)) continue;
    const height = heightOf(s, x, z);
    if (height <= y + STEP && height > best.height) best = { height, slide: s.slide };
  }
  return best;
}

// (fromX, fromZ) から (x, z) へ進めないなら true
export function isBlocked(fromX, fromZ, x, z, y, crawling) {
  const wall = colliders.some((c) =>
    !(c.crawl && crawling) && !(c.door && doorOpen > 0.7) &&
    y < c.y2 - 0.05 && y + BODY > c.y1 &&
    inside(c, x, z) && !inside(c, fromX, fromZ));
  // 高すぎる台の横からは入れない
  const tooHigh = surfaces.some((s) =>
    inside(s, x, z, 0.1) && !inside(s, fromX, fromZ, 0.1) && heightOf(s, x, z) > y + STEP && y + BODY > s.base);
  return wall || tooHigh;
}
