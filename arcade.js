// ゲームセンターとクレーンゲーム
import * as THREE from 'three';
import { block, cameraBlockers } from './map.js';

const DZ = 0;                                   // 建物の南へのずれ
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
  const unit = new THREE.SphereGeometry(1, 20, 14);
  function plush(parent, p, x, y, z, s = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    parent.add(g);
    const sub = p.dark ? 0x222226 : p.color;
    const light = p.id === 'penguin' ? 0xffffff : 0xfff3e2;
    const part = (color, px, py, pz, rx, ry = rx, rz = rx) => {
      const m = mesh(g, unit, mat(color, p.id === 'gold' && color === p.color ? 0.25 : 0), px, py, pz);
      m.scale.set(rx, ry, rz);
      return m;
    };
    part(p.color, 0, 0.075, 0, 0.08, 0.078, 0.068);       // 体
    part(light, 0, 0.068, 0.042, 0.05, 0.054, 0.034);     // おなか
    part(p.color, 0, 0.195, 0, 0.086, 0.077, 0.073);      // 頭
    part(light, 0, 0.172, 0.06, 0.038, 0.026, 0.022);     // 口もと
    const beak = p.id === 'penguin' || p.id === 'chick';
    part(beak ? 0xf08a3c : 0x4a2c2a, 0, 0.181, 0.083, beak ? 0.022 : 0.01, 0.008, beak ? 0.022 : 0.008);
    part(0xd94a62, 0, 0.128, 0.068, 0.016, 0.012, 0.01);  // リボン
    part(p.color, 0, 0.05, -0.07, 0.025);                 // しっぽ
    for (const k of [-1, 1]) {
      part(0xd94a62, k * 0.027, 0.128, 0.064, 0.022, 0.014, 0.009).rotation.z = k * 0.4;
      part(sub, k * 0.078, 0.085, 0.018, 0.026, 0.045, 0.028).rotation.z = k * 0.5;   // 手
      part(sub, k * 0.048, 0.022, 0.05, 0.033, 0.026, 0.045);                        // 足
      part(light, k * 0.048, 0.022, 0.093, 0.018, 0.015, 0.004);                     // 肉球
      if (p.dark) part(sub, k * 0.032, 0.205, 0.058, 0.025, 0.03, 0.016);
      part(0x111111, k * 0.031, 0.205, 0.072, 0.011, 0.014, 0.008);                  // 目
      part(0xffffff, k * 0.028, 0.21, 0.08, 0.004);
      part(0xf59aa8, k * 0.058, 0.178, 0.055, 0.015, 0.01, 0.008);                   // ほっぺ
      if (p.ear === 'round') { part(sub, k * 0.062, 0.26, 0, 0.033, 0.033, 0.02); part(light, k * 0.062, 0.26, 0.017, 0.017, 0.017, 0.006); }
      if (p.ear === 'eye') part(p.color, k * 0.042, 0.258, 0.035, 0.031);
      if (p.ear === 'long') { part(sub, k * 0.038, 0.31, 0, 0.023, 0.072, 0.017); part(0xf5b0bc, k * 0.038, 0.31, 0.013, 0.012, 0.055, 0.006); }
      if (p.ear === 'point') mesh(g, new THREE.ConeGeometry(0.034, 0.068, 16), mat(sub), k * 0.053, 0.265, 0).rotation.z = -k * 0.4;
    }
    return g;
  }

  // 画面用の絵は、同じぬいぐるみを撮影して作る
  const images = {};
  function photograph() {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(192, 192);
    const studio = new THREE.Scene();
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(-1, 2, 3);
    studio.add(sun, new THREE.AmbientLight(0xffffff, 1.4));
    const eye = new THREE.OrthographicCamera(-0.21, 0.21, 0.21, -0.21, 0.1, 5);
    eye.position.set(0, 0.18, 2);
    for (const p of PRIZES) {
      const doll = plush(studio, p, 0, 0, 0);
      renderer.render(studio, eye);
      images[p.id] = new Image();
      images[p.id].src = renderer.domElement.toDataURL();
      studio.remove(doll);
    }
    renderer.dispose();
    renderer.forceContextLoss();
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
  // ===== 外観（中に入ると屋根と一緒に隠れる） =====
  const facade = new THREE.Group();
  building.add(facade);
  const deco = (w, h, d, color, x, y, z, glow) => box(w, h, d, color, x, y, z, glow, facade);
  const RED = 0xe0433a, CREAM = 0xfff1d0, YELLOW = 0xffd84f;
  for (const x of [-18.8, -12.2]) {                                 // 正面の壁とショーウィンドウ
    deco(4.4, 2.6, 0.06, CREAM, x, 1.3, 7.39);
    deco(3.2, 1.3, 0.05, 0x3b2d63, x, 1.15, 7.35);
    for (let k = 0; k < 4; k++) deco(0.45, 0.45, 0.04, [RED, YELLOW, 0x4fe0ff, 0x7ee06a][k], x - 1.05 + k * 0.7, 0.85, 7.31, 0.5);
    for (let k = 0; k < 11; k++) deco(0.4, 0.08, 0.7, k % 2 ? CREAM : RED, x - 2 + k * 0.4, 2.05, 7.05);
  }
  for (const [x, out] of [[-21.14, -1], [-9.86, 1]]) {           // 側面（壁から離してちらつきを防ぐ）
    deco(0.08, 2.62, 9.16, RED, x, 1.31, 12);
    deco(0.06, 0.1, 9.16, 0xff5fa8, x + out * 0.08, 2.3, 12, 0.9);
    deco(0.06, 0.1, 9.16, 0x4fe0ff, x + out * 0.08, 0.3, 12, 0.9);
    for (const z of [9.5, 12, 14.5]) {                            // 丸窓ふうの飾り
      deco(0.04, 0.9, 1.3, CREAM, x + out * 0.06, 1.35, z);
      deco(0.04, 0.7, 1.1, 0x3b2d63, x + out * 0.09, 1.35, z);
    }
    deco(0.32, 2.75, 0.32, YELLOW, x, 1.37, 7.45);                // 角の柱
    deco(0.32, 2.75, 0.32, YELLOW, x, 1.37, 16.55);
  }
  deco(11.1, 2.6, 0.06, RED, -15.5, 1.3, 16.61);
  for (const x of [-16.75, -14.25]) deco(0.35, 3.2, 0.35, YELLOW, x, 1.6, 7.35, 0.4);    // 入口の柱
  deco(7, 1.7, 0.2, RED, -15.5, 3.55, 7.4);                                             // 大看板
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 112;
  const t = canvas.getContext('2d');
  // ネオンのゲームセンター看板: 紫黒のベースにシアン・ピンクの発光縁
  t.fillStyle = '#17112f'; t.fillRect(0, 0, 512, 112);
  t.strokeStyle = '#4fe0ff'; t.lineWidth = 8; t.strokeRect(8, 8, 496, 96);
  t.strokeStyle = '#ff5fa8'; t.lineWidth = 3; t.strokeRect(17, 17, 478, 78);
  t.textAlign = 'center'; t.textBaseline = 'middle';
  t.font = '900 68px "Arial Black", "Noto Sans JP", sans-serif';
  t.shadowColor = '#ff5fa8'; t.shadowBlur = 18;
  t.fillStyle = '#fff2a6'; t.fillText('★ GAME ★', 256, 57);
  mesh(facade, new THREE.PlaneGeometry(6.4, 1.4), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas) }), -15.5, 3.55, 7.28).rotation.y = Math.PI;
  for (let k = 0; k <= 20; k++) for (const y of [2.72, 4.4]) ball(0.07, k % 2 ? 0xffffff : YELLOW, -18.9 + k * 0.34, y, 7.3, facade, 1);
  for (const x of [-20.2, -10.8]) {                                 // 屋上の大きな風船
    deco(0.1, 1.4, 0.1, CREAM, x, 3.5, 8);
    ball(0.6, x < -15 ? 0x4fe0ff : 0xff5fa8, x, 4.6, 8, facade, 0.35);
  }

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
    box(0.025, 0.32, 0.025, 0xd8dde2, x, 1.26, z);                     // アーム
    ball(0.05, 0xd8dde2, x, 1.09, z, inside);
    for (let k = 0; k < 3; k++) {
      const turn = k * Math.PI * 2 / 3;
      const prong = mesh(inside, new THREE.TorusGeometry(0.075, 0.009, 8, 16, Math.PI * 0.7), mat(0xd8dde2), x + Math.cos(turn) * 0.025, 1.0, z - Math.sin(turn) * 0.025);
      prong.rotation.set(0, turn, -0.35);
    }
    box(1.0, 0.07, 0.22, 0xf2f2f2, x, 0.5, z - 0.52);                 // 操作台
    box(0.02, 0.1, 0.02, 0x555555, x - 0.2, 0.58, z - 0.54);
    ball(0.04, 0xe0433a, x - 0.2, 0.64, z - 0.54, inside);
    for (const [dx, col] of [[0.1, 0xffd84f], [0.26, 0x4fe0ff]]) ball(0.035, col, x + dx, 0.54, z - 0.54, inside, 0.5);
    for (let k = 0; k < 9; k++) ball(0.025, k % 2 ? 0xfff0a0 : 0xffffff, x - 0.52 + k * 0.13, 1.39, z - 0.48, inside, 1);
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 56;
    const tx = cv.getContext('2d');
    tx.fillStyle = '#fff'; tx.font = 'bold 36px sans-serif'; tx.textAlign = 'center';
    tx.fillText('★ UFOキャッチャー', 128, 40, 240);
    mesh(inside, new THREE.PlaneGeometry(1.05, 0.23), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true }), x, 1.53, z - 0.48).rotation.y = Math.PI;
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

  let open = false, phase = 'end', x = 50, y = 60, timer = 0;
  let items = [], target = null, win = false, party = 0;

  function start() {
    if (!spend(COST)) {
      phase = 'end';
      info.textContent = `コインが足りないよ（${COST}コイン必要）`;
      move.style.display = 'none';
      return;
    }
    if (!images.bear) photograph();
    const pool = [...PRIZES.slice(0, 7)].sort(() => Math.random() - 0.5).slice(0, 4);
    if (Math.random() < 0.2) pool[3] = PRIZES[7];
    items = pool.map((p, i) => ({ p, x: 120 + i * 95 + Math.random() * 20, y: 255 }));
    phase = 'ready'; x = 50; y = 60; target = null; party = 0;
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
    party = 0.01;
    navigator.vibrate?.([80, 40, 80, 40, 200]);
    achieve('firstPrize');
    if (id === 'gold') achieve('goldPrize');
    if (Object.keys(owned).length >= PRIZES.length) achieve('allPrize');
    info.textContent = `🎉 ${name}のぬいぐるみをゲット！\nそうちゃんの部屋の棚にかざったよ`;
  }
  function draw(delta) {
    if (phase === 'move') { x = Math.min(440, x + 130 * delta); if (x >= 440) release(); }
    if (phase === 'down') {
      y += 180 * delta;
      if (y >= 205) { y = 205; phase = 'up'; timer = 0; }
    } else if (phase === 'up') {
      y = Math.max(60, y - 100 * delta);
      timer += delta;
      if (y <= 60) phase = 'carry';
    } else if (phase === 'carry') {                   // 取り出し口まで運ぶ
      x = Math.max(50, x - 150 * delta);
      if (x <= 50) { phase = 'drop'; timer = 0; }
    } else if (phase === 'drop') {
      timer += delta;
      if (target && win) target.y += 320 * delta;
      if (timer > 0.6) finish();
    }
    const holding = target && (phase === 'up' || phase === 'carry') && (win || (phase === 'up' && timer < 0.7));
    if (holding) { target.x = x; target.y = y + 55; }
    else if (target && !win && phase !== 'down' && phase !== 'ready') target.y = Math.min(255, target.y + 300 * delta);

    const sky = c.createLinearGradient(0, 0, 0, 320);
    sky.addColorStop(0, '#32245e'); sky.addColorStop(1, '#8fd3ee');
    c.fillStyle = sky; c.fillRect(0, 0, 480, 320);
    for (let i = 0; i < 16; i++) {                    // 電飾
      c.fillStyle = (i + Math.floor(performance.now() / 300)) % 2 ? '#ffe36e' : '#ff7fbf';
      c.beginPath(); c.arc(15 + i * 30, 8, 4, 0, 7); c.fill();
    }
    c.fillStyle = '#f29ac0'; c.fillRect(0, 285, 480, 35);
    c.fillStyle = '#2b2147'; c.fillRect(12, 270, 76, 50);                     // 取り出し口
    c.fillStyle = '#fff'; c.font = '14px sans-serif'; c.textAlign = 'center'; c.fillText('GET', 50, 310);
    c.fillStyle = '#c9d0d8'; c.fillRect(0, 20, 480, 8); c.fillRect(x - 24, 18, 48, 14);
    c.fillRect(x - 3, 30, 6, y - 30);
    for (const it of items) {
      c.fillStyle = 'rgba(0,0,0,.2)'; c.beginPath(); c.ellipse(it.x, 292, 32, 6, 0, 0, 7); c.fill();
      if (it.p.id === 'gold') { c.shadowColor = '#ffe36e'; c.shadowBlur = 25; }
      const swing = it === target && (phase === 'up' || phase === 'carry') ? Math.sin(performance.now() / 110) * (win ? 0.16 : 0.34) : 0;
      c.save();
      c.translate(it.x, it.y - 45);                     // つかまれた所を中心にゆれる
      c.rotate(swing);
      c.drawImage(images[it.p.id], -48, -10, 96, 96);
      c.restore();
      c.shadowBlur = 0;
    }
    const open_ = holding || phase === 'up' ? 16 : 34;
    c.strokeStyle = '#e8edf2'; c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + k * 36, y + 24); c.lineTo(x + k * open_, y + 56); c.stroke(); }
    c.fillStyle = '#ff5fa8'; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill();
    c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff';
    if (phase === 'down') c.fillText('ドキドキ…', 240, 60);
    if (phase === 'carry') c.fillText(win ? 'そのまま…！' : '', 240, 60);
    if (party > 0) celebrate(delta);
  }

  function celebrate(delta) {                     // 当たりの演出
    party += delta;
    const gold = target.p.id === 'gold';
    c.fillStyle = 'rgba(20,10,50,.75)'; c.fillRect(0, 0, 480, 320);
    c.save();
    c.translate(240, 165);
    c.rotate(party * 0.8);
    c.fillStyle = gold ? 'rgba(255,215,60,.55)' : 'rgba(255,255,255,.22)';
    for (let k = 0; k < 12; k++) {
      c.rotate(Math.PI / 6);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(400, -45); c.lineTo(400, 45); c.fill();
    }
    c.restore();
    const size = 210 * Math.min(1, party * 2.5) + Math.sin(party * 8) * 8;
    c.drawImage(images[target.p.id], 240 - size / 2, 170 - size / 2, size, size);
    for (let k = 0; k < 90; k++) {                  // 紙ふぶき
      c.fillStyle = ['#ff5fa8', '#4fe0ff', '#ffd84f', '#7ee06a', '#fff'][k % 5];
      c.save();
      c.translate((k * 61) % 480 + Math.sin(party * 3 + k) * 14, ((k * 37) % 320 + party * (60 + (k % 5) * 30)) % 320);
      c.rotate(party * 4 + k);
      c.fillRect(-4, -2, 8, 4 + (k % 3) * 2);
      c.restore();
    }
    c.font = 'bold 44px sans-serif'; c.textAlign = 'center';
    c.lineWidth = 7; c.strokeStyle = '#c7306f'; c.fillStyle = '#ffe36e';
    const word = gold ? '★大当たり★' : 'GET!!';
    c.strokeText(word, 240, 55); c.fillText(word, 240, 55);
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
    facade.visible = roof.visible = !(Math.abs(p.x + 15.5) < 5.6 && Math.abs(p.z - 12 - DZ) < 4.8);
    if (open) {
      again.style.display = quit.style.display = phase === 'end' ? '' : 'none';
      draw(delta);
      return;
    }
    const gap = Math.min(...CRANES.map((m) => Math.hypot(Math.max(0, Math.abs(p.x - m.x) - 0.55), Math.max(0, Math.abs(p.z - m.z - DZ) - 0.45))));
    near = enabled && height < 0.3 && gap < 0.3;
    play.style.display = near ? 'block' : 'none';
  }
  let near = false;
  const play = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;', `🧸 UFOキャッチャーで遊ぶ（${COST}コイン）`);
  function begin() {
    if (!near || open) return;
    open = true;
    onOpen();
    play.style.display = 'none';
    overlay.style.display = 'block';
    start();
  }
  play.addEventListener('click', begin);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) begin(); });
  return { update, isOpen: () => open };
}
