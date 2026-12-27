// 船と島ステージ、追加の実績チェック
import * as THREE from 'three';
import { block, surface } from './map.js';

const C = { x: -28, z: 115 };
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };

export function createIsland({ scene, game, teleport, onOpen, addCoins, achieve }) {
  const materials = {};
  const mat = (color) => materials[color] ||= new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
  const mesh = (parent, geometry, color, x, y, z) => {
    const m = new THREE.Mesh(geometry, mat(color));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const box = (p, w, h, d, color, x, y, z) => mesh(p, new THREE.BoxGeometry(w, h, d), color, x, y, z);
  const rod = (p, r1, r2, h, color, x, y, z) => mesh(p, new THREE.CylinderGeometry(r1, r2, h, 32), color, x, y, z);
  const ball = (p, r, color, x, y, z) => mesh(p, new THREE.SphereGeometry(r, 14, 10), color, x, y, z);

  const island = new THREE.Group();
  island.visible = false;
  scene.add(island);
  box(island, 42, 0.1, 56, 0x2f9fb8, -29, -0.08, C.z);              // 海
  rod(island, 13.6, 14, 0.04, 0x9fdbe0, C.x, -0.03, C.z);           // 浅瀬
  rod(island, 12.5, 12.8, 0.05, 0xf0dca8, C.x, -0.027, C.z);        // 砂浜
  rod(island, 8, 8.4, 0.02, 0x6fa04c, C.x - 1, 0.001, C.z);         // 草地
  for (let i = 0; i < 48; i++) {                                    // 海に出ないための壁
    const a = (i / 48) * Math.PI * 2;
    if (Math.cos(a) > 0.98) continue;                               // 東は船着き場
    block(C.x + Math.cos(a) * 12.6, C.z + Math.sin(a) * 12.6, 1.7, 1.7);
  }
  // 船着き場
  for (let i = 0; i < 12; i++) box(island, 0.45, 0.08, 1.8, i % 2 ? 0x9a7048 : 0x8a6240, -16.5 + i * 0.5, 0.16, C.z);
  surface(-13.75, C.z, 6.2, 1.8, 0.2);
  for (const s of [-1, 1]) block(-13.5, C.z + s, 6, 0.15);
  block(-10.6, C.z, 0.2, 2);
  // ヤシとしげみ
  for (let i = 0; i < 14; i++) {
    const a = 0.7 + i * 0.37, r = 5 + (i % 3) * 2.2;
    const x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    for (let k = 0; k < 6; k++) rod(island, 0.13, 0.17, 0.5, k % 2 ? 0x8a6240 : 0x9a7048, x + k * k * 0.014, 0.25 + k * 0.46, z);
    for (let k = 0; k < 7; k++) {
      const leaf = ball(island, 1, k % 2 ? 0x3f8a45 : 0x56a04e, x + 0.35 + Math.cos(k * 0.9) * 0.75, 2.9, z + Math.sin(k * 0.9) * 0.75);
      leaf.scale.set(0.95, 0.05, 0.24);
      leaf.rotation.set(0, -k * 0.9, -0.3, 'YXZ');
    }
    ball(island, 0.35, 0x4f8a45, x + 0.7, 0.2, z + 0.6);
    for (let k = 0; k < 3; k++) ball(island, 0.07, [0xe85d75, 0xf2c230, 0xffffff][k], x + 0.55 + k * 0.17, 0.52, z + 0.7);
    block(x, z, 0.35, 0.35);
  }
  // 小屋、たき火、岩山
  box(island, 2.6, 1.6, 2.2, 0xb98a5c, -33, 0.8, 110);
  mesh(island, new THREE.ConeGeometry(2.2, 1.3, 4).rotateY(Math.PI / 4), 0xc9a24a, -33, 2.25, 110);
  box(island, 0.7, 1.1, 0.06, 0x5b3a28, -33, 0.55, 111.12);
  block(-33, 110, 2.6, 2.2);
  for (let i = 0; i < 8; i++) ball(island, 0.14, 0x7d7a72, -24 + Math.cos(i * 0.79) * 0.5, 0.07, 119 + Math.sin(i * 0.79) * 0.5);
  const fire = mesh(island, new THREE.ConeGeometry(0.22, 0.6, 8), 0xff8a2a, -24, 0.32, 119);
  fire.material.emissive.set(0xff5a00);
  block(-24, 119, 1.2, 1.2);
  for (const [x, y, z, r] of [[-36, 0.6, 118, 2], [-34.5, 0.4, 120.5, 1.3], [-37, 2.2, 118, 1.2]]) {
    mesh(island, new THREE.DodecahedronGeometry(r), 0x8d8a82, x, y, z);
  }
  block(-35.8, 118.8, 3.6, 4.4);
  // 宝箱（岩山の手前）
  const CHEST = { x: -33, z: 118 };
  box(island, 0.7, 0.35, 0.45, 0x7a4a28, CHEST.x, 0.18, CHEST.z);
  const lid = box(island, 0.72, 0.16, 0.47, 0x9a6232, CHEST.x, 0.43, CHEST.z);
  for (const dx of [-0.27, 0.27]) box(island, 0.07, 0.4, 0.48, 0xf2c230, CHEST.x + dx, 0.2, CHEST.z);
  block(CHEST.x, CHEST.z, 0.7, 0.45);

  // ===== 船（海辺の桟橋と島の船着き場） =====
  const makeBoat = (parent, x, z) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    parent.add(g);
    ball(g, 1, 0xc7402f, 0, 0.12, 0).scale.set(0.8, 0.35, 1.8);
    box(g, 1.3, 0.14, 2.8, 0xf7f3ee, 0, 0.4, 0);
    box(g, 0.9, 0.6, 1, 0xf7f3ee, 0, 0.77, -0.5);
    box(g, 0.94, 0.22, 0.7, 0x86b8d6, 0, 0.85, -0.5);
    box(g, 1.05, 0.1, 1.15, 0x2467a8, 0, 1.12, -0.5);
    rod(g, 0.03, 0.03, 1.2, 0x6b4a32, 0, 1.0, 0.7);
    box(g, 0.03, 0.3, 0.5, 0xf2c230, 0, 1.45, 0.97);
    return g;
  };
  const beachSide = new THREE.Group();
  scene.add(beachSide);
  const boats = [makeBoat(beachSide, 23.1, 127.4), makeBoat(island, -10, 117)];
  block(23.1, 127.4, 1.4, 3);

  // ===== 画面 =====
  const make = (tag, style) => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    game.appendChild(e);
    return e;
  };
  const button = make('button', 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;padding:12px 18px;border-radius:12px;font-size:15px;white-space:nowrap;');
  const fade = make('div', 'position:absolute;inset:0;z-index:12;display:none;align-items:center;justify-content:center;background:#10405a;color:#fff;font-size:20px;');
  const note = make('div', 'position:absolute;left:50%;top:230px;transform:translateX(-50%);z-index:5;display:none;width:min(80%,300px);padding:10px;background:rgba(0,0,0,.7);color:#fff;text-align:center;border-radius:14px;');
  let opened = !!read('sochan-treasure');
  let near = null, ride = null, timer = 0, moved = false, time = 0, noteTime = 0, check = 0;

  function use() {
    if (!near || ride) return;
    if (near === 'chest') {
      try { localStorage.setItem('sochan-treasure', '1'); } catch { /* 保存できない */ }
      opened = true;
      addCoins(30);
      achieve('treasure');
      note.textContent = '宝箱を開けて 30コインをゲット！';
      note.style.display = 'block';
      noteTime = 3;
      return;
    }
    ride = near;
    timer = 0;
    moved = false;
    onOpen();
    fade.textContent = ride === 'toIsland' ? '⛵ ザブーン… 島へ' : '⛵ ザブーン… 港へ';
    fade.style.display = 'flex';
  }
  button.addEventListener('click', use);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) use(); });

  function update(delta, p, height, playing) {
    time += delta;
    noteTime -= delta;
    if (noteTime <= 0) note.style.display = 'none';
    island.visible = p.z > 90 && p.x < -8;
    beachSide.visible = p.z > 90 && p.x > 6;
    boats.forEach((b, i) => { b.position.y = Math.sin(time * 1.6 + i) * 0.04; b.rotation.z = Math.sin(time + i) * 0.04; });
    fire.scale.y = 1 + Math.sin(time * 11) * 0.2;
    lid.rotation.x = opened ? -1 : 0;
    lid.position.set(CHEST.x, opened ? 0.55 : 0.43, opened ? CHEST.z - 0.22 : CHEST.z);

    check -= delta;
    if (check <= 0) {                                      // 追加の実績
      check = 1;
      if (island.visible) achieve('island');
      if (beachSide.visible) achieve('beach');
      const fish = read('sochan-fish'), figures = Object.keys(read('sochan-figures')).length;
      if (['kisu', 'kasago', 'ika', 'tako', 'hirame', 'manbou'].some((id) => fish[id])) achieve('seaFish');
      if (figures >= 1) achieve('firstFigure');
      if (figures >= 16) achieve('allFigure');
    }
    if (ride) {
      timer += delta;
      if (timer > 1 && !moved) {
        moved = true;
        teleport(ride === 'toIsland' ? { x: -13, y: 0.2, z: C.z, angle: -Math.PI / 2 } : { x: 21, y: 0.2, z: 126, angle: Math.PI });
      }
      if (timer > 2.2) { ride = null; fade.style.display = 'none'; }
    }
    near = null;
    if (playing && !ride && height < 0.6) {
      if (p.x > 19.8 && p.x < 22.2 && p.z > 125.2 && p.z < 127.6) near = 'toIsland';
      else if (island.visible && p.x > -13 && Math.abs(p.z - C.z) < 1) near = 'toPort';
      else if (island.visible && !opened && Math.hypot(p.x - CHEST.x, p.z - CHEST.z) < 0.9) near = 'chest';
    }
    button.style.display = near ? 'block' : 'none';
    if (near) button.textContent = { toIsland: '⛵ 船で島へ行く', toPort: '⛵ 船で港へもどる', chest: '🎁 宝箱を開ける' }[near];
  }
  return { update, isActive: () => ride !== null };
}
