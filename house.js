// 2階建ての家。座標は家の左奥の角からの距離（幅12 × 奥行9、単位は約1m）
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// 絵を描いて作る模様（画像ファイルは不要）
function pattern(draw, repeatX, repeatY) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.7 });
}
const planks = (c) => {                       // 板張り
  for (let i = 0; i < 8; i++) {
    c.fillStyle = ['#c8965f', '#bd8a55', '#d0a06a', '#c29060'][i % 4];
    c.fillRect(0, i * 32, 256, 32);
    c.fillStyle = 'rgba(70,40,20,0.45)';
    c.fillRect(0, i * 32, 256, 2);
    c.fillRect((i * 97) % 256, i * 32, 2, 32);
    c.fillStyle = 'rgba(90,55,25,0.18)';
    for (let k = 0; k < 5; k++) c.fillRect((i * 53 + k * 61) % 230, i * 32 + 5 + k * 5, 26, 1);
  }
};
const tiles = (c) => {                        // タイル
  c.fillStyle = '#f2f5f5';
  c.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) {
    c.fillStyle = (x + y) % 2 ? '#9fc6cf' : '#c3dde2';
    c.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
  }
};
const shingles = (c) => {                     // かわら
  c.fillStyle = '#454b59';
  c.fillRect(0, 0, 256, 256);
  c.strokeStyle = '#2b2f3a';
  c.lineWidth = 4;
  for (let y = 0; y < 8; y++) for (let x = 0; x <= 8; x++) {
    c.beginPath();
    c.arc(x * 32 + (y % 2) * 16, y * 32 + 12, 16, 0, Math.PI);
    c.stroke();
  }
};

const X0 = -19, Z0 = -17, F = 2.7;                  // 家の位置と1階分の高さ
export const START = { x: X0 + 1.8, y: F, z: Z0 + 6.8, angle: Math.PI / 2 };  // そうちゃんの部屋

export function buildHouse(scene, block, surface) {
  const meshes = [];                                // カメラがめり込まないための一覧
  const materials = {};
  const mat = (c) => materials[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });

  // (x, z) は中心、y は底の高さ
  function box(x, y, z, w, h, d, color, shadow = false) {
    const m = new THREE.Mesh(
      shadow ? new RoundedBoxGeometry(w, h, d, 3, Math.min(0.07, w / 3, h / 3, d / 3))   // 家具は角を丸く
        : new THREE.BoxGeometry(w, h, d),
      mat(color));
    m.position.set(X0 + x, y + h / 2, Z0 + z);
    m.castShadow = shadow;
    m.receiveShadow = true;
    scene.add(m);
    meshes.push(m);
    return m;
  }
  // 上に乗れる家具。floor は 0（1階）か F（2階）
  function solid(floor, x, z, w, d, h, color) {
    box(x, floor, z, w, h, d, color, true);
    surface(X0 + x, Z0 + z, w, d, floor + h, floor + h, false, floor);
  }
  function barrier(floor, x, z, w, d, h) {
    block(X0 + x, Z0 + z, w, d, false, floor, floor + h);
  }
  // 壁。along が 'x' なら横向き、'z' なら縦向き。doors は出入口の中心
  function wall(floor, along, at, from, to, doors = [], color = 0xeee6d6) {
    const piece = (a, b, y, h, solidWall) => {
      if (b - a < 0.01) return;
      const c = (a + b) / 2, len = b - a;
      const [x, z, w, d] = along === 'x' ? [c, at, len, 0.14] : [at, c, 0.14, len];
      box(x, y, z, w, h, d, color);
      if (solidWall) {
        barrier(floor, x, z, w, d, F);
        block3(w + 0.04, 0.1, d + 0.04, 0x9a7650, x, y + 0.05, z, 0.01);   // 幅木
      }
    };
    let start = from;
    for (const door of doors) {
      piece(start, door - 0.55, floor, F - 0.12, true);
      piece(door - 0.55, door + 0.55, floor + 2.0, F - 2.12, false);
      start = door + 0.55;
    }
    piece(start, to, floor, F - 0.12, true);
  }

  // ===== 飾り（当たり判定なし） =====
  function deco(geometry, color, x, y, z, extra) {
    const material = extra ? new THREE.MeshStandardMaterial({ color, ...extra }) : mat(color);
    const m = new THREE.Mesh(geometry, material);
    m.position.set(X0 + x, y, Z0 + z);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  }
  const block3 = (w, h, d, color, x, y, z, r = 0.02) =>
    deco(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), color, x, y, z);
  const ball = (r, color, x, y, z, extra) => deco(new THREE.SphereGeometry(r, 16, 12), color, x, y, z, extra);
  const rod = (r1, r2, h, color, x, y, z) => deco(new THREE.CylinderGeometry(r1, r2, h, 16), color, x, y, z);

  function windowAt(fl, x, z, inward) {
    block3(1.4, 1, 0.04, 0xbfe4f5, x, fl + 1.6, z);
    for (const dy of [-0.52, 0, 0.52]) block3(1.52, 0.06, 0.08, 0xffffff, x, fl + 1.6 + dy, z);
    for (const dx of [-0.73, 0, 0.73]) block3(0.06, 1.1, 0.08, 0xffffff, x + dx, fl + 1.6, z);
    block3(1.6, 0.07, 0.2, 0xd8c3a0, x, fl + 1.04, z);                 // 窓台
    rod(0.02, 0.02, 1.9, 0x8a6a48, x, fl + 2.24, z + inward * 0.19).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {            // 短いカーテン（家具に重ならない長さ）
      rod(0.05, 0.075, 0.24, 0xe8a7a0, x + s * (0.62 + i * 0.08), fl + 2.1, z + inward * (0.17 + (i % 2) * 0.03));
    }
  }
  function plant(x, y, z) {
    rod(0.14, 0.1, 0.24, 0xc4714a, x, y + 0.12, z);
    for (const [dx, dy, dz, r] of [[0, 0.4, 0, 0.17], [0.11, 0.3, 0.05, 0.11], [-0.1, 0.33, -0.04, 0.12]]) {
      ball(r, 0x4f8a45, x + dx, y + dy, z + dz);
    }
  }
  function picture(x, y, z, ry, color) {
    const frame = block3(0.7, 0.5, 0.04, 0x7a5232, x, y, z);
    const art = block3(0.58, 0.38, 0.05, color, x, y, z);
    frame.rotation.y = art.rotation.y = ry;
  }
  function lamp(x, z, ceiling) {
    rod(0.3, 0.34, 0.08, 0xffffff, x, ceiling - 0.04, z);
    ball(0.17, 0xfff2cc, x, ceiling - 0.08, z, { emissive: 0xffd98a, emissiveIntensity: 0.9 }).scale.y = 0.45;
  }

  function decorate() {
    // 照明
    for (const [x, z] of [[3.5, 6.8], [3.5, 2.2], [10.6, 7], [10.7, 1.1], [10.7, 3.5]]) lamp(x, z, F - 0.12);
    for (const [x, z] of [[2, 6.8], [2, 2.2], [6, 4.5], [10.2, 2.4], [10.2, 7]]) lamp(x, z, 2 * F - 0.12);

    // 絵と植物
    picture(0.1, 1.7, 6.8, Math.PI / 2, 0x8fc4d8);
    picture(0.1, F + 1.6, 6.6, Math.PI / 2, 0xf2c46a);
    picture(2, F + 1.6, 4.59, 0, 0x9ccf9a);
    picture(11.9, F + 1.6, 2.4, Math.PI / 2, 0xd9a0c0);
    plant(6.6, 0, 8.6);
    plant(3.7, F, 4.9);
    plant(8.75, F, 8.6);
    plant(11.55, 0, 8.55);

    // ソファ、ベッドの仕上げ
    for (const z of [5.72, 7.88]) block3(0.9, 0.28, 0.2, 0x517b69, 0.6, 0.55, z, 0.09);
    for (const z of [6.25, 7.35]) block3(0.55, 0.12, 0.85, 0x74a892, 0.68, 0.49, z, 0.06);
    for (const [x, color] of [[1.1, 0xf4efe2], [10.8, 0xf4efe2]]) {
      block3(1.7, 0.9, 0.1, 0x8a6240, x, F + 0.55, 0.16, 0.05);       // ヘッドボード
      block3(1.64, 0.06, 0.3, color, x, F + 0.53, 1.15, 0.03);        // 折り返し
      for (const dx of [-0.05, 0.05]) ball(0.03, 0xd8b36a, x + dx * 2, F + 1.0, 3.76);
    }
    // ねこベッドのふち、タワーの柱、食器
    const rim = deco(new THREE.TorusGeometry(0.36, 0.1, 12, 32), 0xd9786a, 0.8, F + 0.22, 8.2);
    rim.rotation.x = Math.PI / 2;
    for (const [x, h] of [[0.55, 0.6], [1.35, 1.2], [2.15, 1.8]]) {
      block3(0.86, 0.07, 0.86, 0x8fbfa8, x, F + h - 0.02, 5.1, 0.03);
    }
    for (const x of [2.9, 3.25]) {
      const bowl = deco(new THREE.TorusGeometry(0.11, 0.028, 10, 24), 0xffffff, x, F + 0.08, 8.6);
      bowl.rotation.x = Math.PI / 2;
    }
    // キッチン
    block3(4.1, 0.05, 0.76, 0x6e6a66, 2.6, 0.91, 0.45);               // 天板
    for (let i = 0; i < 5; i++) {
      block3(0.72, 0.66, 0.03, 0xf0ebe0, 0.98 + i * 0.8, 0.45, 0.81);
      block3(0.2, 0.03, 0.04, 0x8d9296, 0.98 + i * 0.8, 0.7, 0.84);
    }
    for (const x of [0.55, 3.6]) block3(0.75, 0.6, 0.35, 0xb98a5c, x, 1.9, 0.25);   // 吊り戸棚（窓をよける）
    rod(0.018, 0.018, 0.25, 0xc9ced2, 1.6, 1.05, 0.2);
    rod(0.13, 0.11, 0.14, 0xc9463c, 3.3, 1.0, 0.45);                  // 赤いなべ
    block3(0.04, 0.6, 0.05, 0x8d9296, 4.93, 1.2, 0.91);               // 冷蔵庫の取っ手
    block3(0.8, 0.012, 0.03, 0x9aa0a6, 5.2, 1.25, 0.88);
    // トイレ、風呂
    block3(0.45, 0.04, 0.4, 0xe4eef2, 11.3, 0.45, 0.9);
    rod(0.02, 0.02, 0.22, 0xc9ced2, 11.85, 0.75, 3.5);
    block3(0.04, 0.7, 0.55, 0xbfd8e4, 9.62, 1.45, 4.45);              // 鏡
    rod(0.16, 0.13, 0.07, 0xffffff, 9.95, 0.84, 4.45);
    for (let i = 0; i < 6; i++) ball(0.05 + (i % 3) * 0.015, 0xffffff, 11.1 + (i % 2) * 0.35, 0.6, 2.9 + i * 0.2);
    // 趣味の部屋
    block3(0.66, 0.27, 0.02, 0x4aa3d8, 9.6, F + 0.91, 8.715);          // 画面
    block3(1.02, 0.57, 0.02, 0x3d5a8c, 10.2, F + 0.78, 5.095);
    block3(0.5, 0.03, 0.18, 0x333842, 9.55, F + 0.77, 8.38);          // キーボード
// ドレッサー（2階。そうちゃんが着替えられる）
surface(X0 + 5.6, Z0 + 1.6, 1.2, 0.55, F + 0.95, F + 0.95, false, F);
barrier(F, 5.6, 1.6, 1.2, 0.55, 0.95);
block3(1.26, 0.07, 0.6, 0xf4e8d8, 5.6, F + 0.915, 1.6, 0.03);          // 天板
block3(1.14, 0.26, 0.5, 0xe8b7b0, 5.6, F + 0.75, 1.6, 0.04);           // 引き出し
for (const dx of [-0.29, 0.29]) {
  block3(0.5, 0.18, 0.03, 0xf6d5cf, 5.6 + dx, F + 0.75, 1.86);
  ball(0.028, 0xd8b36a, 5.6 + dx, F + 0.75, 1.89);                     // 取っ手
}
for (const dx of [-0.52, 0.52]) for (const dz of [-0.2, 0.2]) {
  rod(0.035, 0.02, 0.62, 0x8a6240, 5.6 + dx, F + 0.31, 1.6 + dz);      // 脚
}
deco(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 40).rotateX(Math.PI / 2).scale(1, 1.3, 1),
  0xbfe4f5, 5.6, F + 1.5, 1.36, { roughness: 0.15, metalness: 0.3 });  // 鏡
deco(new THREE.TorusGeometry(0.35, 0.035, 12, 48).scale(1, 1.3, 1),
  0xd8b36a, 5.6, F + 1.5, 1.37);                                       // 鏡の枠
for (const dx of [-0.39, 0.39]) rod(0.022, 0.022, 0.55, 0xd8b36a, 5.6 + dx, F + 1.22, 1.36);
rod(0.04, 0.05, 0.14, 0xa77bd1, 5.15, F + 1.02, 1.6);                  // 香水びん
ball(0.03, 0xd8b36a, 5.15, F + 1.11, 1.6);
rod(0.06, 0.06, 0.07, 0xf29ac0, 6.02, F + 0.985, 1.65);                // クリーム入れ
    // 外まわり
    block3(1.3, 0.14, 0.2, 0x6e4630, 10.6, 2.12, 9.08);
    for (const x of [9.98, 11.22]) block3(0.1, 2.1, 0.2, 0x6e4630, x, 1.05, 9.08);
    block3(1.1, 2.0, 0.07, 0x8a5436, 11.75, 1.0, 9.6).rotation.y = Math.PI / 2;   // 開いた玄関ドア
    block3(1.3, 0.02, 0.7, 0x7d8a72, 10.6, 0.02, 9.4);
    ball(0.1, 0xfff2cc, 9.7, 1.9, 9.14, { emissive: 0xffd27a });
    block3(2.2, 0.1, 0.8, 0x3f4450, 10.6, 2.45, 9.4);                  // ひさし
    block3(12.5, 0.14, 9.5, 0xf2ecdf, 6, 2 * F + 0.02, 4.5);           // 軒
    block3(0.55, 1.3, 0.55, 0x9a5a48, 8.8, 2 * F + 1.3, 3.2);          // えんとつ
    block3(0.7, 0.12, 0.7, 0x5a3a30, 8.8, 2 * F + 1.98, 3.2);
    for (const x of [1.4, 2, 2.6, 5.4, 6, 6.6]) plant(x, 0, 9.4);
  }

  // ===== 床・天井・屋根 =====
  const WOOD = 0xc99a66;
  const wood = pattern(planks, 6, 4);
  box(6, 0, 4.5, 12, 0.012, 9, WOOD).material = wood;
  for (const [x1, x2, z1, z2] of [[0, 7, 0, 9], [8.4, 12, 0, 9], [7, 8.4, 0, 2.5], [7, 8.4, 5.5, 9]]) {
    const x = (x1 + x2) / 2, z = (z1 + z2) / 2;     // 2階の床（階段の穴を空ける）
    box(x, F - 0.12, z, x2 - x1, 0.12, z2 - z1, 0xb98a5c).material =
      [mat(0xb98a5c), mat(0xb98a5c), pattern(planks, (x2 - x1) / 2, (z2 - z1) / 2), mat(0xf4efe4), mat(0xb98a5c), mat(0xb98a5c)];
    surface(X0 + x, Z0 + z, x2 - x1, z2 - z1, F, F, false, F - 0.12);
  }
  box(6, 2 * F - 0.12, 4.5, 12, 0.12, 9, 0xf4efe4);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1.8, 4).rotateY(Math.PI / 4), pattern(shingles, 8, 2));
  roof.scale.set(9.2, 1, 7);
  roof.position.set(X0 + 6, 2 * F + 0.9, Z0 + 4.5);
  scene.add(roof);

  // ===== 壁 =====
  const OUT = 0xd8c6a8;
  for (const fl of [0, F]) {
    wall(fl, 'x', 0, 0, 12, [], OUT);
    wall(fl, 'z', 0, 0, 9, [], OUT);
    wall(fl, 'z', 12, 0, 9, [], OUT);
    wall(fl, 'x', 9, 0, 12, fl === 0 ? [10.6] : [], OUT);   // 玄関
    for (const x of [2, 6, 10]) {                            // 窓
      windowAt(fl, x, -0.08, 1);
      if (!(fl === 0 && x === 6)) windowAt(fl, x, 0.08, 1);  // 室内側（冷蔵庫の後ろは除く）
      if (!(fl === 0 && x === 10)) {
        windowAt(fl, x, 9.08, -1);
        windowAt(fl, x, 8.92, -1);
      }
    }
  }
  // 1階
  wall(0, 'x', 4.5, 0, 7, [3.5]);
  wall(0, 'z', 7, 4.5, 9, [7]);
  wall(0, 'z', 7, 0, 4.5);
  wall(0, 'z', 9.5, 0, 4.8, [1.1, 3.5]);
  wall(0, 'x', 2.2, 9.5, 12);
  wall(0, 'x', 4.8, 9.5, 12);
  // 2階
  wall(F, 'z', 4, 0, 9, [2.2, 6.8]);
  wall(F, 'x', 4.5, 0, 4);
  wall(F, 'z', 8.4, 0, 9, [1.2, 7]);
  wall(F, 'x', 4.8, 8.4, 12);

  // ===== 階段と手すり =====
  surface(X0 + 7.7, Z0 + 4.15, 1.4, 3, 0, F).alongZ = true; // なめらかな坂
  for (let i = 1; i <= 10; i++) {
    const z = 5.65 - 0.3 * i;
    box(7.7, 0, z, 1.3, 0.27 * i, 0.3, 0xa87748);
  }
  box(7, F, 4, 0.08, 0.9, 3, 0x7a5232);
  barrier(F, 7, 4, 0.1, 3, 0.9);
  box(7.7, F, 5.5, 1.4, 0.9, 0.08, 0x7a5232);
  barrier(F, 7.7, 5.5, 1.4, 0.1, 0.9);

  // ===== そうちゃんの部屋（2階手前左） =====
  box(2, F, 6.8, 2.2, 0.015, 2.2, 0x8fbfa8);                 // ラグ
  solid(F, 0.8, 8.2, 0.9, 0.9, 0.15, 0xe79a8a);              // ねこベッド
  box(0.8, F + 0.15, 8.2, 0.65, 0.03, 0.65, 0xfff0dd);
  solid(F, 0.55, 5.1, 0.8, 0.8, 0.6, 0xc8b08a);              // キャットタワー
  solid(F, 1.35, 5.1, 0.8, 0.8, 1.2, 0xc8b08a);
  solid(F, 2.15, 5.1, 0.8, 0.8, 1.8, 0xc8b08a);
  for (const [x, c] of [[2.9, 0xd05a4a], [3.25, 0x5a8fd0]]) box(x, F, 8.6, 0.25, 0.07, 0.25, c);  // ごはんと水

  // ===== 寝室1（2階奥左）と寝室2（2階奥右） =====
  for (const [bx, color] of [[1.1, 0x6f8fc4], [10.8, 0xc47f8f]]) {
    solid(F, bx, 1.3, 1.6, 2.2, 0.5, color);
    box(bx, F + 0.5, 0.55, 1.1, 0.14, 0.45, 0xffffff);        // まくら
    solid(F, bx, 4.05, 1.6, 0.55, 1.9, 0x8a6240);             // クローゼット
  }
  solid(F, 2.3, 0.4, 0.5, 0.5, 0.55, 0x9a7048);

  // ===== 趣味の部屋（2階手前右） =====
  solid(F, 11.6, 6.2, 0.45, 1.8, 2.0, 0x7a5232);             // 本棚
  const BOOKS = [0xc94f43, 0x3f78b5, 0x4f9a63, 0xe0b23c, 0x7b5aa6];
  for (let row = 0; row < 4; row++) for (let i = 0; i < 12; i++) {
    box(11.35, F + 0.15 + row * 0.46, 5.45 + i * 0.135, 0.06, 0.3 + (i % 3) * 0.03, 0.1, BOOKS[(i + row) % 5]);
  }
  solid(F, 9.6, 8.55, 1.5, 0.7, 0.75, 0xa87748);             // 机
  box(9.6, F + 0.75, 8.75, 0.7, 0.33, 0.05, 0x20242c);
  solid(F, 9.6, 7.85, 0.5, 0.5, 0.45, 0x44505e);             // 椅子
  box(9.6, F + 0.45, 7.62, 0.5, 0.55, 0.07, 0x44505e);
  solid(F, 10.4, 5.15, 1.6, 0.5, 0.45, 0x555a66);            // テレビ台
  box(10.2, F + 0.45, 5.05, 1.1, 0.65, 0.07, 0x15181e);
  box(10.95, F + 0.45, 5.2, 0.35, 0.09, 0.28, 0xf2f2f2);     // ゲーム機
  box(10.6, F, 6.1, 0.22, 0.05, 0.13, 0x2a2d35);             // コントローラー

  // ===== リビング（1階手前左） =====
  box(3, 0, 6.8, 3, 0.022, 2.2, 0xb9605a);
  solid(0, 0.6, 6.8, 0.9, 2.4, 0.45, 0x5f8f7a);              // ソファ
  box(0.22, 0.45, 6.8, 0.2, 0.5, 2.4, 0x517b69);
  solid(0, 2.6, 6.8, 0.8, 1.3, 0.4, 0x9a7048);               // ローテーブル
  solid(0, 5.6, 8.6, 1.8, 0.5, 0.45, 0x555a66);
  box(5.6, 0.45, 8.7, 1.4, 0.6, 0.07, 0x15181e);

  // ===== キッチン（1階奥左） =====
  solid(0, 2.6, 0.45, 4, 0.7, 0.9, 0xd9d4ca);                // 調理台
  box(1.6, 0.9, 0.45, 0.8, 0.02, 0.5, 0x8fa9b5);             // 流し
  for (const x of [3.3, 3.75]) box(x, 0.9, 0.45, 0.3, 0.03, 0.3, 0x25272c);
  solid(0, 5.2, 0.5, 0.8, 0.75, 1.85, 0xe9eef2);             // 冷蔵庫
  solid(0, 2.2, 2.6, 1.6, 0.9, 0.72, 0xb98a5c);              // 食卓
  for (const x of [1.0, 3.4]) solid(0, x, 2.6, 0.45, 0.45, 0.45, 0x8a6240);

  // ===== トイレと風呂（1階右） =====
  box(10.75, 0, 1.1, 2.4, 0.02, 2.1, 0xbcd6dc).material = pattern(tiles, 3, 3);
  solid(0, 11.3, 0.9, 0.55, 0.45, 0.42, 0xffffff);           // 便器
  box(11.75, 0.3, 0.9, 0.25, 0.6, 0.55, 0xf4f4f4);
  box(10.75, 0, 3.5, 2.4, 0.02, 2.5, 0x9cc4cf).material = pattern(tiles, 3, 3);
  solid(0, 11.35, 3.5, 1.1, 2.0, 0.55, 0xf7f7f7);            // 浴槽
  box(11.35, 0.55, 3.5, 0.85, 0.01, 1.75, 0x6fc0dc);
  solid(0, 9.95, 4.45, 0.6, 0.45, 0.8, 0xdfe6ea);            // 洗面台

  decorate();
  return meshes;
}
