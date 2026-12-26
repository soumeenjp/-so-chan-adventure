// 街の家（中には入れない・外装だけ）。色ごとに形をまとめて、描画を軽くしています
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// [x, z, 向き]  向き 0:南(+Z) π:北 -π/2:西
const S = 0, N = Math.PI, W = -Math.PI / 2;
const row = (xs, z, a) => xs.map((x) => [x, z, a]);
const WEST = [-11, -20, -29, -37], EAST = [11, 20, 29, 37];
// 住宅はすべて路地（または道）に正面を向ける
const LOTS = [
  ...row([-29, -37], 21.3, S), ...row([-29, -37], 30.7, N),     // 南西の路地A
  ...row(WEST, 36, S), ...row(WEST, 45.3, N),                   // 南西の路地B
  ...row(WEST, -41.3, S), ...row(WEST, -30.8, N),               // 北西の路地C
  ...row(EAST, -41.3, S), ...row(EAST, -30.8, N),               // 北東の路地C
  ...row(EAST, 33, S), ...row(EAST, 42.6, N), [40, 22, W],      // 南東の路地D
];
// メインストリートの商店 [x, z, 向き, 名前, 色]
const SHOPS = [
  [-27, -9, S, 'パン屋', 0xc9783f], [-42, -9, S, '花屋', 0xd9668a], [40, -9, S, 'カフェ', 0x6f4e37],
  [-27.3, 9, N, '八百屋', 0x4f8a45], [-34, 9, N, '本屋', 0x3f5f8a], [-41, 9, N, '魚屋', 0x2f7f95], [39.5, 9, N, 'おもちゃ屋', 0xc7402f],
];
// 路地 [中心x, 中心z, 幅, 奥行]
const LANES = [
  [-34, 26, 23, 2.2], [-23.5, 16, 1.8, 20], [-24.25, 40.8, 41.5, 2.2],
  [0, -36, 90, 2.2], [24.25, 37.8, 41.5, 2.2],
];

const WALLS = [0xf3e3c3, 0xe9c9b5, 0xcfe0d4, 0xd5dcea, 0xf4efe6, 0xe8d38a, 0xb9785c];
const ROOFS = [0x9c4a3a, 0x3f5770, 0x4f6b4a, 0x5a5560, 0x7a4a32];
const DOORS = [0x7a4a2c, 0x2f5d62, 0x8e2f35, 0x3b4a73];
const FLOWERS = [0xe85d75, 0xf2c230, 0xf7f3ee, 0xa77bd1];
const WHITE = 0xfbf8f1, GLASS = 0x86b8d6, STONE = 0x8d8880, WOOD = 0x8a5c3a, GREEN = 0x4f8040;

export function buildHouses(scene, block, surface) {
  const parts = new Map();                     // 色 → 形のリスト
  const blockers = [];                         // カメラがめり込まないための箱
  let place = new THREE.Matrix4();

  function add(color, geometry, x, y, z) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.translate(x, y, z).applyMatrix4(place);
    if (!parts.has(color)) parts.set(color, []);
    parts.get(color).push(g);
  }
  const box = (color, w, h, d, x, y, z) => add(color, new THREE.BoxGeometry(w, h, d), x, y, z);
  const ball = (color, r, x, y, z) => add(color, new THREE.IcosahedronGeometry(r, 1), x, y, z);

  // 窓: (x, y, z) は中心。side は壁の向き（0:前 1:後ろ 2:右 3:左）
  function window_(side, x, y, z, shutter) {
    const turn = [0, Math.PI, Math.PI / 2, -Math.PI / 2][side];
    const part = (color, w, h, d, dx, dy, out) => {
      const g = new THREE.BoxGeometry(w, h, d).translate(dx, dy, out).rotateY(turn);
      add(color, g, x, y, z);
    };
    part(WHITE, 0.92, 0.82, 0.06, 0, 0, 0.02);            // 枠
    part(GLASS, 0.76, 0.66, 0.04, 0, 0, 0.05);            // ガラス
    part(WHITE, 0.04, 0.66, 0.03, 0, 0, 0.075);           // 桟
    part(WHITE, 0.76, 0.04, 0.03, 0, 0, 0.075);
    part(STONE, 1.02, 0.07, 0.18, 0, -0.45, 0.08);        // 窓台
    if (shutter !== undefined) {
      for (const s of [-1, 1]) {
        part(shutter, 0.26, 0.82, 0.05, s * 0.62, 0, 0.03);
        for (const dy of [-0.2, 0, 0.2]) part(WHITE, 0.2, 0.025, 0.02, s * 0.62, dy, 0.065);
      }
    }
  }

  LOTS.forEach(([X, Z, angle], i) => {
    const wall = WALLS[i % WALLS.length];
    const roof = ROOFS[(i * 3) % ROOFS.length];
    const door = DOORS[(i * 7) % DOORS.length];
    const flower = FLOWERS[i % FLOWERS.length];
    const floors = i % 3 === 0 ? 1 : 2;
    const style = i % 5 === 4 ? 'flat' : i % 2 ? 'hip' : 'gable';
    const w = 4.6 + (i % 3) * 0.5, d = 4.2 + (i % 2) * 0.4;
    const h = floors * 1.9 + 0.2;
    const F = d / 2;                                       // 正面の位置
    place = new THREE.Matrix4().makeRotationY(angle).setPosition(X, 0, Z);

    // 本体、土台、角の飾り
    box(wall, w, h, d, 0, h / 2, 0);
    box(STONE, w + 0.14, 0.3, d + 0.14, 0, 0.15, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(WHITE, 0.14, h, 0.14, sx * w / 2, h / 2, sz * F);
    if (floors === 2) box(WHITE, w + 0.08, 0.1, d + 0.08, 0, 2.05, 0);

    // 屋根
    const rise = 1.3 + (i % 3) * 0.2;
    if (style === 'gable') {
      const tri = new THREE.Shape([[-w / 2, 0], [w / 2, 0], [0, rise]].map((p) => new THREE.Vector2(...p)));
      add(wall, new THREE.ExtrudeGeometry(tri, { depth: d, bevelEnabled: false }), 0, h, -F);
      const a = Math.atan2(rise, w / 2), len = w / 2 / Math.cos(a) + 0.35;
      for (const s of [-1, 1]) {
        const slab = new THREE.BoxGeometry(len, 0.13, d + 0.6).rotateZ(-s * a);
        add(roof, slab, s * Math.cos(a) * len / 2, h + rise + 0.07 - Math.sin(a) * len / 2, 0);
      }
      box(roof, 0.2, 0.16, d + 0.64, 0, h + rise + 0.1, 0);        // むね
      add(WHITE, new THREE.CylinderGeometry(0.28, 0.28, 0.06, 16).rotateX(Math.PI / 2), 0, h + rise * 0.42, F + 0.02);
      add(GLASS, new THREE.CylinderGeometry(0.21, 0.21, 0.06, 16).rotateX(Math.PI / 2), 0, h + rise * 0.42, F + 0.04);
    } else if (style === 'hip') {
      const cone = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).scale(w + 0.7, rise, d + 0.7);
      add(roof, cone, 0, h + rise / 2, 0);
      box(WHITE, w + 0.6, 0.12, d + 0.6, 0, h, 0);                 // 軒
    } else {
      box(roof, w + 0.3, 0.18, d + 0.3, 0, h + 0.09, 0);
      for (const s of [-1, 1]) {
        box(wall, w + 0.2, 0.35, 0.14, 0, h + 0.35, s * F);
        box(wall, 0.14, 0.35, d, s * w / 2, h + 0.35, 0);
      }
      for (const x of [-0.9, 0.3]) {                               // 太陽光パネル
        add(0x243a5e, new THREE.BoxGeometry(1, 0.06, 1.5).rotateX(0.3), x, h + 0.45, -0.3);
      }
    }
    if (style !== 'flat' && i % 3 !== 2) {                         // えんとつ
      box(0x9a5a48, 0.42, 1.3, 0.42, w * 0.26, h + rise * 0.6, -d * 0.2);
      box(STONE, 0.56, 0.1, 0.56, w * 0.26, h + rise * 0.6 + 0.68, -d * 0.2);
    }

    // 玄関
    const dx = i % 2 ? w * 0.24 : -w * 0.24;
    box(WHITE, 1.06, 1.68, 0.08, dx, 1.12, F + 0.02);
    box(door, 0.88, 1.56, 0.08, dx, 1.08, F + 0.05);
    box(GLASS, 0.5, 0.28, 0.03, dx, 1.55, F + 0.1);
    ball(0xf2c230, 0.05, dx + 0.28, 1.0, F + 0.12);
    box(STONE, 1.4, 0.16, 0.55, dx, 0.22, F + 0.28);
    box(STONE, 1.6, 0.12, 0.85, dx, 0.07, F + 0.42);
    add(roof, new THREE.BoxGeometry(1.5, 0.09, 0.75).rotateX(0.22), dx, 2.08, F + 0.34);
    ball(0xfff0c0, 0.09, dx + (dx > 0 ? -0.72 : 0.72), 1.65, F + 0.1);

    // 窓（正面、横、後ろ）
    const shutter = i % 2 === 0 ? door : undefined;
    window_(0, -dx, 1.25, F, shutter);
    if (floors === 2) {
      for (const x of [-w * 0.24, w * 0.24]) window_(0, x, 3.0, F, shutter);
      if (i % 4 === 1) {                                           // ベランダ
        box(STONE, w * 0.86, 0.1, 0.6, 0, 2.3, F + 0.3);
        box(WOOD, w * 0.86, 0.07, 0.07, 0, 2.85, F + 0.57);
        for (let k = 0; k <= 10; k++) box(WHITE, 0.05, 0.5, 0.05, w * 0.42 * (k / 5 - 1), 2.6, F + 0.57);
      }
    }
    for (let f = 0; f < floors; f++) {
      const y = 1.25 + f * 1.75;
      window_(1, 0, y, -F);
      window_(2, w / 2, y, 0);
      window_(3, -w / 2, y, 0);
    }
    // 窓の下の花箱
    box(WOOD, 0.9, 0.16, 0.2, -dx, 0.7, F + 0.14);
    for (let k = -3; k <= 3; k++) ball(k % 2 ? flower : GREEN, 0.075, -dx + k * 0.12, 0.83, F + 0.16);

    // 庭: 小道、生け垣（飛び乗れる）、門柱、ポスト、植え込み
    for (let z = F + 1.0; z < 3.5; z += 0.36) box(0xc9c2b4, 0.62, 0.02, 0.28, dx, 0.02, z);
    for (const [a, b] of [[-3.5, dx - 0.6], [dx + 0.6, 3.5]]) {
      box(GREEN, b - a, 0.4, 0.3, (a + b) / 2, 0.2, 3.4);
      const p = new THREE.Vector3((a + b) / 2, 0, 3.4).applyMatrix4(place);
      const side = Math.abs(Math.sin(angle)) > 0.5;
      surface(p.x, p.z, side ? 0.3 : b - a, side ? b - a : 0.3, 0.4);
    }
    for (const s of [-1, 1]) {
      box(STONE, 0.22, 0.65, 0.36, dx + s * 0.6, 0.325, 3.4);
      ball(WHITE, 0.1, dx + s * 0.6, 0.73, 3.4);
    }
    box(WOOD, 0.07, 0.6, 0.07, dx + 0.95, 0.3, 3.05);
    box(0xc7402f, 0.3, 0.24, 0.22, dx + 0.95, 0.7, 3.05);
    for (const s of [-1, 1]) {
      ball(GREEN, 0.34, s * (w / 2 + 0.45), 0.28, F - 0.3);
      ball(flower, 0.09, s * (w / 2 + 0.45), 0.6, F - 0.2);
    }

    // 当たり判定とカメラよけ
    const side = Math.abs(Math.sin(angle)) > 0.5;
    const bw = side ? d : w, bd = side ? w : d;
    block(X, Z, bw + 0.14, bd + 0.14);
    const proxy = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.2, h + 0.8, bd + 0.2));
    proxy.position.set(X, (h + 0.8) / 2, Z);
    proxy.updateMatrixWorld();
    blockers.push(proxy);
  });

  // ===== 商店 =====
  SHOPS.forEach(([X, Z, angle, name, color], i) => {
    place = new THREE.Matrix4().makeRotationY(angle).setPosition(X, 0, Z);
    const w = 5, d = 4.4, F = d / 2, h = 3.4 + (i % 2) * 0.6;
    box(WALLS[(i + 2) % WALLS.length], w, h, d, 0, h / 2, 0);
    box(color, w + 0.2, 0.25, d + 0.2, 0, h + 0.12, 0);
    box(WOOD, 3, 1.5, 0.08, -0.6, 0.85, F + 0.02);
    box(GLASS, 2.8, 1.3, 0.06, -0.6, 0.87, F + 0.06);
    box(WOOD, 0.9, 1.7, 0.08, 1.6, 0.85, F + 0.03);
    box(GLASS, 0.6, 0.9, 0.04, 1.6, 1.1, F + 0.09);
    for (let k = 0; k < 10; k++) {                                // しましまのひさし
      add(k % 2 ? WHITE : color, new THREE.BoxGeometry(0.47, 0.07, 0.9).rotateX(0.32), -2.115 + k * 0.47, 1.9, F + 0.4);
    }
    for (const x of [-1.3, 1.3]) window_(0, x, h - 0.65, F);
    for (let k = 0; k < 6; k++) {                                 // 店先の品物
      box(WOOD, 0.4, 0.25, 0.35, -1.8 + k * 0.45, 0.125, F + 0.4);
      ball(FLOWERS[(i + k) % 4], 0.12, -1.8 + k * 0.45, 0.33, F + 0.4);
    }
    const cv = document.createElement('canvas');
    cv.width = 384; cv.height = 72;
    const t = cv.getContext('2d');
    t.fillStyle = '#fff6e0'; t.fillRect(0, 0, 384, 72);
    t.fillStyle = '#3a2a20'; t.font = 'bold 46px sans-serif'; t.textAlign = 'center';
    t.fillText(name, 192, 53);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
    sign.position.set(0, 2.38, F + 0.08).applyMatrix4(place);
    sign.rotation.y = angle;
    scene.add(sign);
    block(X, Z, w, d);
    const proxy = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
    proxy.position.set(X, h / 2, Z);
    proxy.updateMatrixWorld();
    blockers.push(proxy);
  });

  // ===== 路地と街灯 =====
  place = new THREE.Matrix4();
  for (const [x, z, w, d] of LANES) {
    box(0xa8a196, w, 0.012, d, x, 0.008, z);
    const across = w > d;
    for (let k = 4; k < Math.max(w, d); k += 9) {
      const lx = across ? x - w / 2 + k : x + 0.8, lz = across ? z + 0.95 : z - d / 2 + k;
      if (Math.abs(lx) < 6) continue;
      box(0x2c3034, 0.08, 1.8, 0.08, lx, 0.9, lz);
      ball(0xfff0c0, 0.13, lx, 1.87, lz);
      block(lx, lz, 0.1, 0.1);
    }
  }

  for (const [color, list] of parts) {
    const mesh = new THREE.Mesh(mergeGeometries(list),
      new THREE.MeshStandardMaterial({ color, roughness: color === GLASS ? 0.2 : 0.85 }));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  return blockers;
}
