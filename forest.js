// 森の脱出サバイバル（高さ80）。3日以内に脱出アイテム5つを集める
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { block, surface } from './map.js';
import { createFishing } from './fishing.js';

const Y = 80, DAY = 300, DAYS = 3;
const START = { x: -1, y: Y, z: 102, angle: 0 };
const CAMP = { x: -2.5, z: 105 };
const LEVELS = [
  { name: 'かんたん', drain: 0.3, grow: 40 },
  { name: 'ふつう', drain: 0.45, grow: 55 },
  { name: 'むずかしい', drain: 0.65, grow: 70 },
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
  box(0x4d6b38, 140, 0.1, 140, 0, Y - 0.06, 114);
  // 見た目の地面と同じ範囲を歩けるようにする。
  surface(0, 114, 140, 140, Y, Y, false, Y - 0.2);
  box(0xa8956a, 3.6, 0.02, 38, 5.2, Y + 0.005, 114);
  box(0x3f8fb5, 2.8, 0.02, 38, 5.2, Y + 0.015, 114);
  wall(5.2, 114, 2.8, 36);
  for (let i = 0; i < 60; i++) ball(i % 2 ? 0x8d8a82 : 0x76736c, 0.14, 5.2 + (i % 2 ? 1.5 : -1.5), Y + 0.05, 96 + i * 0.6);
  // 川の両岸は水に入れないようにする
  for (const [x, z, w, d] of [[3.6, 114, 0.25, 36], [6.8, 114, 0.25, 36]]) wall(x, z, w, d);
  const tree = (x, z, h) => {
    rod(0x5a3d28, 0.14, 0.24, 1.2, x, Y + 0.6, z);
    for (let k = 0; k < 3; k++) cone(k % 2 ? 0x25573a : 0x2f6a42, 1 - k * 0.24, h * 0.5, x, Y + 1.2 + k * h * 0.25, z);
  };
  // 脱出アイテムを探す5つの建物。入口は南側（+Z）。
  const escapeBuildings = [
    { x: -30, z: 96, name: '森の管理小屋', item: '古い地図' },
    { x: 30, z: 96, name: '山小屋', item: '方位磁針' },
    { x: -30, z: 128, name: '廃倉庫', item: '非常用ラジオ' },
    { x: 30, z: 128, name: '研究小屋', item: '脱出用の鍵' },
    { x: 17, z: 114, name: '見張り小屋', item: '救助用ロープ' },
  ];
  const utilityChestSpots = [
    { x: -12, z: 96 }, { x: 12, z: 96 },
    { x: -12, z: 132 }, { x: 12, z: 132 }, { x: -18, z: 114 },
  ];
  const nearStructure = (x, z) =>
    escapeBuildings.some((b) => Math.abs(x - b.x) < 5.5 && Math.abs(z - b.z) < 5.5) ||
    utilityChestSpots.some((b) => Math.hypot(x - b.x, z - b.z) < 2.2);
  // 森を広大にし、探索できる範囲全体に木を配置
  for (let i = 0; i < 520; i++) {
    const x = -62 + ((i * 37.7) % 124);
    const z = 48 + ((i * 53.9) % 132);
    // スタート地点・キャンプ・畑・川沿いの通路は空ける
    const nearBase = Math.hypot(x + 3, z - 108) < 13;
    const nearRiver = Math.abs(x - 5.2) < 5.2 && z > 94 && z < 134;
    if (nearBase || nearRiver || nearStructure(x, z)) continue;
    const h = 2.8 + (i % 6) * 0.55;
    tree(x, z, h);
    wall(x, z, 0.55, 0.55);
  }
  // 森の外周
  for (const [x, z, w, d] of [
    [0, 44, 140, 0.8], [0, 184, 140, 0.8],
    [-70, 114, 0.8, 140], [70, 114, 0.8, 140],
  ]) wall(x, z, w, d);
  for (const [x, z] of [[-8, 101], [-9, 108], [-8.5, 122], [-4, 126], [0.5, 120], [-6.5, 129], [1.5, 128], [9, 104], [8.6, 118], [1, 111]]) {
    if (nearStructure(x, z)) continue;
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
  // ===== 探索できる建物 =====
  const roofs = [];
  for (const b of escapeBuildings) {
    surface(b.x, b.z, 7.5, 7.5, Y, Y, false, Y - 0.2);
    box(0x806044, 7.6, 0.12, 7.6, b.x, Y + 0.06, b.z);
    // 外壁。南側に入口を開ける。
    box(0x9a7958, 7.8, 3.2, 0.3, b.x, Y + 1.6, b.z - 3.8);
    box(0x9a7958, 0.3, 3.2, 7.8, b.x - 3.8, Y + 1.6, b.z);
    box(0x9a7958, 0.3, 3.2, 7.8, b.x + 3.8, Y + 1.6, b.z);
    box(0x9a7958, 2.7, 3.2, 0.3, b.x - 2.55, Y + 1.6, b.z + 3.8);
    box(0x9a7958, 2.7, 3.2, 0.3, b.x + 2.55, Y + 1.6, b.z + 3.8);
    // 壁の当たり判定。入口には壁を置かない。
    wall(b.x, b.z - 3.8, 7.8, 0.3);
    wall(b.x - 3.8, b.z, 0.3, 7.8);
    wall(b.x + 3.8, b.z, 0.3, 7.8);
    wall(b.x - 2.55, b.z + 3.8, 2.7, 0.3);
    wall(b.x + 2.55, b.z + 3.8, 2.7, 0.3);
    // 窓
    box(0x75b6c9, 0.95, 0.85, 0.06, b.x - 2.0, Y + 2.0, b.z - 3.63);
    box(0x75b6c9, 0.95, 0.85, 0.06, b.x + 2.0, Y + 2.0, b.z - 3.63);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(8.35, 0.32, 8.35),
      new THREE.MeshStandardMaterial({ color: 0x594132, roughness: 0.9 })
    );
    roof.position.set(b.x, Y + 3.35, b.z);
    roof.castShadow = true;
    roof.receiveShadow = true;
    stage.add(roof);
    roofs.push({ x: b.x, z: b.z, roof });
    box(0x5b3d2b, 1.9, 0.55, 0.12, b.x, Y + 2.65, b.z + 3.98);
  }
  for (const [color, list] of parts) {
    stage.add(new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ color, roughness: 0.85 })));
  }
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 8), new THREE.MeshBasicMaterial({ color: 0xff8a2a }));
  fire.position.set(CAMP.x, Y + 0.34, CAMP.z);
  stage.add(fire);

  // ===== 森の宝箱 =====
  const chestData = [
    // 釣り・畑用の道具箱
    { x: -12, z: 96, reward: { seed: 6 }, label: '芋の種 ×6' },
    { x: 12, z: 96, reward: { rod: true }, label: '釣り竿' },
    { x: -12, z: 132, reward: { wateringCan: true }, label: 'じょうろ' },
    { x: 12, z: 132, reward: { seed: 6 }, label: '芋の種 ×6' },
    { x: -18, z: 114, reward: { seed: 4 }, label: '芋の種 ×4' },
    // 5つの建物の中にある脱出アイテム箱
    ...escapeBuildings.map((b) => ({
      x: b.x, z: b.z - 1.2, reward: {}, label: b.item, escapeItem: b.item,
    })),
  ];
  const chests = chestData.map((data) => {
    const group = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x80502b, roughness: 0.8 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd6a83c, metalness: 0.55, roughness: 0.35 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.48, 0.62), wood);
    base.position.y = 0.25;
    group.add(base);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.2, 0.68), wood);
    lid.position.y = 0.58;
    group.add(lid);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.7), gold);
    band.position.set(0, 0.36, 0);
    group.add(band);
    group.position.set(data.x, Y, data.z);
    group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    stage.add(group);
    wall(data.x, data.z, 0.9, 0.7);
    return { ...data, group, opened: false };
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
  const hud = make('div', game, 'position:absolute;left:104px;right:74px;top:78px;z-index:5;display:none;text-align:center;font-size:12px;color:#fff;background:rgba(0,0,0,.72);border-radius:12px;padding:6px;');
  const hudToggle = make('button', game, BUTTON + 'position:absolute;left:104px;top:16px;z-index:8;display:none;padding:7px 10px;font-size:12px;', '📊 状態を閉じる');
  let hudOpen = true;
  hudToggle.addEventListener('click', () => {
    hudOpen = !hudOpen;
    hud.style.display = hudOpen ? 'block' : 'none';
    hudToggle.textContent = hudOpen ? '📊 状態を閉じる' : '📊 状態を見る';
  });
  const info = make('p', hud, '');
  const bar = make('div', hud, 'height:10px;margin:4px 0;border-radius:5px;background:#555;overflow:hidden;');
  const fill = make('div', bar, 'height:100%;');
  const bag = make('div', hud, '');
  const quit = make('button', hud, BUTTON + 'padding:4px 10px;font-size:11px;', 'リタイア');
  const action = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;');
  const note = make('div', game, 'position:absolute;left:50%;top:250px;transform:translateX(-50%);z-index:12;display:none;width:min(80%,300px);padding:10px;background:rgba(0,0,0,.75);color:#fff;text-align:center;border-radius:14px;white-space:pre-line;');
  const menu = make('div', game, 'position:absolute;inset:0;z-index:13;display:none;overflow-y:auto;background:rgba(10,30,18,.96);color:#fff;text-align:center;padding:60px 20px;');
  make('h2', menu, 'margin-bottom:12px;', '🌲 森に迷いこんだ…');
  make('p', menu, 'margin-bottom:14px;line-height:1.8;white-space:pre-line;', '3日間（1日5分）が終わる前に、建物の箱から脱出アイテムを5つ集めよう！\n川で釣り、畑でいもを育てて空腹にも気をつけよう。');

  let level = null, time = 0, hunger = 100, items = {}, noteTime = 0, near = null, fishing = null, dirty = true, clock = 0;
  const say = (text, sec = 3) => { note.textContent = text; note.style.display = 'block'; noteTime = sec; };
  function end(message) {
    level = null; fishing = null;
    forestFishing.close();
    hud.style.display = hudToggle.style.display = action.style.display = 'none';
    dark.style.opacity = 0;
    teleport();                                                // 自分の部屋へ
    say(message, 5);
  }
  function begin(i) {
    menu.style.display = 'none';
    level = i; time = 0; hunger = 100; fishing = null; dirty = true; hudOpen = true;
    items = { fish: 0, grilled: [2, 1, 0][i], potato: 1, seed: 0, rod: false, wateringCan: false, escapeItems: [] };
    plots.forEach((q) => { q.at = null; });
    chests.forEach((c) => { c.opened = false; c.group.rotation.x = 0; });
    teleport(START);
    hudToggle.style.display = 'block';
    hudToggle.textContent = '📊 状態を閉じる';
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
    make('span', bag, 'display:block;margin-top:5px;white-space:pre-line;', `🌱芋の種 ${items.seed}　🎣釣り竿 ${items.rod ? 'あり' : 'なし'}　🚿じょうろ ${items.wateringCan ? 'あり' : 'なし'}\n🗝️ 脱出アイテム ${items.escapeItems.length}/5`);
  }
  // 池と同じ釣りミニゲームを森の川岸でも使用
  const forestFishing = createFishing({
    scene, game,
    water: { x: 5.2, z: 114, w: 2.8, d: 38 },
    groundY: Y,
    createEnvironment: false,
    customChairs: [
      { x: 2.7, z: 101, angle: Math.PI / 2, height: Y },
      { x: 2.7, z: 114, angle: Math.PI / 2, height: Y },
      { x: 2.7, z: 127, angle: Math.PI / 2, height: Y },
    ],
    canFish: () => !!items.rod,
    onNeedRod: () => say('釣りをするには、森の宝箱にある釣り竿が必要だよ'),
    sit: () => {},
    stand: () => {},
    onCarry: () => {},
    onBite: () => {},
    onCatch: (fish) => {
      items.fish = (items.fish || 0) + 1;
      dirty = true;
      say(`${fish.name}が釣れた！`, 2.5);
    },
  });

  function use() {
    if (!near || level === null) return;
    if (near.chest !== undefined) {
      const chest = chests[near.chest];
      if (chest.opened) return;
      chest.opened = true;
      chest.group.rotation.x = -0.35;
      if (chest.escapeItem) {
        items.escapeItems.push(chest.escapeItem);
        dirty = true;
        say(`脱出アイテムを発見！\\n${chest.escapeItem}（${items.escapeItems.length}/5）`, 3);
        if (items.escapeItems.length >= 5) {
          addCoins(100);
          achieve('survive');
          end('🎉 脱出成功！\\n5つのアイテムを集めて森から脱出した！\\n100コインを獲得！');
          return;
        }
      } else {
        for (const [id, value] of Object.entries(chest.reward)) {
          if (id === 'seed') items.seed += value;
          else items[id] = value;
        }
        say(`宝箱を開けた！\\n${chest.label}を手に入れた`, 3);
      }
    } else if (near === 'needRod') {
      say('釣りをするには、森の宝箱にある釣り竿が必要だよ');
    } else if (near === 'needWateringCan') {
      say('畑を使うには、森の宝箱にあるじょうろが必要だよ');
    } else if (near.plot !== undefined) {
      const q = plots[near.plot];
      if (!items.wateringCan) {
        say('畑を使うには、じょうろが必要だよ');
      } else if (q.at === null && items.seed > 0) {
        items.seed--;
        q.at = time;
        say('じょうろで水をあげて、芋を植えた');
      } else if (q.at === null) {
        say('芋の種がないよ。森の宝箱を探そう');
      } else if (time - q.at >= LEVELS[level].grow) {
        q.at = null;
        items.potato += 2;
        say('芋を2つ収穫した！');
      } else {
        say(`収穫まであと${Math.ceil(LEVELS[level].grow - (time - q.at))}秒`, 1.5);
      }
    } else if (near === 'cook') {
      if (items.fish > 0) { items.fish--; items.grilled++; say('こんがり焼き魚ができた'); }
    }
    dirty = true;
  }
  action.addEventListener('click', use);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) use(); });

  function update(delta, p, height, playing) {
    noteTime -= delta;
    if (noteTime <= 0) note.style.display = 'none';
    stage.visible = level !== null;
    clock += delta;
    fire.scale.y = 1 + Math.sin(clock * 11) * 0.2;
    if (level === null) return;
    // 森から出た場合やゲームを終了した場合は、サバイバルを停止する。
    if (!playing || height < 75) {
      level = null;
      hud.style.display = hudToggle.style.display = action.style.display = 'none';
      dark.style.opacity = 0;
      forestFishing.close();
      return;
    }
    const set = LEVELS[level];
    time += delta;
    const before = Math.ceil(hunger / 5);
    hunger -= set.drain * delta;
    if (hunger <= 0) { end('おなかがすいて動けない…\n気がつくと家に戻っていた'); return; }
    // 1日5分。夜は画面を少し暗くするが、探索や移動は止めない。
    const day = Math.floor(time / DAY);
    const inDay = time % DAY;
    dark.style.opacity = inDay >= 210 ? 0.32 : 0;

    // 3日間（合計15分）の終了時点で、5つ未取得なら失敗。
    if (time >= DAYS * DAY) {
      end('時間切れ！\n3日間が終わるまでに脱出アイテムを5つ集められなかった…');
      return;
    }

    plots.forEach((q) => {
      q.plant.visible = q.at !== null;
      if (q.at !== null) q.plant.scale.setScalar(0.3 + 0.7 * Math.min(1, (time - q.at) / set.grow));
    });
    // 建物の中に入ったら屋根を隠して、そうちゃんと箱を見やすくする。
    for (const b of roofs) {
      b.roof.visible = !(Math.abs(p.x - b.x) < 4.2 && Math.abs(p.z - b.z) < 4.2);
    }
    hud.style.display = hudOpen ? 'block' : 'none';
    const deadlineLeft = Math.max(0, Math.ceil(DAYS * DAY - time));
    info.textContent = `${day + 1}日目　脱出 ${items.escapeItems.length}/5　残り ${Math.floor(deadlineLeft / 60)}:${String(deadlineLeft % 60).padStart(2, '0')}　おなか ${Math.ceil(hunger)}`;
    fill.style.width = `${hunger}%`;
    fill.style.background = hunger > 30 ? '#7ed06a' : '#e0433a';
    if (dirty || before !== Math.ceil(hunger / 5)) { dirty = false; showBag(); }

    near = null;
    let label = '';
    const chestIndex = chests.findIndex((c) => !c.opened && Math.hypot(p.x - c.x, p.z - c.z) < 1.7);
    const plotIndex = plots.findIndex((q) => Math.hypot(p.x - q.x, p.z - q.z) < 0.8);
    const byRiver = Math.abs(p.x - 2.7) < 1.0 && p.z > 96 && p.z < 132;
    if (chestIndex >= 0) {
      near = { chest: chestIndex };
      label = '🎁 宝箱を開ける';
    } else if (plotIndex >= 0) {
      near = { plot: plotIndex };
      const q = plots[plotIndex];
      label = !items.wateringCan ? '🚿 じょうろが必要' :
        q.at === null ? (items.seed > 0 ? '🌱 芋を植える' : '🌱 種が必要') :
        time - q.at >= set.grow ? '🧺 収穫する' : '👀 育ちぐあい';
    } else if (byRiver && !items.rod) {
      near = 'needRod';
      label = '🎣 釣り竿が必要';
    } else if (items.fish > 0 && Math.hypot(p.x - CAMP.x, p.z - CAMP.z) < 1) {
      near = 'cook';
      label = '🔥 魚を焼く';
    }
    forestFishing.update(delta, p, height, level !== null && playing);
    action.style.display = near ? 'block' : 'none';
    if (near && action.textContent !== label) action.textContent = label;
  }
  return { update, isActive: () => menu.style.display === 'block' || forestFishing.isActive(), isSurviving: () => level !== null };
}
