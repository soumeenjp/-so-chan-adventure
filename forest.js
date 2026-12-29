// 森のサバイバル（高さ80）。3日（1日5分）生き残れば成功
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { block, surface } from './map.js';

const Y = 80, UP = 90, DAY = 300, NIGHT = 210, DAYS = 3;
const START = { x: -1, y: Y, z: 102, angle: 0 };
const CAMP = { x: -2.5, z: 105 };
const LEVELS = [
  { name: 'かんたん', drain: 0.3, grow: 40, bite: 1.2, limit: 75, x: -7, gaps: [0.4, 0.45, 0.4, 0.5, 0.45, 0.5], width: 1.6 },
  { name: 'ふつう', drain: 0.45, grow: 55, bite: 0.9, limit: 55, x: 0, gaps: [0.5, 0.6, 1.1, 0.5, 0.6, 1.1, 0.5], width: 1.2 },
  { name: 'むずかしい', drain: 0.65, grow: 70, bite: 0.65, limit: 45, x: 7, gaps: [0.6, 1.2, 0.6, 1.3, 1.1, 0.6, 1.3, 1.2], width: 0.9 },
];
const FOOD = { fish: ['🐟', '生魚', 18], grilled: ['🍢', '焼き魚', 38], potato: ['🥔', 'いも', 22] };

export function createForest({ scene, game, teleport, onOpen, addCoins, achieve }) {
  const stage = new THREE.Group();
  stage.visible = false;
  scene.add(stage);
  const parts = new Map();
  const add = (color, geometry, x, y, z) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.translate(x, y, z);
    if (!parts.has(color)) parts.set(color, []);
    parts.get(color).push(g);
  };
  const box = (c, w, h, d, x, y, z) => add(c, new THREE.BoxGeometry(w, h, d), x, y, z);
  const rod = (c, r1, r2, h, x, y, z) => add(c, new THREE.CylinderGeometry(r1, r2, h, 8), x, y, z);
  const cone = (c, r, h, x, y, z, n = 8) => add(c, new THREE.ConeGeometry(r, h, n), x, y, z);
  const ball = (c, r, x, y, z) => add(c, new THREE.IcosahedronGeometry(r, 1), x, y, z);
  const wall = (x, z, w, d) => block(x, z, w, d, false, Y - 1, Y + 6);

  // 地面、川、木
  box(0x4d6b38, 90, 0.1, 90, 0, Y - 0.06, 114);
  surface(0, 114, 22, 36, Y, Y, false, Y - 0.2);
  box(0xa8956a, 3.6, 0.02, 38, 5.2, Y + 0.005, 114);
  box(0x3f8fb5, 2.8, 0.02, 38, 5.2, Y + 0.015, 114);
  wall(5.2, 114, 2.8, 36);
  for (let i = 0; i < 60; i++) ball(i % 2 ? 0x8d8a82 : 0x76736c, 0.14, 5.2 + (i % 2 ? 1.5 : -1.5), Y + 0.05, 96 + i * 0.6);
  for (const [x, z, w, d] of [[-11, 114, 0.3, 36], [11, 114, 0.3, 36], [0, 96, 22, 0.3], [0, 132, 22, 0.3]]) wall(x, z, w, d);
  const tree = (x, z, h) => {
    rod(0x5a3d28, 0.14, 0.24, 1.2, x, Y + 0.6, z);
    for (let k = 0; k < 3; k++) cone(k % 2 ? 0x25573a : 0x2f6a42, 1 - k * 0.24, h * 0.5, x, Y + 1.2 + k * h * 0.25, z);
  };
  for (let i = 0; i < 150; i++) {
    const side = i % 2 ? 1 : -1;
    tree(side * (11.4 + (i * 1.7) % 9), 92 + (i * 5.3) % 46, 2.4 + (i % 4) * 0.7);
  }
  for (let i = 0; i < 24; i++) tree(-11 + (i % 12) * 2, i < 12 ? 94.5 : 133.5, 3);
  for (const [x, z] of [[-8, 101], [-9, 108], [-8.5, 122], [-4, 126], [0.5, 120], [-6.5, 129], [1.5, 128], [9, 104], [8.6, 118], [1, 111]]) {
    tree(x, z, 3);
    wall(x, z, 0.4, 0.4);
  }
  for (let i = 0; i < 110; i++) {
    const x = -10.5 + (i * 3.7) % 13.5, z = 97 + (i * 6.1) % 34;
    cone(i % 2 ? 0x5f8a3c : 0x74a04a, 0.1, 0.22, x, Y + 0.1, z, 5);
    if (i % 9 === 0) { rod(0xf3e3c3, 0.03, 0.04, 0.1, x + 0.2, Y + 0.05, z); ball(0xd9463c, 0.07, x + 0.2, Y + 0.12, z); }
  }
  // テント、たき火、丸太
  add(0xd9822b, new THREE.CylinderGeometry(0.9, 0.9, 1.8, 3).rotateX(-Math.PI / 2), -5.5, Y + 0.45, 103);
  box(0x3a2a20, 0.55, 0.7, 0.04, -5.5, Y + 0.3, 103.92);
  wall(-5.5, 103, 1.6, 1.8);
  for (let i = 0; i < 9; i++) ball(0x7d7a72, 0.12, CAMP.x + Math.cos(i * 0.7) * 0.4, Y + 0.06, CAMP.z + Math.sin(i * 0.7) * 0.4);
  for (const t of [0, 1, 2]) add(0x6b4a32, new THREE.CylinderGeometry(0.05, 0.05, 0.55, 8).rotateZ(Math.PI / 2).rotateY(t), CAMP.x, Y + 0.07, CAMP.z);
  wall(CAMP.x, CAMP.z, 0.7, 0.7);
  add(0x6b4a32, new THREE.CylinderGeometry(0.18, 0.18, 1.3, 10).rotateZ(Math.PI / 2), -2.5, Y + 0.17, 106.6);
  const plots = [0, 1, 2, 3].map((i) => {
    const x = -6 + (i % 2) * 1.8, z = 112 + Math.floor(i / 2) * 2;
    box(0x6b4a32, 1.2, 0.08, 1.4, x, Y + 0.04, z);
    const plant = new THREE.Group();
    plant.position.set(x, Y + 0.09, z);
    stage.add(plant);
    const leaf = new THREE.MeshStandardMaterial({ color: 0x5fa044 });
    for (let k = 0; k < 9; k++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), leaf);
      m.position.set((k % 3 - 1) * 0.3, 0.09, (Math.floor(k / 3) - 1) * 0.36);
      m.scale.y = 1.2;
      plant.add(m);
    }
    return { x, z, plant, at: null };
  });
  // 夜のアスレチック（難易度ごとに横に並べる）
  const courses = LEVELS.map((level) => {
    const list = [];
    let z = 100;
    const platform = (length, color) => {
      list.push({ z: z + length / 2, length, color });
      surface(level.x, z + length / 2, level.width, length, UP, UP, false, UP - 0.2);
      z += length;
    };
    platform(2.4, 0x8a6240);
    level.gaps.forEach((gap, i) => { z += gap; platform(i % 2 ? 1.4 : 2, 0x9a7048); });
    const goal = z - 0.6;
    const group = new THREE.Group();
    group.visible = false;
    stage.add(group);
    for (const p of list) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(level.width, 0.2, p.length), new THREE.MeshStandardMaterial({ color: p.color, emissive: 0x2a1a08 }));
      m.position.set(level.x, UP - 0.1, p.z);
      group.add(m);
    }
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffe27a }));
    lamp.position.set(level.x, UP + 0.6, goal + 0.3);
    group.add(lamp);
    return { group, goal };
  });
  for (const [color, list] of parts) {
    stage.add(new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ color, roughness: 0.85 })));
  }
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2a }));
  fire.position.set(CAMP.x, Y + 0.34, CAMP.z);
  stage.add(fire);

  // ===== 画面 =====
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;padding:10px 14px;margin:3px;font-size:14px;';
  const dark = make('div', game, 'position:absolute;inset:0;z-index:1;pointer-events:none;background:#081030;opacity:0;');
  const hud = make('div', game, 'position:absolute;left:104px;right:74px;top:78px;z-index:5;display:none;text-align:center;font-size:12px;color:#fff;background:rgba(0,0,0,.6);border-radius:12px;padding:6px;');
  const info = make('p', hud, '');
  const bar = make('div', hud, 'height:10px;margin:4px 0;border-radius:5px;background:#555;overflow:hidden;');
  const fill = make('div', bar, 'height:100%;');
  const bag = make('div', hud, '');
  const quit = make('button', hud, BUTTON + 'padding:4px 10px;font-size:11px;', 'リタイア');
  const action = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;');
  const note = make('div', game, 'position:absolute;left:50%;top:250px;transform:translateX(-50%);z-index:12;display:none;width:min(80%,300px);padding:10px;background:rgba(0,0,0,.75);color:#fff;text-align:center;border-radius:14px;white-space:pre-line;');
  const menu = make('div', game, 'position:absolute;inset:0;z-index:13;display:none;overflow-y:auto;background:rgba(10,30,18,.96);color:#fff;text-align:center;padding:60px 20px;');
  make('h2', menu, 'margin-bottom:12px;', '🌲 森に迷いこんだ…');
  make('p', menu, 'margin-bottom:14px;line-height:1.8;white-space:pre-line;', '3日（1日5分）生き残れば帰れる。\n川で釣り、畑でいもを育てて食べよう。\n夜はアスレチック！ 時間内にゴールしてね。');

  let level = null, time = 0, hunger = 100, items = {}, night = null, cleared = 0, noteTime = 0, near = null, fishing = null, dirty = true, clock = 0;
  const say = (text, sec = 3) => { note.textContent = text; note.style.display = 'block'; noteTime = sec; };
  function end(message) {
    level = null; night = null; fishing = null;
    hud.style.display = action.style.display = 'none';
    dark.style.opacity = 0;
    courses.forEach((c) => { c.group.visible = false; });
    teleport();                                                // 自分の部屋へ
    say(message, 5);
  }
  function begin(i) {
    menu.style.display = 'none';
    level = i; time = 0; hunger = 100; cleared = 0; night = null; fishing = null; dirty = true;
    items = { fish: 0, grilled: [2, 1, 0][i], potato: 1, seed: [6, 4, 3][i] };
    plots.forEach((q) => { q.at = null; });
    teleport(START);
    say('森に迷いこんでしまった！\nまずは食べ物を用意しよう', 4);
  }
  LEVELS.forEach((l, i) => make('button', menu, BUTTON + 'display:block;width:220px;margin:8px auto;', l.name).addEventListener('click', () => begin(i)));
  make('button', menu, BUTTON, 'やめる').addEventListener('click', () => { menu.style.display = 'none'; });
  window.addEventListener('sochan-ride', (e) => { if (e.detail === 'forest') { onOpen(); menu.style.display = 'block'; } });
  quit.addEventListener('click', () => end('森からぬけ出して家に帰った'));

  function showBag() {
    bag.replaceChildren();
    for (const [id, [icon, name, value]] of Object.entries(FOOD)) {
      const b = make('button', bag, BUTTON + 'padding:6px 8px;font-size:12px;', `${icon}${name} ${items[id]}`);
      b.disabled = !items[id];
      b.addEventListener('click', () => {
        if (!items[id] || level === null) return;
        items[id]--;
        hunger = Math.min(100, hunger + value);
        dirty = true;
        say(`${name}を食べた（+${value}）`, 1.5);
      });
    }
    make('span', bag, 'margin-left:4px;', `🌱種 ${items.seed}`);
  }
  function use() {
    if (!near || level === null) return;
    if (near === 'fish') fishing = { phase: 'wait', t: 1.5 + Math.random() * 3 };
    else if (near === 'pull') {
      if (fishing.phase === 'bite') { items.fish++; say('魚が釣れた！'); } else say('早すぎた！ にげられた');
      fishing = null;
    } else if (near === 'cook') { items.fish--; items.grilled++; say('こんがり焼き魚ができた'); }
    else if (near.plot !== undefined) {
      const q = plots[near.plot];
      if (q.at === null) { items.seed--; q.at = time; say('いもを植えた'); }
      else if (time - q.at >= LEVELS[level].grow) { q.at = null; items.potato += 2; items.seed++; say('いもを2つ収穫した！'); }
      else say(`収穫まであと${Math.ceil(LEVELS[level].grow - (time - q.at))}秒`, 1.5);
    }
    dirty = true;
  }
  action.addEventListener('click', use);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) use(); });

  function update(delta, p, height, playing) {
    noteTime -= delta;
    if (noteTime <= 0) note.style.display = 'none';
    stage.visible = height > 75;
    clock += delta;
    fire.scale.y = 1 + Math.sin(clock * 11) * 0.2;
    if (level === null) return;
    if (!playing || (height < 75 && time > 1)) { level = null; night = null; hud.style.display = action.style.display = 'none'; dark.style.opacity = 0; return; }
    const set = LEVELS[level];
    time += delta;
    const before = Math.ceil(hunger / 5);
    hunger -= set.drain * delta;
    if (hunger <= 0) { end('おなかがすいて動けない…\n気がつくと家に戻っていた'); return; }
    const day = Math.floor(time / DAY), inDay = time - day * DAY, dusk = inDay >= NIGHT;

    // 夜になったらアスレチック開始
    if (dusk && !night && cleared <= day && day < DAYS) {
      night = { left: set.limit, day };
      fishing = null;
      courses[level].group.visible = true;
      teleport({ x: set.x, y: UP, z: 101, angle: 0 });
      say('🌙 夜になった！\n光のゴールまで急いで！', 4);
    }
    if (night) {
      night.left -= delta;
      if (night.left <= 0) { end('時間切れ…\n気がつくと家に戻っていた'); return; }
      if (height < UP - 1.5) teleport({ x: set.x, y: UP, z: 101, angle: 0 });
      else if (p.z >= courses[level].goal && height > UP - 0.5) {
        cleared = night.day + 1;
        night = null;
        courses[level].group.visible = false;
        teleport(START);
        say('クリア！ 朝までキャンプですごそう');
      }
    }
    if (time >= DAYS * DAY && cleared >= DAYS) {
      addCoins(100);
      achieve('survive');
      end('🎉 3日間生き残った！\n100コインをもらった');
      return;
    }
    dark.style.opacity = night ? 0.3 : dusk ? 0.45 : 0;

    plots.forEach((q) => {
      q.plant.visible = q.at !== null;
      if (q.at !== null) q.plant.scale.setScalar(0.3 + 0.7 * Math.min(1, (time - q.at) / set.grow));
    });
    hud.style.display = 'block';
    const left = Math.ceil((night ? night.left : (dusk ? DAY : NIGHT) - inDay));
    info.textContent = `${day + 1}日目 ${night ? '🌙ゴールまで' : dusk ? '🌙朝まで' : '☀夜まで'} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}　おなか ${Math.ceil(hunger)}`;
    fill.style.width = `${hunger}%`;
    fill.style.background = hunger > 30 ? '#7ed06a' : '#e0433a';
    if (dirty || before !== Math.ceil(hunger / 5)) { dirty = false; showBag(); }

    near = null;
    let label = '';
    if (fishing) {
      fishing.t -= delta;
      if (Math.hypot(p.x - 3.6, 0) > 1.2) fishing = null;
      else {
        if (fishing.t <= 0 && fishing.phase === 'wait') fishing = { phase: 'bite', t: set.bite };
        else if (fishing.t <= 0) { fishing = null; say('にげられた…', 1.5); }
        if (fishing) { near = 'pull'; label = fishing.phase === 'bite' ? '❗ いまだ！あわせる' : '🎣 まっている…'; }
      }
    } else if (!night) {
      const i = plots.findIndex((q) => Math.hypot(p.x - q.x, p.z - q.z) < 0.8);
      if (p.x > 3 && p.x < 3.9) { near = 'fish'; label = '🎣 川で釣る'; }
      else if (i >= 0 && (plots[i].at !== null || items.seed > 0)) {
        near = { plot: i };
        label = plots[i].at === null ? '🌱 いもを植える' : time - plots[i].at >= set.grow ? '🧺 収穫する' : '👀 育ちぐあい';
      } else if (items.fish > 0 && Math.hypot(p.x - CAMP.x, p.z - CAMP.z) < 1) { near = 'cook'; label = '🔥 魚を焼く'; }
    }
    action.style.display = near ? 'block' : 'none';
    if (near && action.textContent !== label) action.textContent = label;
  }
  return { update, isActive: () => menu.style.display === 'block' };
}
