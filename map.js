// 交差点と公園のマップ。画像の上方向が -Z、右方向が +X です。
import * as THREE from 'three';

const colliders = [];        // 通れない範囲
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
function block(x, z, w, d, crawl = false) {
  colliders.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, crawl });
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
  block(x, z, 2.4, 0.8);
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
  block(x, z, 2, 1.2);
}

function slide(scene, x, z) {                               // すべり台
  const BLUE = 0x2f78c4, RED = 0xc7402f;
  for (const sx of [-0.9, 0.9]) for (const sz of [-0.9, 0.9]) pole(scene, 0.11, 3.4, BLUE, x + sx, z + sz);
  box(scene, 2.1, 0.18, 2.1, BLUE, x, 2, z);
  const roof = add(scene, new THREE.ConeGeometry(1.7, 0.8, 4), BLUE, x, 3.8, z);
  roof.rotation.y = Math.PI / 4;
  const chute = box(scene, 3.6, 0.15, 0.9, RED, x - 2.5, 1.1, z);
  chute.rotation.z = Math.atan2(1.8, 3);
  for (let i = 1; i <= 5; i++) box(scene, 0.12, 0.08, 1.2, BLUE, x + 1.1 + (5 - i) * 0.22, i * 0.33, z);
  block(x - 0.9, z, 6.2, 2.2);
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
  box(scene, 0.3, 0.5, 1.8, 0x8a5536, 6, 1.15, 13.9);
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

// ===== 外から使う関数 =====
export function buildMap(scene) {
  roads(scene);
  park(scene);
}

const RADIUS = 0.45;   // そうちゃんの当たり判定の大きさ

const inside = (c, x, z) =>
  x > c.x1 - RADIUS && x < c.x2 + RADIUS && z > c.z1 - RADIUS && z < c.z2 + RADIUS;

// (fromX, fromZ) から (x, z) へ進めないなら true
export function isBlocked(fromX, fromZ, x, z, crawling) {
  return colliders.some((c) =>
    !(c.crawl && crawling) && inside(c, x, z) && !inside(c, fromX, fromZ));
}
