// ゲームセンターのガチャと、魚屋の買い取り
import * as THREE from 'three';
import { FISH } from './fishing.js';

const COST = 2;                                   // ガチャ1回のコイン
const PRICE = { medaka: 1, iwashi: 1, aji: 2, saba: 2, kingyo: 3, koi: 4, masu: 4, fugu: 5, unagi: 6, tai: 8, maguro: 12, gold: 50, kisu: 3, kasago: 4, hirame: 9, ika: 6, tako: 7, manbou: 30, hata: 7, katsuo: 8, shiira: 6, kajiki: 10, uzu: 5, jinbe: 40 };
// 部品: [形, 色, x, y, z, 幅, 高さ, 奥行]  形 s:球 b:箱 c:円柱 k:円すい（単位cm）
const eyes = (y, z) => [-1.3, 1.3].flatMap((x) => [['s', 0x222222, x, y, z, 1, 1.2, 0.6], ['s', 0xffffff, x - 0.2, y + 0.3, z + 0.35, 0.35, 0.35, 0.2]]);
const cat = (body) => [['s', body, 0, 3.8, 0, 7, 7.4, 6], ['s', 0xfff6e8, 0, 3.4, 1.8, 4.4, 5, 3], ['s', body, 0, 9.2, 0, 7.6, 6.4, 6.4],
  ...[-1, 1].flatMap((k) => [['k', body, k * 2.4, 12.4, 0, 2.8, 3, 2], ['k', 0xf5b0bc, k * 2.4, 12.2, 0.6, 1.5, 1.8, 1], ['s', body, k * 2, 1.2, 2.8, 2.4, 2, 3], ['s', 0xf59aa8, k * 2.5, 8.2, 2.7, 1.4, 0.8, 0.6]]),
  ['s', 0xfff6e8, 0, 8.1, 2.9, 3, 2, 1.4], ['s', 0xd9668a, 0, 8.6, 3.6, 0.8, 0.6, 0.5], ['s', body, 3.8, 2.2, -2, 2, 2, 4], ['s', body, 4.6, 4, -2.8, 1.8, 3.4, 1.8], ...eyes(9.8, 2.9)];
const SERIES = [
  { name: '冬', color: 0x6fb7e8, items: [
    ['雪だるま', '⛄', [['s', 0xffffff, 0, 4, 0, 8, 8, 8], ['s', 0xffffff, 0, 10, 0, 6, 6, 6], ...eyes(10.8, 2.8), ['k', 0xf08a3c, 0, 9.8, 4, 1.2, 1.2, 3], ['c', 0xc7402f, 0, 13.8, 0, 4, 2.5, 4]]],
    ['サンタねこ', '🎅', [...cat(0xe8a25a), ['k', 0xc7402f, 0, 13.5, 0, 6, 5, 6], ['s', 0xffffff, 0, 16.2, 0, 2.2, 2.2, 2.2], ['c', 0xc7402f, 0, 4, 0, 7.4, 4, 6.4]]],
    ['ツリー', '🎄', [['c', 0x6b4a32, 0, 1.5, 0, 2, 3, 2], ['k', 0x2f7a45, 0, 6, 0, 10, 7, 10], ['k', 0x3f8a55, 0, 10, 0, 8, 6, 8], ['k', 0x4f9a65, 0, 13.5, 0, 5, 5, 5], ['s', 0xf2c230, 0, 16.5, 0, 2.4, 2.4, 2.4], ['s', 0xe0433a, 3, 6, 3, 1.5, 1.5, 1.5]]],
    ['こたつねこ', '🛋', [['b', 0xc4574a, 0, 2.5, 1, 13, 5, 10], ['b', 0x8a5c3a, 0, 5.6, 1, 11, 1.2, 8], ['s', 0xf3ecec, 0, 8.5, -3, 6, 5, 5], ['k', 0xf3ecec, -2, 11.5, -3, 2, 2, 2], ['k', 0xf3ecec, 2, 11.5, -3, 2, 2, 2], ['s', 0xf08a3c, 2, 7.4, 2, 2.6, 2.4, 2.6]]],
  ] },
  { name: 'お正月', color: 0xd9463c, items: [
    ['鏡もち', '🍊', [['b', 0xd8b36a, 0, 1.5, 0, 10, 3, 8], ['s', 0xfbf8f1, 0, 4.8, 0, 10, 4.5, 8], ['s', 0xfbf8f1, 0, 8, 0, 7, 3.6, 6], ['s', 0xf08a3c, 0, 11.3, 0, 4, 3.6, 4], ['b', 0x3f8a45, 0.8, 13.3, 0, 2.4, 0.4, 1.4]]],
    ['門松', '🎍', [['c', 0xc9a873, 0, 3, 0, 9, 6, 9], ['c', 0x5f9a45, 0, 11, 0, 2.4, 11, 2.4], ['c', 0x6faa55, -2.4, 9.5, 1, 2.2, 8, 2.2], ['c', 0x6faa55, 2.4, 8.5, 1, 2.2, 6, 2.2], ['s', 0xe0433a, 0, 6.5, 4.3, 2, 2, 2]]],
    ['だるま', '🔴', [['s', 0xd9463c, 0, 6, 0, 11, 12, 10], ['s', 0xfff0dd, 0, 7.5, 3.8, 7, 6, 3], ...eyes(8, 5.4), ['b', 0xf2c230, 0, 3, 5, 3.5, 2.5, 0.6]]],
    ['招き猫', '🐱', [...cat(0xfbf8f1), ['s', 0xfbf8f1, 4, 9, 1.5, 2.6, 5, 2.6], ['c', 0xd9463c, 0, 6.3, 0, 6, 1, 5.4], ['s', 0xf2c230, 0, 4.5, 3.4, 4, 4.6, 1]]],
  ] },
  { name: '春', color: 0xf29ac0, items: [
    ['桜の木', '🌸', [['c', 0x6b4a32, 0, 4, 0, 2.6, 8, 2.6], ['s', 0xf6b8cc, 0, 11, 0, 10, 8, 9], ['s', 0xf9cbd9, -4, 9, 1, 6, 5, 6], ['s', 0xf29ab8, 4, 9.5, 0, 6, 5, 6]]],
    ['おひなさま', '🎎', [['b', 0xd9463c, 0, 1, 0, 13, 2, 8], ['k', 0x3f5f8a, -3, 5, 0, 6, 6, 5], ['k', 0xd9668a, 3, 5, 0, 6, 6, 5], ['s', 0xfff0dd, -3, 9, 0, 4, 4, 4], ['s', 0xfff0dd, 3, 9, 0, 4, 4, 4], ['b', 0x222222, -3, 11.5, 0, 1.6, 2.5, 1.6], ['s', 0xf2c230, 3, 11.3, 0, 3, 1.4, 2]]],
    ['こいのぼり', '🎏', [['c', 0xd8dde2, -5, 8, 0, 0.8, 16, 0.8], ['s', 0x2a2d35, 0, 13, 0, 10, 3, 2], ['s', 0xd9463c, -0.5, 9, 0, 9, 2.8, 2], ['s', 0x3f78b5, -1, 5, 0, 8, 2.6, 2], ['s', 0xf2c230, -5, 16.5, 0, 2, 2, 2]]],
    ['花見ねこ', '🍡', [...cat(0xf3ecec), ['c', 0x8a6240, 4.5, 6, 2, 0.5, 9, 0.5], ['s', 0xf29ab8, 4.5, 11, 2, 2.4, 2.4, 2.4], ['s', 0xfbf8f1, 4.5, 8.8, 2, 2.4, 2.4, 2.4], ['s', 0x8fc46a, 4.5, 6.6, 2, 2.4, 2.4, 2.4]]],
  ] },
  { name: '夏', color: 0x4fc3b0, items: [
    ['すいか', '🍉', [['s', 0x3f8a45, 0, 5.5, 0, 12, 11, 11], ...[-3, 0, 3].map((x) => ['b', 0x1f4a28, x, 5.5, 5.3, 1, 8, 0.6]), ['c', 0x6b4a32, 0, 11.5, 0, 1, 2, 1]]],
    ['ひまわり', '🌻', [['c', 0x4f8a45, 0, 5, 0, 1.2, 10, 1.2], ['c', 0xc4714a, 0, 1.5, 0, 6, 3, 6], ['s', 0xf6c825, 0, 12, 0, 11, 11, 2], ['s', 0x6b4a32, 0, 12, 1.2, 5, 5, 1.6]]],
    ['かき氷', '🍧', [['c', 0x9fd0ea, 0, 3, 0, 7, 6, 7], ['s', 0xfbf8f1, 0, 8, 0, 9, 7, 9], ['s', 0xe85d75, 0, 10.5, 0, 6, 3.5, 6], ['b', 0xf2c230, 3, 12, 0, 0.7, 6, 0.7]]],
    ['麦わらねこ', '👒', [...cat(0x8d8a82), ['c', 0xe2c477, 0, 12, 0, 11, 0.8, 11], ['c', 0xe2c477, 0, 13.3, 0, 6, 2.5, 6], ['c', 0xc8323c, 0, 12.8, 0, 6.3, 0.9, 6.3]]],
  ] },
];
const load = (key) => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 保存できない */ } };

export function createShops({ scene, game, spend, addCoins, onOpen }) {
  const figures = load('sochan-figures'), basket = load('sochan-basket');
  const shapes = {
    s: new THREE.SphereGeometry(0.5, 24, 18), b: new THREE.BoxGeometry(1, 1, 1),
    c: new THREE.CylinderGeometry(0.5, 0.5, 1, 16), k: new THREE.ConeGeometry(0.5, 1, 16),
  };
  const materials = {};
  const mat = (color) => materials[color] ||= new THREE.MeshStandardMaterial({ color, roughness: 0.25 });
  const part = (parent, [shape, color, x, y, z, w, h, d], unit = 0.01) => {
    const m = new THREE.Mesh(shapes[shape], mat(color));
    m.position.set(x * unit, y * unit, z * unit);
    m.scale.set(w * unit, h * unit, d * unit);
    parent.add(m);
  };
  const figure = (s, i) => {                  // 2段の台座つきフィギュア
    const g = new THREE.Group();
    part(g, ['c', 0x2c3034, 0, 0.2, 0, 13, 0.8, 13]);
    part(g, ['c', SERIES[s].color, 0, 0.9, 0, 12, 0.8, 12]);
    for (const p of SERIES[s].items[i][2]) part(g, p);
    return g;
  };
  let photos = null;
  function photograph() {
    photos = {};
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(256, 256);
    const studio = new THREE.Scene();
    const sun = new THREE.DirectionalLight(0xffffff, 1.8);
    sun.position.set(-1, 2, 2);
    studio.add(sun, new THREE.AmbientLight(0xffffff, 1.2));
    const eye = new THREE.OrthographicCamera(-0.11, 0.11, 0.11, -0.11, 0.1, 5);
    eye.position.set(0.5, 0.45, 2);
    eye.lookAt(0, 0.085, 0);
    SERIES.forEach((series, s) => series.items.forEach((_, i) => {
      const g = figure(s, i);
      studio.add(g);
      renderer.render(studio, eye);
      photos[`${s}-${i}`] = renderer.domElement.toDataURL();
      studio.remove(g);
    }));
    renderer.dispose();
    renderer.forceContextLoss();
  }
  const picture = (parent, key, size, hidden) => {
    if (!photos) photograph();
    const img = make('img', parent, `width:${size}px;height:${size}px;${hidden ? 'filter:brightness(0);opacity:.45;' : ''}`);
    img.src = photos[key];
    return img;
  };
  // そうちゃんの部屋のフィギュア棚（ぬいぐるみ棚の下）
  part(scene, ['b', 0x8a6240, -18.76, 3.06, -10.25, 0.26, 0.04, 2.3], 1);
  const placed = new Set();
  function show(s, i) {
    const key = `${s}-${i}`;
    if (placed.has(key)) return;
    placed.add(key);
    const g = figure(s, i);
    g.position.set(-18.76, 3.08, -11.3 + (s * 4 + i) * 0.14);
    g.rotation.y = Math.PI / 2;
    g.scale.setScalar(0.75);
    scene.add(g);
  }
  SERIES.forEach((series, s) => series.items.forEach((_, i) => { if (figures[`${s}-${i}`]) show(s, i); }));
  // ガチャ台の上の札
  const MACHINES = SERIES.map((series, s) => ({ type: 'gacha', s, x: -10.95, z: 9.6 + s * 0.8 }));
  SERIES.forEach((series, s) => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 64;
    const t = c.getContext('2d');
    t.fillStyle = `#${series.color.toString(16).padStart(6, '0')}`; t.fillRect(0, 0, 128, 64);
    t.fillStyle = '#fff'; t.font = 'bold 28px sans-serif'; t.textAlign = 'center'; t.fillText(series.name, 64, 43);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
    sign.position.set(-10.55, 1.25, MACHINES[s].z);
    sign.rotation.y = -Math.PI / 2;
    scene.add(sign);
  });

  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;padding:12px 18px;margin:4px;font-size:15px;';
  const button = (parent, label, action) => {
    const b = make('button', parent, BUTTON, label);
    b.addEventListener('click', action);
    return b;
  };
  const start = button(game, '', () => use());
  start.style.cssText += 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;';
  const overlay = make('div', game, 'position:absolute;inset:0;z-index:9;display:none;overflow-y:auto;background:rgba(16,24,40,.94);color:#fff;text-align:center;padding:70px 16px 24px;touch-action:pan-y;');
  let open = false, near = null, spinning = 0;

  function page(title, text) {
    overlay.replaceChildren();
    make('h2', overlay, 'margin-bottom:10px;', title);
    return make('p', overlay, 'margin:8px;white-space:pre-line;', text);
  }
  function close() {
    clearTimeout(spinning);
    open = false;
    overlay.style.display = 'none';
  }
  function gacha(s, message = `1回 ${COST}コイン`) {
    const series = SERIES[s];
    page(`ガチャ「${series.name}」`, message);
    const grid = make('div', overlay, 'display:grid;grid-template-columns:1fr 1fr;gap:8px;max-width:340px;margin:8px auto;');
    series.items.forEach(([name], i) => {
      const n = figures[`${s}-${i}`];
      const card = make('div', grid, `padding:6px;border-radius:12px;background:rgba(255,255,255,.12);border:2px solid #${series.color.toString(16).padStart(6, '0')};`);
      picture(card, `${s}-${i}`, 110, !n);
      make('p', card, 'font-size:13px;', n ? `${name} ×${n}` : '？？？');
    });
    button(overlay, `回す（${COST}コイン）`, () => spin(s));
    button(overlay, 'とじる', close);
  }
  function spin(s) {
    if (!spend(COST)) { gacha(s, 'コインが足りないよ'); return; }
    const i = Math.floor(Math.random() * SERIES[s].items.length);
    const key = `${s}-${i}`, isNew = !figures[key];
    figures[key] = (figures[key] || 0) + 1;       // 先に保存（閉じても消えない）
    store('sochan-figures', figures);
    show(s, i);
    const ball = page('ガチャガチャ…', '🔴');
    ball.style.fontSize = '80px';
    ball.animate([{ transform: 'rotate(-30deg)' }, { transform: 'rotate(30deg)' }], { duration: 150, iterations: 8, direction: 'alternate' });
    spinning = setTimeout(() => {
      const [name] = SERIES[s].items[i];
      page(`${name}をゲット！`, isNew ? '✨ NEW！ 部屋の棚にかざったよ' : 'もう持っているフィギュアだよ');
      picture(overlay, `${s}-${i}`, 220).animate([{ transform: 'scale(.2) rotate(-20deg)' }, { transform: 'scale(1)' }], { duration: 400, easing: 'ease-out' });
      make('div', overlay, '');
      button(overlay, 'ラインナップを見る', () => gacha(s));
    }, 1200);
  }
  function sell(message = '釣った魚を買い取るよ！') {
    page('魚屋さん', message);
    const have = FISH.filter((f) => basket[f.id] > 0);
    const cash = (f, n) => {
      basket[f.id] -= n;
      store('sochan-basket', basket);
      addCoins(PRICE[f.id] * n);
      return PRICE[f.id] * n;
    };
    for (const f of have) {
      button(make('div', overlay, ''), `${f.name} ×${basket[f.id]}（1匹 ${PRICE[f.id]}コイン）売る`,
        () => sell(`${f.name}を ${cash(f, 1)}コインで買い取ったよ`));
    }
    if (!have.length) make('p', overlay, 'margin:10px;', 'かごは空っぽ。池で釣ってきてね');
    else button(overlay, 'ぜんぶ売る', () => {
  let total = 0;
  for (const f of have) {
    const count = basket[f.id] || 0;
    if (count > 0) total += cash(f, count);
  }
  sell(`ぜんぶで ${total}コイン！`);
});
    button(overlay, 'とじる', close);
  }
  function use() {
    if (!near || open) return;
    open = true;
    onOpen();
    overlay.style.display = 'block';
    start.style.display = 'none';
    if (near.type === 'fish') sell();
    else gacha(near.s);
  }
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) use(); });

  function update(p, height, playing) {
    near = null;
    if (playing && !open && height < 0.5) {
      if (Math.abs(p.x + 27.3) < 2.5 && p.z > 4.8 && p.z < 6.9) near = { type: 'fish' };
      else near = MACHINES.find((m) => Math.abs(p.x - m.x) < 0.45 && Math.abs(p.z - m.z) < 0.4) || null;
    }
    start.style.display = near ? 'block' : 'none';
    if (near) start.textContent = near.type === 'fish' ? '🐟 魚を売る' : `🔴 ガチャ「${SERIES[near.s].name}」`;
  }
    const addFish = (fish) => {
    basket[fish.id] = (basket[fish.id] || 0) + 1;
    store('sochan-basket', basket);
  };

  // レストラン用：持っている魚の合計数を確認
  const fishCount = () =>
    Object.values(basket).reduce((a, n) => a + n, 0);

  // レストラン用：魚を指定数だけ消費する
  // 値段の安い魚から順番に使用する
  const takeFish = (n) => {
    for (const id of Object.keys(PRICE).sort(
      (a, b) => PRICE[a] - PRICE[b]
    )) {
      while (n > 0 && basket[id] > 0) {
        basket[id]--;
        n--;
      }
    }

    store('sochan-basket', basket);
  };

  return {
    update,
    addFish,
    fishCount,
    takeFish,
    isOpen: () => open
  };
}
