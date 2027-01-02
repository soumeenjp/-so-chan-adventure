// 3D物理演算コインプッシャー
import * as THREE from 'three';

const COST = 1;
// 既存のコインプッシャーがあった位置を維持
const MACHINE = new THREE.Vector3(14.6, 122.6, 108);
const FIELD_W = 2.28, FIELD_D = 1.38;
const COIN_R = 0.105, COIN_H = 0.025;
const clamp = THREE.MathUtils.clamp;

export function createCoinPusher({ scene, game, pc, camera, onOpen }) {
  const root = new THREE.Group();
  root.position.copy(MACHINE);
  // 既存機の位置・向きを維持しつつ、筐体全体を約72%に縮小
  root.scale.setScalar(0.72);
  // 2階テナントの既存機と同じ向きで、店内側を向く
  root.rotation.y = -Math.PI / 2;
  scene.add(root);

  const mat = (color, roughness = .4, metalness = 0) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const mats = {
    navy: mat(0x101e35, .28, .55), blue: mat(0x1769aa, .25, .4),
    gold: mat(0xe8b84d, .22, .75), dark: mat(0x101722, .3),
    white: mat(0xf4f7fb, .28), coin: mat(0xf5c34e, .22, .8),
    side: mat(0x9e6b19, .28, .8), red: mat(0xf04e69, .3),
    cyan: new THREE.MeshStandardMaterial({ color: 0x5ce8ff, emissive: 0x28bce8, emissiveIntensity: 1.7 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xb9e7ff, roughness: .06, metalness: .08, transparent: true, opacity: .09, depthWrite: false, side: THREE.DoubleSide }),
    chuteGlass: new THREE.MeshPhysicalMaterial({ color: 0x8bdcff, roughness: .1, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide })
  };
  const box = (parent, w, h, d, material, x, y, z) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
    parent.add(mesh); return mesh;
  };

  // 重厚な筐体と金色の縁
  box(root, 2.72, .25, 2.02, mats.navy, 0, .125, 0);
  box(root, 2.66, .055, 1.96, mats.gold, 0, .28, 0);
  box(root, 2.55, .11, 1.84, mats.dark, 0, .36, 0);
  const field = new THREE.Group(); field.position.set(0, .47, 0); root.add(field);
  box(field, 2.32, .09, 1.48, mats.blue, 0, 0, 0);
  // コインが見える透明ケース
  for (const x of [-1.18, 1.18]) box(field, .075, .76, 1.55, mats.gold, x, .38, 0);
  box(field, 2.4, .72, .075, mats.gold, 0, .36, -.76);
  box(field, 2.4, .12, .12, mats.gold, 0, .08, .77);
  // 前面は板状の透明パネルに変更。箱状ガラスで盤面全体を塞がず、落下するコインを見えるようにする。
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.34, .72), mats.glass);
  frontGlass.position.set(0, .37, .785); field.add(frontGlass);
  // 前面の落下経路を見せる透明な払い出しシュート
  box(root, 1.05, .08, .42, mats.navy, 0, .16, 1.08);
  box(root, .94, .025, .36, mats.gold, 0, .215, 1.08);
  box(root, .86, .018, .28, mats.dark, 0, .235, 1.08);
  for (const x of [-.53, .53]) box(root, .035, .42, .42, mats.cyan, x, .37, 1.08);
  const chuteFront = new THREE.Mesh(new THREE.PlaneGeometry(1.02, .36), mats.chuteGlass);
  chuteFront.position.set(0, .37, 1.295); root.add(chuteFront);
  box(root, .94, .035, .035, mats.gold, 0, .17, 1.28);

  // 上部ネオンヘッダー
  box(root, 2.62, .58, .2, mats.navy, 0, 1.2, -.8);
  box(root, 2.48, .045, .12, mats.cyan, 0, 1.5, -.8);
  const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 160;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 768, 160);
  grad.addColorStop(0, '#123d78'); grad.addColorStop(.5, '#28245d'); grad.addColorStop(1, '#712b60');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 768, 160);
  ctx.strokeStyle = '#f6cf68'; ctx.lineWidth = 7; ctx.strokeRect(10, 10, 748, 140);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = '#5ce8ff'; ctx.shadowBlur = 18;
  ctx.fillStyle = '#fff4bd'; ctx.font = '900 66px sans-serif'; ctx.fillText('COIN PUSHER', 384, 80);
  const title = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .46), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas) }));
  title.position.set(0, 1.2, -.69); root.add(title);

  // プッシャー板と、選択位置を示す光るガイド
  const pusher = box(field, 2.12, .15, .18, mats.white, 0, .17, -.2);
  box(field, .48, .035, .5, mats.gold, 0, .13, -.57);
  const marker = new THREE.Mesh(new THREE.BoxGeometry(.28, .025, .28),
    new THREE.MeshBasicMaterial({ color: 0x5ce8ff, transparent: true, opacity: .95 }));
  marker.position.set(0, .19, -.57); field.add(marker);
  const markerLight = new THREE.PointLight(0x45dcff, 1.2, 1.2);
  markerLight.position.set(0, .48, -.57); field.add(markerLight);

  // コインの個別剛体データ
  const coinGeo = new THREE.CylinderGeometry(COIN_R, COIN_R, COIN_H, 32);
  const ballGeo = new THREE.SphereGeometry(COIN_R * .92, 20, 16);
  const coins = [];
  const makeCoin = (x, z, y = .19, options = {}) => {
    const isBall = !!options.ball;
    const mesh = new THREE.Mesh(isBall ? ballGeo : coinGeo, isBall ? mats.red : mats.coin);
    mesh.position.set(x, y, z); mesh.castShadow = true; field.add(mesh);
    const c = { mesh, x, y, z, ball: isBall, vx: options.vx || 0, vy: options.vy || 0, vz: options.vz || 0,
      falling: false, chute: false, paid: false, age: 0, spin: 0 };
    coins.push(c); return c;
  };
  // 初期のメダル山
  for (let row = 0; row < 3; row++) for (let col = 0; col < 9; col++) {
    if ((row + col) % 5 !== 0) makeCoin(-.88 + col * .22, -.08 + row * .19, .2 + (row === 2 && col % 3 === 0 ? .035 : 0));
  }
  // 既存システムと同じ赤いJPボール
  makeCoin(.12, .28, .22, { ball: true });

  const glow = new THREE.PointLight(0x54dfff, 2.1, 4);
  glow.position.set(0, 1.48, .2); root.add(glow);

  // UI
  const makeEl = (tag, parent, css, text = '') => {
    const e = document.createElement(tag); e.textContent = text; e.style.cssText = css; parent.appendChild(e); return e;
  };
  const overlay = makeEl('div', game, 'position:absolute;inset:0;z-index:20;display:none;overflow:visible;background:transparent;color:#fff;text-align:center;padding:8px;box-sizing:border-box;font-family:system-ui,sans-serif;pointer-events:none;');
  const panel = makeEl('div', overlay, 'width:min(430px,calc(100vw - 24px));max-height:31vh;overflow:auto;margin:0 auto;padding:7px 10px;border:1px solid rgba(255,220,130,.58);border-radius:13px;background:rgba(13,28,39,.68);backdrop-filter:blur(3px);box-shadow:0 4px 16px #0005;box-sizing:border-box;pointer-events:auto;');
  const eyebrow = makeEl('div', panel, 'font-size:8px;letter-spacing:.16em;color:#75eaff;line-height:1.2;', 'MALL ARCADE • PHYSICS MEDAL GAME');
  makeEl('h2', panel, 'margin:1px 0 3px;font-size:15px;color:#ffe6a0;text-shadow:0 0 8px #f4bd55;', '3D COIN PUSHER');
  const status = makeEl('p', panel, 'margin:2px 0;color:#dce8ff;line-height:1.25;font-size:11px;', '投入位置を選んで、コインの動きを見てみよう！');
  const meter = makeEl('div', panel, 'font-size:10px;margin:2px;color:#9eeeff;', '');
  const rouletteCanvas = makeEl('canvas', panel, 'display:none;width:min(100%,320px);height:auto;margin:8px auto;border-radius:50%;', '');
  rouletteCanvas.width = 320; rouletteCanvas.height = 220;
  const rouletteCtx = rouletteCanvas.getContext('2d');
  const selectLabel = makeEl('label', panel, 'display:block;margin:4px 0 1px;font-size:11px;font-weight:800;color:#fff0bf;', '投入位置');
  const range = makeEl('input', panel, 'width:min(100%,390px);accent-color:#5ce8ff;touch-action:pan-y;', '');
  range.type = 'range'; range.min = '-100'; range.max = '100'; range.step = '10'; range.value = '0';
  range.setAttribute('aria-label', 'コインを落とす位置');
  const positionText = makeEl('div', panel, 'font-size:10px;color:#b9d9ff;margin:1px 0 3px;', '中央');
  const laneRow = makeEl('div', panel, 'display:flex;justify-content:center;gap:4px;flex-wrap:wrap;', '');
  const laneButtons = [-80, -40, 0, 40, 80].map((v) => {
    const b = makeEl('button', laneRow, 'border:1px solid #6e91b8;border-radius:7px;padding:4px 8px;background:#20395d;color:#fff;font-size:10px;font-weight:700;', v === 0 ? '中央' : (v < 0 ? '左' : '右') + Math.abs(v) + '%');
    b.addEventListener('click', () => { range.value = String(v); updateLane(); }); return b;
  });
  const controls = makeEl('div', panel, 'display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:5px;', '');
  const drop = makeEl('button', controls, 'border:0;border-radius:9px;padding:7px 12px;background:linear-gradient(135deg,#ffe58a,#d99b2e);color:#38250a;font-weight:900;font-size:12px;box-shadow:0 2px 0 #8b5a1a;touch-action:manipulation;', '🪙 投入（1枚）');
  const close = makeEl('button', controls, 'border:1px solid #8da6c9;border-radius:9px;padding:6px 10px;background:#263b5d;color:white;font-weight:700;font-size:11px;', '終了');
  makeEl('p', panel, 'font-size:9px;color:#b9c8df;margin:3px 0 0;', '🔴 赤いボールでJP！');

  let open = false, near = false, elapsed = 0, inserted = 0, won = 0, laneX = 0, laneZ = -.57;
  let savedCamera = null;
  const laneValue = () => Number(range.value) / 100 * .92;
  function updateMarker() {
    marker.position.set(laneX, .19, laneZ);
    markerLight.position.set(laneX, .48, laneZ);
  }
  function updateLane() {
    laneX = laneValue(); updateMarker();
    positionText.textContent = laneX < -.25 ? '左側に投入' : laneX > .25 ? '右側に投入' : '中央に投入';
  }
  range.addEventListener('input', updateLane);
  updateLane();

  // 盤面を直接タップした位置へ投入ポイントを移動し、そのままコインを落とす。
  const dropRaycaster = new THREE.Raycaster();
  const dropNdc = new THREE.Vector2();
  const dropPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(MACHINE.y + .47 * root.scale.y));
  const dropPoint = new THREE.Vector3();
  function tapField(e) {
    if (!open || !camera || overlay.contains(e.target)) return;
    const rect = game.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    dropNdc.set(((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1);
    dropRaycaster.setFromCamera(dropNdc, camera);
    if (!dropRaycaster.ray.intersectPlane(dropPlane, dropPoint)) return;
    const local = field.worldToLocal(dropPoint.clone());
    if (local.x < -1.08 || local.x > 1.08 || local.z < -.68 || local.z > .62) return;
    laneX = clamp(local.x, -.98, .98);
    laneZ = clamp(local.z, -.58, .52);
    range.value = String(Math.round(laneX / .92 * 100));
    updateMarker();
    positionText.textContent = '選択した場所から投入';
    launch();
  }
  game.addEventListener('pointerdown', tapField);

  function launch() {
    if (!pc.spend(COST)) { status.textContent = 'コインが足りないよ。1枚必要だよ。'; return; }
    inserted++;
    const c = makeCoin(laneX, laneZ, .29, { vz: .08, vy: 1.15 });
    c.vx = (Math.random() - .5) * .08;
    status.textContent = '投入！ 選んだ位置からコインが落ちていくよ。';
    meter.textContent = '投入 ' + inserted + '枚　獲得 ' + won + '枚';
  }
  let roulette = null;
  function drawRoulette() {
    const ctx = rouletteCtx, cx = 160, cy = 108, radius = 88;
    ctx.clearRect(0, 0, 320, 220);
    if (!roulette) { rouletteCanvas.style.display = 'none'; return; }
    rouletteCanvas.style.display = 'block';
    const t = Math.min(1, roulette.time / 3);
    const ease = 1 - Math.pow(1 - t, 3);
    const step = Math.PI * 2 / 5;
    const rotation = ease * (Math.PI * 12 - roulette.result * step);
    for (let i = 0; i < 5; i++) {
      const a = rotation + i * step - Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, radius, a, a + step); ctx.closePath();
      ctx.fillStyle = i === 0 ? '#ffd84f' : i % 2 ? '#3f78b5' : '#d9468a'; ctx.fill();
      ctx.strokeStyle = '#fff0bd'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#17233a'; ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(i === 0 ? 'JP' : '10', cx + Math.cos(a + step / 2) * 61, cy + Math.sin(a + step / 2) * 61);
    }
    ctx.fillStyle = '#fff2b0'; ctx.font = 'bold 25px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('▼', cx, 12);
  }
  function payOut(c) {
    if (c.paid) return;
    c.paid = true;
    if (c.ball) {
      if (!roulette) roulette = { time: 0, result: Math.floor(Math.random() * 5), paid: false };
      status.textContent = '🔴 赤いボールが落下！ JPルーレット開始！';
      return;
    }
    won++; pc.addCoins(1);
    status.textContent = '🎉 コインが手前に落ちて、1枚払い出されたよ！';
    meter.textContent = '投入 ' + inserted + '枚　獲得 ' + won + '枚';
  }
  drop.addEventListener('click', launch);
  close.addEventListener('click', () => {
    open = false; overlay.style.display = 'none';
    if (camera && savedCamera) {
      camera.position.copy(savedCamera.position);
      camera.quaternion.copy(savedCamera.quaternion);
      camera.up.copy(savedCamera.up);
      camera.updateProjectionMatrix();
      savedCamera = null;
    }
  });
  function begin() {
    if (!near || open) return;
    open = true; onOpen?.(); overlay.style.display = 'block';
    if (camera) {
      savedCamera = { position: camera.position.clone(), quaternion: camera.quaternion.clone(), up: camera.up.clone() };
      // 筐体の正面（ローカル+Z側＝ワールド-X側）から、少しだけ上を向いた視点に固定
      camera.up.set(0, 1, 0);
      camera.position.set(MACHINE.x - 3.35, MACHINE.y + 1.45, MACHINE.z);
      camera.lookAt(MACHINE.x, MACHINE.y + .48, MACHINE.z);
      camera.updateProjectionMatrix();
    }
    meter.textContent = '投入 ' + inserted + '枚　獲得 ' + won + '枚';
  }

  // 円盤同士の衝突。高さが近いコイン同士に反発・摩擦・重なり解消を適用
  function collideCoins() {
    for (let i = 0; i < coins.length; i++) {
      const a = coins[i]; if (a.falling || a.chute) continue;
      for (let j = i + 1; j < coins.length; j++) {
        const b = coins[j]; if (b.falling || b.chute || Math.abs(a.y - b.y) > .065) continue;
        let dx = b.x - a.x, dz = b.z - a.z;
        let d2 = dx * dx + dz * dz;
        const min = COIN_R * 1.82;
        if (d2 >= min * min) continue;
        let d = Math.sqrt(d2);
        if (d < .0001) { dx = .001; dz = 0; d = .001; }
        const nx = dx / d, nz = dz / d, overlap = min - d;
        const invA = 1 / Math.max(.7, a.y), invB = 1 / Math.max(.7, b.y);
        const sum = invA + invB;
        a.x -= nx * overlap * .5; a.z -= nz * overlap * .5;
        b.x += nx * overlap * .5; b.z += nz * overlap * .5;
        const rel = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
        if (rel < 0) {
          const impulse = -(1.28 * rel) / 2;
          a.vx -= impulse * nx; a.vz -= impulse * nz;
          b.vx += impulse * nx; b.vz += impulse * nz;
        }
        a.vx *= .995; a.vz *= .995; b.vx *= .995; b.vz *= .995;
      }
    }
  }

  function update(delta, player, height, enabled) {
    const d = Math.hypot(player.x - MACHINE.x, player.z - MACHINE.z);
    near = enabled && height >= 122.1 && height < 123.1 && d < 2.8;
    if (!open) play.style.display = near ? 'block' : 'none';
    if (!open) return;
    const dt = Math.min(delta, .025);
    elapsed += dt;
    // 往復する押し板が接触したコインを押し、山全体へ衝撃を伝える
    const oldZ = pusher.position.z;
    pusher.position.z = -.2 + Math.sin(elapsed * 1.9) * .19;
    const pushVelocity = (pusher.position.z - oldZ) / Math.max(dt, .001);
    if (pushVelocity > .015) {
      for (const c of coins) {
        if (!c.falling && !c.chute && c.z > pusher.position.z - .23 && c.z < pusher.position.z + .13 && c.y < .43) {
          c.vz += Math.min(.95, pushVelocity * .055);
        }
      }
    }

    // サブステップで衝突抜けを減らす
    const steps = 2, h = dt / steps;
    for (let step = 0; step < steps; step++) {
      for (const c of coins) {
        c.age += h;
        if (c.chute) {
          // 払い出し口の透明シュート内を落ち、受け皿まで見えるように移動
          c.vy -= 3.8 * h; c.y += c.vy * h; c.z += c.vz * h;
          c.spin += h * 8; c.mesh.rotation.z = c.spin;
          c.mesh.position.set(c.x, c.y, c.z);
          if (c.y < -.34) { payOut(c); c.remove = true; }
          continue;
        }
        if (c.falling) {
          // 前端から落ちるコインを盤面の下まで連続して描画する
          c.vy -= 5.8 * h; c.y += c.vy * h; c.z += c.vz * h;
          c.spin += h * 9; c.mesh.rotation.z = c.spin;
          c.mesh.position.set(c.x, c.y, c.z);
          if (c.y < -.24 && c.z > .72) { c.chute = true; c.y = -.24; c.vy = -.12; c.z = .94; c.vz = .22; }
          else if (c.y < -.48) { payOut(c); c.remove = true; }
          continue;
        }
        c.vy -= 4.5 * h; c.y += c.vy * h;
        if (c.y < .19) { c.y = .19; c.vy = 0; }
        c.vx *= Math.pow(.24, h); c.vz *= Math.pow(.34, h);
        c.x += c.vx * h; c.z += c.vz * h;
        // 左右の壁・後壁で反射
        if (c.x < -1.04 + COIN_R) { c.x = -1.04 + COIN_R; c.vx = Math.abs(c.vx) * .48; }
        if (c.x > 1.04 - COIN_R) { c.x = 1.04 - COIN_R; c.vx = -Math.abs(c.vx) * .48; }
        if (c.z < -.66 + COIN_R) { c.z = -.66 + COIN_R; c.vz = Math.abs(c.vz) * .35; }
        // プッシャー板の接触判定
        if (c.z < pusher.position.z + .15 && c.z > pusher.position.z - .22 && c.y < .31) {
          if (pushVelocity > 0) c.vz += pushVelocity * .035;
        }
        // 前端の落下口。端から出たコインは透明シュートへ落ちる
        if (c.z > .61 && Math.abs(c.x) < .56) {
          c.falling = true; c.vy = -.28; c.vz = .48;
        } else if (c.z > .69 && Math.abs(c.x) >= .56) {
          c.z = .68; c.vz = -Math.abs(c.vz) * .3;
        }
        c.mesh.position.set(c.x, c.y, c.z);
      }
      collideCoins();
    }
    for (let i = coins.length - 1; i >= 0; i--) {
      if (coins[i].remove) { field.remove(coins[i].mesh); coins.splice(i, 1); }
    }
    if (roulette) {
      roulette.time += dt;
      if (roulette.time >= 3 && !roulette.paid) {
        roulette.paid = true;
        if (roulette.result === 0) {
          won += 100; pc.addCoins(100);
          status.textContent = '🎊 JACKPOT！ 100コイン獲得！';
        } else {
          won += 10; pc.addCoins(10);
          status.textContent = '🎉 10コイン獲得！';
        }
      }
      if (roulette.time > 5) {
        roulette = null;
        // JPルーレット終了後、赤いボールを初期位置へ戻して再投入可能にする
        const ballExists = coins.some((c) => c.ball && !c.remove);
        if (!ballExists) makeCoin(.12, .28, .22, { ball: true });
        status.textContent += ' 🔴 赤いボールが戻ったよ！';
      }
    }
    drawRoulette();
    meter.textContent = '投入 ' + inserted + '枚　獲得 ' + won + '枚　盤面 ' + coins.length + '枚';
  }

  const play = makeEl('button', game, 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:8;display:none;border:0;border-radius:14px;padding:13px 18px;background:linear-gradient(135deg,#ffe58a,#d99b2e);color:#38250a;font-weight:900;font-size:16px;white-space:nowrap;box-shadow:0 5px 0 #8b5a1a;', '🪙 コインプッシャーで遊ぶ');
  play.addEventListener('click', begin);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) begin(); });
  return { update, isOpen: () => open };
}
