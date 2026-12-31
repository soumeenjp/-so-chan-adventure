// メインストリートのレストラン: 看板でクエストを受注、キッチンで料理
import * as THREE from 'three';
import { block, cameraBlockers } from './map.js';

const AT = { x: 40, z: -9.2 };          // 入口は南（大通り側）
const KEY = 'sochan-quest', PANTRY = 'sochan-pantry';
const NAMES = { komatsuna: '🥬', carrot: '🥕', tomato: '🍅', pumpkin: '🎃', bean: '🫘', potato: '🥔', onion: '🧅', meat: '🥩', egg: '🥚', fish: '🐟', milk: '🥛', cheese: '🧀', rice: '🍚' };
const TOOLS = { pan: 'フライパン', pot: '鍋' };
// この店で買えるもの [id, 名前, 値段]
const GOODS = [['meat', '🥩 お肉', 8], ['egg', '🥚 たまご', 3], ['pan', '🍳 フライパン', 30], ['pot', '🍲 鍋', 40]];
// [名前, 材料, 道具, 報酬コイン, 難易度]
const RECIPES = [
  ['チーズオムレツ', { egg: 2, cheese: 1, milk: 1 }, 'pan', 50, 2],
  ['クリームシチュー', { milk: 2, meat: 1, potato: 1, carrot: 1 }, 'pot', 85, 3],
  ['海鮮ドリア', { rice: 1, fish: 1, cheese: 1, milk: 1 }, 'pan', 75, 3],
  ['おひたし', { komatsuna: 2 }, null, 8, 1],
  ['豆サラダ', { bean: 2, tomato: 1 }, null, 25, 1],
  ['目玉焼き', { egg: 2 }, 'pan', 15, 2],
  ['魚のムニエル', { fish: 1, onion: 1 }, 'pan', 35, 2],
  ['オムレツ', { egg: 2, onion: 1, tomato: 1 }, 'pan', 40, 2],
  ['肉じゃが', { meat: 1, potato: 2, onion: 1, carrot: 1 }, 'pot', 70, 3],
  ['海と畑のスープ', { fish: 2, tomato: 1, onion: 1, bean: 1 }, 'pot', 80, 3],
  ['かぼちゃシチュー', { pumpkin: 1, meat: 1, onion: 1, potato: 1 }, 'pot', 90, 3],
];

export function createRestaurant({ scene, game, farm, shops, pc, city, onOpen, achieve }) {
  // ===== 建物 =====
  const materials = {};
  const mat = (color, glow = 0) => materials[`${color}/${glow}`] ||=
    new THREE.MeshStandardMaterial({ color, roughness: 0.7, emissive: color, emissiveIntensity: glow });
  const add = (geometry, color, x, y, z, glow) => {
    const m = new THREE.Mesh(geometry, mat(color, glow));
    m.position.set(AT.x + x, y, AT.z + z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const box = (w, h, d, color, x, y, z, glow) => add(new THREE.BoxGeometry(w, h, d), color, x, y, z, glow);
  const rod = (r1, r2, h, color, x, y, z) => add(new THREE.CylinderGeometry(r1, r2, h, 16), color, x, y, z);
  const ball = (r, color, x, y, z, glow) => add(new THREE.SphereGeometry(r, 12, 9), color, x, y, z, glow);
  const solid = (x, z, w, d) => block(AT.x + x, AT.z + z, w, d);
  const CREAM = 0xf8e8c8, BRICK = 0xa9503c, WOOD = 0x7a4a2c, DARK = 0x2f2a28, WHITE = 0xfffaf0, GREEN = 0x3f6b4a, GOLD = 0xe8b84a;

  for (let i = 0; i < 16; i++) for (let k = 0; k < 12; k++) {          // 市松の床
    box(0.5, 0.02, 0.5, (i + k) % 2 ? 0xd9a873 : 0xb9784a, -3.75 + i * 0.5, 0.012, -2.75 + k * 0.5);
  }
  const wall = (x, z, w, d, h) => {
    cameraBlockers.push(box(w, h, d, CREAM, x, h / 2, z));
    box(w + 0.03, 0.3, d + 0.03, BRICK, x, 0.15, z);
    box(w + 0.08, 0.08, d + 0.08, WOOD, x, h + 0.04, z);
    solid(x, z, w, d);
  };
  wall(0, -3, 8, 0.2, 2);
  for (const s of [-1, 1]) {
    wall(s * 4, 0, 0.2, 6, 2);
    wall(s * 2.55, 3, 2.9, 0.2, 2);
    box(0.9, 0.7, 0.26, 0x9fd0ea, s * 2.55, 1.3, 3, 0.25);          // 正面の窓
    box(0.04, 0.7, 0.28, WHITE, s * 2.55, 1.3, 3);
    box(1.02, 0.07, 0.32, WOOD, s * 2.55, 0.92, 3);
    for (const z of [-3, 0, 3]) box(0.26, 2.15, 0.26, WOOD, s * 4, 1.075, z);
    for (const x of [1.9, 3.2]) {                                       // 正面の花箱
      box(0.9, 0.18, 0.24, WOOD, s * x, 0.45, 3.2);
      for (let k = -3; k <= 3; k++) ball(0.08, [0xe85d75, GREEN, GOLD][(k + 3) % 3], s * x + k * 0.12, 0.6, 3.2);
    }
    box(0.16, 2.6, 0.16, DARK, s * 1.15, 1.3, 3);                       // 入口の柱とランプ
    ball(0.13, 0xffe2a0, s * 1.15, 1.55, 3.18, 0.9);
    box(0.9, 0.7, 0.06, 0x9fd0ea, s * 2.6, 1.35, -2.88, 0.25);          // 奥の窓
    box(0.04, 0.7, 0.08, WHITE, s * 2.6, 1.35, -2.87);
    box(1.02, 0.07, 0.14, WOOD, s * 2.6, 0.97, -2.85);
  }
  for (let i = 0; i < 9; i++) box(0.29, 0.07, 0.8, i % 2 ? WHITE : BRICK, -1.16 + i * 0.29, 2.02, 3.25).rotation.x = 0.35;
  box(0.6, 1.2, 0.5, BRICK, 3.3, 2.5, -3);                              // えんとつ
  box(0.72, 0.1, 0.62, DARK, 3.3, 3.15, -3);

  const picture = (w, h, width, height, draw, x, y, z) => {
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    draw(canvas.getContext('2d'));
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture }));
    m.position.set(AT.x + x, y, AT.z + z);
    scene.add(m);
  };
  const write = (t, s, x, y, size, color) => {
    t.fillStyle = color; t.font = `bold ${size}px sans-serif`; t.textAlign = 'center'; t.fillText(s, x, y);
  };
  box(2.66, 0.6, 0.1, GOLD, 0, 2.45, 3);
  picture(2.5, 0.46, 512, 96, (t) => {
    t.fillStyle = '#5a2a20'; t.fillRect(0, 0, 512, 96);
    write(t, '🍽 そうちゃん食堂', 256, 66, 52, '#fff0c8');
  }, 0, 2.45, 3.06);
  // クエスト看板（奥の壁の左）
  box(1.72, 1.12, 0.08, WOOD, -2.6, 0.95, -2.87);
  picture(1.6, 1, 512, 320, (t) => {
    t.fillStyle = '#3d5a45'; t.fillRect(0, 0, 512, 320);
    write(t, '📋 クエスト看板', 256, 52, 40, '#fff');
    for (let i = 0; i < 6; i++) {
      const x = 24 + (i % 3) * 164, y = 80 + Math.floor(i / 3) * 114;
      t.fillStyle = '#f8e8c8'; t.fillRect(x, y, 144, 98);
      t.fillStyle = '#c7402f'; t.beginPath(); t.arc(x + 72, y + 12, 7, 0, 7); t.fill();
      write(t, ['🥗', '🍳', '🐟', '🥘', '🍲', '🎃'][i], x + 72, y + 72, 44, '#000');
    }
  }, -2.6, 0.95, -2.82);
  // キッチン: 調理台、コンロ、鍋、フード、冷蔵庫
  box(3.2, 0.56, 0.7, GREEN, 0.9, 0.28, -2.45);
  box(3.3, 0.07, 0.78, 0xd9d4ca, 0.9, 0.595, -2.45);
  solid(0.9, -2.45, 3.3, 0.78);
  for (let i = 0; i < 4; i++) box(0.22, 0.03, 0.03, GOLD, -0.3 + i * 0.8, 0.42, -2.08);
  for (const x of [0.5, 1.3]) rod(0.2, 0.2, 0.03, DARK, x, 0.645, -2.45);
  rod(0.17, 0.15, 0.22, 0xc7402f, 0.5, 0.76, -2.45);
  rod(0.2, 0.16, 0.06, DARK, 1.3, 0.68, -2.45);
  box(0.3, 0.03, 0.05, DARK, 1.6, 0.69, -2.45);
  box(1.5, 0.22, 0.55, 0xc9ced2, 0.9, 1.55, -2.65);
  box(0.6, 0.5, 0.3, 0xc9ced2, 0.9, 1.9, -2.75);
  box(0.6, 0.04, 0.4, WOOD, -0.6, 0.65, -2.45);
  for (const [x, c] of [[-0.75, 0xe0433a], [-0.6, 0x4f9a3f], [-0.45, 0xf08a3c]]) ball(0.07, c, x, 0.73, -2.45);
  box(0.7, 1.5, 0.7, WHITE, 3.2, 0.75, -2.45);
  box(0.04, 0.5, 0.05, DARK, 2.95, 0.95, -2.08);
  solid(3.2, -2.45, 0.7, 0.7);
  // 客席
  for (const x of [-2.3, 2.3]) {
    rod(0.55, 0.55, 0.05, WHITE, x, 0.45, 0.7);
    rod(0.57, 0.57, 0.02, BRICK, x, 0.42, 0.7);
    rod(0.07, 0.2, 0.42, WOOD, x, 0.21, 0.7);
    for (const s of [-0.28, 0.28]) rod(0.14, 0.14, 0.02, 0x9fd0ea, x + s, 0.485, 0.7);
    rod(0.05, 0.04, 0.12, GOLD, x, 0.535, 0.7);
    ball(0.07, 0xe85d75, x, 0.65, 0.7);
    solid(x, 0.7, 1, 1);
    for (const s of [-0.85, 0.85]) {
      box(0.34, 0.07, 0.34, WOOD, x + s, 0.26, 0.7);
      box(0.28, 0.24, 0.28, DARK, x + s, 0.12, 0.7);
      box(0.07, 0.42, 0.34, WOOD, x + s * 1.18, 0.48, 0.7);
      solid(x + s, 0.7, 0.34, 0.34);
    }
  }

  // ===== 材料と保存 =====
  let pantry = {}, quest = '';
  try {
    pantry = JSON.parse(localStorage.getItem(PANTRY)) || {};
    quest = localStorage.getItem(KEY) || '';
  } catch { /* 保存なし */ }
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* 保存できない */ } };
  const setQuest = (name) => { quest = name; save(KEY, name); };
  const bought = (id) => GOODS.some((g) => g[0] === id);
  const have = (id) => city.has(id) ? city.count(id) : id === 'fish' ? shops.fishCount()
    : bought(id) ? (pantry[id] || 0) + (pc.count?.(id) || 0) : farm.count(id);
  const consume = (id, n) => {
    if (city.has(id)) return city.use(id, n);
    if (id === 'fish') return shops.takeFish(n);
    if (!bought(id)) return farm.use(id, n);
    const own = Math.min(n, pantry[id] || 0);
    pantry[id] = (pantry[id] || 0) - own;
    save(PANTRY, JSON.stringify(pantry));
    if (n > own) pc.use?.(id, n - own);
  };

  // ===== 画面 =====
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;padding:11px 14px;margin:4px;font-size:14px;';
  const CARD = 'margin:8px auto;max-width:340px;border:1px solid #d9b98c;border-radius:12px;padding:8px;';
  const start = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;');
  const overlay = make('div', game, 'position:absolute;inset:0;z-index:9;display:none;overflow-y:auto;background:rgba(16,24,40,.95);color:#fff;text-align:center;padding:70px 14px 24px;touch-action:pan-y;');
  let open = false, near = null;

  const button = (parent, label, action, disabled = false) => {
    const b = make('button', parent, BUTTON, label);
    b.disabled = disabled;
    b.addEventListener('click', action);
  };
  const close = () => { open = false; overlay.style.display = 'none'; };
  const needs = (need, tool) => Object.entries(need).map(([id, n]) => `${NAMES[id]}${have(id)}/${n}`).join('　') + (tool ? `　${TOOLS[tool]}` : '');

  function page(title, message) {
    const scroll = overlay.scrollTop;
    overlay.replaceChildren();
    make('h2', overlay, 'margin-bottom:8px;', title);
    make('p', overlay, 'margin:6px;', message);
    overlay.scrollTop = scroll;
  }
  function board(message = 'やりたい依頼を1つ選んでね') {
    page('📋 クエスト看板', message);
    for (const [name, need, tool, reward, level] of RECIPES) {
      const card = make('div', overlay, CARD);
      make('p', card, '', `${name} ${'★'.repeat(level)}　🪙${reward}`);
      make('p', card, 'font-size:13px;', needs(need, tool));
      button(card, quest === name ? '受注中' : '受注する',
        () => { setQuest(name); board(`${name}の依頼を受けたよ。キッチンで作ろう`); }, !!quest);
    }
    if (quest) button(overlay, '依頼をやめる', () => { setQuest(''); board('依頼をやめたよ'); });
    button(overlay, 'とじる', close);
  }
  function kitchen(message = quest ? `依頼中: ${quest}` : '何を作る？') {
    page('🍳 キッチン', message);
    for (const [name, need, tool, reward] of RECIPES) {
      const card = make('div', overlay, CARD);
      const noTool = !!tool && !have(tool);
      const short = Object.entries(need).some(([id, n]) => have(id) < n);
      make('p', card, '', (quest === name ? '⭐依頼 ' : '') + name);
      make('p', card, 'font-size:13px;', needs(need, tool));
      button(card, noTool ? `${TOOLS[tool]}が必要` : short ? '材料が足りない' : '作る', () => {
        for (const [id, n] of Object.entries(need)) consume(id, n);
        achieve('cook');
        if (quest !== name) return kitchen(`${name}ができた！ いただきます 😋`);
        pc.addCoins(reward);
        setQuest('');
        kitchen(`クエスト達成！ ${reward}コインゲット！`);
      }, noTool || short);
    }
    make('h3', overlay, 'margin-top:14px;', '材料と道具を買う');
    for (const [id, label, price] of GOODS) {
      const tool = id in TOOLS, owned = tool && have(id) > 0;
      button(overlay, owned ? `${label} 持っている` : `${label} 🪙${price}（持ち${have(id)}）`, () => {
        if (!pc.spend(price)) return kitchen('コインが足りないよ');
        pantry[id] = (pantry[id] || 0) + 1;
        save(PANTRY, JSON.stringify(pantry));
        kitchen(`${label}を買ったよ`);
      }, owned);
    }
    make('div', overlay, '');
    button(overlay, 'とじる', close);
  }

  function begin() {
    if (!near || open) return;
    open = true;
    onOpen();
    start.style.display = 'none';
    overlay.style.display = 'block';
    overlay.scrollTop = 0;
    if (near === 'board') board(); else kitchen();
  }
  start.addEventListener('click', begin);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) begin(); });

  function update(p, height, playing) {
    const x = p.x - AT.x, z = p.z - AT.z;
    near = null;
    if (playing && !open && height < 0.5 && z < -1.2 && z > -2.7) {
      if (x > -3.7 && x < -1.5) near = 'board';
      else if (x > -0.9 && x < 2.7) near = 'kitchen';
    }
    start.style.display = near ? 'block' : 'none';
    if (near) start.textContent = near === 'board' ? '📋 クエスト看板を見る' : '🍳 キッチンで料理する';
  }
  return { update, isOpen: () => open };
}
