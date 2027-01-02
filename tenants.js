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
  // pawボーン配下の実際の足メッシュから寸法を取る。
  // ボーンの原点だけを足の中心として扱わない。
  cat.updateMatrixWorld(true);
  const paws = [];
  cat.traverse((o) => {
    if (/paw/i.test(o.name) && !/end|tip/i.test(o.name)) paws.push(o);
  });
  if (!paws.length) {
    console.warn('[FEET] pawボーンが見つかりません');
    return;
  }

  const tube = (r, h) => new THREE.CylinderGeometry(r, r, h, 24);
  const ellipsoid = (x, y, z) => new THREE.SphereGeometry(1, 24, 16).scale(x, y, z);

  // モデル全体の寸法をローカル座標で取得。paw配下にメッシュがない場合の代替寸法にも使う。
  const wholeWorldBox = new THREE.Box3().setFromObject(cat);
  const wholeCorners = [];
  for (const x of [wholeWorldBox.min.x, wholeWorldBox.max.x])
    for (const y of [wholeWorldBox.min.y, wholeWorldBox.max.y])
      for (const z of [wholeWorldBox.min.z, wholeWorldBox.max.z])
        wholeCorners.push(cat.worldToLocal(new THREE.Vector3(x, y, z)));
  const wholeBox = new THREE.Box3().setFromPoints(wholeCorners);
  const wholeSize = wholeBox.getSize(new THREE.Vector3());

  for (const paw of paws) {
    paw.updateWorldMatrix(true, true);
    const worldBox = new THREE.Box3().setFromObject(paw);
    let footBox;

    if (worldBox.isEmpty()) {
      // pawがボーンのみのモデルでも、ボーン位置を使って装備を必ず生成する。
      const p = cat.worldToLocal(paw.getWorldPosition(new THREE.Vector3()));
      const sx = Math.max(wholeSize.x * 0.055, 0.055);
      const sy = Math.max(wholeSize.y * 0.035, 0.045);
      const sz = Math.max(wholeSize.z * 0.060, 0.065);
      const c = new THREE.Vector3(p.x, p.y - sy * 0.35, p.z);
      footBox = new THREE.Box3(
        new THREE.Vector3(c.x - sx, c.y - sy, c.z - sz),
        new THREE.Vector3(c.x + sx, c.y + sy, c.z + sz)
      );
    } else {
      // ワールド境界の8頂点を猫モデルのローカル座標へ変換。
      const points = [];
      for (const x of [worldBox.min.x, worldBox.max.x])
        for (const y of [worldBox.min.y, worldBox.max.y])
          for (const z of [worldBox.min.z, worldBox.max.z])
            points.push(cat.worldToLocal(new THREE.Vector3(x, y, z)));
      footBox = new THREE.Box3().setFromPoints(points);
    }

    const size = footBox.getSize(new THREE.Vector3());
    const center = footBox.getCenter(new THREE.Vector3());

    // 実際の足メッシュに対して少しだけ余裕を持たせる。
    const halfX = Math.max(size.x * 0.60, 0.065);
    const halfY = Math.max(size.y * 0.62, 0.055);
    const halfZ = Math.max(size.z * 0.64, 0.075);
    const soleY = footBox.min.y - Math.max(size.y * 0.10, 0.012);
    const add = (id, geometry, color, x, y, z) => {
      put(id, paw.name, geometry, color, x, y, z);
    };

    // 長靴：足先まで覆う本体。筒は足首から上に伸ばしすぎない。
    add('boots', ellipsoid(halfX * 1.12, halfY * 1.05, halfZ * 1.18),
      0xf2c230, center.x, center.y, center.z);
    add('boots', new THREE.BoxGeometry(halfX * 2.25, Math.max(size.y * 0.16, 0.025), halfZ * 2.35),
      0xc58e12, center.x, soleY, center.z);
    const shaftH = Math.max(size.y * 0.95, 0.09);
    add('boots', tube(Math.max(halfX * 0.78, halfZ * 0.72), shaftH),
      0xf2c230, center.x, footBox.max.y + shaftH * 0.40, center.z);
    add('boots', tube(Math.max(halfX * 0.82, halfZ * 0.76), Math.max(size.y * 0.12, 0.018)),
      0xffdf69, center.x, footBox.max.y + shaftH * 0.88, center.z);

    // スニーカー：足の輪郭に合わせたアッパーと、足裏に沿う白いソール。
    add('sneakers', ellipsoid(halfX * 1.10, halfY * 0.98, halfZ * 1.14),
      0xd8433a, center.x, center.y, center.z);
    add('sneakers', new THREE.BoxGeometry(halfX * 2.22, Math.max(size.y * 0.15, 0.022), halfZ * 2.30),
      0xf8f6ee, center.x, soleY, center.z);

    // 靴下：足首上に短く配置し、足先には重ねない。
    const sockRadius = Math.max(halfX * 0.72, halfZ * 0.66);
    const sockH = Math.max(size.y * 1.15, 0.11);
    const sockY = footBox.max.y + sockH * 0.43;
    add('sockStripe', tube(sockRadius, sockH), 0x2467a8, center.x, sockY, center.z);
    for (let k = 0; k < 3; k++)
      add('sockStripe', tube(sockRadius * 1.04, Math.max(size.y * 0.12, 0.014)),
        k % 2 ? 0xffffff : 0x78b8ed, center.x,
        sockY + sockH * (0.18 + k * 0.22), center.z);

    add('sockPink', tube(sockRadius, sockH), 0xf29ac0, center.x, sockY, center.z);
    add('sockPink', tube(sockRadius * 1.05, Math.max(size.y * 0.16, 0.018)),
      0xffd5e5, center.x, sockY + sockH * 0.43, center.z);

    add('sockDots', tube(sockRadius, sockH), 0xfff6e8, center.x, sockY, center.z);
    add('sockDots', tube(sockRadius * 1.05, Math.max(size.y * 0.16, 0.018)),
      0xe9d9bd, center.x, sockY + sockH * 0.43, center.z);
    for (let k = 0; k < 8; k++) {
      const a = k * Math.PI * 2 / 8;
      add('sockDots', new THREE.SphereGeometry(Math.max(size.x * 0.07, 0.008), 10, 8),
        0xd8433a, center.x + Math.sin(a) * sockRadius * 0.92,
        sockY - sockH * 0.25 + (k % 3) * sockH * 0.18,
        center.z + Math.cos(a) * sockRadius * 0.92);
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
  let clock = 0, aimX = W / 2, aimY = TIERS[0].top + 72, cool = 0, spins = 0, wheel = null, message = '';

  function drop() {
    if (cool > 0) return;
    if (!spend(1)) { message = 'コインが足りないよ'; return; }
    cool = 0.35;
    tiers[0].push({ x: aimX, y: aimY, ball: false });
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
          tiers[0].push({ x: rand(40, W - 40), y: TIERS[0].top + 72, ball: true });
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
    // 上段の投入予定位置を上から見た盤面上に表示
    circle(aimX, aimY, CR + 5, 'rgba(255,226,122,.28)');
    circle(aimX, aimY, CR, '#ffe27a');
    c.strokeStyle = '#fff'; c.lineWidth = 3;
    c.beginPath(); c.arc(aimX, aimY, CR + 8, 0, Math.PI * 2); c.stroke();
    text('上段の好きな位置をタップして投入', W / 2, 24, 13);

    if (!wheel && spins > 0) {                         // 10分の1でJP
      spins--;
      wheel = { result: Math.floor(Math.random() * 5), time: 0, paid: false };
    }
    if (!wheel) return;
    wheel.time += delta;
    const t = Math.min(1, wheel.time / 3), STEP = Math.PI * 2 / 5;
    const angle = (1 - (1 - t) ** 3) * (Math.PI * 10 - wheel.result * STEP);
    c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) {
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
    const offsetX = (r.width - W * scale) / 2;
    const offsetY = (r.height - H * scale) / 2;
    const x = (e.clientX - r.left - offsetX) / scale;
    const y = (e.clientY - r.top - offsetY) / scale;
    // 下段や盤面外のタップでは投入せず、上段の範囲だけ受け付ける
    if (x < 0 || x > W || y < TIERS[0].top + CR || y > TIERS[0].edge - CR) return;
    aimX = Math.min(W - CR, Math.max(CR, x));
    aimY = Math.min(TIERS[0].edge - CR, Math.max(TIERS[0].top + CR, y));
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
      : mode === 'pusher' ? `赤いボールを下まで落とすと5分の1でJP！\n${message}`
        : `ゲージを見てタイミングよく発射！\n${message}`;
  }

  return { update, isOpen: () => mode !== null, speed: () => (boost > 0 ? 1.6 : 1) };
}
