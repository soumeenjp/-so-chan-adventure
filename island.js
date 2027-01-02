// 船と島ステージ、追加の実績チェック
import * as THREE from 'three';
import { block, surface } from './map.js';
import { makeBoat } from './boat.js';
import { createCave } from './cave.js';
import { createFishing } from './fishing.js';
import { createMine } from './mine.js';

const C = { x: -28, z: 115 };
const read = (key) => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };

export function createIsland({ scene, game, teleport, onOpen, addCoins, achieve, fishingHooks, unlockNecklace }) {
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
  box(island, 42, 0.1, 56, 0x1f86a8, -29, -0.08, C.z);              // 深い海
  // 少しでこぼこした海岸線を重ねる: [半径, 色, 高さ]
  const coast = (r, color, y) => {
    const shape = new THREE.Shape([...Array(90).keys()].map((i) => {
      const a = (i / 90) * Math.PI * 2, k = r * (1 + Math.sin(a * 5) * 0.025 + Math.sin(a * 11) * 0.012);
      return new THREE.Vector2(Math.cos(a) * k, Math.sin(a) * k);
    }));
    return mesh(island, new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), color, C.x, y, C.z);
  };
  coast(14.6, 0x3fb0c4, -0.024);
  coast(13.6, 0x8fdcd8, -0.018);
  coast(12.6, 0xf4e2b4, -0.008);
  coast(11.2, 0xead29a, -0.004);
  coast(8.3, 0x86b357, 0.002);
  coast(6.8, 0x6b9c45, 0.006);
  const foam = [13, 13.9].map((r) => {                              // 寄せては返す波
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 4, 120).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }));
    m.position.set(C.x, -0.01, C.z);
    island.add(m);
    return m;
  });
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
  // 曲がったヤシの木
  const frond = new THREE.PlaneGeometry(1.9, 0.6, 12, 2);
  const fp = frond.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const t = fp.getX(i) / 1.9 + 0.5, side = fp.getY(i);
    fp.setXYZ(i, t * 1.9, Math.sin(t * 2.6) * 0.45 - t * t * 0.75 - Math.abs(side) * 0.3,
      side * Math.sin(Math.min(1, t * 0.9 + 0.1) * Math.PI) * (i % 2 ? 0.8 : 1.15));
  }
  frond.computeVertexNormals();
  const leafMats = [0x2f8a45, 0x55a84a].map((color) => new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, roughness: 0.7 }));
  for (let i = 0; i < 14; i++) {
    const a = 0.7 + i * 0.37, r = 5 + (i % 3) * 2.2;
    const x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r, n = 8 + (i % 3);
    for (let k = 0; k < n; k++) {
      rod(island, 0.11 - k * 0.003, 0.15 - k * 0.003, 0.38, k % 2 ? 0x8a6240 : 0xa47a4a, x + k * k * 0.009, 0.19 + k * 0.36, z);
    }
    const tx = x + n * n * 0.009, ty = n * 0.36;
    for (let k = 0; k < 9; k++) {
      const leaf = new THREE.Mesh(frond, leafMats[k % 2]);
      leaf.position.set(tx, ty + (k % 2) * 0.08, z);
      leaf.rotation.y = k * 0.7 + i;
      leaf.castShadow = true;
      island.add(leaf);
    }
    for (let k = 0; k < 3; k++) ball(island, 0.13, 0x6b4a32, tx + Math.cos(k * 2.1) * 0.15, ty - 0.12, z + Math.sin(k * 2.1) * 0.15);
    for (const [dx, dz, br] of [[0.7, 0.6, 0.36], [1, 0.35, 0.24], [0.45, 0.85, 0.22]]) ball(island, br, 0x3f8a45, x + dx, br * 0.5, z + dz);
    for (let k = 0; k < 5; k++) ball(island, 0.08, [0xe85d75, 0xf2c230, 0xffffff][k % 3], x + 0.5 + k * 0.14, 0.34 + (k % 2) * 0.12, z + 0.78);
    block(x, z, 0.35, 0.35);
  }
  // 草むら、貝がら、ヒトデ
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4, r = Math.sqrt(i / 90) * 7.8;
    const tuft = mesh(island, new THREE.ConeGeometry(0.09, 0.22 + (i % 3) * 0.05, 5), i % 2 ? 0x5f9440 : 0x7cab4c, C.x + Math.cos(a) * r, 0.1, C.z + Math.sin(a) * r);
    tuft.rotation.z = Math.sin(i) * 0.3;
  }
  for (let i = 0; i < 50; i++) {
    const a = i * 1.9, r = 9.4 + (i % 7) * 0.4;
    const x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r;
    if (i % 6 === 0) mesh(island, new THREE.CylinderGeometry(0.2, 0.2, 0.04, 5), 0xf08a5a, x, 0.02, z);
    else ball(island, 0.07, [0xffffff, 0xf7c9b8, 0xf2a7a0][i % 3], x, 0.02, z).scale.set(1, 0.4, 0.8);
  }
  // たいまつとハンモック
  for (const [x, z] of [[-17.3, 113.6], [-17.3, 116.4], [-30.5, 112.5]]) {
    rod(island, 0.05, 0.06, 1.3, 0x8a6240, x, 0.65, z);
    ball(island, 0.13, 0xff9a2a, x, 1.42, z).scale.y = 1.5;
    block(x, z, 0.15, 0.15);
  }
  for (const x of [-27.8, -25.6]) { rod(island, 0.07, 0.09, 1.3, 0x6b4a32, x, 0.65, 108); block(x, 108, 0.2, 0.2); }
  for (let i = 0; i <= 10; i++) box(island, 0.22, 0.04, 0.7, i % 2 ? 0xf7f3ee : 0xe0433a, -27.7 + i * 0.2, 0.8 - Math.sin((i / 10) * Math.PI) * 0.3, 108);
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
  // 宝箱（岩山から少し離した、東側から近づける位置）
  const CHEST = { x: -31.8, z: 117.5 };
  box(island, 0.7, 0.35, 0.45, 0x7a4a28, CHEST.x, 0.18, CHEST.z);
  const lid = box(island, 0.72, 0.16, 0.47, 0x9a6232, CHEST.x, 0.43, CHEST.z);
  for (const dx of [-0.27, 0.27]) box(island, 0.07, 0.4, 0.48, 0xf2c230, CHEST.x + dx, 0.2, CHEST.z);
  block(CHEST.x, CHEST.z, 0.7, 0.45);

  // ===== 船（海辺の桟橋と島の船着き場） =====
  const beachSide = new THREE.Group();
  scene.add(beachSide);
  const boats = [makeBoat(beachSide, 23.1, 127.4), makeBoat(island, -10, 117)];
  block(23.1, 127.4, 1.4, 3);

  const cave = createCave({ scene, island, game, teleport, addCoins, achieve });
  // 島の南の浜の椅子（海に向かって座る）
  const islandFishing = createFishing({
    scene, game, ...fishingHooks,
    groundY: 0,
    createEnvironment: false,
    customChairs: [-31, -28, -25].map((x) => ({ x, z: 125.2, angle: 0, height: 0.22, pool: 'island' })),
  });
  
  const mine = createMine({ scene, island, game, onOpen, achieve, addCoins, unlockNecklace });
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

  // 以前のセーブで宝箱だけ開封済みの場合も、実績を補完する
  if (opened) achieve('treasure');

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
    cave.update(delta, p, height, playing);
    noteTime -= delta;
    if (noteTime <= 0) note.style.display = 'none';
    island.visible = height < 10 && p.z > 90 && p.x < -8;
    islandFishing.update(delta, p, height, playing && island.visible);
    mine.update(p, height, playing && !ride, island.visible);
    beachSide.visible = height < 10 && p.z > 90 && p.x > 6;
    boats.forEach((b, i) => { b.position.y = Math.sin(time * 1.6 + i) * 0.04; b.rotation.z = Math.sin(time + i) * 0.04; });
    fire.scale.y = 1 + Math.sin(time * 11) * 0.2;
    foam.forEach((ring, i) => {
      const wave = Math.sin(time * 1.3 + i * 2);
      ring.scale.setScalar(1 + wave * 0.018);
      ring.material.opacity = 0.45 - wave * 0.25;
    });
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
      else if (island.visible && !opened && Math.hypot(p.x - CHEST.x, p.z - CHEST.z) < 1.5) near = 'chest';
    }
    button.style.display = near ? 'block' : 'none';
    if (near) button.textContent = { toIsland: '⛵ 船で島へ行く', toPort: '⛵ 船で港へもどる', chest: '🎁 宝箱を開ける' }[near];
  }
    return { update, isActive: () => ride !== null || islandFishing.isActive() || mine.isActive() };
}
