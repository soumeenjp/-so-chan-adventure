// ショッピングモール専用・3Dコインプッシャー
import * as THREE from 'three';

const COST = 1;
const MACHINE = new THREE.Vector3(7.2, 120, 108.2);

export function createCoinPusher({ scene, game, pc, onOpen }) {
  const root = new THREE.Group();
  root.position.copy(MACHINE);
  scene.add(root);

  const material = (color, roughness = 0.45, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const mats = {
    navy: material(0x17243b, 0.3, 0.45), blue: material(0x1769aa, 0.28, 0.35),
    gold: material(0xe8b84d, 0.25, 0.7), glass: new THREE.MeshPhysicalMaterial({ color: 0xb9e7ff, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.13, depthWrite: false }),
    dark: material(0x101722, 0.3), white: material(0xf4f7fb, 0.3),
    coin: material(0xf2bd42, 0.24, 0.8), coinSide: material(0x9e6b19, 0.3, 0.8),
    red: material(0xf04e69, 0.3), cyan: new THREE.MeshStandardMaterial({ color: 0x5ce8ff, emissive: 0x28bce8, emissiveIntensity: 1.8 })
  };
  const addBox = (parent, w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  // 台座とクロームの縁取り
  addBox(root, 2.65, 0.24, 1.9, mats.navy, 0, 0.12, 0);
  addBox(root, 2.58, 0.07, 1.84, mats.gold, 0, 0.27, 0);
  addBox(root, 2.48, 0.12, 1.72, mats.dark, 0, 0.36, 0);
  // 透明なプレイフィールドの床と側壁
  const field = new THREE.Group(); field.position.set(0, 0.48, 0); root.add(field);
  addBox(field, 2.28, 0.08, 1.38, mats.blue, 0, 0, 0);
  for (const x of [-1.16, 1.16]) addBox(field, 0.08, 0.72, 1.48, mats.gold, x, 0.34, 0);
  addBox(field, 2.35, 0.7, 0.08, mats.gold, 0, 0.34, -0.73);
  addBox(field, 2.35, 0.13, 0.12, mats.gold, 0, 0.07, 0.76);
  const glass = addBox(field, 2.34, 0.72, 1.48, mats.glass, 0, 0.35, 0);
  // 上部ヘッダー・LED
  addBox(root, 2.55, 0.58, 0.2, mats.navy, 0, 1.18, -0.79);
  addBox(root, 2.42, 0.06, 0.12, mats.cyan, 0, 1.49, -0.79);
  addBox(root, 2.28, 0.34, 0.035, mats.dark, 0, 1.19, -0.675);
  const titleCanvas = document.createElement('canvas'); titleCanvas.width = 768; titleCanvas.height = 160;
  const ctx = titleCanvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 768, 160); grad.addColorStop(0, '#143c76'); grad.addColorStop(.5, '#25245c'); grad.addColorStop(1, '#6c285e');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 768, 160);
  ctx.strokeStyle = '#f6cf68'; ctx.lineWidth = 7; ctx.strokeRect(10, 10, 748, 140);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = '#5ce8ff'; ctx.shadowBlur = 18;
  ctx.fillStyle = '#fff4bd'; ctx.font = '900 66px sans-serif'; ctx.fillText('COIN PUSHER', 384, 80);
  const titleTex = new THREE.CanvasTexture(titleCanvas); titleTex.colorSpace = THREE.SRGBColorSpace;
  const title = new THREE.Mesh(new THREE.PlaneGeometry(2.15, 0.45), new THREE.MeshBasicMaterial({ map: titleTex }));
  title.position.set(0, 1.19, -0.65); root.add(title);
  // 可動プッシャー板と投入レーン
  const pusher = addBox(field, 2.12, 0.16, 0.18, mats.white, 0, 0.16, -0.23);
  addBox(field, 0.42, 0.04, 0.5, mats.gold, 0, 0.14, -0.57);
  // コインは円盤。個別に位置・速度を管理して物理風に動かす
  const coinGeo = new THREE.CylinderGeometry(0.105, 0.105, 0.025, 32);
  coinGeo.rotateX(Math.PI / 2);
  const coins = [];
  const makeCoin = (x, z, y = 0.19) => {
    const mesh = new THREE.Mesh(coinGeo, mats.coin);
    mesh.position.set(x, y, z); mesh.rotation.x = Math.PI / 2;
    mesh.castShadow = true; field.add(mesh);
    coins.push({ mesh, x, y, z, vx: 0, vz: 0, vy: 0, age: 0, falling: false });
    return mesh;
  };
  // 初期コインの山
  for (let row = 0; row < 3; row++) for (let col = 0; col < 9; col++) {
    if ((row + col) % 5 !== 0) makeCoin(-0.88 + col * 0.22, -0.04 + row * 0.2, 0.2 + (row === 2 && col % 3 === 0 ? 0.08 : 0));
  }
  const trim = new THREE.PointLight(0x54dfff, 2.2, 4); trim.position.set(0, 1.5, 0.2); root.add(trim);
  // 店頭の足元サイン
  addBox(root, 1.8, 0.035, 0.42, mats.navy, 0, 0.02, 1.12);
  const nearCanvas = document.createElement('canvas'); nearCanvas.width = 512; nearCanvas.height = 96;
  const nc = nearCanvas.getContext('2d'); nc.fillStyle = '#13264a'; nc.fillRect(0, 0, 512, 96);
  nc.strokeStyle = '#f4cc68'; nc.lineWidth = 5; nc.strokeRect(5, 5, 502, 86);
  nc.fillStyle = '#fff'; nc.font = 'bold 43px sans-serif'; nc.textAlign = 'center'; nc.textBaseline = 'middle'; nc.fillText('MEDAL GAME', 256, 49);
  const signTex = new THREE.CanvasTexture(nearCanvas); signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.32), new THREE.MeshBasicMaterial({ map: signTex }));
  sign.rotation.x = -Math.PI / 2; sign.position.set(0, 0.045, 1.12); root.add(sign);

  const make = (tag, parent, css, label = '') => {
    const e = document.createElement(tag); e.textContent = label; e.style.cssText = css; parent.appendChild(e); return e;
  };
  const overlay = make('div', game, 'position:absolute;inset:0;z-index:12;display:none;overflow:auto;background:radial-gradient(ellipse at top,#263c69 0%,#10182c 70%);color:#fff;text-align:center;padding:clamp(18px,5vh,48px) 14px 22px;box-sizing:border-box;font-family:system-ui,sans-serif;');
  const panel = make('div', overlay, 'max-width:560px;margin:0 auto;padding:18px;border:1px solid rgba(255,220,130,.65);border-radius:22px;background:linear-gradient(145deg,rgba(42,60,100,.96),rgba(18,25,48,.98));box-shadow:0 18px 55px #0009;');
  make('div', panel, 'font-size:12px;letter-spacing:.25em;color:#75eaff;', 'MALL ARCADE • MEDAL GAME');
  make('h2', panel, 'margin:7px 0 4px;font-size:27px;color:#ffe6a0;text-shadow:0 0 16px #f4bd55;', '3D COIN PUSHER');
  const status = make('p', panel, 'margin:4px 0 12px;color:#dce8ff;line-height:1.6;', 'コインを投入して、手前に押し出そう！');
  const meter = make('div', panel, 'font-size:14px;margin:8px;color:#9eeeff;', '');
  const controls = make('div', panel, 'display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px;');
  const drop = make('button', controls, 'border:0;border-radius:14px;padding:14px 22px;background:linear-gradient(135deg,#ffe58a,#d99b2e);color:#38250a;font-weight:900;font-size:17px;box-shadow:0 5px 0 #8b5a1a;touch-action:manipulation;', '🪙 コインを投入（1枚）');
  const close = make('button', controls, 'border:1px solid #8da6c9;border-radius:14px;padding:13px 20px;background:#263b5d;color:white;font-weight:700;font-size:16px;', 'ゲームを終了');
  const note = make('p', panel, 'font-size:12px;color:#b9c8df;margin:14px 0 0;', '手前に落ちたコインはゲーム内コインとして払い出されるよ。');
  let open = false, near = false, phase = 0, elapsed = 0, inserted = 0, won = 0, cycle = 0;
  const frontQueue = [];
  function launch() {
    if (!pc.spend(COST)) { status.textContent = 'コインが足りないよ。1枚必要だよ。'; return; }
    inserted++;
    const c = makeCoin((Math.random() - 0.5) * 0.48, -0.57, 0.28);
    c.vz = 0.7 + Math.random() * 0.2; c.vy = 1.1;
    status.textContent = '投入！ コインが落ちて、プッシャーが動くよ…';
    cycle = 1;
  }
  function payOut(count) {
    if (!count) return;
    won += count; pc.addCoins(count);
    status.textContent = '🎉 ' + count + '枚のコインが払い出されたよ！';
    meter.textContent = '投入 ' + inserted + '枚　獲得 ' + won + '枚';
  }
  drop.addEventListener('click', launch);
  close.addEventListener('click', () => { open = false; overlay.style.display = 'none'; });
  function begin() {
    if (!near || open) return;
    open = true; onOpen?.(); overlay.style.display = 'block';
    meter.textContent = '投入 ' + inserted + '枚　獲得 ' + won + '枚';
  }
  function update(delta, player, height, enabled) {
    const d = Math.hypot(player.x - MACHINE.x, player.z - MACHINE.z);
    near = enabled && height >= 119.7 && height < 121 && d < 2.15;
    if (!open) play.style.display = near ? 'block' : 'none';
    if (open) {
      const dt = Math.min(delta, 0.04);
      elapsed += dt;
      // 板は前後に往復。押し戻し時に接触コインへ力を伝える
      const old = pusher.position.z;
      pusher.position.z = -0.23 + Math.sin(elapsed * 2.1) * 0.18;
      const pushing = pusher.position.z > old;
      if (pushing) for (const c of coins) {
        if (!c.falling && c.z > pusher.position.z - 0.22 && c.z < pusher.position.z + 0.12 && c.y < 0.38) c.vz += 0.32;
      }
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i]; c.age += dt;
        if (c.falling) {
          c.vy -= 5.5 * dt; c.y += c.vy * dt; c.z += c.vz * dt;
          if (c.y < -0.22) { field.remove(c.mesh); coins.splice(i, 1); payOut(1); }
          continue;
        }
        c.vz *= Math.pow(0.35, dt); c.vx *= Math.pow(0.3, dt);
        c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; c.vy -= 3.2 * dt;
        if (c.y < 0.19) { c.y = 0.19; c.vy = 0; }
        c.x = THREE.MathUtils.clamp(c.x, -1.02, 1.02);
        if (c.z > 0.64) { c.falling = true; c.vy = -0.2; c.vz = 0.8; }
        c.mesh.position.set(c.x, c.y, c.z);
      }
      // 投入サイクルをきっかけに山全体が少しずつ前進
      if (cycle > 0) {
        cycle += dt;
        if (cycle > 0.55) {
          for (const c of coins) if (!c.falling && c.z > -0.2) c.vz += 0.12;
          cycle = 0;
        }
      }
      meter.textContent = '投入 ' + inserted + '枚　獲得 ' + won + '枚　所持 ' + pc.getCoins?.();
    }
  }
  const play = make('button', game, 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:8;display:none;border:0;border-radius:14px;padding:13px 18px;background:linear-gradient(135deg,#ffe58a,#d99b2e);color:#38250a;font-weight:900;font-size:16px;white-space:nowrap;box-shadow:0 5px 0 #8b5a1a;', '🪙 コインプッシャーで遊ぶ');
  play.addEventListener('click', begin);
  window.addEventListener('keydown', e => { if (e.code === 'KeyG' && !e.repeat) begin(); });
  return { update, isOpen: () => open };
}
