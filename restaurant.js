import { buildRestaurantLook } from './restaurantlook.js';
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
  // ===== 建物（見た目は restaurantlook.js） =====
  const updateLook = buildRestaurantLook(scene, AT);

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
    // レストラン側の在庫を先に使い、不足分だけマートの在庫から使う
    const own = Math.min(n, pantry[id] || 0);
    pantry[id] = (pantry[id] || 0) - own;
    if (own) save(PANTRY, JSON.stringify(pantry));
    if (n > own) return pc.kitchenUse(id, n - own);
    return true;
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
    updateLook(p);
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
