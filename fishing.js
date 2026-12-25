// 釣り堀と魚釣りゲーム
import * as THREE from 'three';
import { block } from './map.js';

export const FISH = [
  // weight: 出やすさ / hard: 引きの強さ / long, fat, size: 形
  { id: 'medaka', name: 'メダカ', color: 0xb9c4a0, size: 0.6, long: 1.7, fat: 0.6, weight: 14, hard: 0.5 },
  { id: 'iwashi', name: 'イワシ', color: 0x8fa9bd, size: 0.8, long: 2, fat: 0.6, weight: 13, hard: 0.7 },
  { id: 'aji', name: 'アジ', color: 0x9fb8a8, size: 1, long: 1.8, fat: 0.75, weight: 12, hard: 0.8 },
  { id: 'saba', name: 'サバ', color: 0x3f7a9a, size: 1.1, long: 2, fat: 0.7, weight: 11, hard: 0.9 },
  { id: 'kingyo', name: 'キンギョ', color: 0xf0532e, size: 0.8, long: 1.3, fat: 0.9, weight: 10, hard: 0.6 },
  { id: 'koi', name: 'コイ', color: 0xe8884a, size: 1.4, long: 1.8, fat: 0.85, weight: 8, hard: 1.2 },
  { id: 'masu', name: 'ニジマス', color: 0xc98f9e, size: 1.2, long: 1.9, fat: 0.7, weight: 8, hard: 1.1 },
  { id: 'fugu', name: 'フグ', color: 0xd8c27a, size: 1, long: 1.1, fat: 1.15, weight: 7, hard: 1 },
  { id: 'unagi', name: 'ウナギ', color: 0x4a4636, size: 0.8, long: 4, fat: 0.5, weight: 6, hard: 1.4 },
  { id: 'tai', name: 'タイ', color: 0xe4655f, size: 1.4, long: 1.4, fat: 1.05, weight: 5, hard: 1.4 },
  { id: 'maguro', name: 'マグロ', color: 0x27405f, size: 1.8, long: 1.9, fat: 0.85, weight: 3, hard: 1.8 },
  { id: 'gold', name: '金のコイ', color: 0xf5c518, size: 1.4, long: 1.8, fat: 0.85, weight: 1, hard: 2 },
];
const KEY = 'sochan-fish';
const WATER = { x: -16, z: 16, w: 10, d: 8 };

export function createFishing({ scene, game, sit, stand, onCarry, onBite }) {
  // ===== 釣り堀 =====
  const box = (w, h, d, color, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const { x: X, z: Z, w: W, d: D } = WATER;
  box(W + 3, 0.012, D + 3, 0xa9a49a, X, 0.006, Z);                      // まわりの石畳
  box(W, 0.012, D, 0x2f7f9e, X, 0.016, Z);                              // 水面
  for (const s of [-1, 1]) {
    box(W + 0.2, 0.09, 0.14, 0x7a6a58, X, 0.045, Z + s * D / 2);
    box(0.14, 0.09, D, 0x7a6a58, X + s * W / 2, 0.045, Z);
  }
  block(X, Z, W, D);                                                    // 水には入れない

  const canvas = document.createElement('canvas');                      // 看板
  canvas.width = 256;
  canvas.height = 96;
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff4e0';
  c.fillRect(0, 0, 256, 96);
  c.fillStyle = '#26332d';
  c.font = 'bold 52px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('つりぼり', 128, 50);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.75), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }));
  sign.position.set(X + W / 2 + 1, 1.3, Z);
  sign.rotation.y = Math.PI / 2;
  scene.add(sign);
  box(0.08, 1, 0.08, 0x6e4a2c, X + W / 2 + 1, 0.5, Z);
  block(X + W / 2 + 1, Z, 0.2, 0.2);

  // 椅子（手前と奥に3つずつ）。x, z はそうちゃんが座る位置
  const chairs = [];
  for (const [z, angle] of [[Z - D / 2 - 0.4, 0], [Z + D / 2 + 0.4, Math.PI]]) {
    for (const x of [X - 3, X, X + 3]) {
      const back = -Math.cos(angle);                                    // 後ろの向き
      box(0.26, 0.03, 0.22, 0x9a6a40, x, 0.185, z + back * 0.12);
      box(0.26, 0.2, 0.03, 0x9a6a40, x, 0.3, z + back * 0.23);
      for (const dx of [-0.11, 0.11]) for (const dz of [0.03, 0.21]) box(0.025, 0.17, 0.025, 0x6e4a2c, x + dx, 0.085, z + back * dz);
      chairs.push({ x, z, angle });
    }
  }

  // ===== 記録（図鑑） =====
  let record = {};
  try { record = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* 記録なし */ }

  // ===== 画面 =====
  const BUTTON = 'border:none;border-radius:12px;padding:12px 16px;margin:4px;font-size:15px;touch-action:none;';
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const start = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:4;display:none;white-space:nowrap;', '🎣 椅子に座って釣る');
  const overlay = make('div', game, 'position:absolute;inset:0;z-index:9;display:none;touch-action:none;user-select:none;');
  const panel = make('div', overlay, 'position:absolute;left:4%;right:4%;bottom:16px;max-height:60%;overflow-y:auto;padding:12px;background:rgba(0,0,0,.7);color:#fff;text-align:center;border-radius:14px;');
  const info = make('p', panel, 'margin-bottom:8px;white-space:pre-line;');
  const gauge = make('div', panel, 'position:relative;height:18px;margin-bottom:6px;border-radius:9px;background:linear-gradient(90deg,#778 0 35%,#5cb85c 35% 72%,#d9534f 72%);');
  const needle = make('div', gauge, 'position:absolute;top:-3px;width:6px;height:24px;margin-left:-3px;background:#fff;');
  const meter = make('div', panel, 'height:10px;margin-bottom:8px;border-radius:5px;background:#556;overflow:hidden;');
  const fill = make('div', meter, 'height:100%;width:0;background:#f2c230;');
  const action = make('button', panel, BUTTON + 'width:100%;font-size:20px;');
  const row = make('div', panel, '');
  const again = make('button', row, BUTTON, 'もう一回');
  const carry = make('button', row, BUTTON, 'くわえる');
  const book = make('button', row, BUTTON, '図鑑');
  const quit = make('button', row, BUTTON, '立つ');
  const show = (e, on) => { e.style.display = on ? '' : 'none'; };

  let chair = null, near = null, phase = 'result', fish = null, hooked = null;
  let timer = 0, tension = 0, progress = 0, slack = 0, holding = false;

  function layout() {
    const reel = phase === 'reel';
    show(gauge, reel);
    show(meter, reel);
    show(action, phase !== 'result');
    show(again, phase === 'result');
    show(carry, phase === 'result' && !!fish);
    action.textContent = reel ? '長押しで巻く' : 'あわせる！';
    onBite(phase === 'bite' || reel);
  }
  function cast() {
    phase = 'wait';
    fish = null;
    timer = 1.5 + Math.random() * 3;
    holding = false;
    info.textContent = 'うきがしずんだら「あわせる」';
    layout();
  }
  function result(text, caught = null) {
    phase = 'result';
    fish = caught;
    holding = false;
    info.textContent = text;
    layout();
  }
  function pick() {
    let r = Math.random() * FISH.reduce((sum, f) => sum + f.weight, 0);
    return FISH.find((f) => (r -= f.weight) < 0) || FISH[0];
  }
  function press() {
    if (phase === 'wait') { cast(); info.textContent = '早すぎた！ もう一度待とう'; }
    else if (phase === 'bite') {
      phase = 'reel';
      hooked = pick();
      tension = 45;
      progress = 15;
      slack = 0;
      info.textContent = '白い線を緑の中にたもとう';
      layout();
    } else if (phase === 'reel') holding = true;
  }
  function showBook() {
    const lines = FISH.map((f) => (record[f.id] ? `${f.name} ×${record[f.id]}` : '？？？'));
    const count = FISH.filter((f) => record[f.id]).length;
    result(`図鑑 ${count} / ${FISH.length}\n${lines.join('\n')}`);
  }

  function open() {
    if (!near || chair) return;
    chair = near;
    start.style.display = 'none';
    overlay.style.display = 'block';
    sit(chair);
    cast();
  }
  function close() {
    onBite(false);
    overlay.style.display = 'none';
    chair = null;
    stand();
  }
  start.addEventListener('click', open);
  action.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    action.setPointerCapture(e.pointerId);
    press();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) action.addEventListener(type, () => { holding = false; });
  again.addEventListener('click', cast);
  book.addEventListener('click', showBook);
  quit.addEventListener('click', close);
  carry.addEventListener('click', () => { const caught = fish; close(); onCarry(caught); });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyG' && !e.repeat) open();
    if (e.code === 'Space' && chair) { e.preventDefault(); if (!e.repeat) press(); }
  });
  window.addEventListener('keyup', (e) => { if (e.code === 'Space') holding = false; });

  function update(delta, p, height, enabled) {
    near = enabled && !chair && height < 0.5
      ? chairs.find((s) => Math.hypot(p.x - s.x, p.z - s.z) < 0.7) || null
      : null;
    start.style.display = near ? 'block' : 'none';
    if (!chair) return;
    timer -= delta;
    if (phase === 'wait' && timer <= 0) {
      phase = 'bite';
      timer = 0.9;
      info.textContent = '❗ いまだ！';
      layout();
    } else if (phase === 'bite' && timer <= 0) {
      result('にげられた…');
    } else if (phase === 'reel') {
      const next = hooked;
      tension += ((holding ? 55 : -45) + Math.sin(performance.now() / 180) * 28 * next.hard) * delta;
      tension = Math.max(0, tension);
      progress = Math.max(0, progress + (tension > 35 && tension < 72 ? 28 / Math.sqrt(next.hard) : -9) * delta);
      slack = tension < 8 ? slack + delta : 0;
      needle.style.left = `${Math.min(100, tension)}%`;
      fill.style.width = `${Math.min(100, progress)}%`;
      if (tension >= 100) result('糸が切れちゃった…');
      else if (slack > 2) result('糸がゆるんで、にげられた…');
      else if (progress >= 100) {
        record[next.id] = (record[next.id] || 0) + 1;
        try { localStorage.setItem(KEY, JSON.stringify(record)); } catch { /* 保存できない */ }
        result(`🎉 ${next.name} が釣れた！${next.id === 'gold' ? '\nすごい！ めったに会えない魚だ' : ''}`, next);
      }
    }
  }
  return { update, isActive: () => chair !== null, last: () => FISH.filter((f) => record[f.id]).at(-1) || null };
}
