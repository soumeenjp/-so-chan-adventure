// 駅と電車、海辺のステージ
import * as THREE from 'three';
import { block, surface, cameraBlockers } from './map.js';
import { buildVillage } from './village.js';
import { createMuseum } from './museum.js';

// z は線路の位置。ホームはその南側
const TOWN = { x: 18, z: -23.5, name: 'そうちゃん駅', next: '海へ行く' };
const SEA = { x: 28, z: 95.5, name: 'うみべ駅', next: '街へもどる' };
const FOREST = { x: -1, y: 80.3, z: 102, name: '森', next: '森へ行く' };

export function createTrain({ scene, game, teleport, onOpen }) {
  const materials = {};
  const mat = (color) => materials[color] ||= new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
  const mesh = (parent, geometry, color, x, y, z) => {
    const m = new THREE.Mesh(geometry, mat(color));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const box = (parent, w, h, d, color, x, y, z) => mesh(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z);
  const rod = (parent, r1, r2, h, color, x, y, z) => mesh(parent, new THREE.CylinderGeometry(r1, r2, h, 14), color, x, y, z);
  const ball = (parent, r, color, x, y, z) => mesh(parent, new THREE.SphereGeometry(r, 14, 10), color, x, y, z);

  function station(parent, { x, z, name }) {
    // 線路（端のトンネルまで続く）
    const mid = x === TOWN.x ? 0 : x;
    box(parent, 100, 0.03, 2, 0x7b756c, mid, 0.015, z);
    const ties = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.04, 1.6), mat(0x6b4a32), 164);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 164; i++) ties.setMatrixAt(i, m4.makeTranslation(mid - 49 + i * 0.6, 0.045, z));
    parent.add(ties);
    for (const s of [-0.55, 0.55]) box(parent, 100, 0.07, 0.08, 0x9aa3a6, mid, 0.09, z + s);
    for (const s of [-1, 1]) {                                    // トンネル
      const tx = mid + s * 49.5;
      box(parent, 1.4, 3.2, 4, 0x8d8880, tx, 1.6, z);
      box(parent, 1.45, 2.4, 2.1, 0x141416, tx - s * 0.02, 1.2, z);
    }
    // 電車（5両）
    for (const i of [-2, -1, 0, 1, 2]) {
      const cx = x + i * 3.9;
      box(parent, 3.7, 1.5, 1.6, 0xf4efe2, cx, 1.15, z);
      box(parent, 3.72, 0.22, 1.62, 0x2f9e8f, cx, 0.8, z);
      box(parent, 3.6, 0.18, 1.45, 0x2f6f78, cx, 1.99, z);
      for (const dx of [-1.3, -0.65, 0.65, 1.3]) box(parent, 0.48, 0.55, 1.63, 0x86b8d6, cx + dx, 1.38, z);
      box(parent, 0.55, 1.2, 1.64, 0xc9d0d8, cx, 1.05, z);
      for (const dx of [-1.25, 1.25]) for (const s of [-0.6, 0.6]) rod(parent, 0.25, 0.25, 0.14, 0x222428, cx + dx, 0.34, z + s).rotation.x = Math.PI / 2;
    }
    for (const s of [-1, 1]) ball(parent, 0.11, 0xfff2b0, x + s * 9.65, 0.8, z + 0.5);
    block(x, z, 19.5, 1.7);
    // ホーム（town は両側）、屋根、ベンチ、自動販売機
    for (const side of x === TOWN.x ? [1, -1] : [1]) {
      const pz = z + side * 3.1;
      box(parent, 24, 0.3, 3.8, 0xb9b4aa, x, 0.15, pz);
      box(parent, 24, 0.01, 0.18, 0xf2c230, x, 0.306, z + side * 1.45);
      surface(x, pz, 24, 3.8, 0.3);
      for (const dx of [-9, -4.5, 0, 4.5, 9]) {
        rod(parent, 0.07, 0.07, 2.6, 0x3d5a55, x + dx, 1.6, z + side * 4.2);
        block(x + dx, z + side * 4.2, 0.16, 0.16);
      }
      box(parent, 20, 0.14, 2.4, 0x9c4a3a, x, 2.95, z + side * 3.6);
      for (const dx of [-6.7, -2.2, 2.2, 6.7]) {
        box(parent, 1.6, 0.1, 0.45, 0x8a5c3a, x + dx, 0.6, z + side * 4.3);
        box(parent, 1.6, 0.4, 0.08, 0x8a5c3a, x + dx, 0.9, z + side * 4.55);
      }
      box(parent, 0.8, 1.5, 0.6, 0xc7402f, x + 11, 1.05, z + side * 4.4);
      block(x + 11, z + side * 4.4, 0.8, 0.6);
    }
    const c = document.createElement('canvas');
    c.width = 384; c.height = 96;
    const t = c.getContext('2d');
    t.fillStyle = '#fff'; t.fillRect(0, 0, 384, 96);
    t.fillStyle = '#2f9e8f'; t.fillRect(0, 76, 384, 20);
    t.fillStyle = '#222'; t.font = 'bold 48px sans-serif'; t.textAlign = 'center';
    t.fillText(name, 192, 58);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
    sign.position.set(x, 2.45, z + 4.8);
    parent.add(sign);
  }
  station(scene, TOWN);

  // ===== 田舎ステージ =====
  const RURAL = { x: 180, y: 0.3, z: 0, name: '田舎駅' };
  const ruralGround = box(scene, 118, 0.12, 100, 0x789653, 180, -0.08, 20);
  box(scene, 118, 0.025, 7, 180, 0.01, 20, 0x9b8c72);
  station(scene, RURAL);
  // 田んぼ・畑
  for (let i = 0; i < 5; i++) {
    const x = 143 + i * 18;
    box(scene, 13, 0.035, 17, 0x6f8b43, x, 0.01, 43);
    box(scene, 12.5, 0.025, 16.5, 0x8bb5a0, x, 0.035, 43);
    for (let k = 0; k < 7; k++) box(scene, 0.08, 0.025, 15, 0x4d7850, x - 5.2 + k * 1.7, 0.06, 43);
  }
  // 農道と小さな集落
  box(scene, 4.5, 0.04, 62, 180, 0.015, 25, 0x9c927e);
  for (let i = 0; i < 6; i++) {
    const x = 145 + (i % 3) * 34, z = 14 + Math.floor(i / 3) * 17;
    box(scene, 8, 4.2, 7, x, 2.1, z, [0xf0dfbd,0xe5d4ad,0xd9e0c4][i%3]);
    const roof = mesh(scene, new THREE.ConeGeometry(6.1, 2.3, 4), mat(0x8d5140), x, 5.25, z);
    roof.rotation.y = Math.PI / 4;
    box(scene, 1.25, 2.1, 0.12, 0x76513b, x, 1.05, z + 3.56);
    block(x, z, 8.2, 7.2);
  }
  // 山並みと木立
  for (let i = 0; i < 9; i++) {
    const x = 126 + i * 13;
    mesh(scene, new THREE.ConeGeometry(11 + (i%3)*2, 17 + (i%4)*3, 7), mat(i%2?0x557b49:0x688a55), x, 8, -35);
  }
  for (let i = 0; i < 30; i++) {
    const x = 126 + (i * 17.3) % 108, z = 5 + (i * 11.7) % 75;
    if (Math.abs(x - 180) < 8 && z < 10) continue;
    rod(scene, 0.22, 0.32, 2.1, 0x765238, x, 1.05, z);
    ball(scene, 1.55, 0x477b42, x, 2.8, z);
    block(x, z, 0.5, 0.5);
  }

  // ===== 都市ステージ =====
  const CITY = { x: 320, y: 0.3, z: 0, name: '都市駅' };
  box(scene, 120, 0.12, 100, 0x777b7d, 320, -0.08, 20);
  station(scene, CITY);
  // 駅前ロータリーと道路
  box(scene, 105, 0.04, 9, 0x3e4248, 320, 0.01, 18);
  box(scene, 105, 0.025, 0.18, 0xf0d36b, 320, 0.04, 18);
  for (let i = 0; i < 18; i++) box(scene, 0.5, 0.025, 2.2, 312 + i * 1, 0.05, 12, 0xf4f0e7);
  // 高層ビル群（建物は外観のみ）
  const towerColors = [0x8aa7b8,0x9aabb4,0x718b9c,0xb4a99b,0x7f9b9a];
  for (let i = 0; i < 9; i++) {
    const x = 274 + i * 11.5, z = 31 + (i%2)*12, w = 7.2 + (i%3)*1.2, h = 17 + (i%4)*7;
    box(scene, w, h, 7.5, x, h/2, z, towerColors[i%towerColors.length]);
    box(scene, w+0.25, 0.35, 7.75, x, h+0.15, z, 0x394c5a);
    for (let y = 2.2; y < h-1; y += 2.2) {
      box(scene, w-0.8, 0.08, 0.05, x, y, z+3.78, 0xd8edf2);
      for (let dx = -w/2+1; dx < w/2; dx += 1.6) box(scene, 0.07, 1.1, 0.06, x+dx, y+0.55, z+3.8, 0xd8edf2);
    }
    block(x, z, w, 7.6);
  }
  // 街路樹と街灯
  for (let i = 0; i < 12; i++) {
    const x = 270 + i * 9;
    rod(scene, 0.09, 0.12, 3.1, 0x44484a, x, 1.55, 10);
    ball(scene, 0.24, 0xffedb2, x, 3.2, 10);
    ball(scene, 1.15, 0x43805a, x, 4.2, 7);
    block(x, 7, 0.35, 0.35);
  }
  // 駅前広場
  box(scene, 28, 0.06, 18, 0xb7b9b5, 320, 0.02, 8);
  for (let i = 0; i < 4; i++) {
    rod(scene, 0.12, 0.12, 3.4, 0x4b5054, 309+i*7.3, 1.7, 2);
    ball(scene, 0.2, 0xffe7a2, 309+i*7.3, 3.5, 2);
  }


  // ===== 橋の上の駅舎（線路をまたぐ大きな建物と時計塔） =====
  const Z = TOWN.z;
  const big = (w, h, d, color, x, y, z) => box(scene, w, h, d, color, x, y, z);
  cameraBlockers.push(big(12, 2.4, 10.4, 0xf1e3c4, 13, 4.8, Z));
  big(12.5, 0.25, 10.9, 0x8a3b2f, 13, 3.55, Z);
  big(12.6, 0.3, 11, 0x8a3b2f, 13, 6.15, Z);
  mesh(scene, new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4), 0xb4533f, 13, 7.3, Z).scale.set(12.6, 2, 11);
  for (const x of [7.4, 13, 18.6]) for (const s of [-1, 1]) {
    big(0.4, 3.5, 0.4, 0x8a3b2f, x, 1.75, Z + s * 4.85);
    block(x, Z + s * 4.85, 0.4, 0.4);
  }
  for (let x = 8.2; x <= 18; x += 1.4) for (const s of [-1, 1]) {      // 南北の窓
    big(1.1, 1.3, 0.08, 0x86b8d6, x, 4.7, Z + s * 5.22);
    big(0.06, 1.3, 0.12, 0xffffff, x, 4.7, Z + s * 5.22);
  }
  // 時計塔（道路側）
  big(2.6, 5, 2.6, 0xf1e3c4, 8.2, 8.4, Z);
  big(3, 0.25, 3, 0x8a3b2f, 8.2, 11, Z);
  mesh(scene, new THREE.ConeGeometry(2.3, 2.2, 4).rotateY(Math.PI / 4), 0xb4533f, 8.2, 12.2, Z);
  ball(scene, 0.2, 0xf2c230, 8.2, 13.45, Z);
  for (const [dx, dz, ry] of [[-1.34, 0, -Math.PI / 2], [0, 1.34, 0]]) {
    const clock = new THREE.Group();
    clock.position.set(8.2 + dx, 9.6, Z + dz);
    clock.rotation.y = ry;
    scene.add(clock);
    rod(clock, 0.85, 0.85, 0.06, 0x3a2a20, 0, 0, 0).rotation.x = Math.PI / 2;
    rod(clock, 0.72, 0.72, 0.08, 0xffffff, 0, 0, 0.02).rotation.x = Math.PI / 2;
    box(clock, 0.08, 0.5, 0.03, 0x222222, 0, 0.22, 0.08);
    box(clock, 0.36, 0.08, 0.03, 0x222222, 0.16, 0, 0.08);
  }
  // 大きな駅名看板
  const plateCanvas = document.createElement('canvas');
  plateCanvas.width = 512; plateCanvas.height = 128;
  const b = plateCanvas.getContext('2d');
  // 駅名標: 白い陶板風の外枠、濃紺の面、金色の細線
  b.fillStyle = '#f2eee3'; b.fillRect(0, 0, 512, 128);
  b.fillStyle = '#203d59'; b.fillRect(7, 7, 498, 114);
  b.strokeStyle = '#d8bd79'; b.lineWidth = 4; b.strokeRect(15, 15, 482, 98);
  b.fillStyle = '#fffaf0'; b.font = '700 66px "Noto Sans JP", "Yu Gothic", sans-serif';
  b.textAlign = 'center'; b.textBaseline = 'middle';
  b.shadowColor = 'rgba(0,0,0,.3)'; b.shadowBlur = 3; b.shadowOffsetY = 2;
  b.fillText('🚉 そうちゃん駅', 256, 65, 460);
  const boardMaterial = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(plateCanvas) });
  for (const [x, z, ry] of [[6.93, Z + 2.9, -Math.PI / 2], [14.5, Z + 5.3, 0]]) {
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), boardMaterial);
    plate.position.set(x, x < 7 ? 4.8 : 5.75, z);
    plate.rotation.y = ry;
    scene.add(plate);
  }
  big(2, 0.012, 11, 0xc9c2b4, 5, 0.014, Z);                            // 駅前の入口
  // ===== 踏切（道路と線路の交わる所） =====
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 3.8, z = TOWN.z + sz * 1.6;
    for (let i = 0; i < 6; i++) rod(scene, 0.07, 0.07, 0.3, i % 2 ? 0x222222 : 0xf2c230, x, 0.15 + i * 0.3, z);
    ball(scene, 0.13, 0xe0433a, x, 2.0, z);
    box(scene, 0.07, 1.6, 0.07, 0xf2c230, x + sx * 0.25, 1.6, z);
    block(x, z, 0.2, 0.2);
  }

  // ===== 海辺（x 12〜44、z 92〜135） =====
  const beach = new THREE.Group();
  beach.visible = false;
  scene.add(beach);
  station(beach, SEA);
  buildVillage(beach, block, cameraBlockers);
  box(beach, 60, 0.1, 30, 0xe8d3a0, 28, -0.051, 106);             // 砂浜
  box(beach, 100, 0.1, 50, 0x2f8fb0, 28, -0.07, 146);             // 海
  const waves = [0, 1, 2].map((i) => box(beach, 60, 0.02, 0.35, 0xeaf8fb, 28, 0.005, 121 + i * 2.5));
  block(11.8, 113, 0.4, 44);
  block(44.2, 113, 0.4, 44);
  block(28, 93.8, 33, 0.3);
  block(16, 121, 8, 0.4);                                         // 海には入れない（桟橋だけ）
  block(33, 121, 22, 0.4);
  // 桟橋
  for (let i = 0; i < 20; i++) box(beach, 1.8, 0.08, 0.45, i % 2 ? 0x9a7048 : 0x8a6240, 21, 0.16, 119.5 + i * 0.5);
  surface(21, 124.25, 1.8, 10, 0.2);
  for (const s of [-1, 1]) {
    block(21 + s, 125.5, 0.15, 9);
    for (let z = 121; z <= 129; z += 2) rod(beach, 0.08, 0.08, 0.7, 0x5b3a28, 21 + s * 0.9, 0.25, z);
  }
  block(21, 129.4, 2, 0.2);
  // ヤシの木
  for (const [x, z] of [[14, 113.5], [15, 118], [31, 113.5], [23, 118], [43, 113.5]]) {
    for (let i = 0; i < 7; i++) rod(beach, 0.13, 0.17, 0.5, i % 2 ? 0x8a6240 : 0x9a7048, x + i * i * 0.012, 0.25 + i * 0.46, z);
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9;
      const leaf = ball(beach, 1, 0x3f8a45, x + 0.45 + Math.cos(a) * 0.75, 3.3, z + Math.sin(a) * 0.75);
      leaf.scale.set(0.95, 0.05, 0.22);
      leaf.rotation.set(0, -a, -0.3, 'YXZ');
    }
    ball(beach, 0.16, 0x6b4a32, x + 0.5, 3.1, z + 0.15);
    block(x, z, 0.35, 0.35);
  }
  // パラソルとタオル
  [[19, 115, 0xe0433a], [28, 117, 0x3f78b5], [34, 115, 0xf2c230]].forEach(([x, z, color]) => {
    rod(beach, 0.03, 0.03, 1.6, 0xf2f2f2, x, 0.8, z);
    mesh(beach, new THREE.ConeGeometry(1.1, 0.45, 12), color, x, 1.7, z);
    box(beach, 0.8, 0.015, 1.5, color, x + 0.8, 0.01, z);
    box(beach, 0.8, 0.02, 0.2, 0xffffff, x + 0.8, 0.012, z);
    block(x, z, 0.1, 0.1);
  });
  // 海の家
  box(beach, 4, 2, 2.6, 0xf4efe2, 39, 1, 117);
  box(beach, 4.6, 0.2, 3.4, 0x2f9e8f, 39, 2.1, 117);
  for (let i = 0; i < 8; i++) box(beach, 0.5, 0.1, 0.8, i % 2 ? 0xffffff : 0xe0433a, 37.25 + i * 0.5, 1.7, 115.4);
  box(beach, 2.6, 0.8, 0.1, 0x6e4630, 39, 0.9, 115.66);
  block(39, 117, 4, 2.6);
  // 灯台、砂のお城、貝がら
  for (let i = 0; i < 6; i++) rod(beach, 0.85 - i * 0.07, 0.92 - i * 0.07, 0.9, i % 2 ? 0xc7402f : 0xf7f3ee, 14.5, 0.45 + i * 0.9, 124);
  ball(beach, 0.45, 0xfff2b0, 14.5, 5.8, 124);
  rod(beach, 0.01, 0.6, 0.5, 0x3f4450, 14.5, 6.4, 124);
  for (const [dx, dz, h] of [[0, 0, 0.55], [-0.4, -0.3, 0.35], [0.4, -0.3, 0.35], [-0.4, 0.3, 0.35], [0.4, 0.3, 0.35]]) {
    rod(beach, 0.14, 0.18, h, 0xd9bd82, 25 + dx, h / 2, 118 + dz);
    mesh(beach, new THREE.ConeGeometry(0.18, 0.2, 10), 0xc9a86a, 25 + dx, h + 0.1, 118 + dz);
  }
  for (let i = 0; i < 60; i++) {
    const shell = ball(beach, 0.07, [0xf7e1d7, 0xf2a7a0, 0xffffff, 0xe8884a][i % 4], 13 + (i * 7.3) % 30, 0.015, 113 + (i * 3.7) % 7);
    shell.scale.set(1, 0.3, 0.8);
  }
  // ヨット
  const boat = new THREE.Group();
  beach.add(boat);
  ball(boat, 1, 0xf7f3ee, 0, 0.2, 0).scale.set(1.6, 0.35, 0.6);
  rod(boat, 0.03, 0.03, 2.4, 0x6b4a32, 0, 1.4, 0);
  mesh(boat, new THREE.ConeGeometry(0.8, 1.9, 3), 0xffffff, 0.4, 1.6, 0).scale.z = 0.08;

  const museum = createMuseum({ scene, beach, game, teleport, onOpen });

  // ===== 乗車メニュー =====
  const make = (tag, style, parent = game) => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    parent.appendChild(e);
    return e;
  };
  const panel = make('div', 'position:fixed;left:50%;top:50%;bottom:auto;transform:translate(-50%,-50%);z-index:1200;display:none;width:min(92vw,440px);max-height:78dvh;overflow-y:auto;padding:16px;border:2px solid #d8bd79;border-radius:20px;background:linear-gradient(145deg,rgba(31,55,76,.97),rgba(15,31,47,.97));box-shadow:0 12px 35px rgba(0,0,0,.42);color:#fffaf0;text-align:left;');
  const menuBackdrop = make('div', 'position:fixed;inset:0;z-index:1199;display:none;background:rgba(0,0,0,.48);');
  const openMenuButton = make('button', 'position:absolute;left:50%;top:64%;bottom:auto;transform:translate(-50%,-50%);z-index:30;display:none;padding:13px 22px;border:2px solid #d8bd79;border-radius:14px;background:linear-gradient(110deg,#315c73,#203d59);color:#fffaf0;font-size:15px;font-weight:800;box-shadow:0 5px 18px rgba(0,0,0,.3);white-space:nowrap;max-width:calc(100vw - 36px);');
  openMenuButton.textContent = '🚉 ほかの街へ行く';

  const heading = make('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:5px;', panel);
  make('div', 'font-size:11px;letter-spacing:2px;color:#e4c987;font-weight:800;', heading).textContent = '🚉  STATION GUIDE';
  const closeMenu = make('button', 'padding:5px 10px;border-radius:9px;font-size:12px;', heading);
  closeMenu.textContent = '閉じる';
  const title = make('div', 'font-size:21px;font-weight:900;letter-spacing:1px;margin:3px 0 4px;', panel);
  title.textContent = 'どこへ行きますか？';
  const subtitle = make('div', 'font-size:12px;color:#c6d5df;margin-bottom:13px;', panel);
  subtitle.textContent = '行き先を選んで電車に乗ろう。';
  const routes = make('div', 'display:grid;grid-template-columns:1fr;gap:9px;', panel);
  const routeButton = (emoji, name, detail, color, action) => {
    const b = make('button', 'display:flex;align-items:center;gap:12px;width:100%;padding:12px;border:1px solid rgba(255,255,255,.24);border-radius:13px;text-align:left;background:'+color+';color:#fff!important;', routes);
    const icon = make('div', 'flex:0 0 42px;width:42px;height:42px;display:flex;align-items:center;justify-content:center;border-radius:12px;background:rgba(255,255,255,.17);font-size:25px;', b);
    icon.textContent = emoji;
    const textBox = make('div', 'flex:1;min-width:0;', b);
    make('div', 'font-size:16px;font-weight:900;', textBox).textContent = name;
    make('div', 'font-size:11px;opacity:.82;margin-top:2px;', textBox).textContent = detail;
    make('div', 'font-size:20px;font-weight:900;', b).textContent = '›';
    b.addEventListener('click', action);
    return b;
  };
  let near = null, ride = null, timer = 0, moved = false, time = 0;
  const seaRoute = routeButton('🌊', '海辺ステージ', '海辺の町と砂浜を探検', 'linear-gradient(110deg,#2586a5,#17627f)', () => board(near === SEA ? TOWN : SEA));
  const forestRoute = routeButton('🌲', '森ステージ', '森と川・山小屋を探検', 'linear-gradient(110deg,#4b8a56,#28633d)', () => board(FOREST));
  const ruralRoute = routeButton('🌾', '田舎ステージ', '田んぼ・畑・小さな集落', 'linear-gradient(110deg,#8b9b4b,#536d37)', () => board(RURAL));
  const cityRoute = routeButton('🏙️', '都市ステージ', '高層ビルと駅前の街並み', 'linear-gradient(110deg,#617f9b,#344e68)', () => board(CITY));
  const returnRoute = routeButton('🚉', 'そうちゃん駅', '最初の街へ戻る', 'linear-gradient(110deg,#477b91,#294c68)', () => board(TOWN));
  function closeMenuPanel() { panel.style.display = 'none'; menuBackdrop.style.display = 'none'; }
  function openMenuPanel(force = false) {
    if ((!near && !force) || ride) return;
    onOpen();
    panel.style.display = 'block';
    menuBackdrop.style.display = 'block';
  }
  closeMenu.addEventListener('click', closeMenuPanel);
  menuBackdrop.addEventListener('click', closeMenuPanel);
  openMenuButton.addEventListener('click', openMenuPanel);
  // city.js の「ほかの街へ行く」ボタンからも同じ行き先選択画面を開く
  window.addEventListener('sochan-open-train-menu', (event) => {
    if (ride) return;
    const requested = event.detail?.station;
    near = requested === 'sea' ? SEA : requested === 'rural' ? RURAL : requested === 'city' ? CITY : TOWN;
    title.textContent = near.name;
    subtitle.textContent = '行き先を選んで電車に乗ろう。';
    seaRoute.style.display = near === SEA ? 'none' : 'flex';
    forestRoute.style.display = 'flex';
    ruralRoute.style.display = near === RURAL ? 'none' : 'flex';
    cityRoute.style.display = near === CITY ? 'none' : 'flex';
    returnRoute.style.display = near === TOWN ? 'none' : 'flex';
    openMenuPanel(true);
  });

  const fade = make('div', 'position:absolute;inset:0;z-index:12;display:none;align-items:center;justify-content:center;flex-direction:column;gap:12px;background:radial-gradient(ellipse at center,#31556b 0%,#142b3a 72%);color:#fffaf0;text-align:center;padding:24px;');
  const travelIcon = make('div', 'font-size:clamp(48px,13vw,76px);filter:drop-shadow(0 5px 10px rgba(0,0,0,.35));', fade);
  travelIcon.textContent = '🚃';
  const travelTitle = make('div', 'font-size:clamp(21px,5vw,30px);font-weight:900;letter-spacing:2px;', fade);
  const travelSub = make('div', 'font-size:13px;color:#e4c987;letter-spacing:1px;', fade);
  const progressTrack = make('div', 'width:min(70vw,240px);height:6px;border-radius:99px;background:rgba(255,255,255,.2);overflow:hidden;margin-top:8px;', fade);
  const progress = make('div', 'width:0;height:100%;border-radius:99px;background:linear-gradient(90deg,#e4c987,#fff2c4);transition:width .15s linear;', progressTrack);

  function board(destination) {
    if (!near || ride) return;
    ride = destination || (near === TOWN ? SEA : TOWN);
    closeMenuPanel();
    openMenuButton.style.display = 'none';
    timer = 0;
    moved = false;
    onOpen();
    travelTitle.textContent = ride === FOREST ? '森へ向かっています' : ride === SEA ? '海辺へ向かっています' : ride === RURAL ? '田舎へ向かっています' : ride === CITY ? '都市へ向かっています' : 'そうちゃん駅へ向かっています';
    travelSub.textContent = 'ガタンゴトン… まもなく到着します';
    progress.style.width = '0%';
    fade.style.display = 'flex';
  }

  function update(delta, p, height, playing) {
    time += delta;
    museum.update(p, height, playing);
    beach.visible = height < 10 && p.z > 90 && p.x > 6;
    if (beach.visible) {
      waves.forEach((w, i) => { w.position.z = 121.8 + i * 2.5 + Math.sin(time * 1.2 + i * 2) * 0.6; });
      boat.position.set(30 + Math.sin(time * 0.15) * 8, Math.sin(time * 1.5) * 0.08, 132);
    }
    if (ride) {
      timer += delta;
      progress.style.width = Math.min(100, timer / 2.2 * 100) + '%';
      travelIcon.style.transform = 'translateX(' + Math.sin(time * 18) * 5 + 'px)';
      if (timer > 1 && !moved) {
        moved = true;
        teleport(ride === FOREST
          ? { x: FOREST.x, y: FOREST.y, z: FOREST.z, angle: 0 }
          : { x: ride.x, y: 0.3, z: ride.z + 7.2, angle: 0 });
      }
      if (timer > 2.2) {
        const destination = ride;
        ride = null;
        fade.style.display = 'none';
        if (destination === FOREST) {
          window.dispatchEvent(new CustomEvent('sochan-ride', { detail: 'forest' }));
        }
      }
    }
    near = playing && !ride && height < 0.6
      ? [TOWN, SEA, RURAL, CITY].find((s) => Math.abs(p.x - s.x) < 10 && p.z > s.z + 0.8 && p.z < s.z + 7.5) || null
      : null;
    openMenuButton.style.display = near && !ride ? 'block' : 'none';
    if (!near) closeMenuPanel();
    if (near) {
      title.textContent = near.name;
      subtitle.textContent = '行き先を選んで電車に乗ろう。';
      seaRoute.style.display = near === SEA ? 'none' : 'flex';
      forestRoute.style.display = near === TOWN ? 'flex' : 'none';
      ruralRoute.style.display = near === RURAL ? 'none' : 'flex';
      cityRoute.style.display = near === CITY ? 'none' : 'flex';
      returnRoute.style.display = near === TOWN ? 'none' : 'flex';
    }
  }
  return { update, museum, isActive: () => ride !== null || museum.isDrawing() };
}
