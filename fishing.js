// 池と魚釣りゲーム
import * as THREE from 'three';
import { block } from './map.js';
import { makeFish } from './fish.js';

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
    { id: 'kisu', name: 'キス', color: 0xe6d9a8, size: 0.8, long: 2.2, fat: 0.6, weight: 13, hard: 0.6, sea: true },
  { id: 'kasago', name: 'カサゴ', color: 0xc9503a, size: 1, long: 1.5, fat: 1, weight: 11, hard: 0.9, sea: true },
  { id: 'ika', name: 'イカ', color: 0xf0e4e4, size: 1.1, long: 2, fat: 0.7, weight: 9, hard: 1, sea: true },
  { id: 'tako', name: 'タコ', color: 0xd0605a, size: 1.2, long: 1.2, fat: 1.2, weight: 7, hard: 1.3, sea: true },
  { id: 'hirame', name: 'ヒラメ', color: 0x8a7a55, size: 1.5, long: 1.7, fat: 1.1, weight: 5, hard: 1.5, sea: true },
  { id: 'manbou', name: 'マンボウ', color: 0x9aaab8, size: 2, long: 1.1, fat: 1.4, weight: 1, hard: 2, sea: true },
    { id: 'hata', name: 'ハタ', color: 0x8a4a3a, size: 1.3, long: 1.6, fat: 1.0, weight: 9, hard: 1.2, island: true },
  { id: 'katsuo', name: 'カツオ', color: 0x3a5a8a, size: 1.1, long: 2.0, fat: 0.7, weight: 9, hard: 1.1, island: true },
  { id: 'shiira', name: 'シイラ', color: 0xe8c23a, size: 1.3, long: 2.1, fat: 0.6, weight: 7, hard: 1.3, island: true },
  { id: 'kajiki', name: 'カジキ', color: 0x4a6a9a, size: 1.6, long: 2.6, fat: 0.55, weight: 4, hard: 1.8, island: true },
  { id: 'uzu', name: 'ウツボ', color: 0x6a7a3a, size: 0.9, long: 3.4, fat: 0.5, weight: 6, hard: 1.5, island: true },
  { id: 'jinbe', name: 'ジンベエザメ', color: 0x5a6a7a, size: 2.0, long: 1.6, fat: 1.2, weight: 1, hard: 2.0, island: true },
  { id: 'pondBoss', name: '池のヌシ', color: 0xd9a52b, size: 2.4, long: 2.2, fat: 1.25, weight: 1, hard: 3.2 },
  { id: 'seaBoss', name: '海のヌシ', color: 0x315d9b, size: 2.8, long: 2.7, fat: 1.0, weight: 1, hard: 3.5, sea: true },
  { id: 'islandBoss', name: '島のヌシ', color: 0x287b68, size: 2.6, long: 2.4, fat: 1.3, weight: 1, hard: 3.6, island: true },
];
const KEY = 'sochan-fish';
const WATER = { x: -15, z: 28, w: 10, d: 8 };

export function createFishing({ scene, game, sit, stand, onCarry, onBite, onCatch, water = WATER, groundY = 0, createEnvironment = true, customChairs = null, canFish = () => true, onNeedRod = () => {} }) {
  // ===== 池 =====
  const solid = (geometry, color, x, y, z, extra) => {
    const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra }));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);
    return m;
  };
  const box = (w, h, d, color, x, y, z) => solid(new THREE.BoxGeometry(w, h, d), color, x, y, z);
  const { x: X, z: Z, w: W, d: D } = water;
  // 角の丸い、少しゆがんだ形（角度 t の位置）
  const edge = (t, grow = 0) => {
    const c = Math.cos(t), s = Math.sin(t), wobble = 1 + Math.sin(t * 7) * 0.012;
    return [Math.sign(c) * Math.sqrt(Math.abs(c)) * (W / 2 + grow) * wobble,
      Math.sign(s) * Math.sqrt(Math.abs(s)) * (D / 2 + grow) * wobble];
  };
  const surfaceOf = (grow, color, y, extra) => {
    const shape = new THREE.Shape([...Array(72).keys()].map((i) => new THREE.Vector2(...edge((i / 72) * Math.PI * 2, grow))));
    return solid(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), color, X, y, Z, extra);
  };
  const swimmers = [];
  if (createEnvironment) {
  surfaceOf(1.3, 0x5f7f3e, 0.006);                                      // 草の岸
  surfaceOf(0.25, 0x8a7a5c, 0.012);                                     // 砂地
  surfaceOf(0, 0x2d6f6a, 0.018, { roughness: 0.12, metalness: 0.25 });  // 水面
  surfaceOf(-1.2, 0x1d5260, 0.02, { roughness: 0.1, metalness: 0.25 }); // 深いところ
  block(X, Z, W, D);                                                    // 水には入れない

  const nearChair = (x, z) => Math.abs(Math.abs(z - Z) - D / 2) < 0.9 && [-3, 0, 3].some((dx) => Math.abs(x - X - dx) < 0.55);
  for (let i = 0; i < 90; i++) {                                        // ふちの石
    const [dx, dz] = edge((i / 90) * Math.PI * 2, 0.08);
    if (nearChair(X + dx, Z + dz)) continue;
    const r = 0.11 + ((i * 37) % 11) * 0.012;
    const rock = solid(new THREE.DodecahedronGeometry(r), [0x8d8a82, 0x76736c, 0x9c978c][i % 3], X + dx, r * 0.3, Z + dz);
    rock.scale.y = 0.6;
    rock.rotation.set(i, i * 2, 0);
    rock.castShadow = true;
  }
  for (const [dx, dz] of [[-4.2, -2.4], [-3.6, -2], [3.8, 2.2], [4.1, 1.4], [-3.9, 2.3], [1.6, 0.6], [-1.4, -0.8]]) {   // はすの葉
    solid(new THREE.CircleGeometry(0.32, 20, 0.3, Math.PI * 1.85).rotateX(-Math.PI / 2), 0x3f8a45, X + dx, 0.032, Z + dz);
  }
  for (const [dx, dz] of [[-4.2, -2.4], [3.8, 2.2], [-1.4, -0.8]]) {      // はすの花
    for (let i = 0; i < 7; i++) {
      const petal = solid(new THREE.SphereGeometry(0.08, 10, 8).scale(0.5, 0.35, 1.3), 0xf6a9c4, X + dx + Math.sin(i * 0.9) * 0.08, 0.09, Z + dz + Math.cos(i * 0.9) * 0.08);
      petal.rotation.y = i * 0.9;
    }
    solid(new THREE.SphereGeometry(0.045, 10, 8), 0xf7d24a, X + dx, 0.11, Z + dz);
  }
  for (let i = 0; i < 46; i++) {                                        // 水辺の草
    const side = i % 2 ? 1 : -1;
    const h = 0.4 + (i % 5) * 0.09;
    const x = X + side * (W / 2 + 0.25 + (i % 3) * 0.14), z = Z + ((i * 0.77) % (D - 1.5)) - (D - 1.5) / 2;
    const reed = solid(new THREE.ConeGeometry(0.035, h, 5), 0x6f9a3c, x, h / 2, z);
    reed.rotation.z = Math.sin(i) * 0.18;
  }
    for (const color of [0xf07030, 0xf2f2ee, 0xe0432f, 0xf0b030, 0xf07030]) {
      const koi = makeFish(0.11, color);
      koi.scale.y = 0.3;
      scene.add(koi);
      swimmers.push({ koi, rx: 1.4 + swimmers.length * 0.6, rz: 1 + swimmers.length * 0.4, speed: (swimmers.length % 2 ? 1 : -1) * (0.35 - swimmers.length * 0.03), phase: swimmers.length * 2.1 });
    }

  }
  let clock = 0;
  function swim(delta) {
    if (!createEnvironment) return;
    clock += delta;
    for (const s of swimmers) {
      const a = clock * s.speed + s.phase;
      s.koi.position.set(X + Math.cos(a) * s.rx, groundY + 0.03, Z + Math.sin(a) * s.rz);
      s.koi.rotation.y = Math.atan2(-Math.cos(a) * s.rz * Math.sign(s.speed), -Math.sin(a) * s.rx * Math.sign(s.speed)) + Math.sin(clock * 8 + s.phase) * 0.12;
    }
  }

  // 切り株の椅子（手前と奥に3つずつ）。x, z はそうちゃんが座る位置
  const chairs = customChairs ? customChairs.map((c) => ({ ...c })) : [];
  if (customChairs) {
    for (const c of chairs) {
      const stool = solid(new THREE.CylinderGeometry(0.18, 0.22, 0.22, 16), 0x805332, c.x, groundY + 0.11, c.z);
      stool.castShadow = true;
      solid(new THREE.CylinderGeometry(0.19, 0.19, 0.025, 16), 0xc99a66, c.x, groundY + 0.235, c.z);
    }
  }
  if (!customChairs) {
    for (const [z, angle] of [[Z - D / 2 - 0.4, 0], [Z + D / 2 + 0.4, Math.PI]]) {
      for (const x of [X - 3, X, X + 3]) {
        const back = -Math.cos(angle);
        solid(new THREE.CylinderGeometry(0.14, 0.17, 0.19, 18), 0x6e4a2c, x, groundY + 0.095, z + back * 0.12).castShadow = true;
        solid(new THREE.CylinderGeometry(0.135, 0.135, 0.01, 18), 0xc99a66, x, groundY + 0.195, z + back * 0.12);
        solid(new THREE.TorusGeometry(0.07, 0.005, 6, 20).rotateX(Math.PI / 2), 0x8a6240, x, groundY + 0.202, z + back * 0.12);
        chairs.push({ x, z, angle, height: groundY });
      }
    }
    for (const z of [119.6, 122.6, 125.6, 128.6]) {
  solid(new THREE.CylinderGeometry(0.18, 0.2, 0.2, 16), 0x805332, 21, 0.3, z).castShadow = true;
  solid(new THREE.CylinderGeometry(0.19, 0.19, 0.025, 16), 0xc99a66, 21, 0.41, z);
  chairs.push({ x: 21, z, angle: 0, height: 0.2, sea: true });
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
  const start = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;', '🎣 椅子に座って釣る');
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
  const quit = make('button', row, BUTTON, 'やめる');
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
    action.textContent = reel ? '長押しで巻く' : 'まく！';
    onBite(phase === 'bite' || reel);
  }
  function cast() {
    phase = 'wait';
    fish = null;
    timer = 1.5 + Math.random() * 3;
    holding = false;
    info.textContent = 'うきがしずんだら「まく！」';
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
    const pool = FISH.filter((f) => (chair.pool ? !!f[chair.pool] : !f.island && !!f.sea === !!chair.sea));
    const effects = (() => { try { return JSON.parse(localStorage.getItem('sochan-mine-effects')) || {}; } catch { return {}; } })();
    if (effects.goldRod && Math.random() < 0.01) {
      const boss = pool.find((f) => f.id === (chair.pool === 'island' ? 'islandBoss' : chair.sea ? 'seaBoss' : 'pondBoss'));
      if (boss) return boss;
    }
    const normalPool = pool.filter((f) => !['pondBoss','seaBoss','islandBoss'].includes(f.id));
    let r = Math.random() * normalPool.reduce((sum, f) => sum + f.weight, 0);
    return normalPool.find((f) => (r -= f.weight) < 0) || normalPool[0];
    }
  function press() {
    if (phase === 'wait') { cast(); info.textContent = 'まくのが早すぎた！'; }
    else if (phase === 'bite') {
      phase = 'reel';
      hooked = pick();
      tension = 45;
      progress = 15;
      slack = 0;
      info.textContent = '緑のゲージに保とう';
      layout();
    } else if (phase === 'reel') holding = true;
  }
  function open() {
    if (!near || chair) return;
    if (!canFish()) { onNeedRod(); return; }
    chair = near;
    start.style.display = 'none';
    overlay.style.display = 'block';
    sit(chair);
    cast();
  }
  function close() {
    onBite(false);
    overlay.style.display = 'none';
    start.style.display = 'none';
    chair = null;
    holding = false;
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
  quit.addEventListener('click', close);
  carry.addEventListener('click', () => { const caught = fish; close(); onCarry(caught); });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyG' && !e.repeat) open();
    if (e.code === 'Space' && chair) { e.preventDefault(); if (!e.repeat) press(); }
  });
  window.addEventListener('keyup', (e) => { if (e.code === 'Space') holding = false; });

  function update(delta, p, height, enabled) {
    swim(delta);
    near = enabled && !chair && height < groundY + 0.5 && canFish()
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
        onCatch(next, record);
        result(`🎉 ${next.name} が釣れた！${next.id === 'gold' ? '\nすごい！ めったに会えない魚だ' : ''}`, next);
      }
    }
  }
  return { update, close, isActive: () => chair !== null, last: () => FISH.filter((f) => record[f.id]).at(-1) || null };
}
