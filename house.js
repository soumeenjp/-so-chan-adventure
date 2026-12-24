// 2階建ての家。座標は家の左奥の角からの距離（幅12 × 奥行9、単位は約1m）
import * as THREE from 'three';

const X0 = -19, Z0 = -17, F = 2.7;                  // 家の位置と1階分の高さ
export const START = { x: X0 + 1.8, y: F, z: Z0 + 6.8, angle: Math.PI / 2 };  // そうちゃんの部屋

export function buildHouse(scene, block, surface) {
  const meshes = [];                                // カメラがめり込まないための一覧
  const materials = {};
  const mat = (c) => materials[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });

  // (x, z) は中心、y は底の高さ
  function box(x, y, z, w, h, d, color, shadow = false) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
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
      if (solidWall) barrier(floor, x, z, w, d, F);
    };
    let start = from;
    for (const door of doors) {
      piece(start, door - 0.55, floor, F - 0.12, true);
      piece(door - 0.55, door + 0.55, floor + 2.0, F - 2.12, false);
      start = door + 0.55;
    }
    piece(start, to, floor, F - 0.12, true);
  }

  // ===== 床・天井・屋根 =====
  const WOOD = 0xc99a66;
  box(6, 0, 4.5, 12, 0.012, 9, WOOD);
  for (const [x1, x2, z1, z2] of [[0, 7, 0, 9], [8.4, 12, 0, 9], [7, 8.4, 0, 2.5], [7, 8.4, 5.5, 9]]) {
    const x = (x1 + x2) / 2, z = (z1 + z2) / 2;     // 2階の床（階段の穴を空ける）
    box(x, F - 0.12, z, x2 - x1, 0.12, z2 - z1, 0xb98a5c);
    surface(X0 + x, Z0 + z, x2 - x1, z2 - z1, F, F, false, F - 0.12);
  }
  box(6, 2 * F - 0.12, 4.5, 12, 0.12, 9, 0xf4efe4);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1, 1.8, 4).rotateY(Math.PI / 4), mat(0x3f4450));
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
      box(x, fl + 1.1, -0.08, 1.4, 1, 0.04, 0x9fd0ea);
      if (!(fl === 0 && x === 10)) box(x, fl + 1.1, 9.08, 1.4, 1, 0.04, 0x9fd0ea);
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
  for (let i = 1; i <= 10; i++) {
    const z = 5.65 - 0.3 * i;
    box(7.7, 0, z, 1.3, 0.27 * i, 0.3, 0xa87748);
    surface(X0 + 7.7, Z0 + z, 1.4, 0.3, 0.27 * i, 0.27 * i, false, 0);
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
  box(9.6, F + 0.75, 8.75, 0.7, 0.45, 0.05, 0x20242c);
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
  box(5.6, 0.45, 8.7, 1.4, 0.8, 0.07, 0x15181e);

  // ===== キッチン（1階奥左） =====
  solid(0, 2.6, 0.45, 4, 0.7, 0.9, 0xd9d4ca);                // 調理台
  box(1.6, 0.9, 0.45, 0.8, 0.02, 0.5, 0x8fa9b5);             // 流し
  for (const x of [3.3, 3.75]) box(x, 0.9, 0.45, 0.3, 0.03, 0.3, 0x25272c);
  solid(0, 5.2, 0.5, 0.8, 0.75, 1.85, 0xe9eef2);             // 冷蔵庫
  solid(0, 2.2, 2.6, 1.6, 0.9, 0.72, 0xb98a5c);              // 食卓
  for (const x of [1.0, 3.4]) solid(0, x, 2.6, 0.45, 0.45, 0.45, 0x8a6240);

  // ===== トイレと風呂（1階右） =====
  box(10.75, 0, 1.1, 2.4, 0.02, 2.1, 0xbcd6dc);
  solid(0, 11.3, 0.9, 0.55, 0.45, 0.42, 0xffffff);           // 便器
  box(11.75, 0.3, 0.9, 0.25, 0.6, 0.55, 0xf4f4f4);
  box(10.75, 0, 3.5, 2.4, 0.02, 2.5, 0x9cc4cf);
  solid(0, 11.35, 3.5, 1.1, 2.0, 0.55, 0xf7f7f7);            // 浴槽
  box(11.35, 0.55, 3.5, 0.85, 0.01, 1.75, 0x6fc0dc);
  solid(0, 9.95, 4.45, 0.6, 0.45, 0.8, 0xdfe6ea);            // 洗面台

  return meshes;
}
