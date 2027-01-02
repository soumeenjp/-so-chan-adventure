// 遊園地（高さ170）: 観覧車・メリーゴーランド・ジェットコースター・ゴーカート
import * as THREE from 'three';
import { block, surface } from './map.js';

const Y = 170, KEY = 'sochan-ticket', PRICE = 100, TIME = 30;
const V = (x, y, z) => new THREE.Vector3(x, Y + y, z);
const RIDES = {
  wheel: { name: '🎡 観覧車', at: [-9, -7.5], help: '風船をタップして集めよう', keys: [] },
  merry: { name: '🎠 メリーゴーランド', at: [9, -5.5], help: '🔔が★の間に来たら「つかむ」', keys: [['tap', 'つかむ']] },
  coaster: { name: '🎢 ジェットコースター', at: [11, 3], help: '出た矢印と同じボタンを押そう', keys: [['L', '⬅'], ['R', '➡']] },
  kart: { name: '🏎 ゴーカート', at: [-8, 7.4], help: 'コインを取って、コーンをよけよう', keys: [['L', '⬅ 内側'], ['R', '外側 ➡']] },
};

export function createPark({ scene, game, spend, addCoins, onOpen }) {
  const stage = new THREE.Group();
  stage.visible = false;
  scene.add(stage);
  const materials = {};
  const mat = (c) => materials[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 });
  const add = (g, c, x, y, z, parent = stage) => {
    const m = new THREE.Mesh(g, mat(c));
    m.position.set(x, parent === stage ? Y + y : y, z);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const box = (w, h, d, c, x, y, z, p) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, p);
  const rod = (r, h, c, x, y, z, p) => add(new THREE.CylinderGeometry(r, r, h, 12), c, x, y, z, p);
  const COLORS = [0xe0433a, 0xf2c230, 0x3f78b5, 0x4f9a63, 0xf29ac0, 0x7b5aa6];

  // 園内を従来より広い54×54に拡張
  box(54, 0.1, 54, 0x8fb56a, 0, -0.05, 0);
  surface(0, 0, 54, 54, Y, Y, false, Y - 0.2);
  for (const [x, z, w, d] of [[-26.5, 0, 0.3, 53], [26.5, 0, 0.3, 53], [0, -26.5, 53, 0.3], [0, 26.5, 53, 0.3]]) {
    box(w, 0.7, d, 0xfbf8f1, x, 0.35, z);
    block(x, z, w, d, false, Y - 1, Y + 6);
  }
  // 駅（南側）
  box(22, 0.03, 1.8, 0x6b4a32, 0, 0.02, 8);
  for (let i = -2; i <= 2; i++) {
    box(3.7, 1.4, 1.4, 0xf4efe2, i * 3.9, 0.9, 8);
    box(3.72, 0.22, 1.42, 0x2f9e8f, i * 3.9, 0.7, 8);
  }
  block(0, 8, 19.5, 1.5, false, Y - 1, Y + 6);

  // 遊園地駅：ホーム屋根・柱・駅名標・降車口
  box(24, 0.28, 5.8, 0x344f64, 0, 4.0, 8.8);
  box(24.3, 0.16, 6.1, 0xd9c79c, 0, 4.18, 8.8);
  for (const x of [-11, -7, 7, 11]) {
    for (const z of [6.3, 11.3]) {
      box(0.22, 3.7, 0.22, 0x526879, x, 2.0, z);
      box(0.42, 0.12, 0.42, 0xe7c77f, x, 3.88, z);
    }
  }
  // ホームの黄色い点字ブロックと乗降位置表示
  box(21, 0.045, 0.34, 0xf3c84d, 0, 0.34, 10.65);
  for (let x = -9.5; x <= 9.5; x += 0.55) {
    box(0.22, 0.025, 0.12, 0xffe28a, x, 0.375, 10.65);
  }
  // ホームから改札へ続く明るい出口通路
  box(5.2, 0.07, 11.5, 0xd8c7a8, 0, 0.045, 16.1);
  for (let z = 11.2; z <= 21.1; z += 1.25) {
    box(4.7, 0.025, 0.08, 0xb7a487, 0, 0.09, z);
  }
  // 降車口の矢印サイン（両側）
  const exitMat = new THREE.MeshStandardMaterial({ color: 0x1f8d75, emissive: 0x0c3d32, emissiveIntensity: 0.35 });
  for (const x of [-2.0, 2.0]) {
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.85, 3), exitMat);
    arrow.position.set(x, Y + 0.16, 13.1);
    arrow.rotation.x = Math.PI / 2;
    stage.add(arrow);
  }
  // 改札ゲートと案内看板
  for (const x of [-3.0, 3.0]) {
    box(0.28, 1.35, 0.28, 0x496477, x, 0.68, 19.8);
    box(0.42, 0.12, 0.42, 0xf2d58d, x, 1.4, 19.8);
    box(1.35, 0.08, 0.16, 0xd8bd79, x / 2, 1.1, 19.8);
  }
  const stationCanvas = document.createElement('canvas');
  stationCanvas.width = 512; stationCanvas.height = 128;
  const stationCtx = stationCanvas.getContext('2d');
  stationCtx.fillStyle = '#203d59'; stationCtx.fillRect(0, 0, 512, 128);
  stationCtx.strokeStyle = '#e4c987'; stationCtx.lineWidth = 8; stationCtx.strokeRect(8, 8, 496, 112);
  stationCtx.fillStyle = '#fffaf0'; stationCtx.font = 'bold 64px sans-serif';
  stationCtx.textAlign = 'center'; stationCtx.textBaseline = 'middle';
  stationCtx.fillText('遊 園 地 駅', 256, 64);
  const stationSign = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.45),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(stationCanvas), side: THREE.DoubleSide }));
  stationSign.position.set(0, Y + 3.25, 5.75);
  stage.add(stationSign);

  // チケット売り場
  const BOOTH = [4, 5];
  box(1.6, 1.2, 0.9, 0xe0433a, 4, 0.6, 5);
  add(new THREE.ConeGeometry(1.3, 0.7, 4).rotateY(Math.PI / 4), 0xf2c230, 4, 1.85, 5);
  block(4, 5, 1.6, 0.9, false, Y - 1, Y + 3);

  // 観覧車
  for (const s of [-1, 1]) box(0.25, 6, 0.25, 0xfbf8f1, -9 + s * 1.5, 2.8, -9.7).rotation.z = s * 0.26;
  const ring = add(new THREE.TorusGeometry(4.5, 0.08, 8, 64), 0xfbf8f1, -9, 5.5, -9);
  for (let i = 0; i < 4; i++) box(9, 0.07, 0.07, 0xfbf8f1, 0, 0, 0, ring).rotation.z = i * Math.PI / 4;
  const wheelAt = (a) => V(-9 + Math.cos(a) * 4.5, 5.5 + Math.sin(a) * 4.5, -9);
  const cars = [...Array(8).keys()].map((i) => box(0.9, 0.7, 0.9, COLORS[i % 6], 0, 0, 0));

  // メリーゴーランド
  const merry = new THREE.Group();
  merry.position.set(9, Y, -9);
  stage.add(merry);
  rod(3, 0.2, 0xf4e3c1, 0, 0.1, 0, merry);
  rod(0.25, 3, 0xf2c230, 0, 1.6, 0, merry);
  add(new THREE.ConeGeometry(3.3, 1.2, 16), 0xe0433a, 0, 3.7, 0, merry);
  const horses = [...Array(6).keys()].map((i) => {
    const a = i * Math.PI / 3, g = new THREE.Group();
    g.position.set(Math.cos(a) * 2.3, 0.8, Math.sin(a) * 2.3);
    g.rotation.y = -a;
    merry.add(g);
    rod(0.03, 2.6, 0xfbf8f1, 0, 0.9, 0, g);
    box(0.3, 0.3, 0.7, COLORS[i], 0, 0, 0, g);
    box(0.22, 0.4, 0.22, COLORS[i], 0, 0.28, 0.38, g);
    return g;
  });
  block(9, -9, 5.4, 5.4, false, Y - 1, Y + 5);

  // ジェットコースター
  const curve = new THREE.CatmullRomCurve3([V(11, 0.5, 2), V(14, 2, -6), V(5, 6, -14), V(-1, 2, -5),
    V(-14, 7, -3), V(-14, 2, 4), V(-2, 4, 1), V(5, 1, 3)], true);
  add(new THREE.TubeGeometry(curve, 200, 0.1, 6, true), 0x3f78b5, 0, -Y, 0);
  for (let i = 1; i < 30; i++) {
    const p = curve.getPointAt(i / 30), h = p.y - Y;
    if (h > 1.5) rod(0.06, h, 0x9aa3a6, p.x, h / 2, p.z);
  }
  const cart = box(0.7, 0.35, 0.9, 0xe0433a, 0, 0, 0);

  // ゴーカート
  const track = (a, lane = 0) => V(-8 + Math.cos(a) * (5 + lane), 0.2, 3 + Math.sin(a) * (2.8 + lane));
  for (let i = 0; i < 40; i++) for (const l of [-1, 1]) {
    const p = track(i * Math.PI / 20, l);
    box(0.25, 0.15, 0.25, i % 2 ? 0xe0433a : 0xfbf8f1, p.x, 0.08, p.z);
  }
  const kart = box(0.6, 0.25, 0.6, 0xf2c230, -3, 0.2, 3);
  // ===== テーマパークの景観・施設ディテール =====
  // 入園ゲートとメインストリート
  box(1.1, 4.2, 1.1, 0xd8b77a, -7.5, 2.1, 15);
  box(1.1, 4.2, 1.1, 0xd8b77a, 7.5, 2.1, 15);
  box(17, 0.65, 1.1, 0x9b3f35, 0, 4.35, 15);
  box(15.8, 0.18, 0.22, 0xf4d58a, 0, 4.05, 14.4);
  // ゲート上の飾り
  for (let i = -3; i <= 3; i++) {
    const star = add(new THREE.OctahedronGeometry(0.28), 0xffdf79, i * 1.7, 4.9, 14.35);
    star.rotation.y = Math.PI / 4;
  }
  // ゲート前から中央へ続く石畳
  box(5.2, 0.08, 13, 0xd8c7a8, 0, 0.015, 7.5);
  for (let z = 2; z < 14; z += 1.15) {
    for (let x = -1.8; x <= 1.8; x += 1.2) {
      box(1.05, 0.025, 1.0, (Math.round(z + x) % 2) ? 0xe9dcc5 : 0xcbb99a, x, 0.07, z);
    }
  }
  // 園内の案内柱
  const sign = (x, z, color = 0x315f78) => {
    rod(0.09, 1.7, 0x66513b, x, 0.85, z);
    box(1.25, 0.65, 0.12, color, x, 1.65, z);
    box(1.05, 0.07, 0.035, 0xf5df9b, x, 1.65, z - 0.08);
  };
  sign(-3.8, 1.5);
  sign(3.8, 1.5, 0x8b4d68);
  // 花壇・低木
  const shrub = (x, z, scale = 1) => {
    box(1.8 * scale, 0.35, 1.1 * scale, 0x8b6245, x, 0.18, z);
    const bush = add(new THREE.SphereGeometry(0.48 * scale, 12, 10), 0x4e8b50, x, 0.62 * scale, z);
    bush.scale.set(1.5, 0.8, 1);
    for (let i = 0; i < 5; i++) {
      const flower = add(new THREE.SphereGeometry(0.11 * scale, 8, 6),
        COLORS[i], x + (Math.random() - 0.5) * 1.1 * scale,
        0.9 * scale, z + (Math.random() - 0.5) * 0.6 * scale);
    }
  };
  for (const p of [[-15, -13], [-15, 13], [15, -13], [15, 13], [-2.8, -2], [2.8, -2]]) shrub(p[0], p[1], 0.85);
  // 木とベンチ
  const tree = (x, z) => {
    rod(0.22, 2.2, 0x795137, x, 1.1, z);
    const crown = add(new THREE.SphereGeometry(1.15, 12, 10), 0x39784b, x, 2.65, z);
    crown.scale.set(1, 1.15, 0.9);
  };
  for (const p of [[-15, -5], [15, 5], [-15, 5], [15, -5]]) tree(p[0], p[1]);
  const bench = (x, z, angle = 0) => {
    const g = new THREE.Group();
    g.position.set(x, Y, z); g.rotation.y = angle; stage.add(g);
    box(1.7, 0.13, 0.48, 0x9a6744, 0, 0.55, 0, g);
    box(1.7, 0.65, 0.13, 0x9a6744, 0, 0.9, -0.18, g);
    for (const dx of [-0.65, 0.65]) rod(0.06, 0.55, 0x55585a, dx, 0.28, 0, g);
  };
  bench(-4.8, 5.5, Math.PI / 2);
  bench(4.8, 5.5, -Math.PI / 2);
  // レトロな園内街灯（発光するランタン付き）
  const lamp = (x, z) => {
    rod(0.07, 2.7, 0x454b50, x, 1.35, z);
    box(0.58, 0.12, 0.58, 0x454b50, x, 2.75, z);
    const glow = new THREE.MeshStandardMaterial({ color: 0xffe6a0, emissive: 0xffb83d, emissiveIntensity: 1.3 });
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), glow);
    light.position.set(x, Y + 2.48, z); stage.add(light);
  };
  for (const p of [[-6, 12], [6, 12], [-5, 0], [5, 0], [-15, 0], [15, 0], [0, -15]]) lamp(p[0], p[1]);
  // チケット売り場の屋根・窓口・ひさし
  box(2.05, 0.16, 1.25, 0x8f302b, 4, 1.35, 5);
  box(0.9, 0.55, 0.08, 0x9bd3dc, 4, 0.8, 4.52);
  box(1.2, 0.12, 0.35, 0xf4d58a, 4, 1.05, 4.35);
  // 各アトラクションの入口を色分けし、看板と床の誘導マークで明示
  const rideSigns = [
    { id: 'wheel', x: -9.0, z: -6.5, label: '観覧車', color: '#2877b9', code: 'WHEEL' },
    { id: 'merry', x: 9.0, z: -4.5, label: 'メリーゴーランド', color: '#a94c83', code: 'MERRY-GO-ROUND' },
    { id: 'coaster', x: 11.0, z: 4.0, label: 'ジェットコースター', color: '#bd493d', code: 'ROLLER COASTER' },
    { id: 'kart', x: -8.0, z: 8.4, label: 'ゴーカート', color: '#b17a20', code: 'GO-KART' },
  ];
  for (const r of rideSigns) {
    const marker = new THREE.Mesh(new THREE.CircleGeometry(1.05, 32),
      new THREE.MeshStandardMaterial({ color: r.color, roughness: 0.55, emissive: new THREE.Color(r.color), emissiveIntensity: 0.12 }));
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(r.x, Y + 0.075, r.z);
    stage.add(marker);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.07, 8, 40),
      new THREE.MeshStandardMaterial({ color: 0xffe49a, emissive: 0x8a5a16, emissiveIntensity: 0.25 }));
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(r.x, Y + 0.09, r.z);
    stage.add(rim);
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = r.color; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#fff2c7'; ctx.lineWidth = 8; ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 44px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(r.label, 256, 64, 470);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.75),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), side: THREE.DoubleSide }));
    board.position.set(r.x, Y + 2.25, r.z + 1.35);
    stage.add(board);
    // 入場ゲートの左右のポール。中央は通り抜けられる。
    for (const side of [-1, 1]) {
      rod(0.07, 1.05, 0xf1d18a, r.x + side * 1.05, 0.52, r.z + 1.1);
      rod(0.16, 0.1, 0x9c4b3d, r.x + side * 1.05, 1.08, r.z + 1.1);
    }
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.48, 3),
      new THREE.MeshStandardMaterial({ color: 0xffe28a, emissive: 0x8a5a16, emissiveIntensity: 0.3 }));
    arrow.position.set(r.x, Y + 0.18, r.z + 0.7);
    arrow.rotation.x = Math.PI / 2;
    stage.add(arrow);
  }

  // 拡張エリア：広場・植栽・休憩スペース
  box(14, 0.06, 5, 0xd8c7a8, 0, 23, 0);
  for (const x of [-21, 21]) {
    box(5, 0.08, 18, 0xd8c7a8, x, 0.02, 0);
    for (const z of [-8, 0, 8]) {
      box(2.2, 0.35, 1.6, 0x8b6245, x, 0.18, z);
      const bush = add(new THREE.SphereGeometry(0.85, 12, 10), 0x4e8b50, x, 0.8, z);
      bush.scale.set(1.2, 0.8, 1);
    }
  }
  // 北側のフォトスポットと花壇
  box(10, 0.08, 4, 0xd8c7a8, 0, 0.02, -23);
  for (const x of [-4, 4]) {
    rod(0.12, 2.4, 0x795137, x, 1.2, -23);
    const flower = add(new THREE.SphereGeometry(0.75, 12, 10), x < 0 ? 0xe57b9d : 0xf0c64e, x, 2.55, -23);
  }

  // アトラクション待機列のポールとロープ
  const queue = (points) => {
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i];
      rod(0.055, 0.8, 0xc6a45e, x, 0.4, z);
      rod(0.13, 0.08, 0xf2d58d, x, 0.82, z);
      if (i > 0) {
        const [px, pz] = points[i - 1];
        const rope = add(new THREE.CylinderGeometry(0.025, 0.025, Math.hypot(x-px,z-pz), 6), 0x9d3434,
          (x+px)/2, 0.67, (z+pz)/2);
        rope.rotation.z = Math.atan2(x-px, Math.abs(z-pz));
      }
    }
  };
  queue([[-13, -6], [-13, -4], [-11, -4], [-11, -6]]);
  queue([[7, -2], [7, 0], [9, 0], [9, -2]]);
  queue([[12, 7], [14, 7], [14, 9], [12, 9]]);
  // ゴーカート乗り場の待機列も追加
  queue([[-11, 9], [-11, 11], [-9, 11], [-9, 9]]);
  // コースターを複線レールにして支柱を補強
  for (const offset of [-0.22, 0.22]) {
    const railPoints = curve.getPoints(100).map(p => new THREE.Vector3(p.x + offset, p.y, p.z));
    const railCurve = new THREE.CatmullRomCurve3(railPoints, true);
    add(new THREE.TubeGeometry(railCurve, 200, 0.075, 6, true), 0x9ba7ae, 0, -Y, 0);
  }
  // ゴーカートコースの舗装と縁石
  const trackBase = add(new THREE.RingGeometry(0.72, 1, 64), 0x45494d, -8, 0.22, 3);
  trackBase.geometry.rotateX(-Math.PI / 2);
  trackBase.scale.set(5.7, 3.5, 1);
  for (let i = 0; i < 40; i++) {
    const a = i * Math.PI / 20;
    const p = track(a, 1.2);
    box(0.34, 0.22, 0.34, i % 2 ? 0xf5f1e8 : 0xd94339, p.x, 0.12, p.z);
  }

  const items = [...Array(12).keys()].map((i) => {
    const cone = i % 3 === 2, lane = i % 2 ? 0.45 : -0.45, a = (i + 1) * Math.PI / 6;
    const p = track(a, lane);
    const m = cone ? add(new THREE.ConeGeometry(0.2, 0.5, 10), 0xf08a3c, p.x, 0.25, p.z)
      : add(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16).rotateX(Math.PI / 2), 0xf5c518, p.x, 0.35, p.z);
    return { a, lane, cone, m, lap: -1 };
  });

  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;padding:13px 18px;margin:4px;font-size:16px;';
  const FLOAT = BUTTON + 'position:absolute;left:50%;transform:translateX(-50%);z-index:9;display:none;white-space:nowrap;';
  const action = make('button', game, FLOAT + 'bottom:170px;');
  const hud = make('div', game, 'position:absolute;left:10%;right:10%;top:70px;z-index:9;display:none;padding:8px;border-radius:14px;background:rgba(0,0,0,.7);color:#fff;text-align:center;white-space:pre-line;pointer-events:none;');
  const pad = make('div', game, 'position:absolute;inset:0;z-index:12;display:none;touch-action:none;user-select:none;');
  const bar = make('div', pad, 'position:absolute;left:0;right:0;bottom:30px;display:flex;justify-content:center;flex-wrap:wrap;');
  const balloon = make('button', pad, 'position:absolute;width:70px;height:70px;border-radius:50%;font-size:36px;', '🎈');

  let tickets = 0;
  try { tickets = Number(localStorage.getItem(KEY)) || 0; } catch { /* 保存なし */ }
  const store = () => { try { localStorage.setItem(KEY, tickets); } catch { /* 保存できない */ } };
  let near = null, ride = null, player = null, home = null, clock = 0, noteTime = 0, message = '';
  let t = 0, score = 0, lane = 0.45, arrow = 'L', wait = 0, ringPos = 0;
  const say = (text) => { message = text; noteTime = 3; };

  function moveBalloon() {
    balloon.style.left = `${10 + Math.random() * 65}%`;
    balloon.style.top = `${25 + Math.random() * 40}%`;
  }
  function input(k) {
    if (!ride) return;
    if (ride === 'kart') lane = k === 'L' ? -0.45 : 0.45;
    if (ride === 'merry' && wait <= 0) { if (Math.abs(ringPos) < 0.3) score += 2; wait = 0.6; }
    if (ride === 'coaster' && wait <= 0) { score = Math.max(0, score + (k === arrow ? 1 : -1)); arrow = ''; wait = 0.5; }
  }
  balloon.addEventListener('pointerdown', (e) => { e.preventDefault(); score++; moveBalloon(); });

  function start(id) {
    if (tickets < 1) { say('チケットがないよ。売り場で買ってね（1枚100コイン）'); return; }
    tickets--; store(); onOpen();
    ride = id; t = 0; score = 0; wait = 0; lane = 0.45; arrow = 'L';
    home = player.position.clone();
    items.forEach((i) => { i.lap = -1; });
    bar.replaceChildren();
    for (const [k, label] of RIDES[id].keys) {
      make('button', bar, BUTTON + 'min-width:130px;font-size:24px;', label)
        .addEventListener('pointerdown', (e) => { e.preventDefault(); input(k); });
    }
    balloon.style.display = id === 'wheel' ? 'block' : 'none';
    moveBalloon();
    pad.style.display = 'block';
  }
  function finish() {
    const coins = Math.min(90, score * 3);
    addCoins(coins);
    player.position.copy(home);
    player.visible = true;
    say(`楽しかった！ ${score}点で ${coins}コインもらった`);
    ride = null;
    pad.style.display = 'none';
  }
  function use() {
    if (!near || ride) return;
    if (near !== 'booth') return start(near);
    if (!spend(PRICE)) return say('コインが足りないよ');
    tickets++; store(); say('チケットを1枚買った！');
  }
  action.addEventListener('click', use);
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'KeyG') use();
    if (e.code === 'ArrowLeft') input('L');
    if (e.code === 'ArrowRight') input('R');
    if (e.code === 'Space') input('tap');
  });

  function update(delta, cat, height, playing) {
    player = cat;
    const here = height > 160 && height < 180;
    stage.visible = here;
    if (ride && !here) { ride = null; cat.visible = true; pad.style.display = 'none'; }
    clock += delta; noteTime -= delta; wait -= delta;
    ring.rotation.z = clock * 0.2;
    cars.forEach((c, i) => c.position.copy(wheelAt(clock * 0.2 + i * Math.PI / 4)).y -= 0.4);
    merry.rotation.y = clock * 0.6;
    horses.forEach((h, i) => { h.position.y = 0.8 + Math.sin(clock * 3 + i) * 0.25; });

    if (ride) {
      t += delta;
      const u = t / TIME;
      if (ride === 'wheel') cat.position.copy(wheelAt(-Math.PI / 2 + u * Math.PI * 2)).z += 0.6;
      if (ride === 'merry') {
        horses[0].getWorldPosition(cat.position).y += 0.2;
        cat.rotation.y = -merry.rotation.y;
        ringPos = Math.sin(t * 3);
      }
      if (ride === 'coaster') {
        const s = (u * 2) % 1;
        cart.position.copy(curve.getPointAt(s)).y += 0.25;
        cat.position.copy(cart.position).y += 0.15;
        const d = curve.getTangentAt(s);
        cart.rotation.y = cat.rotation.y = Math.atan2(d.x, d.z);
        if (!arrow && wait <= 0) arrow = Math.random() < 0.5 ? 'L' : 'R';
      }
      if (ride === 'kart') {
        const a = u * Math.PI * 8, lap = Math.floor(a / (Math.PI * 2));
        kart.position.copy(track(a, lane));
        cat.position.copy(kart.position).y += 0.12;
        cart.rotation.y = 0;
        cat.rotation.y = Math.atan2(-Math.sin(a) * 5, Math.cos(a) * 2.8);
        kart.rotation.y = cat.rotation.y;
        for (const i of items) {
          const gap = Math.abs((a % (Math.PI * 2)) - (i.a % (Math.PI * 2)));
          if (gap < 0.1 && i.lane === lane && i.lap !== lap) { i.lap = lap; score = Math.max(0, score + (i.cone ? -2 : 1)); }
          i.m.visible = i.cone || i.lap !== lap;
        }
      }
      const marks = [...'－－－－－－－'];
      marks[2] = marks[4] = '★';
      marks[Math.round((ringPos + 1) * 3)] = '🔔';
      const extra = ride === 'merry' ? marks.join('') : ride === 'coaster' ? ({ L: '⬅⬅⬅', R: '➡➡➡' }[arrow] || '…') : '';
      hud.textContent = `${RIDES[ride].help}\n点 ${score}　のこり${Math.max(0, Math.ceil(TIME - t))}秒\n${extra}`;
      if (t >= TIME) finish();
    }

    near = null;
    if (playing && here && !ride) {
      const p = cat.position, close = ([x, z]) => Math.hypot(p.x - x, p.z - z) < 1.6;
      near = close(BOOTH) ? 'booth' : Object.keys(RIDES).find((id) => close(RIDES[id].at)) || null;
      hud.textContent = `🎟 チケット ${tickets}枚${noteTime > 0 ? `\n${message}` : ''}`;
    }
    action.style.display = near ? 'block' : 'none';
    if (near) action.textContent = near === 'booth' ? '🎟 チケットを買う（100コイン）' : `${RIDES[near].name}に乗る（🎟1枚）`;
    hud.style.display = here && (ride || playing) ? 'block' : 'none';
  }

  // 乗っている間のカメラ
  function view(camera) {
    if (!ride) return false;
    const p = player.position, a = player.rotation.y;
    camera.up.set(0, 1, 0);
    if (ride === 'wheel') camera.position.set(p.x, p.y + 1, p.z + 5);
    else if (ride === 'merry') camera.position.set(9, p.y + 1.5, -2);
    else camera.position.set(p.x - Math.sin(a) * 2.4, p.y + 1.4, p.z - Math.cos(a) * 2.4);
    camera.lookAt(p.x, p.y + 0.2, p.z);
    return true;
  }
  return { update, view, isActive: () => ride !== null };
}
