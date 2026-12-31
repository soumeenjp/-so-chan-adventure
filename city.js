// 都市ステージ（高さ100）と、ショッピングセンター館内（高さ120）
import * as THREE from 'three';
import { block, surface, cameraBlockers } from './map.js';
import { decorate } from './citydecor.js';

const Y = 100, M = 120, KEY = 'sochan-city';
const FOODS = { milk: ['🥛', '牛乳', 4], cheese: ['🧀', 'チーズ', 7], rice: ['🍚', 'お米', 5] };
const WEAR = { phones: ['🎧', 'ヘッドホン', 60], pack: ['🎒', 'リュック', 90], tie: ['👔', 'ネクタイ', 40] };

export function createCity({ scene, game, teleport, onOpen, spend, achieve }) {
  let save = { food: {}, owned: [], on: [] };
  try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* 保存なし */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 保存できない */ } };

  const materials = {};
  const mat = (c) => materials[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
  const box = (p, w, h, d, c, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof c === 'number' ? mat(c) : c);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    p.add(m);
    return m;
  };
  const camBlock = (m) => { m.updateMatrixWorld(true); cameraBlockers.push(m); };
  const wall = (x, z, w, d, y = Y, h = 6) => block(x, z, w, d, false, y - 0.5, y + h);
  const sign = (p, text, w, x, y, z, bg = '#23394d') => {
    const c = Object.assign(document.createElement('canvas'), { width: 512, height: 96 });
    const t = c.getContext('2d');
    t.fillStyle = bg; t.fillRect(0, 0, 512, 96);
    t.fillStyle = '#fff'; t.font = 'bold 52px sans-serif'; t.textAlign = 'center';
    t.fillText(text, 256, 66, 490);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.19),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    p.add(m);
  };

  // ===== 街 =====
  const city = new THREE.Group();
  city.visible = false;
  scene.add(city);
  box(city, 92, 0.1, 60, 0x8f9296, 0, Y - 0.05, 114);
  surface(0, 113.5, 92, 47, Y, Y, false, Y - 0.2);
  box(city, 6, 0.02, 30, 0x45464c, 0, Y + 0.01, 113);
  for (let z = 100; z < 126; z += 3) box(city, 0.15, 0.01, 1.4, 0xf2c230, 0, Y + 0.025, z);
  for (let x = -2.5; x <= 2.5; x++) box(city, 0.5, 0.01, 2, 0xffffff, x, Y + 0.026, 108);
  for (const s of [-1, 1]) wall(s * 32, 113.5, 0.4, 47);
  wall(0, 91, 66, 0.4); wall(0, 136, 66, 0.4);

  // 高層ビル（窓は絵で作る）
  const windows = (color, floors) => {
    const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
    const t = c.getContext('2d');
    t.fillStyle = color; t.fillRect(0, 0, 64, 64);
    t.fillStyle = '#d8f0ff'; for (const x of [6, 38]) t.fillRect(x, 12, 20, 36);
    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(4, floors);
    map.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map, roughness: 0.3, metalness: 0.15, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.18 });
  };
  const COLORS = ['#3f5f8a', '#6a7480', '#2f6f78', '#8a6a60'];
  let n = 0;
  for (const x of [-24, -16, -8, 8, 16, 24]) for (const z of [106, 115, 124]) {
    const h = 8 + (n * 7) % 13;
    camBlock(box(city, 4.6, h, 4.6, windows(COLORS[n % 4], Math.round(h)), x, Y + h / 2, z));
    box(city, 4.9, 0.3, 4.9, 0xd8dde2, x, Y + h + 0.15, z);
    wall(x, z, 4.7, 4.7);
    n++;
  }

  // 大きな駅（ホーム、7両の電車、アーチ屋根、時計）
  box(city, 70, 0.04, 2, 0x6b4a32, 0, Y + 0.02, 94);
  for (let i = -3; i <= 3; i++) {
    box(city, 3.7, 1.5, 1.6, 0xd8dde2, i * 3.9, Y + 1, 94);
    box(city, 3.72, 0.25, 1.62, 0x2467a8, i * 3.9, Y + 0.65, 94);
    box(city, 2.8, 0.5, 1.63, 0x86b8d6, i * 3.9, Y + 1.25, 94);
  }
  wall(0, 94, 27.5, 1.7);
  box(city, 36, 0.3, 4.4, 0xb9b4aa, 0, Y + 0.15, 97.2);
  surface(0, 97.2, 36, 4.4, Y + 0.3, Y + 0.3, false, Y);
  for (let x = -16; x <= 16; x += 8) {
    box(city, 0.25, 5, 0.25, 0x3d5a55, x, Y + 2.5, 98.8);
    wall(x, 98.8, 0.3, 0.3);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.14, 8, 32, Math.PI), mat(0xf4efe2));
    arch.rotation.y = Math.PI / 2;
    arch.position.set(x, Y + 4.6, 95.6);
    city.add(arch);
  }
  box(city, 36, 0.25, 4, 0x2467a8, 0, Y + 8.3, 95.6);
  sign(city, '🚉 そうちゃんシティ駅', 9, 0, Y + 5.3, 98.9, '#2f6f66');

  // ショッピングセンター外観
  camBlock(box(city, 16, 6, 6, 0xf1e3c4, 0, Y + 3, 130));
  wall(0, 130, 16, 6);
  box(city, 3, 2.4, 0.1, 0x86b8d6, 0, Y + 1.2, 126.95);
  sign(city, '🛍 そうちゃんモール', 9, 0, Y + 4.2, 126.6, '#a8432f');

  // ===== 館内（1階: スーパー / 2階: アパレル） =====
  const mall = new THREE.Group();
  mall.visible = false;
  scene.add(mall);
  box(mall, 20, 0.1, 20, 0xe8e2d4, 0, M - 0.05, 110);
  surface(0, 110, 20, 20, M, M, false, M - 0.2);
  for (const [x, z, w, d] of [[0, 100, 20, 0.2], [0, 120, 20, 0.2], [-10, 110, 0.2, 20], [10, 110, 0.2, 20]]) {
    camBlock(box(mall, w, 6, d, 0xf6dfc0, x, M + 3, z));
    wall(x, z, w, d, M, 7);
  }
  camBlock(box(mall, 20, 0.2, 8, 0xc99a66, 0, M + 2.9, 104));
  surface(0, 104, 20, 8, M + 3, M + 3, false, M + 2.8);
  box(mall, 14.4, 0.8, 0.1, 0x86b8d6, -2.8, M + 3.4, 108);
  wall(-2.8, 108, 14.4, 0.15, M + 3, 1);
  // エスカレーター（左がのぼり、右がくだり）
  const ESC = [{ x: 5.4, dir: -1 }, { x: 8.2, dir: 1 }], steps = [];
  for (const e of ESC) {
    surface(e.x, 111, 1.8, 6, M, M + 3, false, M).alongZ = true;
    for (const s of [-0.95, 0.95]) box(mall, 0.08, 0.3, 6.7, 0x2c3034, e.x + s, M + 1.8, 111).rotation.x = Math.atan(0.5);
    for (let i = 0; i < 16; i++) steps.push({ m: box(mall, 1.7, 0.06, 0.34, i % 2 ? 0x8d9296 : 0x6d6e72, e.x, M, 111), dir: e.dir, i });
  }
  // 商品棚と服
  for (const [i, x] of [-7, -3.5, 0].entries()) {
    box(mall, 1, 1, 3.6, 0x8a6240, x, M + 0.5, 104.5);
    wall(x, 104.5, 1, 3.6, M, 1.2);
    for (let k = 0; k < 8; k++) box(mall, 0.7, 0.3, 0.3, [0xfbf8f1, 0xf2c230, 0xd9b98c][i], x, M + 1.15, 103 + k * 0.43);
    box(mall, 1.8, 0.08, 0.08, 0x2c3034, x, M + 4.3, 102);
    for (let k = 0; k < 5; k++) box(mall, 0.25, 0.7, 0.5, [0xe85d75, 0x3f78b5, 0x4f9a63, 0xf2c230, 0x7b5aa6][(k + i) % 5], x - 0.7 + k * 0.35, M + 3.9, 102);
  }
  sign(mall, '🛒 スーパーマーケット（1階）', 6, -3.5, M + 2.35, 100.75, '#2f7a5a');
  sign(mall, '👕 アパレルショップ（2階）', 6, -3.5, M + 5.2, 100.15, '#6a4a8a');

  const animate = decorate(city, mall, Y, M);

  // ===== アクセサリー =====
  const parts = {};
  const refresh = () => { for (const id in parts) parts[id].forEach((m) => { m.visible = save.on.includes(id); }); };
  function dressUp(cat) {
    cat.updateMatrixWorld(true);
    const put = (id, bone, geometry, color, x, y, z) => {
      const m = new THREE.Mesh(geometry, mat(color));
      m.position.set(x, y, z);
      cat.add(m);
      cat.updateMatrixWorld(true);
      (cat.getObjectByName(bone) || cat).attach(m);
      (parts[id] ||= []).push(m);
    };
    put('phones', 'head', new THREE.TorusGeometry(0.36, 0.03, 8, 32, Math.PI), 0x2c3034, 0, 1.6, 0.9);
    for (const s of [-1, 1]) put('phones', 'head', new THREE.SphereGeometry(0.11, 16, 12).scale(0.6, 1, 1), 0xe0433a, s * 0.36, 1.6, 0.9);
    put('pack', 'body', new THREE.BoxGeometry(0.46, 0.34, 0.5), 0x3f78b5, 0, 1.5, 0);
    put('pack', 'body', new THREE.BoxGeometry(0.34, 0.12, 0.3), 0xf2c230, 0, 1.7, 0);
    put('tie', 'neck', new THREE.ConeGeometry(0.08, 0.34, 4).rotateX(Math.PI), 0x2467a8, 0, 0.9, 0.92);
    put('tie', 'neck', new THREE.SphereGeometry(0.045, 10, 8), 0x1f3f66, 0, 1.08, 0.91);
    refresh();
  }

  // ===== 画面 =====
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;padding:11px 16px;margin:4px;font-size:15px;';
  const FLOAT = BUTTON + 'position:absolute;left:50%;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;';
  const action = make('button', game, FLOAT);
  const exit = make('button', game, FLOAT + 'top:76px;z-index:8;', '🚪 モールから出る');
  const overlay = make('div', game, 'position:absolute;inset:0;z-index:9;display:none;overflow-y:auto;background:rgba(16,24,40,.95);color:#fff;text-align:center;padding:70px 14px 24px;touch-action:pan-y;');
  const fade = make('div', game, 'position:absolute;inset:0;z-index:12;display:none;align-items:center;justify-content:center;background:#14231f;color:#fff;font-size:20px;');
  let near = null, open = false, ride = null, timer = 0, moved = false, time = 0;

  function shop(type, message = 'いらっしゃいませ！') {
    open = true;
    overlay.style.display = 'block';
    overlay.replaceChildren();
    make('h2', overlay, 'margin-bottom:8px;', type === 'food' ? '🛒 スーパーマーケット' : '👕 アパレルショップ');
    make('p', overlay, 'margin:8px;', message);
    for (const [id, [icon, name, price]] of Object.entries(type === 'food' ? FOODS : WEAR)) {
      const owned = type === 'wear' && save.owned.includes(id);
      const state = type === 'food' ? `🪙${price}（持ち${save.food[id] || 0}）` : !owned ? `🪙${price}` : save.on.includes(id) ? 'はずす' : 'つける';
      make('button', make('div', overlay, ''), BUTTON, `${icon} ${name}　${state}`).addEventListener('click', () => {
        if (!owned && !spend(price)) return shop(type, 'コインが足りないよ');
        if (type === 'food') save.food[id] = (save.food[id] || 0) + 1;
        else {
          if (!owned) { save.owned.push(id); achieve('shop'); }
          save.on = save.on.includes(id) ? save.on.filter((v) => v !== id) : [...save.on, id];
          refresh();
        }
        store();
        shop(type, `${name}${owned ? 'を着がえた' : 'を買った'}！`);
      });
    }
    make('button', overlay, BUTTON, 'とじる').addEventListener('click', () => { open = false; overlay.style.display = 'none'; });
  }

  const LABEL = { go: '🏙 電車で都市へ行く', back: '🚃 電車で街へもどる', enter: '🛍 モールに入る', food: '🛒 食材を買う', wear: '👕 アクセサリーを見る' };
  function use() {
    if (!near || open || ride) return;
    if (near === 'go' || near === 'back') {
      ride = near; timer = 0; moved = false;
      onOpen();
      fade.textContent = `🚃 ガタンゴトン… ${near === 'go' ? '都市' : '街'}へ`;
      fade.style.display = 'flex';
    } else if (near === 'enter') teleport({ x: 0, y: M, z: 117.5, angle: Math.PI });
    else { onOpen(); shop(near); }
  }
  action.addEventListener('click', use);
  exit.addEventListener('click', () => teleport({ x: 0, y: Y, z: 125, angle: Math.PI }));
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) use(); });

  function update(delta, p, height, playing) {
    time += delta;
    if (city.visible) animate(time);
    city.visible = height > 95 && height < 115;
    mall.visible = height > 115;
    if (city.visible) achieve('city');
    if (mall.visible) {
      for (const s of steps) {                                   // 段を動かす
        const t = (((s.i / 16 + s.dir * time * 0.13) % 1) + 1) % 1;
        s.m.position.set(ESC[s.dir < 0 ? 0 : 1].x, M + 3 - t * 3 - 0.03, 108 + t * 6);
      }
      for (const e of ESC) {                                     // 乗っていると運ばれる
        const on = Math.abs(p.x - e.x) < 0.9 && p.z > 108 && p.z < 114 && Math.abs(height - M - (114 - p.z) / 2) < 0.15;
        if (on && playing) p.z += e.dir * 0.8 * delta;
      }
    }
    if (ride) {
      timer += delta;
      if (timer > 1 && !moved) {
        moved = true;
        teleport(ride === 'go' ? { x: 2, y: Y + 0.3, z: 98, angle: 0 } : { x: 18, y: 0.3, z: -21.1, angle: 0 });
      }
      if (timer > 2.2) { ride = null; fade.style.display = 'none'; }
    }
    near = null;
    if (playing && !open && !ride) {
      if (height < 0.6 && Math.abs(p.x - 18) < 10 && p.z > -22.8 && p.z < -20.8) near = 'go';
      else if (city.visible && p.z < 99.4 && Math.abs(p.x) < 18) near = 'back';
      else if (city.visible && Math.abs(p.x) < 2 && p.z > 125.3) near = 'enter';
      else if (mall.visible && height < M + 0.5 && p.x < 1.5 && p.z < 108) near = 'food';
      else if (mall.visible && height > M + 2.5 && p.x < 1.5 && p.z < 104) near = 'wear';
    }
    exit.style.display = playing && mall.visible && !open ? 'block' : 'none';
    action.style.display = near ? 'block' : 'none';
    action.style.bottom = near === 'go' ? '335px' : '170px';     // 駅の他のボタンと重ねない
    if (near) action.textContent = LABEL[near];
  }

  return {
    update, dressUp,
    isActive: () => open || ride !== null,
    has: (id) => id in FOODS,
    count: (id) => save.food[id] || 0,
    use: (id, n) => { save.food[id] -= n; store(); },
  };
}
