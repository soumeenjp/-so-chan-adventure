// モール2階のテナント: ゲームセンター、カフェ、靴屋
import * as THREE from 'three';
import { block } from './map.js';

// ===== 靴と靴下（city.js の WEAR に足す） =====
export const FEET = {
  boots: ['🥾', '長靴', 50],
  sneakers: ['👟', 'スニーカー', 70],
  sockStripe: ['🧦', '靴下（縞模様）', 30],
  sockPink: ['🧦', '靴下（ピンク）', 30],
  sockDots: ['🧦', '靴下（水玉模様）', 35],
};
const R = 0.11;

export function buildFeet(cat, put) {
  cat.updateMatrixWorld(true);
  const paws = [];
  cat.traverse((o) => {
    if (/paw/i.test(o.name) && !/end|tip/i.test(o.name)) paws.push(o);
  });

  const tube = (r, h, segments = 24) => new THREE.CylinderGeometry(r, r, h, segments);
  const sphere = (sx, sy, sz) => new THREE.SphereGeometry(1, 24, 16).scale(sx, sy, sz);

  for (const paw of paws) {
    // 足メッシュそのもののワールド境界を取得し、猫モデルのローカル座標へ変換。
    const worldBox = new THREE.Box3().setFromObject(paw);
    if (worldBox.isEmpty()) continue;
    const corners = [];
    for (const x of [worldBox.min.x, worldBox.max.x])
      for (const y of [worldBox.min.y, worldBox.max.y])
        for (const z of [worldBox.min.z, worldBox.max.z])
          corners.push(cat.worldToLocal(new THREE.Vector3(x, y, z)));
    const localBox = new THREE.Box3().setFromPoints(corners);
    const size = localBox.getSize(new THREE.Vector3());
    const center = localBox.getCenter(new THREE.Vector3());
    const sx = Math.max(size.x * 0.68, R * 0.72);
    const sy = Math.max(size.y * 0.62, R * 0.65);
    const sz = Math.max(size.z * 0.72, R * 0.85);
    const bottom = localBox.min.y;
    const add = (id, geometry, color, dx, y, dz) => {
      put(id, paw.name, geometry, color, center.x + dx, y, center.z + dz);
    };

    // 長靴：靴底からつま先まで足の境界を覆い、白い足先が外へ出ない形。
    add('boots', sphere(sx * 1.28, sy * 1.22, sz * 1.34), 0xf2c230,
      0, center.y, 0);
    add('boots', new THREE.BoxGeometry(sx * 2.65, 0.045, sz * 2.75),
      0xc58e12, 0, bottom + 0.012, 0);
    add('boots', tube(Math.max(sx * 1.05, R * 0.72), Math.max(size.y * 0.78, 0.13)),
      0xf2c230, 0, center.y + sy * 1.05, 0);
    add('boots', tube(Math.max(sx * 1.13, R * 0.78), 0.028),
      0xffdf69, 0, center.y + sy * 1.48, 0);

    // スニーカー：足全体を包むアッパーと、外周より少し大きい白いソール。
    add('sneakers', sphere(sx * 1.24, sy * 1.12, sz * 1.3), 0xd8433a,
      0, center.y, 0);
    add('sneakers', new THREE.BoxGeometry(sx * 2.62, 0.045, sz * 2.72),
      0xf8f6ee, 0, bottom + 0.01, 0);
    add('sneakers', new THREE.BoxGeometry(sx * 1.2, 0.018, Math.max(sz * 0.7, 0.06)),
      0xffffff, 0, center.y + sy * 0.65, 0);

    // 靴下：足に埋もれないよう、足首の上側まで高さと太さを確保する。
    const ankleRadius = Math.max(sx * 1.12, R * 0.72);
    const ankleHeight = Math.max(size.y * 1.35, 0.19);
    const sockY = center.y + sy * 1.05;
    const cuffY = sockY + ankleHeight * 0.43;
    add('sockStripe', tube(ankleRadius, ankleHeight), 0x2467a8,
      0, sockY, 0);
    for (let k = 0; k < 3; k++)
      add('sockStripe', tube(ankleRadius * 1.035, 0.022),
        k % 2 ? 0xffffff : 0x78b8ed, 0,
        cuffY - 0.035 + k * 0.035, 0);

    add('sockPink', tube(ankleRadius, ankleHeight), 0xf29ac0,
      0, sockY, 0);
    add('sockPink', tube(ankleRadius * 1.07, 0.035), 0xffd5e5,
      0, cuffY, 0);

    add('sockDots', tube(ankleRadius, ankleHeight), 0xfff6e8,
      0, sockY, 0);
    add('sockDots', tube(ankleRadius * 1.07, 0.035), 0xe9d9bd,
      0, cuffY, 0);
    for (let k = 0; k < 10; k++) {
      const a = k * Math.PI * 2 / 10;
      add('sockDots', new THREE.SphereGeometry(0.016, 10, 8),
        0xd8433a, Math.sin(a) * ankleRadius * 1.005,
        sockY - ankleHeight * 0.12 + (k % 3) * 0.045,
        Math.cos(a) * ankleRadius * 1.005);
    }
  }
}
// ===== テナント =====
const M = 120, F = M + 2.6;                      // モールの床と2階
const SPOTS = [
  { id: 'cafe', x: -14.6, z: 108, color: 0x8a5c3a, sign: '☕ カフェ', label: '☕ カフェに寄る' },
  { id: 'shoes', x: -14.6, z: 118, color: 0x2467a8, sign: '👟 靴屋', label: '👟 靴と靴下を見る' },
  { id: 'smart', x: 14.6, z: 118, color: 0x7b4ab0, sign: '⚪ スマートボール', label: '⚪ スマートボールで遊ぶ' },
];
const W = 360, H = 440, KEY = 'sochan-pusher';
const rand = (a, b) => a + Math.random() * (b - a);

export function createTenants({ scene, game, city, spend, addCoins, onOpen }) {
  // ----- 2階の見た目 -----
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  const box = (w, h, d, color, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
    m.position.set(x, y, z);
    group.add(m);
  };
  for (const s of SPOTS) {
    const side = Math.sign(s.x), x = side * 15.3;
    box(0.8, 0.9, 2.2, s.color, x, F + 0.45, s.z);
    box(0.9, 0.08, 2.3, 0xf7f3ea, x, F + 0.94, s.z);
    block(x, s.z, 0.8, 2.2, false, F - 0.1, F + 1.2);
    for (let k = -3; k <= 3; k++) {                 // 台の上の品物
      const c = [0xf2c230, 0xe85d75, 0x4fc3e0, 0x7ee06a][(k + 3) % 4];
      box(0.18, s.id === 'shoes' ? 0.14 : 0.24, 0.18, c, x, F + 1.1, s.z + k * 0.28);
    }
    const cv = Object.assign(document.createElement('canvas'), { width: 512, height: 96 });
    const t = cv.getContext('2d');
    t.fillStyle = `#${s.color.toString(16).padStart(6, '0')}`; t.fillRect(0, 0, 512, 96);
    t.fillStyle = '#fff'; t.font = 'bold 50px sans-serif'; t.textAlign = 'center'; t.textBaseline = 'middle';
    t.fillText(s.sign, 256, 50, 490);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) }));
    sign.position.set(side * 15.75, F + 2, s.z);
    sign.rotation.y = -side * Math.PI / 2;
    group.add(sign);
  }

  // ----- 画面 -----
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;padding:12px 18px;margin:4px;font-size:15px;';
  const start = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;');
  const overlay = make('div', game, 'position:absolute;inset:0;z-index:9;display:none;overflow-y:auto;background:rgba(16,24,40,.96);color:#fff;text-align:center;padding:40px 12px 20px;touch-action:none;user-select:none;');
  const info = make('p', overlay, 'margin-bottom:8px;white-space:pre-line;');
  const view = make('canvas', overlay, 'position:static;display:block;width:100%;max-width:360px;max-height:62vh;object-fit:contain;height:auto;margin:0 auto 8px;border-radius:12px;pointer-events:auto;touch-action:none;');
  view.width = W; view.height = H;
  const c = view.getContext('2d');
  const act = make('button', overlay, BUTTON);
  const quit = make('button', overlay, BUTTON, 'やめる');
  const timerLabel = make('div', game, 'position:absolute;left:50%;top:180px;transform:translateX(-50%);z-index:6;display:none;padding:6px 12px;border-radius:14px;background:rgba(0,0,0,.7);color:#fff;white-space:nowrap;pointer-events:none;');

  let near = null, mode = null, boost = 0;
  const circle = (x, y, r, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const text = (s, x, y, size, color = '#fff') => {
    c.font = `bold ${size}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = color; c.fillText(s, x, y);
  };

  // ----- コインプッシャー（2段） -----
  const TIERS = [{ top: 50, edge: 220 }, { top: 245, edge: 420 }];
  const CR = 13;
  const fresh = () => {
    const tiers = TIERS.map((t) => Array.from({ length: 48 }, (_, i) => (
      { x: 20 + (i % 12) * 29, y: t.edge - 14 - Math.floor(i / 12) * 27, ball: false })));
    tiers[0][14].ball = tiers[1][5].ball = true;
    return tiers;
  };
  let tiers = null;
  try { tiers = JSON.parse(localStorage.getItem(KEY)); } catch { /* 保存なし */ }
  tiers ||= fresh();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(tiers)); } catch { /* 保存できない */ } };
  let clock = 0, aim = W / 2, cool = 0, spins = 0, wheel = null, message = '';

  function drop() {
    if (cool > 0) return;
    if (!spend(1)) { message = 'コインが足りないよ'; return; }
    cool = 0.35;
    tiers[0].push({ x: aim, y: TIERS[0].top + 30, ball: false });
    message = '';
  }
  function pusher(delta) {
    clock += delta;
    cool -= delta;
    const push = 40 + Math.sin(clock * 1.8) * 36;
    c.fillStyle = '#31204f'; c.fillRect(0, 0, W, H);
    tiers.forEach((list, n) => {
      const { top, edge } = TIERS[n], front = top + push;
      for (let pass = 0; pass < 3; pass++) {
        for (const a of list) {
          a.y = Math.max(a.y, front + CR);
          a.x = Math.min(W - CR, Math.max(CR, a.x));
        }
        for (let i = 0; i < list.length; i++) for (let k = i + 1; k < list.length; k++) {
          const a = list[i], b = list[k];
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.1;
          if (d >= CR * 2) continue;
          const m = (CR * 2 - d) / d / 2;
          a.x -= dx * m; a.y -= dy * m; b.x += dx * m; b.y += dy * m;
        }
      }
      for (let i = list.length - 1; i >= 0; i--) {
        const a = list[i];
        if (a.y <= edge) continue;
        list.splice(i, 1);
        if (n === 0) { tiers[1].push({ x: a.x, y: TIERS[1].top + 55, ball: a.ball }); continue; }
        if (a.ball) {                                  // ボール落下 → ルーレット
          spins++;
          tiers[0].push({ x: rand(40, W - 40), y: TIERS[0].top + 30, ball: true });
        } else if (a.x > 28 && a.x < W - 28) {         // 両はしは回収される
          addCoins(1);
          message = '+1コイン';
        }
      }
      c.fillStyle = '#5b4a92'; c.fillRect(0, top, W, edge - top);
      c.fillStyle = '#c9d0d8'; c.fillRect(0, top, W, push);
      c.fillStyle = '#ffd84f'; c.fillRect(28, edge, W - 56, 5);
      for (const a of list) {
        circle(a.x, a.y, CR, a.ball ? '#e8433a' : '#f2c230');
        circle(a.x, a.y, a.ball ? 4 : 8, a.ball ? '#fff' : '#ffe27a');
      }
    });
    circle(aim, 30, CR, '#ffe27a');
    text('タップした位置に落とす', W / 2, 10, 13);

    if (!wheel && spins > 0) {                         // 10分の1でJP
      spins--;
      wheel = { result: Math.floor(Math.random() * 10), time: 0, paid: false };
    }
    if (!wheel) return;
    wheel.time += delta;
    const t = Math.min(1, wheel.time / 3), STEP = Math.PI / 5;
    const angle = (1 - (1 - t) ** 3) * (Math.PI * 10 - wheel.result * STEP);
    c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 10; i++) {
      const a = angle + i * STEP - Math.PI / 2;
      c.fillStyle = i === 0 ? '#ffd84f' : i % 2 ? '#3f78b5' : '#d9468a';
      c.beginPath(); c.moveTo(180, 220); c.arc(180, 220, 140, a - STEP / 2, a + STEP / 2); c.fill();
      text(i === 0 ? 'JP' : '×', 180 + Math.cos(a) * 105, 220 + Math.sin(a) * 105, 24, '#222');
    }
    text('▼', 180, 68, 30);
    if (t < 1) return;
    const win = wheel.result === 0;
    if (win && !wheel.paid) addCoins(100);
    wheel.paid = true;
    text(win ? 'JP！ 100コインゲット！' : 'はずれ…', 180, 400, 26, '#ffe36e');
    if (wheel.time > 5) wheel = null;
  }

  // ----- スマートボール -----
  const PINS = [];
  for (let row = 0; row < 6; row++) for (let i = 0; i < 8 - (row % 2); i++) PINS.push([30 + i * 43 + (row % 2) * 21, 100 + row * 46]);
  const PAY = [0, 3, 0, 10, 0, 3, 0];
  let ball = null, power = 0;
  function shoot() {
    if (ball) return;
    if (!spend(2)) { message = 'コインが足りないよ'; return; }
    ball = { x: W - 12, y: 40, vx: -(60 + power * 330), vy: 0 };
    message = '';
  }
  function smart(delta) {
    if (!ball) power = (Math.sin((clock += delta) * 3) + 1) / 2;
    for (let n = 0; ball && n < 4; n++) {
      const dt = delta / 4;
      ball.vy += 500 * dt;
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.x < 9 || ball.x > W - 9) { ball.x = Math.min(W - 9, Math.max(9, ball.x)); ball.vx *= -0.7; }
      for (const [x, y] of PINS) {
        const dx = ball.x - x, dy = ball.y - y, d = Math.hypot(dx, dy) || 0.1;
        if (d >= 13) continue;
        const nx = dx / d, ny = dy / d, v = ball.vx * nx + ball.vy * ny;
        ball.x = x + nx * 13; ball.y = y + ny * 13;
        if (v < 0) { ball.vx -= 1.6 * v * nx; ball.vy -= 1.6 * v * ny; ball.vx += rand(-20, 20); }
      }
      if (ball.y > 400) {
        const coins = PAY[Math.min(6, Math.floor(ball.x / W * 7))];
        if (coins) addCoins(coins);
        message = coins ? `${coins}コインゲット！` : 'ざんねん…';
        ball = null;
      }
    }
    c.fillStyle = '#1f5a48'; c.fillRect(0, 0, W, H);
    for (const [x, y] of PINS) circle(x, y, 4, '#e8edf2');
    PAY.forEach((v, i) => {
      c.fillStyle = v ? '#d9468a' : '#333'; c.fillRect(i * W / 7 + 2, 400, W / 7 - 4, 40);
      text(String(v), (i + 0.5) * W / 7, 420, 20);
    });
    c.fillStyle = '#ffd84f'; c.fillRect(20, 12, 200 * power, 10);
    if (ball) circle(ball.x, ball.y, 9, '#fff');
  }

  function close() {
    save();
    mode = null;
    overlay.style.display = 'none';
  }
  function open() {
    if (!near || mode) return;
    onOpen();
    start.style.display = 'none';
    if (near.id === 'shoes') { city.openShoes(); return; }
    mode = near.id;
    message = '';
    ball = null;
    overlay.style.display = 'block';
    view.style.display = mode === 'cafe' ? 'none' : 'block';
    act.textContent = mode === 'cafe' ? '🌿 マタタビを買う（10コイン）' : mode === 'pusher' ? '🪙 コインを入れる（1コイン）' : '⚪ 発射（2コイン）';
  }
  start.addEventListener('click', open);
  quit.addEventListener('click', close);
  act.addEventListener('click', () => {
    if (mode === 'pusher') drop();
    else if (mode === 'smart') shoot();
    else if (boost > 0) message = 'まだマタタビが効いているよ';
    else if (spend(10)) { boost = 30; message = 'マタタビでごきげん！ 30秒間スピードアップ'; }
    else message = 'コインが足りないよ';
  });
  view.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (mode !== 'pusher') return;
    const r = view.getBoundingClientRect();
    const scale = Math.min(r.width / W, r.height / H);
    aim = Math.min(W - 20, Math.max(20, (e.clientX - r.left - (r.width - W * scale) / 2) / scale));
    drop();
  });
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) open(); });

  function update(delta, p, height, playing) {
    group.visible = height > 115 && height < 150;
    near = playing && !mode && Math.abs(height - F) < 0.5
      ? SPOTS.find((s) => Math.hypot(p.x - s.x, p.z - s.z) < 1.3) || null
      : null;
    start.style.display = near ? 'block' : 'none';
    if (near) start.textContent = near.label;
    if (playing) boost = Math.max(0, boost - delta);        // 遊んでいる間だけ時間が減る
    timerLabel.style.display = playing && boost > 0 ? 'block' : 'none';
    timerLabel.textContent = `🌿 スピードアップ のこり${Math.ceil(boost)}秒`;
    if (!mode) return;
    if (mode === 'pusher') pusher(delta);
    if (mode === 'smart') smart(delta);
    info.textContent = mode === 'cafe' ? `☕ カフェ\n${message}`
      : mode === 'pusher' ? `赤いボールを下まで落とすとルーレット！\n${message}`
        : `ゲージを見てタイミングよく発射！\n${message}`;
  }

  return { update, isOpen: () => mode !== null, speed: () => (boost > 0 ? 1.6 : 1) };
}
