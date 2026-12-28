// 島の洞窟の迷路（地下ステージの真上、高さ20に作る）
import * as THREE from 'three';
import { block, surface } from './map.js';

const Y = 20, CELL = 1.1, COLS = 9, ROWS = 11, X0 = -CELL * COLS / 2, Z0 = 100;
const MOUTH = { x: -29, z: 123 };

export function createCave({ scene, island, game, teleport, addCoins, achieve }) {
  const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.95, ...extra });
  const mesh = (parent, geometry, material, x, y, z) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const rock = mat(0x6d6258), dark = mat(0x2c2622), floor = mat(0x55483c), gold = mat(0xf2c230, { emissive: 0x6a4a00 });
  // 島の入口
  for (const [dx, y, dz, r] of [[-1, 0.5, 0, 0.8], [1, 0.5, 0, 0.8], [-0.7, 1.35, 0, 0.7], [0.7, 1.35, 0, 0.7], [0, 1.75, 0, 0.75], [0, 0.8, 0.9, 1.2]]) {
    mesh(island, new THREE.DodecahedronGeometry(r), rock, MOUTH.x + dx, y, MOUTH.z + dz);
  }
  mesh(island, new THREE.CircleGeometry(0.75, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x080605, side: THREE.DoubleSide }), MOUTH.x, 0.01, MOUTH.z - 0.75);
  block(MOUTH.x, MOUTH.z + 0.4, 3, 1.8);

  const cave = new THREE.Group();
  cave.visible = false;
  scene.add(cave);
  const W = CELL * COLS, D = CELL * ROWS;
  mesh(cave, new THREE.BoxGeometry(W + 0.2, 6, D + 0.2), mat(0x17120f, { side: THREE.BackSide }), 0, Y + 2.95, Z0 + D / 2);
  mesh(cave, new THREE.BoxGeometry(W, 0.1, D), floor, 0, Y - 0.05, Z0 + D / 2);
  surface(0, Z0 + D / 2, W, D, Y, Y, false, Y - 0.2);
  const wall = (x, z, w, d) => {
    mesh(cave, new THREE.BoxGeometry(w, 0.55, d), rock, x, Y + 0.27, z);
    for (let k = 0; k < 4; k++) {
      const t = k / 3 - 0.5;
      mesh(cave, new THREE.DodecahedronGeometry(0.13 + (k % 2) * 0.04), k % 2 ? dark : rock, x + t * (w - 0.14), Y + 0.52, z + t * (d - 0.14));
    }
    block(x, z, w, d, false, Y - 1, Y + 6);
  };
  // 迷路（毎回同じ形）。穴掘り法
  let seed = 7;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const opened = new Set(), depth = new Map([[0, 0]]), stack = [0];
  while (stack.length) {
    const n = stack.at(-1), c = n % COLS, r = Math.floor(n / COLS);
    const next = [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]]
      .filter(([i, k]) => i >= 0 && i < COLS && k >= 0 && k < ROWS && !depth.has(k * COLS + i));
    if (!next.length) { stack.pop(); continue; }
    const [i, k] = next[Math.floor(random() * next.length)], m = k * COLS + i;
    opened.add(`${Math.min(n, m)}-${Math.max(n, m)}`);
    depth.set(m, stack.length);
    stack.push(m);
  }
  const center = (n) => ({ x: X0 + (n % COLS + 0.5) * CELL, z: Z0 + (Math.floor(n / COLS) + 0.5) * CELL });
  for (let n = 0; n < COLS * ROWS; n++) {
    const { x, z } = center(n);
    if (n % COLS < COLS - 1 && !opened.has(`${n}-${n + 1}`)) wall(x + CELL / 2, z, 0.18, CELL + 0.18);
    if (n + COLS < COLS * ROWS && !opened.has(`${n}-${n + COLS}`)) wall(x, z + CELL / 2, CELL + 0.18, 0.18);
  }
  wall(0, Z0, W, 0.18); wall(0, Z0 + D, W, 0.18); wall(X0, Z0 + D / 2, 0.18, D); wall(-X0, Z0 + D / 2, 0.18, D);
  // 光る水晶
  for (let n = 3; n < COLS * ROWS; n += 7) {
    const { x, z } = center(n), color = [0x4fe0ff, 0xc47bff, 0x7ee06a][n % 3];
    mesh(cave, new THREE.OctahedronGeometry(0.09), mat(color, { emissive: color, emissiveIntensity: 0.8 }), x + 0.34, Y + 0.14, z + 0.34).scale.y = 1.8;
  }
  const start = center(0);
  const goal = center([...depth].sort((a, b) => b[1] - a[1])[0][0]);          // いちばん遠い所に宝箱
  mesh(cave, new THREE.BoxGeometry(0.5, 0.26, 0.34), mat(0x7a4a28), goal.x, Y + 0.13, goal.z);
  mesh(cave, new THREE.BoxGeometry(0.52, 0.12, 0.36), mat(0x9a6232), goal.x, Y + 0.32, goal.z);
  for (const dx of [-0.18, 0, 0.18]) mesh(cave, new THREE.BoxGeometry(0.05, 0.4, 0.37), gold, goal.x + dx, Y + 0.2, goal.z);
  mesh(cave, new THREE.CircleGeometry(0.24, 16).rotateX(-Math.PI / 2), mat(0xfff0c0, { emissive: 0xffd27a }), start.x, Y + 0.01, start.z);   // 出口の光

  const make = (tag, style) => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    game.appendChild(e);
    return e;
  };
  const button = make('button', 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;padding:12px 18px;border-radius:12px;font-size:15px;white-space:nowrap;');
  const note = make('div', 'position:absolute;left:50%;top:230px;transform:translateX(-50%);z-index:5;display:none;width:min(80%,300px);padding:10px;background:rgba(0,0,0,.7);color:#fff;text-align:center;border-radius:14px;');
  const exit = make('button', 'position:absolute;left:50%;top:76px;transform:translateX(-50%);z-index:8;display:none;padding:10px 18px;border-radius:12px;font-size:15px;white-space:nowrap;');
  exit.textContent = '☀ 洞窟から出る';
  const goOut = () => teleport({ x: MOUTH.x, y: 0, z: MOUTH.z - 1.6, angle: Math.PI });
  exit.addEventListener('click', goOut);
  let near = null, noteTime = 0, looted = false;
  const say = (text) => { note.textContent = text; note.style.display = 'block'; noteTime = 3; };

  function use() {
    if (near === 'enter') {
      looted = false;
      teleport({ x: start.x, y: Y, z: start.z, angle: 0 });
      say('いちばん奥の宝箱をさがそう！');
    }
    else if (near === 'chest') {
      looted = true;
      let first = true;
      try { first = !localStorage.getItem('sochan-maze'); localStorage.setItem('sochan-maze', '1'); } catch { /* 保存できない */ }
      const coins = first ? 50 : 5;
      addCoins(coins);
      achieve('maze');
      say(`宝箱から ${coins}コインをゲット！`);
    }
  }
  button.addEventListener('click', use);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) use(); });

  function update(delta, p, height, playing) {
    noteTime -= delta;
    if (noteTime <= 0) note.style.display = 'none';
    cave.visible = height > 15 && height < 30;
    exit.style.display = playing && cave.visible ? 'block' : 'none';
    near = null;
    if (playing && cave.visible) {
      if (!looted && Math.hypot(p.x - goal.x, p.z - goal.z) < 0.65) near = 'chest';
    } else if (playing && island.visible && height < 0.5 && Math.hypot(p.x - MOUTH.x, p.z - MOUTH.z + 1) < 0.8) near = 'enter';
    button.style.display = near ? 'block' : 'none';
    if (near) button.textContent = { enter: '🕳 洞窟に入る', chest: '🎁 宝箱を開ける' }[near];
  }
  return { update };
}
