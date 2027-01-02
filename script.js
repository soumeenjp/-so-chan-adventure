import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildMap, isBlocked, floorAt, updateMap, cameraBlockers, block, surface, SWING } from './map.js';
import { START } from './house.js';
import { createPC } from './pc.js';
import { createSewer } from './sewer.js';
import { createSwing } from './swing.js';
import { createExtras, EXTRA_POSES } from './actions.js';
import { createFishing, FISH } from './fishing.js?v=20270102-mine1';
import { createAchievements } from './achievements.js';
import { createArcade } from './arcade.js';
import { createCoinPusher } from './coinpusher.js';
import { createHome } from './home.js';
import { createTrain } from './train.js?v=20270102-11';
import { createSound } from './sound.js';
import { createShops } from './shops.js';
import { createCabinets } from './cabinets.js';
import { createIsland } from './island.js?v=20270102-mine1';
import { createMulti } from './multi.js';
import { createWorldMap } from './worldmap.js?v=20270102-fasttravel2';
import { createFarm } from './farm.js?v=20270102-mine1';
import { createNPC } from './npc.js';
import { createRestaurant } from './restaurant.js';
import { createForest } from './forest.js';
import { createCity } from './city.js?v=20270102-4';
import { createParty } from './party.js';
import { createTower } from './tower.js';
import { createDresser } from './dresser.js';
import { createTenants } from './tenants.js';
import { createPark } from './park.js?v=20270102-park12';

// ===== 調整用 =====
const CAT_SCALE = 0.22;                                  // そうちゃんの大きさ（現実の猫くらい）
const MOVE_SPEED = 0.6;                                  // 歩く速さ
const DASH_SPEED = 2.4;                                  // ダッシュの速さ
const LOOK_HEIGHT = 0.22;                                // カメラが見る高さ                                  // 移動の速さ
const CAMERA_OFFSET = new THREE.Vector3(0, 0.9, 1.7);    // そうちゃんから見たカメラ位置
const LIMIT = 45;                                        // 移動できる範囲
const JUMP_SPEED = 3.2;                                  // ジャンプの勢い
const GRAVITY = 12;                                      // 落ちる強さ
const ZOOM_MIN = 0.5;                                    // 一番近い（拡大）
const ZOOM_MAX = 2.2;                                    // 一番遠い（縮小）

// ===== 基本設定 =====
const game = document.getElementById('game');
const loading = document.getElementById('loading');
const titleScreen = document.getElementById('title-screen');
const settingsScreen = document.getElementById('settings-screen');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc8df);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.05, 1000);
camera.position.copy(CAMERA_OFFSET);
camera.lookAt(0, LOOK_HEIGHT, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
game.appendChild(renderer.domElement);
renderer.domElement.style.pointerEvents = 'auto';
renderer.domElement.style.touchAction = 'none';

// ===== ライト（影はそうちゃんについていく） =====
const SUN_OFFSET = new THREE.Vector3(-12, 10, 6);
const sunlight = new THREE.DirectionalLight(0xffffff, 2);
sunlight.position.copy(SUN_OFFSET);
sunlight.castShadow = true;
scene.add(sunlight, sunlight.target);
scene.add(new THREE.AmbientLight(0xffffff, 1));

// ===== マップ（map.js） =====
buildMap(scene);

// 夕方の色と、広い範囲の影
scene.background.set(0xf0bd91);
sunlight.color.set(0xffc58a);
sunlight.shadow.mapSize.set(2048, 2048);
Object.assign(sunlight.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, far: 60 });
sunlight.shadow.camera.updateProjectionMatrix();
sunlight.shadow.bias = -0.0003;
sunlight.shadow.normalBias = 0.01;

// ===== パソコン・ゲーム機 =====
const pc = createPC(game, () => {
  releaseStick();
  for (const code in keys) keys[code] = false;
}, (id) => achievements.unlock(id));

// ===== 実績と図鑑（本棚） =====
const achievements = createAchievements({ game, onOpen: () => releaseStick() });

// ===== 地下アスレチック =====
const sewer = createSewer({
  scene, game, block, surface,
  teleport: (point) => spawn(point),
  onClear: () => { pc.addKoka(1); achievements.unlock('sewer'); },
  onExit: () => {},
});

// ===== ブランコのミニゲーム =====
let zoomBefore = 1;
const swing = createSwing({
  game,
  onReward: (coins, score) => { pc.addCoins(coins); if (score >= 600) achievements.unlock('swing'); },
  ride: (seat, first) => {
    if (!soChan) return;
    if (first) {
      releaseStick();
      pose = null;
      playAction('idle');
      soChan.rotation.order = 'YXZ';
      zoomBefore = zoom;
      zoom = 1.7;                      // 横から少し引いて見る
      yaw = -Math.PI / 2;
      pitch = 0.2;
    }
    const z = SWING.z + seat.offset;
    height = seat.area.y;
    grounded = true;
    jumpVelocity = 0;
    soChan.position.set(seat.x, groundY + height, z);
    soChan.rotation.set(seat.angle, 0, 0);
  },
  getOff: (seat) => {
    zoom = zoomBefore;
    height = 0;
    soChan.position.set(seat.x, groundY, SWING.z + 1.4);
    soChan.rotation.set(0, 0, 0);
  },
});

// ===== 釣り・ごはん・爪とぎ・魚をくわえる =====
const extras = createExtras({
  scene, game,
  onSelect: (name, prepare) => {
    if (!playing || !grounded || inputBlocked()) return;
    if (pose === name && name !== 'pickup') { pose = null; return; }
    if (prepare && !prepare()) return;
    pose = name;
  },
  onClaw: (spot) => { place(spot, 'claw'); achievements.unlock('claw'); },
  onAte: () => { pose = null; achievements.unlock('meal'); },
  takeFood: () => pc.takeFood(),
});

// 決まった場所に座らせたり立たせたりする
function place(spot, name) {
  if (!soChan) return;
  releaseStick();
  pose = name;
  height = spot.height;
  grounded = true;
  jumpVelocity = 0;
  soChan.position.set(spot.x, groundY + height, spot.z);
    soChan.rotation.set(0, spot.angle, 0);
  playAction(name);
}

// ===== 釣り堀 =====
let viewBefore = null;
const fishingHooks = {
  sit: (chair) => {
    viewBefore = [yaw, pitch, zoom];
    place({ x: chair.x, z: chair.z, height: chair.height || 0, angle: chair.angle }, 'fish');
    yaw = chair.angle + Math.PI * 0.7;         // ななめ後ろから見る
    pitch = 0.45;
    zoom = 1.2;
  },
  stand: () => {
    pose = null;
    playAction('idle');
    if (viewBefore) [yaw, pitch, zoom] = viewBefore;
  },
  onCarry: (fish) => extras.carry(fish),
  onBite: (on) => extras.bite(on),
  onCatch: (fish, record) => {
  shops.addFish(fish);
  party.caught();
  achievements.unlock('firstFish');
  if (fish.id === 'gold') achievements.unlock('goldFish');
  if (Object.keys(record).length >= FISH.length) achievements.unlock('allFish');
},
};
const fishing = createFishing({ scene, game, ...fishingHooks });
const arcade = createArcade({
  scene, game,
  spend: (n) => pc.spend(n),
  achieve: (id) => achievements.unlock(id),
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
});
const coinPusher = createCoinPusher({
  scene, game, pc, camera,
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
});
const train = createTrain({
  scene, game,
  teleport: (point) => spawn(point),
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
});
const shops = createShops({
  scene, game,
  spend: (n) => pc.spend(n),
  addCoins: (n) => pc.addCoins(n),
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
});
const cabinets = createCabinets({
  game,
  spend: (n) => pc.spend(n),
  addCoins: (n) => pc.addCoins(n),
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
});
const island = createIsland({
  scene, game,
  teleport: (point) => spawn(point),
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
  addCoins: (n) => pc.addCoins(n),
  achieve: (id) => achievements.unlock(id),
  fishingHooks,
  unlockNecklace: () => pc.unlockAccessory('gemcollar'),
});
const worldMap = createWorldMap({
  game, camera,
  teleport: (point) => spawn(point),
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
});
const farm = createFarm({
  scene, game,
  teleport: (point) => spawn(point),
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
  spend: (n) => pc.spend(n),
  addCoins: (n) => pc.addCoins(n),
  achieve: (id) => achievements.unlock(id),
});
const city = createCity({
  scene, game,
  teleport: (point) => spawn(point),
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
  spend: (n) => pc.spend(n),
  achieve: (id) => achievements.unlock(id),
});
const tower = createTower({
  scene, game,
  teleport: (point) => spawn(point),
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
  addCoins: (n) => pc.addCoins(n),
});
let dresserView = null;
const dresser = createDresser({
  scene, game, pc, city,
  look: (spot) => {
    releaseStick();
    for (const code in keys) keys[code] = false;
    dresserView = [pitch, zoom];
    spawn(spot);
    playAction('idle');
    yaw = spot.angle;
    pitch = 0.25;
    zoom = 0.7;
  },
  turn: () => { if (soChan) soChan.rotation.y += Math.PI / 2; },
  leave: () => { if (dresserView) [pitch, zoom] = dresserView; },
});
const restaurant = createRestaurant({
  scene, game, farm, shops, pc, city,
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
  achieve: (id) => achievements.unlock(id),
});
const npc = createNPC({
  scene, game,
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
});
const forest = createForest({
  scene, game,
  teleport: (point) => spawn(point),
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
  addCoins: (n) => pc.addCoins(n),
  achieve: (id) => achievements.unlock(id),
});
const tenants = createTenants({
  scene, game, city,
  spend: (n) => pc.spend(n),
  addCoins: (n) => pc.addCoins(n),
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
});
const park = createPark({
  scene, game,
  spend: (n) => pc.spend(n),
  addCoins: (n) => pc.addCoins(n),
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
});
const busy = () => tower.isActive() || dresser.isActive() || pc.isOpen() || swing.isActive() || fishing.isActive() || achievements.isOpen() || arcade.isOpen() || coinPusher.isOpen() || train.isActive() || shops.isOpen() || cabinets.isOpen()|| island.isActive() || worldMap.isOpen()|| farm.isActive()|| npc.isOpen() || forest.isMenuOpen() || restaurant.isOpen() || city.isActive() || party.isOpen() || tenants.isOpen() || park.isActive();
const inputBlocked = () => forest.isSurviving()
  ? forest.isActive() || worldMap.isOpen()
  : busy();
const sound = createSound({ game });
const volumeSlider = document.getElementById('volume-slider');
const volumeValue = document.getElementById('volume-value');
volumeSlider.value = String(Math.round(sound.getVolume() * 100));
volumeValue.textContent = volumeSlider.value + '%';
volumeSlider.addEventListener('input', () => {
  sound.setVolume(Number(volumeSlider.value) / 100);
  volumeValue.textContent = volumeSlider.value + '%';
});
const home = createHome({ scene, game, camera });
const multi = createMulti({ scene, game, wardrobe: {
  worn: () => dresser.worn(),
  dress: (cat) => {
    const parts = {};
    pc.dressUp(cat, parts);
    city.dressUp(cat, parts);
    return parts;
  },
}, start: () => document.getElementById('new-game').click() });
const party = createParty({
  game, multi, museum: train.museum,
  addCoins: (n) => pc.addCoins(n),
  onOpen: () => { releaseStick(); for (const code in keys) keys[code] = false; },
});
pc.setWardrobe(() => city.wardrobe());
const lastFish = fishing.last();
if (lastFish) extras.setFish(lastFish);

// ===== そうちゃんの読み込み =====
let soChan = null;
let mixer = null;
const actions = {};
let currentAction = null;

function playAction(name) {
  const next = actions[name];
  if (!next || next === currentAction) return;
  next.reset().fadeIn(0.2).play();
  if (currentAction) currentAction.fadeOut(0.2);
  if (['jump', 'curl', 'scratch', 'pickup'].includes(name)) {   // 1回だけ再生
    next.setLoop(THREE.LoopOnce, 1);
    next.clampWhenFinished = true;
  }
  currentAction = next;
}

new GLTFLoader().load(
  './models/so_chan5.glb',
  (gltf) => {
    soChan = gltf.scene;
    pc.dressUp(soChan);                 // 大きさを変える前にアクセサリーを準備
    extras.dressUp(soChan);
    multi.dressUp(soChan);
    city.dressUp(soChan);
    if (fishing.last()) extras.setFish(fishing.last());
    soChan.scale.setScalar(CAT_SCALE);

    soChan.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
        object.frustumCulled = false;
      }
    });

    // 地面に接地させる
    const box = new THREE.Box3().setFromObject(soChan);
    soChan.position.y -= box.min.y;
    groundY = soChan.position.y;
    spawn();   // そうちゃんの部屋に置く
    scene.add(soChan);

    mixer = new THREE.AnimationMixer(soChan);
    for (const clip of gltf.animations) {
      actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
    }
    playAction('idle');
    loading.style.display = 'none';
  },
  undefined,
  (error) => {
        console.error('そうちゃんの読み込みに失敗しました:', error);
    loading.textContent = 'そうちゃんを読み込めませんでした';
  }
);

// ===== 仮想スティック =====
const STICK_RADIUS = 45;

const stick = document.createElement('div');
stick.style.cssText = `
  position:absolute; left:24px; bottom:calc(24px + env(safe-area-inset-bottom, 0px));
  width:130px; height:130px; border-radius:50%; z-index:4; display:none;
  background:rgba(255,255,255,0.25); border:2px solid rgba(255,255,255,0.7);
  touch-action:none; user-select:none; -webkit-user-select:none;`;

const knob = document.createElement('div');
knob.style.cssText = `
  position:absolute; left:50%; top:50%; width:56px; height:56px; margin:-28px 0 0 -28px;
  border-radius:50%; background:rgba(255,255,255,0.85); pointer-events:none;`;

stick.appendChild(knob);
game.appendChild(stick);

const stickInput = { x: 0, y: 0 };
let stickPointer = null;

function moveStick(event) {
  const rect = stick.getBoundingClientRect();
  let x = event.clientX - (rect.left + rect.width / 2);
  let y = event.clientY - (rect.top + rect.height / 2);
  const length = Math.hypot(x, y);
  if (length > STICK_RADIUS) {
    x *= STICK_RADIUS / length;
    y *= STICK_RADIUS / length;
  }
  knob.style.transform = `translate(${x}px, ${y}px)`;
  stickInput.x = x / STICK_RADIUS;
  stickInput.y = y / STICK_RADIUS;
}

function releaseStick() {
  const activePointer = stickPointer;
  // 先に入力値をゼロにしてからキャプチャを解放（lostpointercaptureの二重処理を防止）
  stickPointer = null;
  stickInput.x = 0;
  stickInput.y = 0;
  knob.style.transform = 'translate(0px, 0px)';
  if (activePointer !== null) {
    try {
      if (stick.hasPointerCapture(activePointer)) stick.releasePointerCapture(activePointer);
    } catch { /* 既にOS側で解放されている場合は何もしない */ }
  }
}

stick.addEventListener('pointerdown', (event) => {
  if (stickPointer !== null) return;
  event.preventDefault();
  stickPointer = event.pointerId;
  try { stick.setPointerCapture(event.pointerId); } catch { /* window側の終了イベントでも解除する */ }
  moveStick(event);
});
stick.addEventListener('pointermove', (event) => {
  if (event.pointerId === stickPointer) moveStick(event);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  stick.addEventListener(type, (event) => {
    if (event.pointerId === stickPointer) releaseStick();
  });
}
// キャプチャが外れた場合や、画面外・別アプリへ移動した場合も確実に停止
for (const type of ['pointerup', 'pointercancel']) {
  window.addEventListener(type, (event) => {
    if (event.pointerId === stickPointer) releaseStick();
  }, true);
}
window.addEventListener('blur', releaseStick);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) releaseStick();
});
window.addEventListener('pagehide', releaseStick);

// ===== キーボード（矢印キー / WASD） =====
const keys = {};
window.addEventListener('keydown', (event) => {
  keys[event.code] = true;
  if (event.code.startsWith('Arrow')) event.preventDefault();
  if (!playing || inputBlocked()) return;
  if (event.code === 'Space') {
    event.preventDefault();
    if (!event.repeat) jump();
  }
  if (event.key === '+' || event.key === ';') setZoom(zoom - 0.1);
  if (event.key === '-') setZoom(zoom + 0.1);
  if (!event.repeat) {
    if (event.code === 'KeyV') resetView();
    if (event.code === 'KeyR') togglePose('curl');
    if (event.code === 'KeyF') togglePose('scratch');
    if (event.code === 'KeyC') togglePose('crawl');
  }
});
window.addEventListener('keyup', (event) => { keys[event.code] = false; });
window.addEventListener('blur', () => {
  for (const code in keys) keys[code] = false;
  releaseStick();
});

// ===== ジャンプと高さ =====
let groundY = 0;       // モデルの足元を合わせるための値
let height = 0;        // 足の高さ
let jumpVelocity = 0;
let grounded = true;
let airTime = 0;       // 足場を離れてからの時間

function jump() {
  // 足場の端から出た直後（0.18秒以内）なら、まだ跳べる
  if (!soChan || !playing || inputBlocked() || !(grounded || (airTime < 0.18 && jumpVelocity <= 0))) return;
  if (!soChan || !playing || !(grounded || (airTime < 0.18 && jumpVelocity <= 0))) return;
  airTime = 1;
  pose = null;
  grounded = false;
  jumpVelocity = JUMP_SPEED;
}

function updateJump(delta) {
  if (!soChan) return;
  const p = soChan.position;
  const floor = floorAt(p.x, p.z, height);
  // 坂や段を下りるときは、地面に沿わせる
  if (grounded && height - floor.height < 0.4) {
    height = floor.height;
    jumpVelocity = 0;
  } else {
    jumpVelocity -= GRAVITY * delta;
    height += jumpVelocity * delta;
    grounded = jumpVelocity <= 0 && height <= floor.height;
    if (grounded) { height = floor.height; jumpVelocity = 0; }
  }
  airTime = grounded ? 0 : airTime + delta;
  p.y = groundY + height;
}

// すべり台: 何も操作していないと下へすべる
function updateSlide(delta, moving) {
  const p = soChan.position;
  if (moving || !grounded || !floorAt(p.x, p.z, height).slide) return;
  p.x -= 2.5 * delta;
}

// ===== 拡大縮小 =====
let zoom = 1;          // 小さいほど近い

function setZoom(value) {
  zoom = THREE.MathUtils.clamp(value, ZOOM_MIN, ZOOM_MAX);
}

// ===== 視点 =====
const START_PITCH = 0.38;                  // 見下ろす角度（ラジアン）
const DISTANCE = 1.9;                     // 基本の距離
let yaw = 0;                               // 左右の向き
let pitch = START_PITCH;

function rotateView(dx, dy) {
  yaw -= dx;
  pitch = THREE.MathUtils.clamp(pitch + dy, 0.05, 1.3);   // 地面の下や真上には行かない
}

function resetView() {
  yaw = soChan ? soChan.rotation.y + Math.PI : 0;
    pitch = START_PITCH;
}

// ===== 画面のボタン =====
function createButton(label, style, onPress) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.style.cssText = `
    position:absolute; z-index:4; display:none; border-radius:50%;
    background:rgba(255,255,255,0.35); border:2px solid rgba(255,255,255,0.8);
    color:#223; font-weight:bold; touch-action:none;
    user-select:none; -webkit-user-select:none; ${style}`;
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    onPress();
  });
  game.appendChild(button);
  return button;
}

const controls = [
  createButton('JUMP', `right:24px; bottom:calc(40px + env(safe-area-inset-bottom, 0px));
    width:90px; height:90px; font-size:16px;`, jump),
  createButton('＋', 'right:16px; top:16px; width:48px; height:48px; font-size:24px;',
    () => setZoom(zoom - 0.2)),
  createButton('－', 'right:16px; top:74px; width:48px; height:48px; font-size:24px;',
    () => setZoom(zoom + 0.2)),
  createButton('視点\nリセット', 'right:10px; top:132px; width:62px; height:62px; font-size:11px; line-height:1.3; white-space:pre;',
    resetView),
];

// ダッシュ（押すたびにオン・オフ）
let dashOn = false;
// シフトロック：カメラの向きにそうちゃんの正面を合わせる
let shiftLockOn = false;
function setDash(value) {
  dashOn = value;
  dashButton.style.background = dashOn ? '#f2a93b' : 'rgba(255,255,255,0.35)';
  dashButton.textContent = dashOn ? 'DASH ON' : 'DASH';
}
const dashButton = createButton('DASH', `right:130px; bottom:calc(24px + env(safe-area-inset-bottom, 0px));
  width:74px; height:74px; font-size:14px;`, () => setDash(!dashOn));
controls.push(dashButton);

function setShiftLock(value) {
  shiftLockOn = value;
  shiftLockButton.textContent = shiftLockOn ? '固定 ON' : '固定 OFF';
  shiftLockButton.style.background = shiftLockOn ? '#f2a93b' : 'rgba(255,255,255,0.35)';
  if (shiftLockOn && soChan) yaw = soChan.rotation.y + Math.PI;
}
const shiftLockButton = createButton('固定 OFF', `right:16px; top:202px; width:72px; height:58px; border-radius:14px; font-size:13px;`,
  () => setShiftLock(!shiftLockOn));
controls.push(shiftLockButton);

// マウスのホイール
window.addEventListener('wheel', (event) => {
  if (playing) setZoom(zoom + Math.sign(event.deltaY) * 0.1);
}, { passive: true });

// 1本指（マウス）のドラッグで視点を回す。2本指はピンチで拡大縮小
const fingers = new Map();
let pinchDistance = 0;

game.addEventListener('pointerdown', (event) => {
  if (!playing || event.target !== renderer.domElement) return;
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  pinchDistance = 0;
});
window.addEventListener('pointermove', (event) => {
  if (!fingers.has(event.pointerId)) return;
  const before = fingers.get(event.pointerId);
  if (fingers.size === 1) {
    rotateView((event.clientX - before.x) * 0.006, (event.clientY - before.y) * 0.004);
  }
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (fingers.size !== 2) return;
  const [a, b] = [...fingers.values()];
  const distance = Math.hypot(a.x - b.x, a.y - b.y);
  if (pinchDistance > 0 && distance > 0) setZoom(zoom * pinchDistance / distance);
  pinchDistance = distance;
});
for (const type of ['pointerup', 'pointercancel']) {
  window.addEventListener(type, (event) => {
    fingers.delete(event.pointerId);
    pinchDistance = 0;
  });
}

// ===== しぐさ =====
let pose = null;   // 'curl' / 'scratch' / 'crawl'

function togglePose(name) {
  if (!playing || !grounded || inputBlocked()) return;
  if (!playing || !grounded) return;
  pose = pose === name ? null : name;
}

[['丸まる', 'curl'], ['耳かき', 'scratch'], ['しゃがむ', 'crawl']].forEach(([label, name], i) => {
  controls.push(createButton(label,
    `left:16px; top:${16 + i * 58}px; width:90px; height:48px; border-radius:12px; font-size:15px;`,
    () => togglePose(name)));
});

// ===== スタート位置 =====
function spawn(point = START) {
  height = point.y;
  jumpVelocity = 0;
  grounded = true;
  pose = null;
  yaw = point.angle + Math.PI;                    // そうちゃんの後ろから見る
  pitch = START_PITCH;
  focus.set(point.x, point.y, point.z);
  if (!soChan) return;
  soChan.position.set(point.x, groundY + point.y, point.z);
  soChan.rotation.y = point.angle;
}

// ===== 画面のボタン整理 =====
const panel = document.createElement('div');

panel.style.cssText = `
  position:absolute;
  left:16px;
  top:216px;
  right:auto;
  bottom:auto;
  z-index:10;
  display:none;
  grid-template-columns:repeat(2,72px);
  gap:8px;
  padding:10px;
  max-height:45%;
  overflow-y:auto;
  background:rgba(0,0,0,.7);
  border-radius:14px;
  pointer-events:auto;
`;

game.appendChild(panel);

// しゃがむボタン
const crouchButton = controls.find(
  (b) => b.textContent === 'しゃがむ'
);

// 常時表示するボタン
const alwaysVisibleButtons = [
  controls[0], // ジャンプ
  controls[1], // 拡大
  controls[2], // 縮小
  controls[3], // 視点リセット
  dashButton,  // ダッシュ
  shiftLockButton, // 視点固定
  crouchButton // しゃがむ
];

// ジャンプ
controls[0].style.cssText += `
right:16px;
bottom:calc(32px + env(safe-area-inset-bottom, 0px));
width:90px;
height:90px;
font-size:17px;
`;

// 拡大
controls[1].style.right = '16px';
controls[1].style.top = '16px';

// 縮小
controls[2].style.right = '16px';
controls[2].style.top = '74px';

// 視点リセット
controls[3].style.right = '10px';
controls[3].style.top = '132px';

// ダッシュ
dashButton.style.cssText += `
right:118px;
bottom:calc(32px + env(safe-area-inset-bottom, 0px));
width:90px;
height:90px;
font-size:17px;
`;

// しゃがむ（左上・アクションボタンの下）
crouchButton.style.cssText += `
  left:16px;
  top:84px;
  right:auto;
  bottom:auto;
  width:72px;
  height:58px;
  border-radius:14px;
  font-size:13px;
`;

// アクションメニューに収納するボタン
for (const b of [...controls, ...extras.buttons]) {

  if (alwaysVisibleButtons.includes(b)) continue;

  b.style.cssText = `
    position:static;
    display:block;
    width:72px;
    height:52px;
    border-radius:12px;
    font-size:13px;
    white-space:pre-line;
    pointer-events:auto;
    touch-action:none;
  `;

  panel.appendChild(b);
}

// アクションボタン（画面左上）
const actionButton = createButton(
  'アクション',
  `left:16px;
   top:16px;
   width:82px;
   height:58px;
   border-radius:14px;
   font-size:13px;`,
  () => {
    panel.style.display =
      panel.style.display === 'none' ? 'grid' : 'none';
  }
);

// ゲーム開始時のボタン表示
function showGameButtons() {

  for (const b of alwaysVisibleButtons) {
    b.style.display = 'block';
  }

  actionButton.style.display = 'block';
  panel.style.display = 'none';
}

// ===== タイトル画面の操作 =====
let playing = false;

document.getElementById('new-game').addEventListener('click', () => {
  titleScreen.classList.add('hidden');
  settingsScreen.classList.add('hidden');
  stick.style.display = 'block';
  showGameButtons();
  game.style.touchAction = 'none';     // ブラウザ側の拡大を止める
  playing = true;
  pose = null;
  height = 0;
  grounded = true;
  jumpVelocity = 0;
  zoom = 1;
  sewer.reset();
  yaw = 0;
  pitch = START_PITCH;
  fingers.clear();
  spawn();
});

document.getElementById('continue-game').addEventListener('click', () => multi.open());

document.getElementById('settings-button').addEventListener('click', () => {
  titleScreen.classList.add('hidden');
  settingsScreen.classList.remove('hidden');
});

document.getElementById('back-title').addEventListener('click', () => {
  settingsScreen.classList.add('hidden');
  titleScreen.classList.remove('hidden');
});

    // ===== 移動 =====
function updatePlayer(delta) {
  if (!soChan || !playing) return;
  if (inputBlocked()) {
    if (forest.isSurviving()) playAction('idle');
    return;
  }

  let x = stickInput.x;
  let z = stickInput.y;
  if (keys.ArrowLeft || keys.KeyA) x -= 1;
  if (keys.ArrowRight || keys.KeyD) x += 1;
  if (keys.ArrowUp || keys.KeyW) z -= 1;
  if (keys.ArrowDown || keys.KeyS) z += 1;

  let power = Math.hypot(x, z);
  const moving = power >= 0.15;
  const airborne = !grounded;
  let moveSpeed = 0;

  if (moving) {
    if (power > 1) { x /= power; z /= power; power = 1; }
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    [x, z] = [x * cos + z * sin, -x * sin + z * cos];
    if (pose !== 'crawl') pose = null;
    const dashing = dashOn || keys.ShiftLeft || keys.ShiftRight;
    let speed = power * (pose === 'crawl' ? 0.22 : dashing ? DASH_SPEED : MOVE_SPEED);
    speed *= tenants.speed();
    moveSpeed = speed;
    if (!grounded && soChan.position.z > 90) {
      speed = Math.max(power, 0.8) * (dashing ? 2.7 : 1.3);
    }
    const crawling = pose === 'crawl';
    const p = soChan.position;
    const forestMode = forest.isSurviving();
    const minX = forestMode ? -66 : -LIMIT;
    const maxX = forestMode ? 66 : LIMIT;
    const minZ = forestMode ? 46 : -LIMIT;
    const maxZ = forestMode ? 182 : (p.z > 90 ? 135 : LIMIT);
    const nextX = THREE.MathUtils.clamp(p.x + (x / power) * speed * delta, minX, maxX);
    if (!isBlocked(p.x, p.z, nextX, p.z, height, crawling)) p.x = nextX;
    const nextZ = THREE.MathUtils.clamp(p.z + (z / power) * speed * delta, minZ, maxZ);
    if (!isBlocked(p.x, p.z, p.x, nextZ, height, crawling)) p.z = nextZ;
    if (!shiftLockOn) {
      const difference = Math.atan2(x, z) - soChan.rotation.y;
      soChan.rotation.y += Math.atan2(Math.sin(difference), Math.cos(difference)) * Math.min(1, delta * 10);
    }
  }

  // 固定中は、カメラの向きにそうちゃんの正面を常に合わせる
  if (shiftLockOn) soChan.rotation.y = yaw + Math.PI;

  updateSlide(delta, moving);

  if (airborne) {
    playAction('jump');
  } else if (pose === 'crawl') {
    playAction('crawl');
    if (actions.crawl) actions.crawl.timeScale = moveSpeed / 0.11;
  } else if (pose === 'curl') {
    const curlDone = currentAction === actions.curl && actions.curl && !actions.curl.isRunning();
    if (currentAction !== actions.sleep) playAction(curlDone ? 'sleep' : 'curl');
  } else if (pose === 'scratch') {
    playAction('scratch');
    if (actions.scratch && !actions.scratch.isRunning()) pose = null;
  } else if (EXTRA_POSES.includes(pose)) {
    playAction(pose);
    if (pose === 'pickup' && actions.pickup && !actions.pickup.isRunning()) pose = null;
  } else if (moving) {
    if (moveSpeed > 1.0 && actions.run) {
      playAction('run');
      actions.run.timeScale = moveSpeed / 1.2;
    } else {
      playAction('walk');
      if (actions.walk) actions.walk.timeScale = moveSpeed / 0.28;
    }
  } else {
    playAction('idle');
  }
}

// ===== カメラ追従 =====
const focus = new THREE.Vector3();
const focusGoal = new THREE.Vector3();
let smoothZoom = 1;

const raycaster = new THREE.Raycaster();
const lookPoint = new THREE.Vector3();
const toCamera = new THREE.Vector3();

function updateCamera(delta) {
  if (!soChan) return;
  if (coinPusher.isOpen()) {
    camera.up.set(0, 0, -1);
    camera.position.set(14.6, 127.4, 108);
    camera.lookAt(14.6, 123.07, 108);
    return;
  }
  if (park.view(camera)) return;
  camera.up.set(0, 1, 0);
  const ease = 1 - Math.exp(-5 * delta);
  focusGoal.set(soChan.position.x, grounded ? height : focus.y, soChan.position.z);
  focus.lerp(focusGoal, ease);
  smoothZoom += (zoom - smoothZoom) * ease;

  if (playing) {
    if (keys.KeyQ) yaw += 1.8 * delta;
    if (keys.KeyE) yaw -= 1.8 * delta;
  }
  const distance = DISTANCE * smoothZoom;
  camera.position.set(
    focus.x + Math.sin(yaw) * Math.cos(pitch) * distance,
    focus.y + LOOK_HEIGHT + Math.sin(pitch) * distance,
    focus.z + Math.cos(yaw) * Math.cos(pitch) * distance
  );
  camera.lookAt(focus.x, focus.y + LOOK_HEIGHT, focus.z);

  lookPoint.set(focus.x, focus.y + LOOK_HEIGHT, focus.z);
  toCamera.copy(camera.position).sub(lookPoint);
  const length = toCamera.length();
  raycaster.set(lookPoint, toCamera.normalize());
  raycaster.far = length;
  const hit = raycaster.intersectObjects(cameraBlockers, false)[0];
  if (hit) camera.position.copy(lookPoint).addScaledVector(toCamera, Math.max(0.2, hit.distance - 0.1));

  sunlight.position.copy(focus).add(SUN_OFFSET);
  sunlight.target.position.copy(focus);
}

// ===== 毎フレームの処理 =====
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  updatePlayer(delta);
  updateJump(delta);
  if (soChan) {
    updateMap(delta, soChan.position);
    swing.update(delta, soChan.position, height, playing && !pc.isOpen());
    fishing.update(delta, soChan.position, height, playing && !pc.isOpen() && !swing.isActive());
    achievements.update(delta, soChan.position, height, playing && !busy());
    pc.update(soChan.position, height, playing && !swing.isActive() && !fishing.isActive());
    sewer.update(delta, soChan.position, height, playing && !busy());
    shops.update(soChan.position, height, playing && !busy());
    train.update(delta, soChan.position, height, playing && !forest.isSurviving() && (!busy() || train.isActive()));
    npc.update(delta, soChan.position, height, playing && (!busy() || npc.isOpen()));
    farm.update(delta, soChan.position, height, playing && !forest.isSurviving() && (!busy() || farm.isActive()));
    island.update(delta, soChan.position, height, playing && (!busy() || island.isActive()));
    forest.update(delta, soChan.position, height, playing && (!busy() || forest.isActive()));
    arcade.update(delta, soChan.position, height, playing && !busy());
    coinPusher.update(delta, soChan.position, height, playing && !busy());
    city.update(delta, soChan.position, height, playing && !forest.isSurviving() && (!busy() || city.isActive()));
    tower.update(delta, soChan.position, height, playing && (!busy() || tower.isActive()));
    tenants.update(delta, soChan.position, height, playing && !busy());
    park.update(delta, soChan, height, playing && (!busy() || park.isActive()));
    dresser.update(soChan.position, height, playing && (!busy() || dresser.isActive()));
    restaurant.update(soChan.position, height, playing && !busy());
    cabinets.update(delta, soChan.position, height, playing && !busy());
    home.update(delta, soChan.position, playing && !busy());
  }
  if (soChan) sound.update(delta, soChan.position, height, playing);
  updateCamera(delta);
  if (mixer) mixer.update(delta);
  if (soChan) extras.update(delta, soChan, height, pose, playing && !pc.isOpen() && !swing.isActive());
  if (soChan) worldMap.update(delta, soChan, height, playing && (!busy() || worldMap.isOpen() || forest.isSurviving()));
  // 所持金表示と音量ボタンは、通常操作中だけ表示する
  const showHud = playing && !busy();
  pc.setHudVisible(showHud);
  sound.setButtonVisible(showHud);
  multi.update(delta, soChan, height, pose);
  if (soChan) party.update(soChan.position);
  renderer.render(scene, camera);
}
animate();

// ===== 画面サイズ変更 =====
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
