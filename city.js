// 都市ステージ（高さ100）と、ショッピングセンター館内（高さ120）
import * as THREE from 'three';
import { block, surface, cameraBlockers } from './map.js';
import { decorate } from './citydecor.js';
import { buildPack } from './dresser.js';
import { buildMall } from './mall.js';
import { FEET, buildFeet } from './tenants.js';

const Y = 100, M = 120, KEY = 'sochan-city';
const FOODS = { milk: ['🥛', '牛乳', 4], cheese: ['🧀', 'チーズ', 7], rice: ['🍚', 'お米', 5] };
const WEAR = { phones: ['🎧', 'ヘッドホン', 60], pack: ['🎒', 'リュック', 90], tie: ['👔', 'ネクタイ', 40] };
Object.assign(WEAR, FEET);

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
    // 駅らしい案内板: 深い青緑＋金の細枠＋読みやすい和文書体
    t.fillStyle = '#f2eee3'; t.fillRect(0, 0, 512, 96);
    t.fillStyle = bg; t.fillRect(7, 7, 498, 82);
    t.strokeStyle = '#d7bd78'; t.lineWidth = 4; t.strokeRect(12, 12, 488, 72);
    t.fillStyle = '#fffaf0'; t.textAlign = 'center'; t.textBaseline = 'middle';
    t.font = '700 48px "Noto Sans JP", "Yu Gothic", sans-serif';
    t.shadowColor = 'rgba(0,0,0,.35)'; t.shadowBlur = 3; t.shadowOffsetY = 2;
    t.fillText(text, 256, 49, 470);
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
    if (z === 124 && Math.abs(x) === 8) continue;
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

  // ショッピングモール（見た目は mall.js）
  const mall = new THREE.Group();
  mall.visible = false;
  scene.add(mall);
  const animate = decorate(city, mall, Y, M);
  const moveMall = buildMall({ city, stage: mall, Y, M });

  // ===== アクセサリー =====
  const parts = {};
  const refresh = () => { for (const id in parts) parts[id].forEach((m) => { m.visible = save.on.includes(id); }); };
  function dressUp(cat, target = parts) {
    cat.updateMatrixWorld(true);
    const put = (id, bone, geometry, color, x, y, z) => {
      const m = new THREE.Mesh(geometry, mat(color));
      m.position.set(x, y, z);
      cat.add(m);
      cat.updateMatrixWorld(true);
      (cat.getObjectByName(bone) || cat).attach(m);
      (target[id] ||= []).push(m);
    };
    put('phones', 'head', new THREE.TorusGeometry(0.36, 0.03, 8, 32, Math.PI), 0x2c3034, 0, 1.6, 0.9);
    for (const s of [-1, 1]) put('phones', 'head', new THREE.SphereGeometry(0.11, 16, 12).scale(0.6, 1, 1), 0xe0433a, s * 0.36, 1.6, 0.9);
    buildPack(put);
    buildFeet(cat, put);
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
    make('h2', overlay, 'margin-bottom:8px;', type === 'food' ? '🛒 スーパーマーケット' : type === 'shoes' ? '👟 靴屋' : '👕 アパレルショップ');
    make('p', overlay, 'margin:8px;', message);
    for (const [id, [icon, name, price]] of Object.entries(type === 'food' ? FOODS : type === 'shoes' ? FEET : WEAR).filter(([id]) => type !== 'wear' || !(id in FEET))) {
      const owned = type !== 'food' && save.owned.includes(id);
      const state = type === 'food' ? `🪙${price}（持ち${save.food[id] || 0}）` : !owned ? `🪙${price}` : save.on.includes(id) ? 'はずす' : 'つける';
      make('button', make('div', overlay, ''), BUTTON, `${icon} ${name}　${state}`).addEventListener('click', () => {
        if (!owned && !spend(price)) return shop(type, 'コインが足りないよ');
        if (type === 'food') save.food[id] = (save.food[id] || 0) + 1;
        else {
          if (!owned) { save.owned.push(id); achieve('shop'); }
          if (id in FEET && !save.on.includes(id)) save.on = save.on.filter((v) => !(v in FEET));
          save.on = save.on.includes(id) ? save.on.filter((v) => v !== id) : [...save.on, id];
          refresh();
        }
        store();
        shop(type, `${name}${owned ? 'を着がえた' : 'を買った'}！`);
      });
    }
    make('button', overlay, BUTTON, 'とじる').addEventListener('click', () => { open = false; overlay.style.display = 'none'; });
  }

  const LABEL = { go: '🚉 ほかの街へ行く', back: '🚉 ほかの街へ行く', enter: '🛍 モールに入る', food: '🛒 食材を買う', wear: '👕 アクセサリーを見る' };
  function use() {
    if (!near || open || ride) return;
    if (near === 'go' || near === 'back') {
      window.dispatchEvent(new CustomEvent('sochan-open-train-menu', {
        detail: { station: near === 'go' ? 'town' : 'city' }
      }));
      return;
    } else if (near === 'enter') teleport({ x: 0, y: M, z: 121, angle: Math.PI });
    else { onOpen(); shop(near); }
  }
  action.addEventListener('click', use);
  exit.addEventListener('click', () => teleport({ x: 0, y: Y, z: 125, angle: Math.PI }));
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) use(); });

  function update(delta, p, height, playing) {
    time += delta;
    if (city.visible) animate(time);
    city.visible = height > 95 && height < 115;
    mall.visible = height > 115 && height < 150;
    if (city.visible) achieve('city');
    if (mall.visible) moveMall(delta, time, p, height, playing);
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
      else if (mall.visible && height < M + 0.5 && p.x > 7) near = 'food';
      else if (mall.visible && height < M + 0.5 && p.x < -7) near = 'wear';
    }
    exit.style.display = playing && mall.visible && !open ? 'block' : 'none';
    // 駅の移動ボタンは train.js の共通メニューに一本化する
    action.style.display = near && near !== 'go' && near !== 'back' ? 'block' : 'none';
    action.style.bottom = near === 'enter' ? '170px' : '225px';
    if (near) action.textContent = LABEL[near];
  }

  return {
    update, dressUp,
    openShoes: () => shop('shoes'),
    outfit: () => ({ owned: save.owned, on: save.on }),
    setOn: (list) => { save.on = list.filter((id) => id in WEAR); store(); refresh(); },
    wardrobe: () => save.owned.filter((id) => WEAR[id]).map((id) => ({
      name: WEAR[id][1],
      on: save.on.includes(id),
      toggle: () => {
        save.on = save.on.includes(id) ? save.on.filter((v) => v !== id) : [...save.on, id];
        store();
        refresh();
      }
    })),
    isActive: () => open || ride !== null,
    has: (id) => id in FOODS,
    count: (id) => save.food[id] || 0,
    use: (id, n) => { save.food[id] -= n; store(); },
  };
}
