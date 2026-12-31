// 森の脱出サバイバル（高さ80）。3日以内に脱出アイテム5つを集める
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { block, surface } from './map.js';
import { createFishing } from './fishing.js';

const Y = 80, DAY = 180, DAYS = 3, NIGHT = 110;           // 1日3分。最後の70秒が夜
const START = { x: -1, y: Y, z: 102, angle: 0 };
const CAMP = { x: -2.5, z: 105 };
const STATION = { x: 18, y: 0.3, z: -21.1, angle: 0 };    // そうちゃん駅
const LEVELS = [
  { name: 'かんたん', drain: 0.55, grow: 30, wolf: 0.7 },
  { name: 'ふつう', drain: 0.8, grow: 40, wolf: 0.9 },
  { name: 'むずかしい', drain: 1.1, grow: 50, wolf: 1.15 },
];
const FOOD = { fish: ['🐟', '生魚', 18], grilled: ['🍢', '焼き魚', 38], potato: ['🥔', 'いも', 22] };
const ITEMS = ['古い地図', '方位磁針', '非常用ラジオ', '脱出用の鍵', '救助用ロープ'];
const BUILDINGS = [
  [-30, 96, '森の管理小屋'], [30, 96, '山小屋'], [-30, 128, '廃倉庫'], [30, 128, '研究小屋'], [17, 114, '見張り小屋'],
  [-46, 70, '炭焼き小屋'], [46, 70, '猟師小屋'], [-46, 160, '古い教会'], [46, 160, '発電小屋'],
].map(([x, z, name]) => ({ x, z, name }));

// 夜のアスレチック: [すき間, 長さ, 高さ, 幅, 左右の位置, 動く幅, 消える]
const COURSE = { x: -18, z: 141 };
const STEPS = [
  [0, 2, 0.3, 1.4, 0], [0.55, 0.9, 0.45, 0.8, 0.3], [0.6, 0.8, 0.6, 0.7, -0.4],
  [0.65, 0.9, 0.6, 0.8, 0, 0.8], [0.6, 0.7, 0.5, 0.6, 0.3, 0, true], [0.5, 1.6, 0.5, 1.2, 0],
  [0.7, 0.7, 0.65, 0.6, -0.5, 0, true], [0.65, 0.8, 0.65, 0.6, 0, 1], [0.75, 0.6, 0.5, 0.55, 0.4], [0.6, 1.8, 0.5, 1.4, 0],
];
const CHECKPOINT = 5;
const MUSHROOMS = [[-9, 97], [-7, 118], [0, 124], [-15, 105], [10, 100], [12, 122], [-22, 118], [-2, 134], [15, 104], [-16, 92]];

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
  const mesh = (parent, geometry, color, x, y, z, extra) => {
    const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra }));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // 地面、川、橋
  box(0x4d6b38, 140, 0.1, 140, 0, Y - 0.06, 114);
  surface(0, 114, 140, 140, Y, Y, false, Y - 0.2);
  box(0xa8956a, 3.6, 0.02, 38, 5.2, Y + 0.005, 114);
  box(0x3f8fb5, 2.8, 0.02, 38, 5.2, Y + 0.015, 114);
  // 川の当たり判定は見た目の水と同じ幅。z=107.5 の橋は渡れる
  wall(5.2, (95 + 106.7) / 2, 2.6, 106.7 - 95);
  wall(5.2, (108.3 + 133) / 2, 2.6, 133 - 108.3);
  box(0x8a6240, 3.4, 0.03, 1.5, 5.2, Y + 0.03, 107.5);
  for (const s of [-0.75, 0.75]) box(0x5b3a28, 3.4, 0.08, 0.08, 5.2, Y + 0.25, 107.5 + s);
  for (let i = 0; i < 60; i++) {
    const z = 96 + i * 0.6;
    if (Math.abs(z - 107.5) > 1) ball(i % 2 ? 0x8d8a82 : 0x76736c, 0.14, 5.2 + (i % 2 ? 1.5 : -1.5), Y + 0.05, z);
  }

  // 木（当たり判定は幹の太さに合わせる）
  const tree = (x, z, h) => {
    rod(0x5a3d28, 0.14, 0.24, 1.2, x, Y + 0.6, z);
    for (let k = 0; k < 3; k++) cone(k % 2 ? 0x25573a : 0x2f6a42, 1 - k * 0.24, h * 0.5, x, Y + 1.2 + k * h * 0.25, z);
    wall(x, z, 0.3, 0.3);
  };
  const utilityChests = [
    { x: -12, z: 96, reward: { seed: 6 }, label: '芋の種 ×6' },
    { x: 12, z: 96, reward: { rod: true }, label: '釣り竿' },
    { x: -12, z: 132, reward: { wateringCan: true }, label: 'じょうろ' },
    { x: 12, z: 132, reward: { seed: 6 }, label: '芋の種 ×6' },
    { x: -18, z: 114, reward: { seed: 4 }, label: '芋の種 ×4' },
  ];
  const reserved = (x, z) =>
    BUILDINGS.some((b) => Math.abs(x - b.x) < 5.5 && Math.abs(z - b.z) < 5.5) ||
    utilityChests.some((b) => Math.hypot(x - b.x, z - b.z) < 2.2) ||
    (Math.abs(x - COURSE.x) < 4 && z > 138 && z < 160);
  for (let i = 0; i < 520; i++) {
    const x = -62 + ((i * 37.7) % 124), z = 48 + ((i * 53.9) % 132);
    const nearBase = Math.hypot(x + 3, z - 108) < 13;
    const nearRiver = Math.abs(x - 5.2) < 5.2 && z > 94 && z < 134;
    if (!nearBase && !nearRiver && !reserved(x, z)) tree(x, z, 2.8 + (i % 6) * 0.55);
  }
  for (const [x, z] of [[-8, 101], [-9, 108], [-8.5, 122], [-4, 126], [0.5, 120], [-6.5, 129], [1.5, 128], [9, 104], [8.6, 118], [1, 111]]) {
    if (!reserved(x, z)) tree(x, z, 3);
  }
  // 森の外周
  for (const [x, z, w, d] of [[0, 44, 140, 0.8], [0, 184, 140, 0.8], [-70, 114, 0.8, 140], [70, 114, 0.8, 140]]) wall(x, z, w, d);
  for (let i = 0; i < 110; i++) {
    const x = -10.5 + (i * 3.7) % 13.5, z = 97 + (i * 6.1) % 34;
    cone(i % 2 ? 0x5f8a3c : 0x74a04a, 0.1, 0.22, x, Y + 0.1, z, 5);
  }
  // テント、たき火、丸太
  add(0xd9822b, new THREE.CylinderGeometry(0.9, 0.9, 1.8, 3).rotateX(-Math.PI / 2), -5.5, Y + 0.45, 103);
  box(0x3a2a20, 0.55, 0.7, 0.04, -5.5, Y + 0.3, 103.92);
  wall(-5.5, 103, 1.6, 1.8);
  for (let i = 0; i < 9; i++) ball(0x7d7a72, 0.12, CAMP.x + Math.cos(i * 0.7) * 0.4, Y + 0.06, CAMP.z + Math.sin(i * 0.7) * 0.4);
  for (const t of [0, 1, 2]) add(0x6b4a32, new THREE.CylinderGeometry(0.05, 0.05, 0.55, 8).rotateZ(Math.PI / 2).rotateY(t), CAMP.x, Y + 0.07, CAMP.z);
  wall(CAMP.x, CAMP.z, 0.6, 0.6);
  add(0x6b4a32, new THREE.CylinderGeometry(0.18, 0.18, 1.3, 10).rotateZ(Math.PI / 2), -2.5, Y + 0.17, 106.6);
  wall(-2.5, 106.6, 1.3, 0.36);

  // 畑
  const plots = [0, 1, 2, 3].map((i) => {
    const x = -6 + (i % 2) * 1.8, z = 112 + Math.floor(i / 2) * 2;
    box(0x6b4a32, 1.2, 0.08, 1.4, x, Y + 0.04, z);
    const plant = new THREE.Group();
    plant.position.set(x, Y + 0.09, z);
    stage.add(plant);
    for (let k = 0; k < 9; k++) mesh(plant, new THREE.SphereGeometry(0.11, 8, 6), 0x5fa044, (k % 3 - 1) * 0.3, 0.09, (Math.floor(k / 3) - 1) * 0.36);
    return { x, z, plant, at: null };
  });

  // 探索できる建物（南側が入口）
  const roofs = BUILDINGS.map((b) => {
    box(0x806044, 7.6, 0.04, 7.6, b.x, Y + 0.02, b.z);
    for (const [dx, dz, w, d] of [[0, -3.8, 7.8, 0.3], [-3.8, 0, 0.3, 7.8], [3.8, 0, 0.3, 7.8], [-2.55, 3.8, 2.7, 0.3], [2.55, 3.8, 2.7, 0.3]]) {
      box(0x9a7958, w, 3.2, d, b.x + dx, Y + 1.6, b.z + dz);
      wall(b.x + dx, b.z + dz, w, d);
    }
    for (const dx of [-2, 2]) box(0x75b6c9, 0.95, 0.85, 0.06, b.x + dx, Y + 2, b.z - 3.63);
    box(0x5b3d2b, 1.9, 0.55, 0.12, b.x, Y + 2.65, b.z + 3.98);
    return { ...b, roof: mesh(stage, new THREE.BoxGeometry(8.35, 0.32, 8.35), 0x594132, b.x, Y + 3.35, b.z) };
  });
  for (const [color, list] of parts) mesh(stage, mergeGeometries(list), color, 0, 0, 0);
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2a }));
  fire.position.set(CAMP.x, Y + 0.34, CAMP.z);
  stage.add(fire);

  // 宝箱（建物の箱は、中身が毎回変わる）
  const chests = [...utilityChests, ...BUILDINGS.map((b) => ({ x: b.x, z: b.z - 1.2, building: b }))].map((data) => {
    const group = new THREE.Group();
    group.position.set(data.x, Y, data.z);
    stage.add(group);
    mesh(group, new THREE.BoxGeometry(0.9, 0.48, 0.62), 0x80502b, 0, 0.25, 0);
    mesh(group, new THREE.BoxGeometry(0.96, 0.2, 0.68), 0x80502b, 0, 0.58, 0);
    mesh(group, new THREE.BoxGeometry(0.12, 0.62, 0.7), 0xd6a83c, 0, 0.36, 0, { metalness: 0.55 });
    wall(data.x, data.z, 0.9, 0.65);
    return { ...data, group, opened: false };
  });

  // 夜のアスレチック（夜だけ現れる）
  const course = new THREE.Group();
  stage.add(course);
  let edge = COURSE.z;
  const steps = STEPS.map(([gap, len, top, width, dx, amp = 0, blink = false], i) => {
    const z = edge + gap + len / 2;
    edge = z + len / 2;
    const color = i === STEPS.length - 1 ? 0xf2c230 : blink ? 0xc47bff : amp ? 0x4fe0ff : 0x9a9488;
    const m = mesh(course, new THREE.BoxGeometry(width, 0.14, len), color, COURSE.x + dx, Y + top - 0.07, z, { emissive: color, emissiveIntensity: 0.45 });
    return { z, len, top, width, x: COURSE.x + dx, home: COURSE.x + dx, amp, blink, mesh: m, on: false, area: surface(0, -500, 0.1, 0.1, 0) };
  });
  function placeStep(s, on) {
    s.on = on;
    s.mesh.visible = on;
    s.mesh.position.x = s.x;
    Object.assign(s.area, on
      ? { x1: s.x - s.width / 2, x2: s.x + s.width / 2, z1: s.z - s.len / 2, z2: s.z + s.len / 2, y: Y + s.top, y2: Y + s.top, base: Y + s.top - 0.14 }
      : { x1: 0, x2: 0, z1: -500, z2: -500, y: 0, y2: 0, base: 0 });
  }

  // キノコ（食べると回復。まれに毒）
  const mushrooms = MUSHROOMS.map(([x, z]) => {
    const g = new THREE.Group();
    g.position.set(x, Y, z);
    stage.add(g);
    mesh(g, new THREE.CylinderGeometry(0.04, 0.06, 0.14, 8), 0xf3e3c3, 0, 0.07, 0);
    mesh(g, new THREE.SphereGeometry(0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xd9463c, 0, 0.12, 0);
    return g;
  });
  // 夜のオオカミ
  const wolves = [[-24, 92], [24, 140], [-30, 150], [30, 100]].map(([x, z]) => {
    const g = new THREE.Group();
    stage.add(g);
    mesh(g, new THREE.BoxGeometry(0.24, 0.22, 0.55), 0x555a66, 0, 0.3, 0);
    mesh(g, new THREE.BoxGeometry(0.22, 0.2, 0.22), 0x555a66, 0, 0.45, 0.34);
    for (const s of [-1, 1]) {
      mesh(g, new THREE.ConeGeometry(0.05, 0.13, 6), 0x3f4450, s * 0.07, 0.6, 0.32);
      mesh(g, new THREE.SphereGeometry(0.025, 8, 6), 0xffe04a, s * 0.06, 0.48, 0.46, { emissive: 0xffd000 });
      for (const dz of [-0.2, 0.2]) mesh(g, new THREE.BoxGeometry(0.06, 0.2, 0.06), 0x3f4450, s * 0.08, 0.1, dz);
    }
    return { g, x, z, rest: 0 };
  });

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
  const hud = make('div', game, 'position:absolute;left:96px;right:74px;top:112px;z-index:5;display:none;text-align:center;font-size:12px;color:#fff;background:rgba(0,0,0,.72);border-radius:12px;padding:6px;');
  // 左列の「地図」ボタンの下に置いて、重ならないようにする
  const hudToggle = make('button', game, 'position:absolute;left:16px;top:214px;z-index:4;display:none;width:72px;height:52px;border-radius:14px;font-size:12px;white-space:pre-line;');
  let hudOpen = true;
  const toggleLabel = () => { hudToggle.textContent = hudOpen ? '📊\n閉じる' : '📊\n状態'; };
  hudToggle.addEventListener('click', () => { hudOpen = !hudOpen; toggleLabel(); });
  const info = make('p', hud, '');
  const bar = make('div', hud, 'height:10px;margin:4px 0;border-radius:5px;background:#555;overflow:hidden;');
  const fill = make('div', bar, 'height:100%;');
  const bag = make('div', hud, '');
  const quit = make('button', hud, BUTTON + 'padding:4px 10px;font-size:11px;', 'リタイア');
  const action = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;');
  const note = make('div', game, 'position:absolute;left:50%;bottom:230px;transform:translateX(-50%);z-index:12;display:none;width:min(80%,300px);padding:10px;background:rgba(0,0,0,.8);color:#fff;text-align:center;border-radius:14px;white-space:pre-line;pointer-events:none;');
  const menu = make('div', game, 'position:absolute;inset:0;z-index:13;display:none;overflow-y:auto;background:rgba(10,30,18,.96);color:#fff;text-align:center;padding:60px 20px;');
  make('h2', menu, 'margin-bottom:12px;', '🌲 森に迷いこんだ…');
  make('p', menu, 'margin-bottom:14px;line-height:1.8;white-space:pre-line;', '3日間（1日3分）のうちに、建物の箱から\n脱出アイテムを5つ集めよう！\n夜はアスレチックでヒントがもらえる。\nオオカミが出たら、たき火か建物へ。');

  let level = null, time = 0, hunger = 100, items = {}, noteTime = 0, near = null, dirty = true, clock = 0;
  let running = false, checkpoint = 0, night = false, cleared = false, hints = [];
  const say = (text, sec = 3) => { note.textContent = text; note.style.display = 'block'; noteTime = sec; };
  const hideUI = () => { hud.style.display = hudToggle.style.display = action.style.display = 'none'; dark.style.opacity = 0; };
  function stop() {
    level = null;
    running = night = false;
    steps.forEach((s) => placeStep(s, false));
    forestFishing.close();
    hideUI();
  }
  function end(message) {
    stop();
    teleport();                                            // 自分の部屋へ
    say(message, 5);
  }
  function begin(i) {
    menu.style.display = 'none';
    level = i; time = 0; hunger = 100; dirty = true; hudOpen = true; night = cleared = running = false; hints = [];
    items = { fish: 0, grilled: [2, 1, 0][i], potato: 1, seed: 0, rod: false, wateringCan: false, escapeItems: [] };
    plots.forEach((q) => { q.at = null; });
    const inside = chests.filter((c) => c.building);
    const order = [...inside].sort(() => Math.random() - 0.5);
    order.forEach((c, k) => { c.item = ITEMS[k] || null; });
    chests.forEach((c) => { c.opened = false; c.group.rotation.x = 0; });
    mushrooms.forEach((m) => { m.visible = true; });
    teleport(START);
    hudToggle.style.display = 'block';
    toggleLabel();
    say('森に迷いこんでしまった！\nまずは食べ物を用意しよう', 4);
  }
  LEVELS.forEach((l, i) => make('button', menu, BUTTON + 'display:block;width:220px;margin:8px auto;', l.name).addEventListener('click', () => begin(i)));
  make('button', menu, BUTTON, 'やめる').addEventListener('click', () => {
    menu.style.display = 'none';
    teleport(STATION);                                     // 街の駅へもどる
  });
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
    make('span', bag, 'display:block;margin-top:5px;white-space:pre-line;', `🌱種 ${items.seed}　🎣${items.rod ? '○' : '×'}　🚿${items.wateringCan ? '○' : '×'}　🗝️ ${items.escapeItems.length}/5${hints.length ? `\n💡${hints.join('\n💡')}` : ''}`);
  }

  const forestFishing = createFishing({
    scene, game,
    water: { x: 5.2, z: 114, w: 2.8, d: 38 },
    groundY: Y,
    createEnvironment: false,
    customChairs: [101, 114, 127].map((z) => ({ x: 2.9, z, angle: Math.PI / 2, height: Y })),
    canFish: () => level !== null && !!items.rod,
    onNeedRod: () => say('釣りには、宝箱の釣り竿が必要だよ'),
    sit: () => {}, stand: () => {}, onCarry: () => {}, onBite: () => {},
    onCatch: (fish) => { items.fish++; dirty = true; say(`${fish.name}が釣れた！`, 2.5); },
  });

  function giveHint() {
    const rest = chests.filter((c) => c.item && !c.opened && !hints.some((h) => h.includes(c.item)));
    const c = rest[Math.floor(Math.random() * rest.length)];
    if (!c) return say('クリア！ もう教えるヒントはないよ');
    const b = c.building;
    const where = Math.abs(b.x) < 20 ? '川の東' : `${b.z < 114 ? '北' : '南'}${b.x < 0 ? '西' : '東'}`;
    const hint = `${c.item}は${where}の「${b.name}」`;
    hints.push(hint);
    dirty = true;
    say(`🏁 アスレチッククリア！\n💡ヒント: ${hint}`, 6);
  }

  function use() {
    if (!near || level === null) return;
    if (near.chest !== undefined) {
      const chest = chests[near.chest];
      if (chest.opened) return;
      chest.opened = true;
      chest.group.rotation.x = -0.35;
      if (chest.item) {
        items.escapeItems.push(chest.item);
        hints = hints.filter((h) => !h.startsWith(chest.item));
        say(`脱出アイテムを発見！\n${chest.item}（${items.escapeItems.length}/5）`);
        if (items.escapeItems.length >= 5) {
          addCoins(100);
          achieve('survive');
          end('🎉 脱出成功！\n100コインを獲得！');
          return;
        }
      } else if (chest.building) {
        items.grilled++; items.potato++;
        say('アイテムはなかった…\n焼き魚といもを見つけた');
      } else {
        for (const [id, value] of Object.entries(chest.reward)) {
          if (id === 'seed') items.seed += value;
          else items[id] = value;
        }
        say(`${chest.label}を手に入れた`);
      }
    } else if (near.mushroom !== undefined) {
      mushrooms[near.mushroom].visible = false;
      const poison = Math.random() < 0.2;
      hunger = Math.max(1, Math.min(100, hunger + (poison ? -20 : 15)));
      say(poison ? '🤢 毒キノコだった！（-20）' : '🍄 おいしい！（+15）', 2);
    } else if (near === 'needRod') {
      say('釣りには、宝箱の釣り竿が必要だよ');
    } else if (near.plot !== undefined) {
      const q = plots[near.plot];
      if (!items.wateringCan) say('畑を使うには、じょうろが必要だよ');
      else if (q.at === null && items.seed > 0) { items.seed--; q.at = time; say('水をあげて、芋を植えた'); }
      else if (q.at === null) say('芋の種がないよ。宝箱を探そう');
      else if (time - q.at >= LEVELS[level].grow) { q.at = null; items.potato += 2; say('芋を2つ収穫した！'); }
      else say(`収穫まであと${Math.ceil(LEVELS[level].grow - (time - q.at))}秒`, 1.5);
    } else if (near === 'cook') {
      if (items.fish > 0) {
        const n = items.fish;
        items.fish = 0;
        items.grilled += n;
        say(`焼き魚が${n}個できた！`);
      } else say('まずは川で魚を釣ってこよう');
    }
    dirty = true;
  }
  action.addEventListener('click', use);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) use(); });

  function updateCourse(p, height) {
    steps.forEach((s, i) => {
      const riding = s.on && Math.abs(height - Y - s.top) < 0.08 &&
        Math.abs(p.x - s.x) < s.width / 2 + 0.1 && Math.abs(p.z - s.z) < s.len / 2 + 0.1;
      const beat = (clock + i * 0.9) % 3.2;
      const on = night && (!s.blink || beat < 2.1);
      const x = s.home + Math.sin(clock * 1.5 + i) * s.amp;
      if (riding && on) p.x += x - s.x;
      s.x = x;
      placeStep(s, on);
      s.mesh.material.emissiveIntensity = s.blink && beat > 1.5 && Math.floor(clock * 10) % 2 ? 1.2 : 0.45;   // 消える前に点滅
      if (!riding || !on) return;
      running = true;
      if (i === CHECKPOINT) checkpoint = 1;
      if (i === 0) checkpoint = 0;
      if (i === steps.length - 1 && !cleared) { cleared = true; running = false; giveHint(); }
    });
    if (!night) running = false;
    if (running && height < Y + 0.15) {
      running = false;
      if (p.z < COURSE.z + 2) return;                       // 手前に降りただけ
      const s = steps[checkpoint ? CHECKPOINT : 0];
      teleport({ x: s.x, y: Y + s.top, z: s.z, angle: 0 });
      say(cleared ? 'おかえり' : '落ちた！ やり直し', 1.5);
    }
  }

  function updateWolves(delta, p, height) {
    const safe = running || height > Y + 0.15 || Math.hypot(p.x - CAMP.x, p.z - CAMP.z) < 3 ||
      BUILDINGS.some((b) => Math.abs(p.x - b.x) < 3.8 && Math.abs(p.z - b.z) < 3.8);
    for (const w of wolves) {
      w.g.visible = night;
      if (!night) continue;
      w.rest -= delta;
      const dx = p.x - w.x, dz = p.z - w.z, d = Math.hypot(dx, dz);
      const chasing = !safe && w.rest <= 0 && d < 25;
      const angle = chasing ? Math.atan2(dx, dz) : clock * 0.3 + w.rest;
      const speed = chasing ? LEVELS[level].wolf : 0.3;
      w.x = THREE.MathUtils.clamp(w.x + Math.sin(angle) * speed * delta, -60, 60);
      w.z = THREE.MathUtils.clamp(w.z + Math.cos(angle) * speed * delta, 50, 178);
      w.g.position.set(w.x, Y, w.z);
      w.g.rotation.y = angle;
      if (chasing && d < 0.45) {
        w.rest = 8;
        hunger -= 20;
        say('🐺 オオカミにおそわれた！（おなか -20）', 2);
      }
    }
  }

  function update(delta, p, height, playing) {
    noteTime -= delta;
    if (noteTime <= 0) note.style.display = 'none';
    stage.visible = level !== null || menu.style.display === 'block';
    if (level === null) return;
    if (height < 75) { stop(); return; }                   // 森から出たら終了
    if (!playing) { action.style.display = 'none'; return; } // 地図などを開いている間は一時停止

    clock += delta;
    time += delta;
    fire.scale.y = 1 + Math.sin(clock * 11) * 0.2;
    const set = LEVELS[level];
    const day = Math.floor(time / DAY);
    const isNight = time % DAY >= NIGHT;
    if (isNight && !night) {
      cleared = false; checkpoint = 0;
      wolves.forEach((w, i) => {
        const a = i * 1.57 + 0.8;
        w.x = THREE.MathUtils.clamp(p.x + Math.cos(a) * 18, -60, 60);
        w.z = THREE.MathUtils.clamp(p.z + Math.sin(a) * 18, 50, 178);
        w.rest = 3 + i;
      });
      say('🌙 夜になった。アスレチックが光りだした！\nオオカミに気をつけて', 4);
    } else if (!isNight && night) {
      mushrooms.forEach((m) => { m.visible = true; });
      say('☀ 朝になった', 2);
    }
    night = isNight;
    dark.style.opacity = night ? 0.32 : 0;
    hunger -= set.drain * delta;
    updateCourse(p, height);
    updateWolves(delta, p, height);
    if (hunger <= 0) { end('おなかがすいて動けない…\n気がつくと家に戻っていた'); return; }
    if (time >= DAYS * DAY) { end('時間切れ！\n脱出アイテムを集められなかった…'); return; }

    plots.forEach((q) => {
      q.plant.visible = q.at !== null;
      if (q.at !== null) q.plant.scale.setScalar(0.3 + 0.7 * Math.min(1, (time - q.at) / set.grow));
    });
    for (const b of roofs) b.roof.visible = !(Math.abs(p.x - b.x) < 4.2 && Math.abs(p.z - b.z) < 4.2);
    hud.style.display = hudOpen ? 'block' : 'none';
    hudToggle.style.display = 'block';
    const left = Math.max(0, Math.ceil(DAYS * DAY - time));
    const next = night ? `朝まで${Math.ceil(DAY - (time % DAY))}秒` : `夜まで${Math.ceil(NIGHT - (time % DAY))}秒`;
    info.textContent = `${day + 1}日目 ${night ? '🌙夜' : '☀昼'}（${next}）　残り ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}　おなか ${Math.ceil(hunger)}`;
    fill.style.width = `${Math.max(0, hunger)}%`;
    fill.style.background = hunger > 30 ? '#7ed06a' : '#e0433a';
    const tick = Math.ceil(hunger / 5);
    if (dirty || bag.dataset.tick !== String(tick)) { dirty = false; bag.dataset.tick = tick; showBag(); }

    near = null;
    let label = '';
    const chest = chests.findIndex((c) => !c.opened && Math.hypot(p.x - c.x, p.z - c.z) < 1.1);
    const plot = plots.findIndex((q) => Math.hypot(p.x - q.x, p.z - q.z) < 0.8);
    const mushroom = mushrooms.findIndex((m) => m.visible && Math.hypot(p.x - m.position.x, p.z - m.position.z) < 0.5);
    if (chest >= 0) { near = { chest }; label = '🎁 宝箱を開ける'; }
    else if (mushroom >= 0) { near = { mushroom }; label = '🍄 キノコを食べる'; }
    else if (plot >= 0) {
      near = { plot };
      const q = plots[plot];
      label = !items.wateringCan ? '🚿 じょうろが必要' :
        q.at === null ? (items.seed > 0 ? '🌱 芋を植える' : '🌱 種が必要') :
        time - q.at >= set.grow ? '🧺 収穫する' : '👀 育ちぐあい';
    } else if (!items.rod && Math.abs(p.x - 2.9) < 0.6 && p.z > 96 && p.z < 132) { near = 'needRod'; label = '🎣 釣り竿が必要'; }
    else if (Math.hypot(p.x - CAMP.x, p.z - CAMP.z) < 2.2) {
      near = 'cook';
      label = items.fish > 0 ? `🔥 魚${items.fish}匹を焼く` : '🐟 焼く魚がない（川で釣ろう）';
    }
    forestFishing.update(delta, p, height, true);
    action.style.display = near ? 'block' : 'none';
    if (near && action.textContent !== label) action.textContent = label;
  }
        return {
    update,
    isActive: () => menu.style.display === 'block' || forestFishing.isActive(),
    isMenuOpen: () => menu.style.display === 'block',
    isSurviving: () => level !== null,
  };
}
