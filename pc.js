// パソコン・ゲーム機: 買い物と2Dミニゲーム
import * as THREE from 'three';

const ITEMS = [
  { id: 'collar', name: '赤いくびわ', price: 30 },
  { id: 'bell', name: '金のすず', price: 45 },
  { id: 'ribbon', name: 'ピンクのリボン', price: 60 },
  { id: 'glasses', name: 'まるめがね', price: 80 },
  { id: 'hat', name: 'むぎわら帽子', price: 100 },
];
const SPOTS = [{ x: -9.4, z: -8.8 }, { x: -8.1, z: -11.7 }];   // 机のパソコンとゲーム機
const SAVE_KEY = 'sochan-save';

export function createPC(game, onOpen) {
  // ===== 保存データ =====
  let save = { coins: 10, owned: [], on: [] };
  try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE_KEY)) }; } catch { /* 保存なし */ }
  const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* 保存できない */ } };

  // ===== アクセサリー =====
  const models = {};
  const refresh = () => {
    for (const id in models) for (const part of models[id]) part.visible = save.on.includes(id);
  };
  function dressUp(cat) {                    // モデル読み込み直後（大きさを変える前）に呼ぶ
    cat.updateMatrixWorld(true);
    const make = (id, bone, geometry, color, x, y, z) => {
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
      mesh.position.set(x, y, z);
      cat.add(mesh);
      cat.updateMatrixWorld(true);
      (cat.getObjectByName(bone) || cat).attach(mesh);      // 骨につけて一緒に動かす
      (models[id] ||= []).push(mesh);
      return mesh;
    };
    const axis = new THREE.Vector3(0, 0.32, 0.27).normalize();
    const ring = new THREE.TorusGeometry(0.285, 0.035, 8, 32)
      .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis));
    make('collar', 'neck', ring, 0xc8323c, 0, 1.25, 0.6);
    make('bell', 'neck', new THREE.SphereGeometry(0.075, 16, 12), 0xf2c230, 0, 1.04, 0.86);
    for (const s of [-1, 1]) {
      const wing = new THREE.ConeGeometry(0.09, 0.17, 12).rotateZ(s * Math.PI / 2);
      make('ribbon', 'head', wing, 0xf07aa8, 0.25 + s * 0.08, 1.82, 1.1);
      make('glasses', 'head', new THREE.TorusGeometry(0.11, 0.016, 8, 24), 0x333844, s * 0.155, 1.56, 1.25);
    }
    make('ribbon', 'head', new THREE.SphereGeometry(0.045, 12, 8), 0xd9588a, 0.25, 1.82, 1.1);
    make('glasses', 'head', new THREE.BoxGeometry(0.1, 0.018, 0.018), 0x333844, 0, 1.57, 1.25);
    make('hat', 'head', new THREE.CylinderGeometry(0.33, 0.33, 0.03, 24), 0xe2c477, 0, 1.84, 0.85);
    make('hat', 'head', new THREE.CylinderGeometry(0.17, 0.2, 0.18, 24), 0xe2c477, 0, 1.94, 0.85);
    make('hat', 'head', new THREE.CylinderGeometry(0.205, 0.205, 0.05, 24), 0xc8323c, 0, 1.88, 0.85);
    refresh();
  }

  // ===== 画面の部品 =====
  const BUTTON = 'padding:12px 18px;margin:4px;border:none;border-radius:10px;font-size:15px;cursor:pointer;background:#f0e6d2;color:#222;';
  function element(tag, parent, style, text = '') {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  }
  function button(parent, label, action) {
    const b = element('button', parent, BUTTON, label);
    b.addEventListener('click', action);
    return b;
  }

  const touch = element('button', game,
    BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:4;display:none;', '💻 さわる');
  const overlay = element('div', game,
    'position:absolute;inset:0;z-index:9;display:none;overflow-y:auto;background:rgba(16,24,40,.94);color:#fff;text-align:center;padding:20px;touch-action:manipulation;');

  let open = false;
  let loop = 0;                              // ミニゲームの描画番号
  let keyHandler = null;

  function stopGame() {
    cancelAnimationFrame(loop);
    if (keyHandler) window.removeEventListener('keydown', keyHandler);
    keyHandler = null;
  }
  function close() {
    stopGame();
    open = false;
    overlay.style.display = 'none';
  }
  function screen(title) {
    stopGame();
    overlay.replaceChildren();
    element('h2', overlay, 'margin-bottom:8px;', title);
    element('p', overlay, 'margin-bottom:12px;', `コイン: ${save.coins}`);
  }
  function menu() {
    screen('そうちゃんのパソコン');
    button(overlay, '🛍 買い物', shop);
    button(overlay, '🎮 ミニゲーム', miniGame);
    button(overlay, 'とじる', close);
  }

  // ===== 買い物 =====
  function shop() {
    screen('アクセサリーショップ');
    for (const item of ITEMS) {
      const owned = save.owned.includes(item.id);
      const on = save.on.includes(item.id);
      const label = !owned ? `${item.name}（${item.price}コイン）` : `${item.name}: ${on ? 'はずす' : 'つける'}`;
      const b = button(element('div', overlay, ''), label, () => {
        if (!owned) {
          save.coins -= item.price;
          save.owned.push(item.id);
          save.on.push(item.id);
        } else {
          save.on = on ? save.on.filter((id) => id !== item.id) : [...save.on, item.id];
        }
        store();
        refresh();
        shop();
      });
      if (!owned && save.coins < item.price) { b.disabled = true; b.style.opacity = 0.5; }
    }
    button(overlay, 'もどる', menu);
  }

  // ===== 2Dアクション: 箱をよけて魚を集める =====
  function miniGame() {
    screen('おさかなダッシュ');
    element('p', overlay, 'margin-bottom:8px;', 'タップ / スペースでジャンプ（2段ジャンプできます）');
    const canvas = element('canvas', overlay,
      'position:static;display:block;margin:0 auto 8px;width:100%;max-width:640px;height:auto;pointer-events:auto;touch-action:none;border-radius:10px;');
    canvas.width = 640;
    canvas.height = 320;
    button(overlay, 'やめる', menu);
    const c = canvas.getContext('2d');
    const GROUND = 270;
    const cat = { x: 90, y: GROUND, vy: 0, jumps: 0 };
    let things = [], time = 30, lives = 3, fish = 0, wait = 0.8, safe = 0, last = performance.now();

    const jump = () => {
      if (cat.jumps >= 2) return;
      cat.vy = -520;
      cat.jumps += 1;
    };
    canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); jump(); });
    keyHandler = (e) => {
      if (e.code !== 'Space') return;
      e.preventDefault();
      if (!e.repeat) jump();
    };
    window.addEventListener('keydown', keyHandler);

    const rect = (x, y, w, h, color) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
    function drawCat() {
      const { x, y } = cat;
      c.globalAlpha = safe > 0 && Math.floor(safe * 10) % 2 ? 0.3 : 1;
      rect(x - 26, y - 34, 48, 24, '#fff');            // 体
      rect(x - 18, y - 34, 24, 10, '#7d6950');         // キジ柄
      rect(x + 10, y - 54, 30, 26, '#fff');            // 頭
      rect(x + 10, y - 54, 30, 9, '#7d6950');
      rect(x + 10, y - 62, 8, 9, '#7d6950');           // 耳
      rect(x + 32, y - 62, 8, 9, '#7d6950');
      rect(x + 29, y - 43, 4, 5, '#222');              // 目
      rect(x - 34, y - 50, 8, 24, '#7d6950');          // しっぽ
      const step = cat.jumps ? 0 : Math.sin(performance.now() / 60) * 5;
      for (const dx of [-24, -12, 6, 16]) rect(x + dx, y - 12, 6, 12 - Math.abs(step) * (dx % 8 ? 1 : 0), '#eee');
      c.globalAlpha = 1;
    }

    function frame(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      time -= dt;
      safe -= dt;
      wait -= dt;
      cat.vy += 1400 * dt;
      cat.y = Math.min(GROUND, cat.y + cat.vy * dt);
      if (cat.y === GROUND) { cat.vy = 0; cat.jumps = 0; }
      if (wait <= 0) {
        const isFish = Math.random() < 0.55;
        things.push({ fish: isFish, x: 670, y: isFish ? GROUND - 30 - Math.random() * 120 : GROUND - 18 });
        wait = 0.7 + Math.random() * 0.6;
      }
      rect(0, 0, 640, 320, '#9fd0ea');
      rect(0, GROUND, 640, 50, '#6f8a4e');
      for (const t of things) {
        t.x -= (240 + (30 - time) * 5) * dt;
        const hit = Math.abs(t.x - cat.x - 8) < 34 && Math.abs(t.y - (cat.y - 30)) < (t.fish ? 38 : 30);
        if (hit && t.fish) { fish += 1; t.done = true; }
        if (hit && !t.fish && safe <= 0) { lives -= 1; safe = 1.2; }
        if (t.fish) {
          c.fillStyle = '#f08a3c';
          c.beginPath();
          c.ellipse(t.x, t.y, 16, 9, 0, 0, 7);
          c.moveTo(t.x + 12, t.y);
          c.lineTo(t.x + 28, t.y - 9);
          c.lineTo(t.x + 28, t.y + 9);
          c.fill();
        } else {
          rect(t.x - 16, t.y - 18, 32, 36, '#a0714a');
        }
      }
      things = things.filter((t) => !t.done && t.x > -40);
      drawCat();
      c.fillStyle = '#222';
      c.font = '20px sans-serif';
      c.fillText(`魚 ${fish}　のこり ${Math.max(0, Math.ceil(time))}秒　${'♥'.repeat(Math.max(0, lives))}`, 14, 28);
      if (time > 0 && lives > 0) { loop = requestAnimationFrame(frame); return; }
      const reward = Math.floor(fish / 2);             // 魚2匹 = 1コイン
      save.coins += reward;
      store();
      stopGame();
      element('p', overlay, 'margin:10px;font-size:18px;', `おしまい！ ${reward}コインもらいました`);
      button(overlay, 'もう一回', miniGame);
    }
    loop = requestAnimationFrame(frame);
  }

  // ===== さわる =====
  let near = false;
  function use() {
    if (!near || open) return;
    open = true;
    onOpen();
    overlay.style.display = 'block';
    touch.style.display = 'none';
    menu();
  }
  touch.addEventListener('click', use);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG') use(); });

  function update(position, height, playing) {
    near = playing && height > 2.5 && height < 3.9 &&
      SPOTS.some((s) => Math.hypot(position.x - s.x, position.z - s.z) < 1.0);
    touch.style.display = near && !open ? 'block' : 'none';
  }

  return { dressUp, update, isOpen: () => open };
}
