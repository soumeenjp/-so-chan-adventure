// 海辺の美術館。外観は海辺の街、館内は高さ40に作る
import * as THREE from 'three';
import { block, surface, cameraBlockers } from './map.js';

const Y = 40, DOOR = { x: 40.5, z: 105 }, KEY = 'sochan-paintings';

export function createMuseum({ scene, beach, game, teleport, onOpen }) {
  const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });
  const materials = {};
  const box = (parent, w, h, d, color, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), materials[color] ||= mat(color));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const picture = (parent, canvas, w, h, x, y, z, turn) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = turn;
    parent.add(g);
    box(g, w + 0.16, h + 0.16, 0.06, 0xc9a24a, 0, 0, 0);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture }));
    art.position.z = 0.04;
    g.add(art);
    return texture;
  };
  const newCanvas = () => Object.assign(document.createElement('canvas'), { width: 320, height: 240 });

  // ===== 外観（柱と三角屋根の白い建物） =====
  box(beach, 6, 2.8, 3, 0xf4efe2, 40.5, 1.4, 103.3);
  box(beach, 6.6, 0.25, 3.8, 0xd8cdb8, 40.5, 2.95, 103.5);
  for (let i = 0; i < 6; i++) box(beach, 6.2 - i * 1.05, 0.2, 3.4, 0x2467a8, 40.5, 3.17 + i * 0.2, 103.4);
  for (const dx of [-2.6, -1.4, 1.4, 2.6]) box(beach, 0.3, 2.8, 0.3, 0xffffff, 40.5 + dx, 1.4, 105);
  box(beach, 1.3, 1.8, 0.08, 0x5b3a28, 40.5, 0.9, 104.82);
  const sign = newCanvas();
  const s = sign.getContext('2d');
  s.fillStyle = '#23394d'; s.fillRect(0, 0, 320, 240);
  s.fillStyle = '#ffe9a8'; s.font = 'bold 84px sans-serif'; s.textAlign = 'center'; s.textBaseline = 'middle';
  s.fillText('美術館', 160, 120);
  picture(beach, sign, 1.6, 0.6, 40.5, 2.3, 104.86, 0);
  block(40.5, 103.4, 6.2, 3.1);

  // ===== 館内 =====
  const hall = new THREE.Group();
  hall.visible = false;
  scene.add(hall);
  box(hall, 10, 0.1, 10, 0xa8744a, 0, Y - 0.05, 105);
  surface(0, 105, 10, 10, Y, Y, false, Y - 0.2);
  box(hall, 2, 0.02, 8, 0x9c2f3f, 0, Y + 0.01, 104.5);
  for (const [x, z, w, d] of [[0, 110, 10, 0.2], [0, 100, 10, 0.2], [-5, 105, 0.2, 10], [5, 105, 0.2, 10]]) {
    cameraBlockers.push(box(hall, w, 3, d, 0xefe6d8, x, Y + 1.5, z));
    box(hall, w + 0.04, 0.3, d + 0.04, 0x7a5232, x, Y + 0.15, z);
    block(x, z, w, d, false, Y - 1, Y + 6);
  }
  for (const x of [-1.8, 1.8]) {                              // ベンチ
    box(hall, 0.6, 0.12, 1.6, 0x8a3b4f, x, Y + 0.3, 104.5);
    box(hall, 0.5, 0.24, 1.4, 0x3a2a20, x, Y + 0.12, 104.5);
    surface(x, 104.5, 0.6, 1.6, Y + 0.36, Y + 0.36, false, Y);
  }

  // ===== 飾ってある絵（このゲーム用のオリジナル） =====
  const dot = (c, color, x, y, r) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const rect = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
  const emoji = (c, icon, x, y, size) => { c.font = `${size}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(icon, x, y); };
  const ART = [
    (c) => { rect(c, '#f59a62', 0, 0, 320, 240); dot(c, '#ffe27a', 160, 130, 50); rect(c, '#2467a8', 0, 140, 320, 100); for (let i = 0; i < 14; i++) rect(c, '#ffd98a', 130 - i * 3 + (i % 3) * 20, 148 + i * 6, 50, 2); },
    (c) => { rect(c, '#1d1f4a', 0, 0, 320, 240); for (let i = 0; i < 80; i++) dot(c, '#fff6c0', (i * 83) % 320, (i * 47) % 150, 1 + (i % 3)); rect(c, '#0e2740', 0, 170, 320, 70); for (let i = 0; i < 8; i++) { rect(c, '#2c2c48', i * 42, 140 - (i % 3) * 18, 34, 40 + (i % 3) * 18); rect(c, '#ffd24a', i * 42 + 12, 150, 8, 10); } },
    (c) => { rect(c, '#cfe8d8', 0, 0, 320, 240); emoji(c, '🐱', 160, 125, 140); },
    (c) => { rect(c, '#fff2d6', 0, 0, 320, 240); for (let i = 0; i < 24; i++) { const x = 30 + (i * 67) % 260, y = 40 + (i * 41) % 150; rect(c, '#4f8a45', x - 2, y, 4, 60); for (let k = 0; k < 5; k++) dot(c, ['#e85d75', '#f2c230', '#a77bd1'][i % 3], x + Math.cos(k * 1.26) * 12, y + Math.sin(k * 1.26) * 12, 9); dot(c, '#fff', x, y, 6); } },
    (c) => { rect(c, '#f4efe2', 0, 0, 320, 240); for (let i = 0; i < 16; i++) { c.globalAlpha = 0.75; dot(c, ['#e0433a', '#2467a8', '#f2c230', '#4f8a45'][i % 4], (i * 97) % 300 + 10, (i * 59) % 220 + 10, 18 + (i % 4) * 9); } c.globalAlpha = 1; },
    (c) => { rect(c, '#1f86a8', 0, 0, 320, 240); for (let i = 0; i < 9; i++) emoji(c, ['🐟', '🐠', '🐡'][i % 3], 45 + (i % 3) * 110 + (i % 2) * 20, 45 + Math.floor(i / 3) * 75, 50); },
  ];
  ART.forEach((draw, i) => {
    const canvas = newCanvas();
    draw(canvas.getContext('2d'));
    const left = i < 3;
    picture(hall, canvas, 1.6, 1.2, left ? -4.86 : 4.86, Y + 1.3, 102.2 + (i % 3) * 2.8, left ? Math.PI / 2 : -Math.PI / 2);
  });

  // ===== 自分の絵（正面の4枚） =====
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(KEY)) || []; } catch { /* 保存なし */ }
  const mine = [0, 1, 2, 3].map((i) => {
    const canvas = newCanvas(), c = canvas.getContext('2d');
    rect(c, '#fff', 0, 0, 320, 240);
    emoji(c, '🎨', 160, 120, 70);
    const x = 3.3 - i * 2.2;                                   // 入口から見て左が1枚目
    const texture = picture(hall, canvas, 1.6, 1.2, x, Y + 1.3, 109.86, Math.PI);
    if (saved[i]) {
      const image = new Image();
      image.onload = () => { c.drawImage(image, 0, 0); texture.needsUpdate = true; };
      image.src = saved[i];
    }
    return { x, c, texture };
  });

  let version = 0;
  const friends = [0, 1, 2].map((row) => [0, 1, 2, 3].map((i) => {
    const group = new THREE.Group();
    group.visible = false;
    hall.add(group);
    const canvas = newCanvas();
    const texture = picture(group, canvas, 1, 0.7, 3.3 - i * 2.2, Y + 0.6 + row * 0.85, 100.14, 0);
    return { group, texture, c: canvas.getContext('2d') };
  }));
  function showFriends(lists) {
    friends.forEach((row, r) => row.forEach((f, i) => {
      const url = lists[r]?.[i];
      f.group.visible = false;
      if (typeof url !== 'string' || !url.startsWith('data:image/')) return;
      const image = new Image();
      image.onload = () => { f.c.drawImage(image, 0, 0, 320, 240); f.texture.needsUpdate = true; f.group.visible = true; };
      image.src = url;
    }));
  }

  // ===== 画面 =====
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:10px;padding:10px 14px;margin:3px;font-size:14px;';
  const action = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;');
  const exit = make('button', game, BUTTON + 'position:absolute;left:50%;top:76px;transform:translateX(-50%);z-index:8;display:none;white-space:nowrap;', '🚪 美術館から出る');
  const overlay = make('div', game, 'position:absolute;inset:0;z-index:11;display:none;overflow-y:auto;background:rgba(16,24,40,.97);color:#fff;text-align:center;padding:16px 10px;touch-action:none;user-select:none;');
  make('p', overlay, 'margin-bottom:8px;', '指で絵を描いてね');
  const pad = make('canvas', overlay, 'position:static;display:block;width:100%;max-width:440px;height:auto;margin:0 auto 8px;border-radius:8px;pointer-events:auto;touch-action:none;');
  pad.width = 320; pad.height = 240;
  const p2 = pad.getContext('2d');
  let color = '#222222', size = 6, last = null, frame = 0, near = null, drawing = false;
  const colors = make('div', overlay, '');
  for (const value of ['#222222', '#e0433a', '#f08a3c', '#f2c230', '#4f8a45', '#2f78c4', '#8a4ab0', '#f29ac0', '#8a5c3a', '#ffffff']) {
    const b = make('button', colors, 'width:34px;height:34px;margin:3px;border-radius:50%;');
    b.style.setProperty('background', value, 'important');
    b.addEventListener('click', () => { color = value; });
  }
  const tools = make('div', overlay, '');
  for (const [label, value] of [['細い', 3], ['ふつう', 6], ['太い', 16]]) make('button', tools, BUTTON, label).addEventListener('click', () => { size = value; });
  make('button', tools, BUTTON, '全部消す').addEventListener('click', () => rect(p2, '#fff', 0, 0, 320, 240));
  const foot = make('div', overlay, '');
  const close = () => { drawing = false; overlay.style.display = 'none'; };
  make('button', foot, BUTTON, '🖼 飾る').addEventListener('click', () => {
    const target = mine[frame];
    target.c.drawImage(pad, 0, 0);
    target.texture.needsUpdate = true;
    saved[frame] = pad.toDataURL('image/jpeg', 0.85);
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* 保存できない */ }
    version++;
    close();
  });
  make('button', foot, BUTTON, 'やめる').addEventListener('click', close);
  const point = (e) => {
    const r = pad.getBoundingClientRect();
    return [(e.clientX - r.left) * 320 / r.width, (e.clientY - r.top) * 240 / r.height];
  };
  const line = (a, b) => {
    p2.strokeStyle = color; p2.lineWidth = size; p2.lineCap = 'round';
    p2.beginPath(); p2.moveTo(...a); p2.lineTo(...b); p2.stroke();
  };
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); pad.setPointerCapture(e.pointerId); last = point(e); line(last, last); });
  pad.addEventListener('pointermove', (e) => { if (!last) return; const next = point(e); line(last, next); last = next; });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, () => { last = null; });

  function use() {
    if (!near || drawing) return;
    if (near === 'enter') teleport({ x: 0, y: Y, z: 101, angle: 0 });
    else {
      frame = near - 1;
      drawing = true;
      onOpen();
      rect(p2, '#fff', 0, 0, 320, 240);
      if (saved[frame]) p2.drawImage(mine[frame].c.canvas, 0, 0);
      overlay.style.display = 'block';
    }
  }
  action.addEventListener('click', use);
  exit.addEventListener('click', () => teleport({ x: DOOR.x, y: 0, z: DOOR.z + 0.9, angle: 0 }));
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) use(); });

  function update(p, height, playing) {
    hall.visible = height > 30 && height < 50;
    exit.style.display = playing && hall.visible && !drawing ? 'block' : 'none';
    near = null;
    if (playing && !drawing) {
      if (hall.visible) {
        const i = mine.findIndex((m) => Math.abs(p.x - m.x) < 0.8 && p.z > 108.3);
        if (i >= 0) near = i + 1;
      } else if (p.z > 90 && height < 0.6 && Math.hypot(p.x - DOOR.x, p.z - DOOR.z - 0.4) < 1.1) near = 'enter';
    }
    action.style.display = near ? 'block' : 'none';
    if (near) action.textContent = near === 'enter' ? '🏛 美術館に入る' : `🎨 ${near}枚目の絵を描く`;
  }
  return { update, isDrawing: () => drawing, showFriends, version: () => version, paintings: () => [0, 1, 2, 3].map((i) => saved[i] || null) };
}
