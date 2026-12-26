// ゲームセンターとクレーンゲーム
import * as THREE from 'three';
import { block, cameraBlockers } from './map.js';

const DZ = 17;                                   // 建物の南へのずれ
const COST = 3;                                  // 1回のコイン
const KEY = 'sochan-prizes';
// rate: アームの真下で止めたときに取れる確率
const PRIZES = [
  { id: 'bear', name: 'くま', icon: '🐻', color: 0xa9744a, ear: 'round', rate: 0.45 },
  { id: 'rabbit', name: 'うさぎ', icon: '🐰', color: 0xf3ecec, ear: 'long', rate: 0.4 },
  { id: 'cat', name: 'ねこ', icon: '🐱', color: 0xe8a25a, ear: 'point', rate: 0.45 },
  { id: 'panda', name: 'パンダ', icon: '🐼', color: 0xf7f7f2, ear: 'round', dark: true, rate: 0.3 },
  { id: 'penguin', name: 'ペンギン', icon: '🐧', color: 0x2f3b52, rate: 0.35 },
  { id: 'chick', name: 'ひよこ', icon: '🐤', color: 0xf6d348, rate: 0.5 },
  { id: 'frog', name: 'カエル', icon: '🐸', color: 0x6fb556, ear: 'eye', rate: 0.4 },
  { id: 'gold', name: '金のねこ', icon: '😺', color: 0xf5c518, ear: 'point', rate: 0.1 },
];
const CRANES = [-18.5, -15.5, -12.5].map((x) => ({ x, z: 15.4 }));

export function createArcade({ scene, game, spend, achieve, onOpen }) {
  const materials = {};
  const mat = (color, glow = 0, opacity = 1) => materials[`${color}/${glow}/${opacity}`] ||=
    new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: color, emissiveIntensity: glow,
      transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
  const mesh = (parent, geometry, material, x, y, z) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const inside = new THREE.Group();              // 内装（遠いときは隠す）
  const building = new THREE.Group();            // 建物全体を池の南へずらす
  building.position.z = DZ;
  building.add(inside);
  scene.add(building);
  const box = (w, h, d, color, x, y, z, glow, parent = inside, opacity) =>
    mesh(parent, new THREE.BoxGeometry(w, h, d), mat(color, glow, opacity), x, y, z);
  const ball = (r, color, x, y, z, parent, glow) =>
    mesh(parent, new THREE.SphereGeometry(r, 12, 9), mat(color, glow), x, y, z);

  // ===== ぬいぐるみ =====
  function plush(parent, p, x, y, z, s = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    parent.add(g);
    const sub = p.dark ? 0x222226 : p.color;
    ball(0.075, p.color, 0, 0.075, 0, g);
    ball(0.07, p.color, 0, 0.19, 0, g);
    for (const k of [-1, 1]) {
      ball(0.032, sub, k * 0.07, 0.09, 0.02, g);
      ball(0.035, sub, k * 0.045, 0.02, 0.05, g);
      if (p.dark) ball(0.024, sub, k * 0.028, 0.2, 0.052, g);
      ball(0.011, 0x111111, k * 0.028, 0.2, 0.069, g);
      if (p.ear === 'round') ball(0.028, sub, k * 0.05, 0.25, 0, g);
      if (p.ear === 'eye') ball(0.028, p.color, k * 0.035, 0.25, 0.035, g);
      if (p.ear === 'long') ball(0.022, sub, k * 0.03, 0.29, 0, g).scale.y = 2.8;
      if (p.ear === 'point') mesh(g, new THREE.ConeGeometry(0.03, 0.06, 4), mat(sub), k * 0.045, 0.26, 0);
    }
    ball(0.016, 0xf08a3c, 0, 0.175, 0.07, g);
    return g;
  }

  // ===== 建物 =====
  const roof = box(11.4, 0.25, 9.4, 0x3b2d63, -15.5, 2.75, 12, 0, building);
  const WALL = 0x4a3a78;
  for (const [x, z, w, d] of [[-15.5, 16.5, 11, 0.16], [-21, 12, 0.16, 9], [-10, 12, 0.16, 9],
    [-18.8, 7.5, 4.4, 0.16], [-12.2, 7.5, 4.4, 0.16]]) {
    cameraBlockers.push(box(w, 2.6, d, WALL, x, 1.3, z, 0, building));
    block(x, z + DZ, w, d, false, -1, 3);
    box(w + 0.02, 0.08, d + 0.02, 0xff5fa8, x, 2.3, z, 0.9);       // ネオン
    box(w + 0.02, 0.08, d + 0.02, 0x4fe0ff, x, 0.25, z, 0.9);
  }
  // 看板
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 96;
  const t = canvas.getContext('2d');
  t.fillStyle = '#1d1440'; t.fillRect(0, 0, 512, 96);
  t.fillStyle = '#ffe36e'; t.font = 'bold 46px sans-serif'; t.textAlign = 'center';
  t.fillText('🎮 ゲームセンター', 256, 64);
  const sign = mesh(building, new THREE.PlaneGeometry(5, 0.94), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas) }), -15.5, 3.35, 7.35);
  sign.rotation.y = Math.PI;

  // ===== 内装 =====
  for (let i = 0; i < 11; i++) for (let k = 0; k < 9; k++) {       // 市松の床
    box(1, 0.01, 1, (i + k) % 2 ? 0x2a2448 : 0x5b4a92, -20.5 + i, 0.008, 8 + k);
  }
  box(2, 0.012, 7, 0xb83b5e, -15.5, 0.012, 11);                    // 赤いじゅうたん
  for (const x of [-18.5, -15.5, -12.5]) for (const z of [10, 13.5]) {
    ball(0.16, 0xfff0c8, x, 2.45, z, inside, 0.9).scale.y = 0.4;   // 照明
  }
  const COLORS = [0xff5fa8, 0x4fe0ff, 0xffd84f, 0x7ee06a];
  for (let i = 0; i < 4; i++) {                                    // ビデオゲーム台（左の壁）
    const z = 9 + i * 1.4;
    box(0.6, 1.3, 0.8, 0x23233a, -20.55, 0.65, z);
    box(0.02, 0.45, 0.6, COLORS[i], -20.24, 0.95, z, 0.7);
    box(0.3, 0.08, 0.75, COLORS[(i + 1) % 4], -20.15, 0.65, z);
    box(0.7, 0.22, 0.85, COLORS[i], -20.55, 1.4, z, 0.5);
    for (const k of [-0.15, 0.1]) ball(0.04, 0xe0433a, -20.1, 0.72, z + k, inside);
    box(0.3, 0.3, 0.3, 0x8a3b5e, -19.6, 0.15, z);                  // いす
    block(-20.55, z + DZ, 0.6, 0.8, false, -1, 1.5);
  }
  for (let i = 0; i < 4; i++) {                                    // カプセルトイ（右の壁）
    const z = 9.6 + i * 0.8;
    box(0.5, 0.55, 0.6, COLORS[i], -10.4, 0.28, z);
    box(0.45, 0.45, 0.55, 0xdff6ff, -10.4, 0.8, z, 0, inside, 0.3);
    for (let k = 0; k < 6; k++) ball(0.08, COLORS[(i + k) % 4], -10.5 + (k % 2) * 0.16, 0.64 + (k % 3) * 0.08, z - 0.15 + k * 0.06, inside);
    box(0.02, 0.14, 0.14, 0xeeeeee, -10.66, 0.35, z);
  }
  block(-10.4, 10.8 + DZ, 0.5, 3.1, false, -1, 1.2);
  box(2.2, 0.8, 0.6, 0x8a5c3a, -11.6, 0.4, 8.4);                   // 景品カウンター
  box(2.3, 0.06, 0.7, 0xffd84f, -11.6, 0.83, 8.4);
  block(-11.6, 8.4 + DZ, 2.2, 0.6, false, -1, 1.2);
  PRIZES.slice(0, 6).forEach((p, i) => plush(inside, p, -12.5 + i * 0.36, 0.86, 8.4));
  PRIZES.forEach((p, i) => {                                       // 奥の壁のポスターと電球
    box(0.7, 0.55, 0.03, COLORS[i % 4], -19.7 + i * 1.2, 1.85, 16.4, 0.35);
    ball(0.06, 0xfff0a0, -19.7 + i * 1.2, 2.15, 16.38, inside, 1);
  });
  CRANES.forEach(({ x, z }, i) => {                                // クレーンゲーム機
    const c = COLORS[i];
    box(1.1, 0.55, 0.9, c, x, 0.28, z);
    box(1.04, 0.85, 0.84, 0xdff6ff, x, 0.98, z, 0, inside, 0.18);
    for (const a of [-0.53, 0.53]) for (const b of [-0.43, 0.43]) box(0.05, 0.85, 0.05, 0xf2f2f2, x + a, 0.98, z + b);
    box(1.14, 0.25, 0.94, c, x, 1.53, z, 0.5);
    box(0.02, 0.35, 0.02, 0xbbbbbb, x, 1.22, z);
    for (const k of [-1, 1]) box(0.02, 0.16, 0.02, 0xbbbbbb, x + k * 0.05, 1.0, z).rotation.z = k * 0.5;
    for (let k = 0; k < 7; k++) plush(inside, PRIZES[(k + i * 3) % 7], x - 0.36 + (k % 4) * 0.24, 0.56, z - 0.18 + Math.floor(k / 4) * 0.3, 0.85).rotation.y = Math.PI + (k - 3) * 0.2;
    box(0.1, 0.1, 0.04, 0xe0433a, x + 0.25, 0.42, z - 0.48, 0.5);
    box(0.28, 0.2, 0.02, 0x222222, x - 0.25, 0.25, z - 0.46);
    block(x, z + DZ, 1.1, 0.9, false, -1, 2);
  });

  // ===== そうちゃんの部屋の景品棚 =====
  let owned = {};
  try { owned = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* 記録なし */ }
  box(0.28, 0.04, 2.3, 0x8a6240, -18.76, 3.43, -10.25, 0, scene);
  const shelf = {};
  function show(id) {
    const i = PRIZES.findIndex((p) => p.id === id);
    if (i < 0 || shelf[id]) return;
    shelf[id] = plush(scene, PRIZES[i], -18.76, 3.45, -11.23 + i * 0.28);
    shelf[id].rotation.y = Math.PI / 2;
  }
  Object.keys(owned).forEach(show);

  // ===== クレーンゲームの画面 =====
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;padding:14px 18px;margin:4px;font-size:17px;touch-action:none;';
  const overlay = make('div', game, 'position:absolute;inset:0;z-index:9;display:none;overflow-y:auto;background:rgba(16,24,40,.94);color:#fff;text-align:center;padding:70px 12px 20px;touch-action:none;user-select:none;');
  const info = make('p', overlay, 'margin-bottom:8px;white-space:pre-line;');
  const view = make('canvas', overlay, 'position:static;width:100%;max-width:480px;height:auto;margin:0 auto 8px;border-radius:12px;');
  view.width = 480; view.height = 320;
  const c = view.getContext('2d');
  const move = make('button', overlay, BUTTON + 'width:100%;max-width:320px;', '長押しで移動 → はなすと下りる');
  const again = make('button', overlay, BUTTON, `もう一回（${COST}コイン）`);
  const quit = make('button', overlay, BUTTON, 'やめる');

  let open = false, armed = true, phase = 'end', x = 50, y = 60, timer = 0;
  let items = [], target = null, win = false;

  function start() {
    if (!spend(COST)) {
      phase = 'end';
      info.textContent = `コインが足りないよ（${COST}コイン必要）`;
      move.style.display = 'none';
      return;
    }
    const pool = [...PRIZES.slice(0, 7)].sort(() => Math.random() - 0.5).slice(0, 4);
    if (Math.random() < 0.2) pool[3] = PRIZES[7];
    items = pool.map((p, i) => ({ p, x: 120 + i * 95 + Math.random() * 20, y: 270 }));
    phase = 'ready'; x = 50; y = 60; target = null;
    move.style.display = '';
    info.textContent = 'ぬいぐるみの真上ではなそう\n取れるかは運しだい（金のねこはレア）';
  }
  function release() {
    if (phase !== 'move') return;
    phase = 'down';
    target = items.find((it) => Math.abs(it.x - x) < 30) || null;
    win = !!target && Math.random() < target.p.rate;
  }
  function finish() {
    phase = 'end';
    move.style.display = 'none';
    if (!win) { info.textContent = target ? 'おしい！ 落ちちゃった…' : 'からぶり…'; return; }
    const { id, name } = target.p;
    owned[id] = (owned[id] || 0) + 1;
    try { localStorage.setItem(KEY, JSON.stringify(owned)); } catch { /* 保存できない */ }
    show(id);
    achieve('firstPrize');
    if (id === 'gold') achieve('goldPrize');
    if (Object.keys(owned).length >= PRIZES.length) achieve('allPrize');
    info.textContent = `🎉 ${name}のぬいぐるみをゲット！\nそうちゃんの部屋の棚にかざったよ`;
  }
  function draw(delta) {
    if (phase === 'move') { x = Math.min(440, x + 130 * delta); if (x >= 440) release(); }
    if (phase === 'down') {
      y += 180 * delta;
      if (y >= 235) { y = 235; phase = 'up'; timer = 0; }
    } else if (phase === 'up') {
      y -= 110 * delta;
      timer += delta;
      if (target && (win || timer < 0.6)) { target.x = x; target.y = y + 35; }
      else if (target) target.y = Math.min(270, target.y + 300 * delta);
      if (y <= 60) finish();
    }
    c.fillStyle = '#bfe6f5'; c.fillRect(0, 0, 480, 320);
    c.fillStyle = '#e88bb0'; c.fillRect(0, 295, 480, 25);
    c.fillStyle = '#777'; c.fillRect(0, 18, 480, 8); c.fillRect(x - 3, 22, 6, y - 22);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '54px sans-serif';
    for (const it of items) {
      if (it.p.id === 'gold') { c.fillStyle = '#f5c518'; c.beginPath(); c.arc(it.x, it.y, 34, 0, 7); c.fill(); }
      c.fillStyle = '#000'; c.fillText(it.p.icon, it.x, it.y);
    }
    const claw = phase === 'up' ? 16 : 30;
    c.strokeStyle = '#555'; c.lineWidth = 6; c.beginPath();
    for (const k of [-1, 1]) { c.moveTo(x, y); c.lineTo(x + k * 30, y + 18); c.lineTo(x + k * claw, y + 42); }
    c.stroke();
  }

  move.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    move.setPointerCapture(e.pointerId);
    if (phase === 'ready') phase = 'move';
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) move.addEventListener(type, release);
  window.addEventListener('keydown', (e) => { if (open && e.code === 'Space' && phase === 'ready' && !e.repeat) phase = 'move'; });
  window.addEventListener('keyup', (e) => { if (open && e.code === 'Space') release(); });
  again.addEventListener('click', start);
  quit.addEventListener('click', () => { open = false; overlay.style.display = 'none'; });

  function update(delta, p, height, enabled) {
    const far = Math.hypot(p.x + 15.5, p.z - 12 - DZ);
    inside.visible = far < 20;
    roof.visible = !(Math.abs(p.x + 15.5) < 5.6 && Math.abs(p.z - 12 - DZ) < 4.8);
    if (open) {
      again.style.display = quit.style.display = phase === 'end' ? '' : 'none';
      draw(delta);
      return;
    }
    const gap = Math.min(...CRANES.map((m) => Math.hypot(Math.max(0, Math.abs(p.x - m.x) - 0.55), Math.max(0, Math.abs(p.z - m.z - DZ) - 0.45))));
    if (gap > 0.35) armed = true;               // 一度はなれると、また遊べる
    if (enabled && armed && height < 0.3 && gap < 0.2) {
      armed = false;
      open = true;
      onOpen();
      overlay.style.display = 'block';
      start();
    }
  }
  return { update, isOpen: () => open };
}
