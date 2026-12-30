// 街のレストラン: キッチンで料理、クエストでコイン
import * as THREE from 'three';
import { block } from './map.js';

const AT = { x: -34, z: -16 };
const KEY = 'sochan-quest';
const NAMES = { komatsuna: '🥬', carrot: '🥕', tomato: '🍅', pumpkin: '🎃', bean: '🫘', potato: '🥔', onion: '🧅', meat: '🥩', egg: '🥚', fish: '🐟' };
const TOOLS = { pan: 'フライパン', pot: '鍋' };
// [名前, 材料, 道具, 報酬コイン, 難易度]
const RECIPES = [
  ['おひたし', { komatsuna: 2 }, null, 8, 1],
  ['豆サラダ', { bean: 2, tomato: 1 }, null, 25, 1],
  ['目玉焼き', { egg: 2 }, 'pan', 15, 2],
  ['魚のムニエル', { fish: 1, onion: 1 }, 'pan', 35, 2],
  ['オムレツ', { egg: 2, onion: 1, tomato: 1 }, 'pan', 40, 2],
  ['肉じゃが', { meat: 1, potato: 2, onion: 1, carrot: 1 }, 'pot', 70, 3],
  ['海と畑のスープ', { fish: 2, tomato: 1, onion: 1, bean: 1 }, 'pot', 80, 3],
  ['かぼちゃシチュー', { pumpkin: 1, meat: 1, onion: 1, potato: 1 }, 'pot', 90, 3],
];

export function createRestaurant({ scene, game, farm, shops, pc, onOpen, achieve }) {
  const add = (w, h, d, color, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
    m.position.set(AT.x + x, y, AT.z + z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  };
  const solid = (w, h, d, color, x, z) => { add(w, h, d, color, x, h / 2, z); block(AT.x + x, AT.z + z, w, d); };
  add(8, 0.02, 6, 0xc99a66, 0, 0.012, 0);                       // 床
  solid(8, 1.2, 0.2, 0xf6dfc0, 0, -3);                          // 壁（南に入口）
  for (const s of [-1, 1]) { solid(0.2, 1.2, 6, 0xf6dfc0, s * 4, 0); solid(3, 1.2, 0.2, 0xf6dfc0, s * 2.5, 3); }
  solid(3.2, 0.75, 0.7, 0xd9d4ca, 0, -2.4);                     // 調理台
  for (const x of [-0.8, 0.2]) add(0.4, 0.04, 0.4, 0x25272c, x, 0.77, -2.4);
  for (const x of [-2.4, 2.4]) solid(1, 0.5, 1, 0x8a5c3a, x, 0.6);
  for (const s of [-1, 1]) add(0.15, 2, 0.15, 0x8a3b2f, s * 1.1, 1, 3);
  const c = Object.assign(document.createElement('canvas'), { width: 512, height: 96 });
  const t = c.getContext('2d');
  t.fillStyle = '#8a3b2f'; t.fillRect(0, 0, 512, 96);
  t.fillStyle = '#fff'; t.font = 'bold 52px sans-serif'; t.textAlign = 'center';
  t.fillText('🍽 そうちゃん食堂', 256, 66);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.45), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
  sign.position.set(AT.x, 2.1, AT.z + 3);
  scene.add(sign);

  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;padding:11px 14px;margin:4px;font-size:14px;white-space:pre-line;';
  const start = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;', '🍳 キッチンを使う');
  const overlay = make('div', game, 'position:absolute;inset:0;z-index:9;display:none;overflow-y:auto;background:rgba(16,24,40,.95);color:#fff;text-align:center;padding:70px 14px 24px;touch-action:pan-y;');
  let open = false, near = false;
  let quest = null;
  try { quest = localStorage.getItem(KEY); } catch { /* 保存なし */ }
  const setQuest = (name) => { quest = name; try { localStorage.setItem(KEY, name || ''); } catch { /* 保存できない */ } };

  const have = (id) => id === 'fish' ? shops.fishCount() : id === 'meat' || id === 'egg' ? pc.count(id) : farm.count(id);
  const use = (id, n) => id === 'fish' ? shops.takeFish(n) : id === 'meat' || id === 'egg' ? pc.use(id, n) : farm.use(id, n);

  function page(message) {
    overlay.replaceChildren();
    make('h2', overlay, 'margin-bottom:8px;', '🍽 そうちゃん食堂');
    make('p', overlay, 'margin:6px;', message);
    make('p', overlay, 'font-size:13px;', Object.entries(NAMES).map(([id, icon]) => icon + have(id)).join(' '));
    for (const [name, need, tool, reward, level] of RECIPES) {
      const list = Object.entries(need);
      const noTool = tool && !pc.count(tool);
      const row = make('div', overlay, 'margin:8px auto;max-width:340px;border:1px solid #d9b98c;border-radius:12px;padding:6px;');
      make('p', row, '', name + ' ' + '★'.repeat(level) + '　' + list.map(([id, n]) => NAMES[id] + n).join(' ') + (tool ? '　' + TOOLS[tool] : ''));
      const cook = make('button', row, BUTTON, noTool ? TOOLS[tool] + 'が必要' : '作る');
      cook.disabled = noTool || list.some(([id, n]) => have(id) < n);
      cook.addEventListener('click', () => {
        for (const [id, n] of list) use(id, n);
        achieve('cook');
        if (quest !== name) return page(name + 'ができた！ いただきます 😋');
        pc.addCoins(reward);
        setQuest('');
        page('クエスト達成！ ' + reward + 'コインゲット！');
      });
      const order = make('button', row, BUTTON, quest === name ? '受注中' : '依頼を受ける 🪙' + reward);
      order.disabled = !!quest;
      order.addEventListener('click', () => { setQuest(name); page(name + 'の依頼を受けたよ'); });
    }
    if (quest) make('button', overlay, BUTTON, '依頼をやめる').addEventListener('click', () => { setQuest(''); page('依頼をやめたよ'); });
    make('button', overlay, BUTTON, 'とじる').addEventListener('click', () => { open = false; overlay.style.display = 'none'; });
  }
  function begin() {
    if (!near || open) return;
    open = true;
    onOpen();
    overlay.style.display = 'block';
    page('何を作る？（依頼は1つずつ）');
  }
  start.addEventListener('click', begin);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) begin(); });
  function update(p, height, playing) {
    near = playing && !open && height < 0.5 && Math.hypot(p.x - AT.x, p.z - AT.z + 1.6) < 1.2;
    start.style.display = near ? 'block' : 'none';
  }
  return { update, isOpen: () => open };
}
