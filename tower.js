// 都市のビル内タイムアタックアスレチック（高さ200から上へ登る）
import * as THREE from 'three';
import { block, surface } from './map.js';

const Y = 200, CITY = 100, CZ = 115, R = 2, KEY = 'sochan-tower';
const DOOR = { x: 5.25, z: 106 };                 // x=8, z=106 のビルの西面
// n:足場の数  size:広さ  gap:すき間  rise:段差  every:何個に1つ動くか  amp:動く幅
const LEVELS = [
  { name: 'かんたん', n: 14, size: 1.0, gap: 0.2, rise: 0.4, every: 0, amp: 0, coins: 10, color: 0x6fb556 },
  { name: 'ふつう', n: 20, size: 0.75, gap: 0.35, rise: 0.5, every: 0, amp: 0, coins: 20, color: 0x3f8fd0 },
  { name: 'むずかしい', n: 26, size: 0.62, gap: 0.45, rise: 0.55, every: 4, amp: 0.25, coins: 35, color: 0xf08a3c },
  { name: 'さいきょう', n: 34, size: 0.52, gap: 0.5, rise: 0.6, every: 3, amp: 0.3, coins: 60, color: 0xd9463c },
];

export function createTower({ scene, game, teleport, onOpen, addCoins }) {
  const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...extra });
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const box = (parent, w, h, d, material, x, y, z) => {
    const m = new THREE.Mesh(unit, material);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // ===== 街の入口 =====
  const door = new THREE.Group();
  door.visible = false;
  scene.add(door);
  box(door, 0.06, 1.75, 1.35, mat(0xf2c230), 5.6, CITY + 0.87, DOOR.z);
  box(door, 0.06, 1.6, 1.15, mat(0x14233f, { emissive: 0x2060a0 }), 5.56, CITY + 0.8, DOOR.z);
  const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 96 });
  const t = canvas.getContext('2d');
  t.fillStyle = '#a8432f'; t.fillRect(0, 0, 512, 96);
  t.fillStyle = '#fff'; t.font = 'bold 52px sans-serif'; t.textAlign = 'center';
  t.fillText('🗼 チャレンジタワー', 256, 66, 490);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.56), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas) }));
  sign.position.set(5.1, CITY + 2.9, DOOR.z);
  sign.rotation.y = -Math.PI / 2;
  door.add(sign);

  // ===== タワー内部 =====
  const stage = new THREE.Group();
  stage.visible = false;
  scene.add(stage);
  box(stage, 9, 30, 9, mat(0x2b3a55, { side: THREE.BackSide, emissive: 0x101828 }), 0, Y + 14.9, CZ);
  box(stage, 9, 0.1, 9, mat(0x6d6e72), 0, Y - 0.05, CZ);
  surface(0, CZ, 9, 9, Y, Y, false, Y - 0.2);
  for (const [x, z, w, d] of [[0, -4.5, 9, 0.2], [0, 4.5, 9, 0.2], [-4.5, 0, 0.2, 9], [4.5, 0, 0.2, 9]]) {
    block(x, CZ + z, w, d, false, Y - 1, Y + 60);
  }
  const light = mat(0x4fe0ff, { emissive: 0x4fe0ff, emissiveIntensity: 0.8 });
  for (let h = 3; h < 30; h += 3) for (const s of [-4.45, 4.45]) {   // 高さの目安の光
    box(stage, 8.9, 0.05, 0.05, light, 0, Y + h, CZ + s);
    box(stage, 0.05, 0.05, 8.9, light, s, Y + h, CZ);
  }

  const slots = Array.from({ length: Math.max(...LEVELS.map((l) => l.n)) }, () => {
    const mesh = box(stage, 1, 0.08, 1, mat(0xffffff), 0, Y, CZ);
    return { mesh, area: surface(0, -500, 0.1, 0.1, 0), data: null };
  });

  function place(s, x, z) {
    const { size, top } = s.data;
    s.x = x; s.z = z;
    s.mesh.position.set(x, top - 0.04, z);
    s.mesh.scale.set(size, 0.08, size);
    Object.assign(s.area, { x1: x - size / 2, x2: x + size / 2, z1: z - size / 2, z2: z + size / 2, y: top, y2: top, base: top - 0.06 });
  }

  let level = null, time = 0, started = false, done = false, check = false, clock = 0, near = false, menuOpen = false;
  const mid = () => Math.floor(LEVELS[level].n / 2);

  function build(i) {
    const l = LEVELS[i];
    let a = 0;
    slots.forEach((s, k) => {
      s.mesh.visible = k < l.n;
      if (k >= l.n) {
        s.data = null;
        Object.assign(s.area, { x1: 0, x2: 0, z1: -500, z2: -500, y: 0, y2: 0, base: 0 });
        return;
      }
      const goal = k === l.n - 1, cp = k === Math.floor(l.n / 2);
      s.data = {
        a, top: Y + 0.3 + k * l.rise,
        size: goal ? 1.4 : cp ? 1.1 : l.size,
        amp: !goal && !cp && l.every && k % l.every === l.every - 1 ? l.amp : 0,
      };
      s.mesh.material.color.set(goal ? 0xf2c230 : cp ? 0xc47bff : s.data.amp ? 0x4fe0ff : l.color);
      s.mesh.material.emissive.copy(s.mesh.material.color).multiplyScalar(0.35);
      place(s, Math.cos(a) * R, CZ + Math.sin(a) * R);
      a += 2 * Math.asin((l.size + l.gap) / (2 * R));
    });
  }

  // ===== 画面 =====
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;padding:11px 16px;margin:5px;font-size:15px;';
  const FLOAT = BUTTON + 'position:absolute;left:50%;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;';
  const enterButton = make('button', game, FLOAT + 'bottom:170px;', '🗼 タワーに入る');
  const hud = make('div', game, 'position:absolute;left:50%;top:70px;transform:translateX(-50%);z-index:8;display:none;padding:6px 12px;border-radius:12px;background:rgba(0,0,0,.7);color:#fff;font-size:14px;text-align:center;white-space:pre;pointer-events:none;');
  const bar = make('div', game, 'position:absolute;left:50%;top:128px;transform:translateX(-50%);z-index:8;display:none;white-space:nowrap;');
  const menu = make('div', game, 'position:absolute;inset:0;z-index:13;display:none;overflow-y:auto;background:rgba(16,24,40,.96);color:#fff;text-align:center;padding:60px 16px 24px;touch-action:pan-y;');

  const best = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const closeMenu = () => { menuOpen = false; menu.style.display = 'none'; };

  function choose(message = 'てっぺんの金の足場をめざそう！') {
    onOpen();
    menuOpen = true;
    menu.replaceChildren();
    make('h2', menu, 'margin-bottom:10px;', '🗼 タイムアタック');
    make('p', menu, 'margin-bottom:12px;white-space:pre-line;', message);
    const records = best();
    LEVELS.forEach((l, i) => {
      make('button', menu, BUTTON + 'display:block;width:250px;margin:8px auto;',
        `${l.name}　${records[i] ? `最速 ${records[i].toFixed(2)}秒` : '記録なし'}`)
        .addEventListener('click', () => begin(i));
    });
    make('button', menu, BUTTON, level === null ? 'やめる' : 'とじる').addEventListener('click', closeMenu);
    menu.style.display = 'block';
  }
  function restart() {
    time = 0; started = done = check = false;
    teleport({ x: 0, y: Y, z: CZ, angle: Math.PI / 2 });
  }
  function begin(i) {
    closeMenu();
    level = i;
    build(i);
    restart();
  }
  function reset() {
    level = null;
    closeMenu();
    stage.visible = false;
    hud.style.display = bar.style.display = 'none';
  }

  make('button', bar, BUTTON, 'やり直し').addEventListener('click', restart);
  make('button', bar, BUTTON, 'レベル選択').addEventListener('click', () => choose());
  make('button', bar, BUTTON, '出る').addEventListener('click', () => {
    reset();
    teleport({ x: 4.8, y: CITY, z: DOOR.z, angle: -Math.PI / 2 });
  });
  const use = () => { if (near && !menuOpen) choose(); };
  enterButton.addEventListener('click', use);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) use(); });

  function update(delta, p, height, playing) {
    door.visible = height > 95 && height < 115;
    near = playing && !menuOpen && door.visible && p.x > 4.6 && p.x < 5.8 && Math.abs(p.z - DOOR.z) < 0.8;
    enterButton.style.display = near ? 'block' : 'none';
    if (level !== null && height < 190) reset();          // タイトルへ戻った時など
    if (level === null) return;
    stage.visible = true;
    hud.style.display = bar.style.display = playing && !menuOpen ? 'block' : 'none';
    if (!playing || menuOpen) return;                     // 地図などを開いている間は一時停止

    clock += delta;
    for (const s of slots) {
      if (!s.data?.amp) continue;
      const riding = Math.abs(height - s.data.top) < 0.08 &&
        Math.abs(p.x - s.x) < s.data.size / 2 + 0.1 && Math.abs(p.z - s.z) < s.data.size / 2 + 0.1;
      const r = R + Math.sin(clock * 1.4 + s.data.a) * s.data.amp;
      const x = Math.cos(s.data.a) * r, z = CZ + Math.sin(s.data.a) * r;
      if (riding) { p.x += x - s.x; p.z += z - s.z; }
      place(s, x, z);
    }

    if (!started && Math.hypot(p.x, p.z - CZ) > 0.3) started = true;
    if (started && !done) time += delta;

    const standing = (s) => Math.abs(height - s.data.top) < 0.05 &&
      Math.abs(p.x - s.x) < s.data.size / 2 + 0.1 && Math.abs(p.z - s.z) < s.data.size / 2 + 0.1;
    const cp = slots[mid()], goal = slots[LEVELS[level].n - 1];
    if (standing(cp)) check = true;
    if (check && !done && height < Y + 0.05) {            // 中間地点から再開
      const next = slots[mid() + 1];
      teleport({ x: cp.x, y: cp.data.top, z: cp.z, angle: Math.atan2(next.x - cp.x, next.z - cp.z) });
      return;
    }
    hud.textContent = `⏱ ${time.toFixed(2)}秒\n高さ ${Math.max(0, height - Y).toFixed(1)} / ${(goal.data.top - Y).toFixed(1)}m${check ? '　🚩' : ''}`;

    if (!done && standing(goal)) {
      done = true;
      const records = best(), isNew = !records[level] || time < records[level];
      if (isNew) {
        records[level] = time;
        try { localStorage.setItem(KEY, JSON.stringify(records)); } catch { /* 保存できない */ }
      }
      addCoins(LEVELS[level].coins);
      choose(`🎉 クリア！ ${time.toFixed(2)}秒${isNew ? '（新記録！）' : ''}\n${LEVELS[level].coins}コインゲット`);
    }
  }

  return { update, reset, isActive: () => menuOpen };
}
