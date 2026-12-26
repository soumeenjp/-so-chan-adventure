// 駅と電車、海辺のステージ
import * as THREE from 'three';
import { block, surface } from './map.js';

// z は線路の位置。ホームはその南側
const TOWN = { x: -33, z: -21.5, name: 'そうちゃん駅', next: '海へ行く' };
const SEA = { x: 28, z: 95.5, name: 'うみべ駅', next: '街へもどる' };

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
    // 線路
    box(parent, 21, 0.03, 2, 0x7b756c, x, 0.015, z);
    for (let i = -17; i <= 17; i++) box(parent, 0.22, 0.04, 1.6, 0x6b4a32, x + i * 0.6, 0.045, z);
    for (const s of [-0.55, 0.55]) box(parent, 21, 0.07, 0.08, 0x9aa3a6, x, 0.09, z + s);
    // 電車（3両）
    for (const i of [-1, 0, 1]) {
      const cx = x + i * 3.9;
      box(parent, 3.7, 1.5, 1.6, 0xf4efe2, cx, 1.15, z);
      box(parent, 3.72, 0.22, 1.62, 0x2f9e8f, cx, 0.8, z);
      box(parent, 3.6, 0.18, 1.45, 0x2f6f78, cx, 1.99, z);
      for (const dx of [-1.3, -0.65, 0.65, 1.3]) box(parent, 0.48, 0.55, 1.63, 0x86b8d6, cx + dx, 1.38, z);
      box(parent, 0.55, 1.2, 1.64, 0xc9d0d8, cx, 1.05, z);
      box(parent, 0.03, 1.2, 1.66, 0x55585e, cx, 1.05, z);
      for (const dx of [-1.25, 1.25]) for (const s of [-0.6, 0.6]) rod(parent, 0.25, 0.25, 0.14, 0x222428, cx + dx, 0.34, z + s).rotation.x = Math.PI / 2;
    }
    for (const s of [-1, 1]) ball(parent, 0.11, 0xfff2b0, x + s * 5.75, 0.8, z + 0.5);
    block(x, z, 11.6, 1.7);
    // ホーム、屋根、ベンチ、駅名
    box(parent, 14, 0.3, 2.8, 0xb9b4aa, x, 0.15, z + 2.6);
    box(parent, 14, 0.01, 0.18, 0xf2c230, x, 0.306, z + 1.45);
    surface(x, z + 2.6, 14, 2.8, 0.3);
    for (const dx of [-5, 0, 5]) {
      rod(parent, 0.07, 0.07, 2.4, 0x3d5a55, x + dx, 1.5, z + 3.8);
      block(x + dx, z + 3.8, 0.16, 0.16);
    }
    box(parent, 11.5, 0.14, 2, 0x9c4a3a, x, 2.75, z + 3.3);
    for (const dx of [-2.5, 2.5]) {
      box(parent, 1.6, 0.1, 0.45, 0x8a5c3a, x + dx, 0.6, z + 3.6);
      box(parent, 1.6, 0.4, 0.08, 0x8a5c3a, x + dx, 0.9, z + 3.84);
    }
    const c = document.createElement('canvas');
    c.width = 384; c.height = 96;
    const t = c.getContext('2d');
    t.fillStyle = '#fff'; t.fillRect(0, 0, 384, 96);
    t.fillStyle = '#2f9e8f'; t.fillRect(0, 76, 384, 20);
    t.fillStyle = '#222'; t.font = 'bold 48px sans-serif'; t.textAlign = 'center';
    t.fillText(name, 192, 58);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
    sign.position.set(x, 2.3, z + 4.32);
    parent.add(sign);
  }
  station(scene, TOWN);

  // ===== 海辺（x 12〜44、z 92〜135） =====
  const beach = new THREE.Group();
  beach.visible = false;
  scene.add(beach);
  station(beach, SEA);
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
  for (const [x, z] of [[14, 104], [15, 117], [41, 103], [39, 118], [33, 102]]) {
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
  [[19, 110, 0xe0433a], [27, 115, 0x3f78b5], [35, 111, 0xf2c230]].forEach(([x, z, color]) => {
    rod(beach, 0.03, 0.03, 1.6, 0xf2f2f2, x, 0.8, z);
    mesh(beach, new THREE.ConeGeometry(1.1, 0.45, 12), color, x, 1.7, z);
    box(beach, 0.8, 0.015, 1.5, color, x + 0.8, 0.01, z);
    box(beach, 0.8, 0.02, 0.2, 0xffffff, x + 0.8, 0.012, z);
    block(x, z, 0.1, 0.1);
  });
  // 海の家
  box(beach, 4, 2, 2.6, 0xf4efe2, 39, 1, 110);
  box(beach, 4.6, 0.2, 3.4, 0x2f9e8f, 39, 2.1, 110);
  for (let i = 0; i < 8; i++) box(beach, 0.5, 0.1, 0.8, i % 2 ? 0xffffff : 0xe0433a, 37.25 + i * 0.5, 1.7, 108.4);
  box(beach, 2.6, 0.8, 0.1, 0x6e4630, 39, 0.9, 108.66);
  block(39, 110, 4, 2.6);
  // 灯台、砂のお城、貝がら
  for (let i = 0; i < 6; i++) rod(beach, 0.85 - i * 0.07, 0.92 - i * 0.07, 0.9, i % 2 ? 0xc7402f : 0xf7f3ee, 14.5, 0.45 + i * 0.9, 124);
  ball(beach, 0.45, 0xfff2b0, 14.5, 5.8, 124);
  rod(beach, 0.01, 0.6, 0.5, 0x3f4450, 14.5, 6.4, 124);
  for (const [dx, dz, h] of [[0, 0, 0.55], [-0.4, -0.3, 0.35], [0.4, -0.3, 0.35], [-0.4, 0.3, 0.35], [0.4, 0.3, 0.35]]) {
    rod(beach, 0.14, 0.18, h, 0xd9bd82, 25 + dx, h / 2, 107 + dz);
    mesh(beach, new THREE.ConeGeometry(0.18, 0.2, 10), 0xc9a86a, 25 + dx, h + 0.1, 107 + dz);
  }
  for (let i = 0; i < 60; i++) {
    const shell = ball(beach, 0.07, [0xf7e1d7, 0xf2a7a0, 0xffffff, 0xe8884a][i % 4], 13 + (i * 7.3) % 30, 0.015, 101 + (i * 3.7) % 19);
    shell.scale.set(1, 0.3, 0.8);
  }
  // ヨット
  const boat = new THREE.Group();
  beach.add(boat);
  ball(boat, 1, 0xf7f3ee, 0, 0.2, 0).scale.set(1.6, 0.35, 0.6);
  rod(boat, 0.03, 0.03, 2.4, 0x6b4a32, 0, 1.4, 0);
  mesh(boat, new THREE.ConeGeometry(0.8, 1.9, 3), 0xffffff, 0.4, 1.6, 0).scale.z = 0.08;

  // ===== 乗る =====
  const make = (tag, style) => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    game.appendChild(e);
    return e;
  };
  const button = make('button', 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;padding:12px 18px;border-radius:12px;font-size:15px;white-space:nowrap;');
  const fade = make('div', 'position:absolute;inset:0;z-index:12;display:none;align-items:center;justify-content:center;background:#14231f;color:#fff;font-size:20px;');
  let near = null, ride = null, timer = 0, moved = false, time = 0;

  function board() {
    if (!near || ride) return;
    ride = near === TOWN ? SEA : TOWN;
    timer = 0;
    moved = false;
    onOpen();
    fade.textContent = `🚃 ガタンゴトン… ${ride.name}へ`;
    fade.style.display = 'flex';
  }
  button.addEventListener('click', board);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) board(); });

  function update(delta, p, height, playing) {
    time += delta;
    beach.visible = p.z > 90 && p.x > 6;
    if (beach.visible) {
      waves.forEach((w, i) => { w.position.z = 121.8 + i * 2.5 + Math.sin(time * 1.2 + i * 2) * 0.6; });
      boat.position.set(30 + Math.sin(time * 0.15) * 8, Math.sin(time * 1.5) * 0.08, 132);
    }
    if (ride) {
      timer += delta;
      if (timer > 1 && !moved) { moved = true; teleport({ x: ride.x, y: 0.3, z: ride.z + 2.4, angle: 0 }); }
      if (timer > 2.2) { ride = null; fade.style.display = 'none'; }
    }
    near = playing && !ride && height < 0.6
      ? [TOWN, SEA].find((s) => Math.abs(p.x - s.x) < 6 && p.z > s.z + 0.8 && p.z < s.z + 2.4) || null
      : null;
    button.style.display = near ? 'block' : 'none';
    if (near) button.textContent = `🚃 電車に乗って${near.next}`;
  }
  return { update, isActive: () => ride !== null };
}
