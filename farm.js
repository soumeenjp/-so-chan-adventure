// 田舎ステージ（高さ60に作る）: 畑、料理、八百屋で販売
import * as THREE from 'three';
import { block, surface } from './map.js';
import { crop, buildCountry } from './farmscene.js';

const Y = 60, KEY = 'sochan-farm';
const CROPS = {
  komatsuna: { name: 'こまつな', icon: '🥬', seed: 1, sell: 3, sec: 60, color: 0x4f9a3f },
  carrot: { name: 'にんじん', icon: '🥕', seed: 2, sell: 6, sec: 150, color: 0xf08a3c },
  tomato: { name: 'トマト', icon: '🍅', seed: 3, sell: 10, sec: 300, color: 0xe0433a },
  pumpkin: { name: 'かぼちゃ', icon: '🎃', seed: 5, sell: 20, sec: 600, color: 0xd9822b },
};
const RECIPES = [
  ['おひたし', '🥗', { komatsuna: 2 }], ['にんじんしりしり', '🍳', { carrot: 2 }], ['トマトスープ', '🍲', { tomato: 2, carrot: 1 }],
  ['かぼちゃの煮物', '🍛', { pumpkin: 1, carrot: 1 }], ['田舎の定食', '🍱', { komatsuna: 1, tomato: 1, pumpkin: 1 }],
];
const KITCHEN = { x: -16.4, z: -15.4 }, GREENGROCER = { x: -41, z: 5.8 };

export function createFarm({ scene, game, teleport, onOpen, spend, addCoins, achieve }) {
  let save = { plots: Array(12).fill(null), stock: {}, got: {} };
  try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* 保存なし */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 保存できない */ } };

  const materials = {};
  const mat = (color) => materials[color] ||= new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
  const mesh = (parent, geometry, color, x, y, z) => {
    const m = new THREE.Mesh(geometry, mat(color));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const stage = new THREE.Group();
  stage.position.y = Y;
  stage.visible = false;
  scene.add(stage);
  const box = (w, h, d, color, x, y, z, parent = stage) => mesh(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z);
  const rod = (r1, r2, h, color, x, y, z, parent = stage) => mesh(parent, new THREE.CylinderGeometry(r1, r2, h, 12), color, x, y, z);
  const ball = (r, color, x, y, z, parent = stage) => mesh(parent, new THREE.SphereGeometry(r, 12, 9), color, x, y, z);
  const cone = (r, h, color, x, y, z, n = 12) => mesh(stage, new THREE.ConeGeometry(r, h, n), color, x, y, z);
  const wall = (x, z, w, d) => block(x, z, w, d, false, Y - 1, Y + 6);

  // ===== 地面、山、道 =====
  box(120, 0.1, 120, 0x7fa650, 0, -0.06, 114);
  surface(0, 113.5, 20, 29, Y, Y, false, Y - 0.2);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, h = 9 + (i % 4) * 3;
    cone(11 + (i % 3) * 2, h, i % 2 ? 0x4f7a55 : 0x66906a, Math.cos(a) * 36, h / 2 - 0.5, 114 + Math.sin(a) * 36, 7);
  }
  box(1.6, 0.012, 24, 0xcbb084, 0, 0.004, 115);
  for (const [x, z, w, d] of [[-10, 113.5, 0.2, 29], [10, 113.5, 0.2, 29], [0, 128, 20, 0.2], [0, 99, 20, 0.2]]) wall(x, z, w, d);
  for (let z = 104; z <= 128; z += 1.5) for (const x of [-10, 10]) box(0.14, 0.6, 0.14, 0x8a6240, x, 0.3, z);
  // 駅
  box(30, 0.05, 1.6, 0x7b756c, 0, 0.02, 99.6);
  for (const s of [-0.45, 0.45]) box(30, 0.07, 0.08, 0x9aa3a6, 0, 0.08, 99.6 + s);
  for (const x of [-2, 2]) {
    box(3.8, 1.3, 1.35, 0xe9d8a6, x, 1.02, 99.6);
    box(3.82, 0.22, 1.38, 0x287e78, x, 0.7, 99.6);
    box(3.5, 0.16, 1.25, 0xd2c49f, x, 1.75, 99.6);
    for (const side of [-1, 1]) {
      const z = 99.6 + side * 0.69;
      box(3.55, 0.63, 0.035, 0x5a6461, x, 1.32, z);
      for (const dx of [-1.2, -0.4, 0.4, 1.2]) {
        box(0.48, 0.45, 0.045, 0x9bd0dc, x + dx, 1.35, z + side * 0.025);
        box(0.035, 0.49, 0.055, 0xe9d8a6, x + dx, 1.35, z + side * 0.055);
      }
      box(0.48, 0.78, 0.05, 0xd6caa9, x, 1.08, z + side * 0.025);
      box(0.06, 0.72, 0.06, 0x8a3b2f, x, 1.08, z + side * 0.06);
    }
    box(0.4, 0.11, 0.32, 0x4b5552, x, 0.51, 99.6);
    for (const dx of [-1.25, 1.25]) for (const side of [-1, 1]) {
      rod(0.23, 0.23, 0.12, 0x25282a, x + dx, 0.36, 99.6 + side * 0.56).rotation.x = Math.PI / 2;
      rod(0.11, 0.11, 0.125, 0xb6b8b3, x + dx, 0.36, 99.6 + side * 0.56).rotation.x = Math.PI / 2;
    }
  }
  for (const x of [-4.1, 4.1]) {
    ball(0.32, 0xe9d8a6, x, 1.12, 99.6).scale.set(0.65, 1.7, 1.7);
    for (const side of [-1, 1]) ball(0.09, 0xffe7a0, x, 0.92, 99.6 + side * 0.48);
  }
  wall(0, 99.6, 8, 1.4);
  box(12, 0.3, 2.4, 0xb9b4aa, 0, 0.15, 102);
  surface(0, 102, 12, 2.4, Y + 0.3, Y + 0.3, false, Y);
  for (const x of [-4, -1.5]) { rod(0.08, 0.08, 1.8, 0x5b3a28, x, 1.2, 102.9); wall(x, 102.9, 0.18, 0.18); }
  box(3.4, 0.12, 1.6, 0x4a4c57, -2.75, 2.15, 102.6);
  // 茅ぶきの家
  box(4, 1.7, 3, 0xf1e7cf, 6, 0.85, 111);
  for (const dx of [-2, -0.7, 0.7, 2]) box(0.12, 1.7, 3.04, 0x5b3a28, 6 + dx, 0.85, 111);
  cone(3.5, 2.2, 0xa8894a, 6, 2.8, 111, 4).rotation.y = Math.PI / 4;
  box(1.2, 1.2, 0.05, 0x6e4630, 5.3, 0.6, 109.48);
  wall(6, 111, 4, 3);
  // 田んぼ
  for (const [x, z] of [[4, 117.5], [7.5, 117.5], [4, 123], [7.5, 123]]) {
    box(3.3, 0.04, 5, 0x6a8f8a, x, 0.02, z);
    for (let i = 0; i < 40; i++) cone(0.07, 0.3, 0x9bc24a, x - 1.3 + (i % 5) * 0.65, 0.18, z - 2.1 + Math.floor(i / 5) * 0.6, 5);
    wall(x, z, 3.3, 5);
  }
  // 鳥居と社
  for (const dx of [-1, 1]) { rod(0.12, 0.14, 2.3, 0xc7402f, -5 + dx, 1.15, 123); wall(-5 + dx, 123, 0.3, 0.3); }
  box(2.8, 0.2, 0.3, 0xc7402f, -5, 2.35, 123); box(2.3, 0.14, 0.2, 0xc7402f, -5, 1.95, 123);
  box(1.4, 1, 1, 0x8a5c3a, -5, 0.5, 126); cone(1.3, 0.8, 0x4a4c57, -5, 1.4, 126, 4).rotation.y = Math.PI / 4;
  wall(-5, 126, 1.4, 1);
  // 水車、柿の木、竹、かかし
  const wheel = new THREE.Group();
  wheel.position.set(8.4, 1, 105.5);
  stage.add(wheel);
  box(2.6, 0.08, 5.2, 0x669eaa, 8.4, 0.04, 105.5);
  box(2.2, 0.025, 4.8, 0x8bc5c2, 8.4, 0.09, 105.5);
  mesh(wheel, new THREE.TorusGeometry(1.2, 0.09, 10, 32), 0x6e4630, 0, 0, 0);
  mesh(wheel, new THREE.TorusGeometry(0.78, 0.055, 8, 28), 0x8a6240, 0, 0, 0);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    box(2.2, 0.1, 0.14, 0x8a6240, 0, 0, 0, wheel).rotation.z = angle;
    const paddle = box(0.46, 0.14, 0.2, 0xa87748, Math.cos(angle) * 1.05, Math.sin(angle) * 1.05, 0, wheel);
    paddle.rotation.z = angle;
  }
  rod(0.16, 0.16, 0.3, 0x6b4a32, 0, 0, 0, wheel).rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    box(0.16, 1.75, 0.2, 0x6e4630, 8.4 + side * 1.48, 0.88, 105.5);
  }
  wall(8.4, 105.5, 2.8, 1.1);
  for (const [x, z] of [[-8.3, 106], [8.5, 126.5], [-8.5, 121]]) {
    rod(0.15, 0.22, 1.8, 0x6b4a32, x, 0.9, z); ball(1.1, 0x55853a, x, 2.4, z); wall(x, z, 0.4, 0.4);
    for (let i = 0; i < 12; i++) ball(0.11, 0xf08a2a, x + Math.cos(i * 2.4) * 0.95, 2 + (i % 4) * 0.3, z + Math.sin(i * 2.4) * 0.95);
  }
  for (let i = 0; i < 18; i++) {
    const x = -9.4 + (i % 3) * 0.58, z = 107.5 + Math.floor(i / 3) * 2.05;
    const height = 3.1 + (i % 4) * 0.48;
    for (let segment = 0; segment < 4; segment++) {
      const y = (segment + 0.5) * height / 4;
      rod(0.075 - segment * 0.008, 0.09 - segment * 0.008, height / 4 + 0.03,
        segment % 2 ? 0x5d8a3a : 0x6f9d43, x, y, z);
      if (segment > 0) rod(0.105 - segment * 0.008, 0.105 - segment * 0.008, 0.07, 0x9cbd5a, x, segment * height / 4, z);
    }
    for (let leaf = 0; leaf < 4; leaf++) {
      const angle = leaf * Math.PI / 2 + (i % 2) * 0.35;
      const blade = ball(0.085, 0x4f7f36, x + Math.cos(angle) * 0.22, height - 0.35, z + Math.sin(angle) * 0.22);
      blade.scale.set(3.4, 0.38, 0.62);
      blade.rotation.y = -angle;
      blade.rotation.z = Math.cos(angle) * -0.3;
    }
  }
  rod(0.04, 0.04, 1.2, 0x8a6240, -0.9 - 0.2, 0.6, 118.2); box(0.9, 0.08, 0.08, 0x8a6240, -1.1, 0.9, 118.2);
  box(0.4, 0.45, 0.2, 0x3f5f8a, -1.1, 0.8, 118.2); ball(0.18, 0xf3e3c3, -1.1, 1.25, 118.2); cone(0.36, 0.25, 0xe2c477, -1.1, 1.47, 118.2);

  buildCountry(stage);

  // ===== 畑 =====
  const plots = save.plots.map((_, i) => {
    const x = -6 + (i % 3) * 1.6, z = 108.5 + Math.floor(i / 3) * 2.2;
    box(1.3, 0.09, 1.6, 0x6b4a32, x, 0.045, z);
    for (const dx of [-0.35, 0.35]) box(0.3, 0.05, 1.5, 0x7d5a3c, x + dx, 0.1, z);
    return { x, z, plants: null, shown: '' };
  });
  function grow(i) {                                          // 時間がたつと大きくなる
    const plot = plots[i], data = save.plots[i];
    const rate = data ? Math.min(1, (Date.now() - data.at) / (CROPS[data.id].sec * 1000)) : 0;
    const state = data ? `${data.id}${Math.floor(rate * 3)}` : '';
    if (state === plot.shown) return rate;
    plot.shown = state;
    if (plot.plants) {
      stage.remove(plot.plants);
      plot.plants.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
    }
    plot.plants = null;
    if (!data) return 0;
    const g = plot.plants = new THREE.Group();
    g.position.set(plot.x, 0.12, plot.z);
    stage.add(g);
    crop(g, data.id, Math.floor(rate * 3));
    return rate;
  }

  // ===== 画面 =====
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;padding:11px 16px;margin:4px;font-size:14px;white-space:pre-line;';
  const action = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:225px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;');
  const overlay = make('div', game, 'position:absolute;inset:0;z-index:9;display:none;overflow-y:auto;background:rgba(16,24,40,.95);color:#fff;text-align:center;padding:70px 14px 24px;touch-action:pan-y;');
  const note = make('div', game, 'position:absolute;left:50%;top:230px;transform:translateX(-50%);z-index:12;display:none;width:min(80%,300px);padding:10px;background:rgba(0,0,0,.7);color:#fff;text-align:center;border-radius:14px;');
  const fade = make('div', game, 'position:absolute;inset:0;z-index:12;display:none;align-items:center;justify-content:center;background:#2f4a2a;color:#fff;font-size:20px;');
  let near = null, open = false, ride = null, timer = 0, moved = false, noteTime = 0;
  const say = (text) => { note.textContent = text; note.style.display = 'block'; noteTime = 3; };
  const close = () => { open = false; overlay.style.display = 'none'; };
  function panel(title) {
    open = true;
    onOpen();
    overlay.style.display = 'block';
    overlay.replaceChildren();
    make('h2', overlay, 'margin-bottom:10px;', title);
    make('p', overlay, 'margin-bottom:8px;', Object.entries(CROPS).map(([id, c]) => `${c.icon}${save.stock[id] || 0}`).join('　'));
  }
  const button = (label, run, disabled) => {
    const b = make('button', make('div', overlay, ''), BUTTON, label);
    b.disabled = !!disabled;
    b.addEventListener('click', run);
  };
  function seeds(i) {
    panel('種をまく');
    for (const [id, c] of Object.entries(CROPS)) {
      button(`${c.icon} ${c.name}　🪙${c.seed}（${c.sec / 60}分で収穫）`, () => {
        if (!spend(c.seed)) { say('コインが足りないよ'); return; }
        save.plots[i] = { id, at: Date.now() };
        store(); close(); say(`${c.name}の種をまいた`);
      });
    }
    button('やめる', close);
  }
  function kitchen(message = '何を作る？') {
    panel('🍳 キッチン');
    make('p', overlay, 'margin:8px;', message);
    for (const [name, icon, need] of RECIPES) {
      const list = Object.entries(need);
      button(`${icon} ${name}（${list.map(([id, n]) => CROPS[id].icon + n).join(' ')}）`, () => {
        for (const [id, n] of list) save.stock[id] -= n;
        store(); achieve('cook');
        kitchen(`${icon} ${name}ができた！ いただきます 😋`);
      }, list.some(([id, n]) => (save.stock[id] || 0) < n));
    }
    button('とじる', close);
  }
  function market(message = '野菜を買い取るよ！') {
    panel('🥕 八百屋');
    make('p', overlay, 'margin:8px;', message);
    for (const [id, c] of Object.entries(CROPS)) {
      const n = save.stock[id] || 0;
      if (n) button(`${c.icon} ${c.name} ×${n}　ぜんぶ売る 🪙${n * c.sell}`, () => {
        save.stock[id] = 0;
        store(); addCoins(n * c.sell); achieve('vegSale');
        market(`${n * c.sell}コインで買い取ったよ`);
      });
    }
    button('とじる', close);
  }
  function use() {
    if (!near || open || ride) return;
    if (near === 'toFarm' || near === 'toTown') {
      ride = near; timer = 0; moved = false;
      onOpen();
      fade.textContent = ride === 'toFarm' ? '🚃 ガタンゴトン… 田舎へ' : '🚃 ガタンゴトン… 街へ';
      fade.style.display = 'flex';
    } else if (near === 'kitchen') kitchen();
    else if (near === 'market') market();
    else {
      const i = near.plot, data = save.plots[i];
      if (!data) { seeds(i); return; }
      if (grow(i) < 1) { say(`${CROPS[data.id].name}はあと${Math.ceil(CROPS[data.id].sec - (Date.now() - data.at) / 1000)}秒`); return; }
      save.stock[data.id] = (save.stock[data.id] || 0) + 2;
      save.got[data.id] = true;
      save.plots[i] = null;
      store(); achieve('harvest');
      if (Object.keys(save.got).length >= Object.keys(CROPS).length) achieve('allCrop');
      say(`${CROPS[data.id].name}を2つ収穫した！`);
    }
  }
  action.addEventListener('click', use);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) use(); });

  const at = (p, spot, r) => Math.hypot(p.x - spot.x, p.z - spot.z) < r;
  function update(delta, p, height, playing) {
    noteTime -= delta;
    if (noteTime <= 0) note.style.display = 'none';
    stage.visible = height > 50;
    if (stage.visible) { wheel.rotation.z += delta * 0.8; plots.forEach((_, i) => grow(i)); achieve('farmTrip'); }
    if (ride) {
      timer += delta;
      if (timer > 1 && !moved) {
        moved = true;
        teleport(ride === 'toFarm' ? { x: 0, y: Y + 0.3, z: 102.4, angle: 0 } : { x: 18, y: 0.3, z: -21.1, angle: 0 });
      }
      if (timer > 2.2) { ride = null; fade.style.display = 'none'; }
    }
    near = null;
    let label = '';
    if (playing && !open && !ride) {
      if (stage.visible) {
        const i = plots.findIndex((q) => Math.abs(p.x - q.x) < 0.75 && Math.abs(p.z - q.z) < 0.9);
        if (p.z < 101.8) { near = 'toTown'; label = '🚃 電車で街へもどる'; }
        else if (i >= 0) {
          near = { plot: i };
          const data = save.plots[i];
          label = !data ? '🌱 種をまく' : grow(i) >= 1 ? `🧺 ${CROPS[data.id].name}を収穫` : '👀 育ちぐあいを見る';
        }
      } else if (p.z < -20.8 && p.z > -22.8 && Math.abs(p.x - 18) < 10 && height < 0.6) { near = 'toFarm'; label = '🚃 電車で田舎へ行く'; }
      else if (height < 0.3 && at(p, KITCHEN, 1)) { near = 'kitchen'; label = '🍳 料理する'; }
      else if (height < 0.5 && at(p, GREENGROCER, 1.6)) { near = 'market'; label = '🥕 野菜を売る'; }
    }
    action.style.display = near ? 'block' : 'none';
    if (near) action.textContent = label;
  }
  return { update, isActive: () => open || ride !== null };
}
