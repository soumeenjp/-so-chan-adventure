// 遊園地（高さ170・88×88）: 乗り込み演出つきの4アトラクションとスタンプ帳
import * as THREE from 'three';
import { block, surface } from './map.js';

const Y = 170, PRICE = 100, TAU = Math.PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, Y + y, z);
const ease = (u) => u * u * (3 - 2 * u);
const RIDES = {
  wheel: { name: '🎡 観覧車', at: [-22, -17], help: '風船をタップして集めよう', time: 40 },
  merry: { name: '🎠 メリーゴーランド', at: [20, -14], help: '🔔が★の間で「つかむ」', time: 35, keys: [['tap', 'つかむ']] },
  coaster: { name: '🎢 コースター', at: [24.5, 18], help: '出た矢印と同じボタンを押そう', keys: [['L', '⬅'], ['R', '➡']] },
  kart: { name: '🏎 ゴーカート', at: [-12.5, 18], help: 'コインを取ってコーンをよけよう', time: 30, keys: [['L', '⬅ 外側'], ['R', '内側 ➡']] },
};

export function createPark({ scene, game, spend, addCoins, onOpen }) {
  const stage = new THREE.Group();
  stage.visible = false;
  scene.add(stage);
  const mats = {};
  const mat = (c) => mats[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 });
  const glow = new THREE.MeshStandardMaterial({ color: 0xfff0b0, emissive: 0xffc34d, emissiveIntensity: 1.2 });
  const add = (g, c, x, y, z, p = stage) => {
    const m = new THREE.Mesh(g, c.isMaterial ? c : mat(c));
    m.position.set(x, p === stage ? Y + y : y, z);
    m.receiveShadow = true;
    p.add(m);
    return m;
  };
  const box = (w, h, d, c, x, y, z, p) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, p);
  const rod = (r, h, c, x, y, z, p) => add(new THREE.CylinderGeometry(r, r, h, 12), c, x, y, z, p);
  const ball = (r, c, x, y, z, p) => add(new THREE.SphereGeometry(r, 12, 9), c, x, y, z, p);
  const group = (x, y, z, p = stage) => {
    const g = new THREE.Group();
    g.position.set(x, p === stage ? Y + y : y, z);
    p.add(g);
    return g;
  };
  const beam = (a, b, r, c) => {
    const d = b.clone().sub(a), m = rod(r, d.length(), c, 0, 0, 0);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  };
  const solid = (x, z, w, d) => block(x, z, w, d, false, Y - 1, Y + 6);
  const sign = (text, x, y, z, bg) => {
    const cv = Object.assign(document.createElement('canvas'), { width: 512, height: 112 });
    const t = cv.getContext('2d');
    t.fillStyle = bg; t.fillRect(0, 0, 512, 112);
    t.strokeStyle = '#fff2c7'; t.lineWidth = 10; t.strokeRect(5, 5, 502, 102);
    t.fillStyle = '#fff'; t.font = 'bold 52px sans-serif'; t.textAlign = 'center'; t.textBaseline = 'middle';
    t.fillText(text, 256, 58, 470);
    add(new THREE.PlaneGeometry(5, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide }), x, y, z);
    for (const s of [-2.3, 2.3]) rod(0.09, y, 0x6e4a2c, x + s, y / 2, z - 0.06);
  };
  // 各アトラクションの乗車位置を、光る足元マーカーと案内板で表示
  const boardingMarkers = [];
  for (const [id, rideInfo] of Object.entries(RIDES)) {
    const [x, z] = rideInfo.at;
    const color = id === 'kart' ? 0xf2c230 : id === 'coaster' ? 0x4aa9df : id === 'merry' ? 0xe88ab7 : 0x64c98b;
    const ring = add(new THREE.TorusGeometry(1.35, 0.11, 10, 40), color, x, 0.13, z);
    ring.rotation.x = -Math.PI / 2;
    const inner = add(new THREE.CircleGeometry(1.05, 32), 0x263c35, x, 0.075, z);
    inner.rotation.x = -Math.PI / 2;
    inner.material.transparent = true;
    inner.material.opacity = 0.48;
    const post = rod(0.07, 1.65, 0xd8bd79, x, 0.82, z);
    ball(0.2, color, x, 1.72, z);
    const arrow = add(new THREE.ConeGeometry(0.34, 0.58, 4), color, x, 2.12, z);
    arrow.rotation.z = Math.PI;
    const cv = Object.assign(document.createElement('canvas'), { width: 512, height: 112 });
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#203d59'; ctx.fillRect(0, 0, 512, 112);
    ctx.strokeStyle = '#f2d58a'; ctx.lineWidth = 8; ctx.strokeRect(5, 5, 502, 102);
    ctx.fillStyle = '#fffaf0'; ctx.font = 'bold 48px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('ここから乗車', 256, 58);
    const board = add(new THREE.PlaneGeometry(2.8, 0.62), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), side: THREE.DoubleSide }), x, 2.85, z);
    boardingMarkers.push({ id, ring, arrow, board });
  }

  const COLORS = [0xe0433a, 0xf2c230, 0x3f78b5, 0x4f9a63, 0xf29ac0, 0x7b5aa6];

  // ===== 地面・外周・通路 =====
  box(90, 0.1, 90, 0xd8c19b, 0, -0.06, 0);
  surface(0, 0, 88, 88, Y, Y, false, Y - 0.2);
  for (const [x, z, w, d] of [[-44, 0, 0.4, 88], [44, 0, 0.4, 88], [0, -44, 88, 0.4], [0, 44, 88, 0.4]]) {
    box(w, 0.8, d, 0xfbf8f1, x, 0.4, z);
    solid(x, z, w, d);
  }
  // 通路は高さを少しずつ変えてちらつきを防ぐ
  box(7, 0.025, 40, 0xe8d9bd, 0, 0.018, -14);
  box(40, 0.025, 4, 0xe8d9bd, 0, 0.024, -12);
  box(38, 0.025, 4, 0xe8d9bd, 3, 0.03, 18);
  // 石畳の広場と色分けした通路
  box(26, 0.018, 16, 0xc8b28e, 0, 0.012, -2);
  box(24, 0.02, 2.2, 0xf1e4ca, 0, 0.028, -2);
  for (let x=-38;x<=38;x+=4) {
    box(1.8,0.012,1.8,(Math.round(x/4)%2===0?0xe5d2ae:0xcbb58f),x,0.012,0);
  }

  // ===== 豪華なメイン入場ゲート =====
  // 駅から園内へ続く中央通路（z=-方向）に設置。中央は広く開けて通行可能。
  const gateZ = -29;
  const gold = 0xd9ad48, paleGold = 0xffdf86, navy = 0x203d59, ivory = 0xfff4d8;
  for (const x of [-6.2, 6.2]) {
    // 大理石風の門柱と金色の台座・柱頭
    box(1.55, 0.55, 1.35, 0x8b5b45, x, 0.28, gateZ);
    box(1.35, 0.22, 1.2, gold, x, 0.66, gateZ);
    box(1.05, 4.1, 0.95, ivory, x, 2.78, gateZ);
    box(1.16, 0.16, 1.06, paleGold, x, 1.0, gateZ);
    box(1.28, 0.22, 1.16, gold, x, 4.82, gateZ);
    box(1.48, 0.24, 1.3, 0x8b5b45, x, 5.05, gateZ);
    // 柱の縦ラインと装飾プレート
    for (const dx of [-0.34, 0.34]) box(0.07, 3.35, 0.06, gold, x + dx, 2.8, gateZ + 0.49);
    box(0.68, 0.9, 0.08, navy, x, 3.35, gateZ + 0.52);
    ball(0.22, paleGold, x, 5.35, gateZ);
    // 柱上のランタン
    rod(0.07, 0.65, gold, x, 5.65, gateZ);
    ball(0.28, glow, x, 6.05, gateZ);
    const cap = add(new THREE.ConeGeometry(0.42, 0.42, 4), gold, x, 6.38, gateZ);
    cap.rotation.y = Math.PI / 4;
  }
  // 上部の大きなアーチと二重の金縁
  box(14.2, 0.48, 1.15, navy, 0, 5.55, gateZ);
  box(14.45, 0.16, 1.28, gold, 0, 5.88, gateZ);
  box(13.7, 0.12, 1.12, paleGold, 0, 5.25, gateZ);
  box(1.2, 0.5, 1.18, gold, 0, 6.12, gateZ);
  ball(0.42, glow, 0, 6.55, gateZ);
  // 看板は文字が読みやすい濃紺＋金枠
  const gateCanvas = Object.assign(document.createElement('canvas'), { width: 1024, height: 256 });
  const gateCtx = gateCanvas.getContext('2d');
  const grad = gateCtx.createLinearGradient(0, 0, 1024, 256);
  grad.addColorStop(0, '#274b68'); grad.addColorStop(0.5, '#172f4a'); grad.addColorStop(1, '#274b68');
  gateCtx.fillStyle = grad; gateCtx.fillRect(0, 0, 1024, 256);
  gateCtx.strokeStyle = '#f4d27e'; gateCtx.lineWidth = 18; gateCtx.strokeRect(12, 12, 1000, 232);
  gateCtx.strokeStyle = '#fff0bd'; gateCtx.lineWidth = 4; gateCtx.strokeRect(30, 30, 964, 196);
  gateCtx.fillStyle = '#fff4d8'; gateCtx.font = 'bold 94px sans-serif'; gateCtx.textAlign = 'center'; gateCtx.textBaseline = 'middle';
  gateCtx.fillText('そうちゃんワールド', 512, 112);
  gateCtx.font = 'bold 34px sans-serif'; gateCtx.fillStyle = '#ffdc82';
  gateCtx.fillText('AMUSEMENT PARK', 512, 196);
  const gateSign = add(new THREE.PlaneGeometry(10.8, 2.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gateCanvas), side: THREE.DoubleSide, depthWrite: true, depthTest: true }), 0, 5.55, gateZ + 0.92);
  // アーチ下の左右に小さな旗と光る飾り
  for (const x of [-4.7, -3.3, 3.3, 4.7]) {
    rod(0.045, 0.95, gold, x, 4.65, gateZ);
    const flag = add(new THREE.PlaneGeometry(0.72, 0.48), new THREE.MeshStandardMaterial({ color: x < 0 ? 0xc94d4d : 0x477fb1, side: THREE.DoubleSide }), x, 4.95, gateZ + 0.06);
    flag.rotation.z = x < 0 ? 0.08 : -0.08;
    ball(0.11, paleGold, x, 5.25, gateZ);
  }
  // 入場口の床に金色の縁取りとウェルカムマット
  box(8.8, 0.045, 2.2, navy, 0, 0.045, gateZ + 2.1);
  box(8.3, 0.035, 1.75, gold, 0, 0.085, gateZ + 2.1);
  box(7.9, 0.025, 1.42, 0x8b5b45, 0, 0.115, gateZ + 2.1);
  // 光のラインを両側に配置
  for (const x of [-4.6, 4.6]) {
    for (let z = gateZ - 1.2; z <= gateZ + 3.2; z += 0.65) {
      ball(0.09, glow, x, 0.22, z);
    }
  }

  // ===== 駅 =====
  box(22, 0.03, 1.8, 0x6b4a32, 0, 0.03, 8);
  for (let i = -2; i <= 2; i++) {
    box(3.7, 1.4, 1.4, 0xf4efe2, i * 3.9, 0.9, 8);
    box(3.72, 0.22, 1.42, 0x2f9e8f, i * 3.9, 0.7, 8);
  }
  solid(0, 8, 19.5, 1.5);
  sign('遊園地駅', 0, 3.4, 10, '#203d59');
  box(21, 0.02, 0.3, 0xf3c84d, 0, 0.045, 6.7);

  // ===== チケット売り場（遠くからでも分かる大型カウンター） =====
  const BOOTH = [7, -6];
  box(4.8, 0.22, 2.8, 0x7b342d, 7, 0.12, -6);
  box(4.2, 1.7, 2.1, 0xe34c3e, 7, 1.0, -6);
  box(3.4, 0.82, 0.12, 0x8fd6e5, 7, 1.28, -4.92);
  box(3.8, 0.16, 0.24, 0xffe7a0, 7, 1.82, -4.85);
  for (const x of [5.15,8.85]) box(0.18,1.55,0.18,0xf4d27e,x,1.0,-4.82);
  box(5.3,0.24,3.1,0x203d59,7,2.05,-6);
  box(4.8,0.12,2.8,0xf2c230,7,2.22,-6);
  add(new THREE.ConeGeometry(2.8,1.25,4).rotateY(Math.PI/4),0xe0433a,7,2.8,-6);
  sign('TICKETS',7,3.65,-4.35,'#203d59');
  // チケットの大きな案内板
  const ticketCanvas=Object.assign(document.createElement('canvas'),{width:512,height:128});
  const ticketCtx=ticketCanvas.getContext('2d');
  ticketCtx.fillStyle='#203d59';ticketCtx.fillRect(0,0,512,128);
  ticketCtx.strokeStyle='#f2c230';ticketCtx.lineWidth=10;ticketCtx.strokeRect(5,5,502,118);
  ticketCtx.fillStyle='#fff4d8';ticketCtx.font='bold 64px sans-serif';ticketCtx.textAlign='center';ticketCtx.textBaseline='middle';
  ticketCtx.fillText('🎟 TICKET',256,66);
  add(new THREE.PlaneGeometry(4.4,1.1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(ticketCanvas),side:THREE.DoubleSide}),7,1.55,-4.78);
  solid(7,-6,3.4,2.5);

  // ===== 観覧車 =====
  const WX = -22, WZ = -22, R = 9, HUB = 10.5, N = 8;
  const wheel = group(WX, HUB, WZ);
  for (const z of [-0.9, 0.9]) {
    add(new THREE.TorusGeometry(R, 0.1, 8, 80), 0xfbf8f1, 0, 0, z, wheel);
    for (let i = 0; i < N; i++) box(R * 2, 0.08, 0.08, 0xd8dde2, 0, 0, z, wheel).rotation.z = i * Math.PI / N;
    for (let i = 0; i < 32; i++) ball(0.14, glow, Math.cos(i * TAU / 32) * R, Math.sin(i * TAU / 32) * R, z, wheel);
  }
  for (const z of [-1.5, 1.5]) for (const s of [-5, 5]) beam(V(WX + s, 0, WZ + z), V(WX, HUB, WZ + z), 0.22, 0x3f78b5);
  rod(0.35, 3.4, 0xf2c230, WX, HUB, WZ).rotation.x = Math.PI / 2;
  const gondolas = [...Array(N).keys()].map((i) => {
    const g = group(0, 0, 0), c = COLORS[i % 6];
    box(1.5, 0.12, 1.3, c, 0, -1.1, 0, g);
    for (const z of [-0.62, 0.62]) box(1.5, 0.4, 0.07, c, 0, -0.85, z, g);
    box(0.07, 0.4, 1.3, c, -0.72, -0.85, 0, g);
    for (const x of [-0.7, 0.7]) for (const z of [-0.6, 0.6]) rod(0.025, 1, 0xfbf8f1, x, -0.55, z, g);
    add(new THREE.ConeGeometry(1.1, 0.35, 4).rotateY(Math.PI / 4), c, 0, 0, 0, g);
    box(0.4, 0.12, 0.8, 0xfff0dd, -0.45, -0.98, 0, g);
    return g;
  });
  solid(WX, WZ, 11, 3.4);
  sign('観覧車', WX - 9, 2.4, -17, '#2877b9');

  // ===== メリーゴーランド =====
  const MX = 20, MZ = -22;
  rod(5.4, 0.25, 0xb9473f, MX, 0.13, MZ);
  const merry = group(MX, 0.25, MZ);
  rod(5, 0.15, 0xf4e3c1, 0, 0.08, 0, merry);
  rod(0.6, 4, 0xf2c230, 0, 2, 0, merry);
  add(new THREE.ConeGeometry(5.6, 1.8, 16), 0xe0433a, 0, 5, 0, merry);
  rod(5.5, 0.35, 0xfbf8f1, 0, 4, 0, merry);
  for (let i = 0; i < 32; i++) ball(0.11, glow, Math.cos(i * TAU / 32) * 5.55, 4, Math.sin(i * TAU / 32) * 5.55, merry);
  const horses = [...Array(8).keys()].map((i) => {
    const a = i * TAU / 8, r = 3.7, g = group(Math.cos(a) * r, 0.9, Math.sin(a) * r, merry);
    g.rotation.y = -a;
    const c = i % 2 ? 0xfbf8f1 : 0xd9a86c, mane = COLORS[i % 6];
    rod(0.04, 3.8, 0xf2c230, 0, 1.2, 0, g);
    ball(0.3, c, 0, 0, 0, g).scale.set(0.8, 0.85, 1.7);
    box(0.2, 0.55, 0.24, c, 0, 0.3, 0.42, g).rotation.x = 0.35;
    box(0.24, 0.24, 0.48, c, 0, 0.55, 0.62, g);
    box(0.07, 0.5, 0.16, mane, 0, 0.42, 0.32, g).rotation.x = 0.35;
    box(0.14, 0.45, 0.14, mane, 0, 0, -0.55, g).rotation.x = 0.5;
    for (const x of [-0.15, 0.15]) for (const z of [-0.3, 0.3]) box(0.09, 0.45, 0.09, c, x, -0.35, z, g).rotation.x = z;
    box(0.4, 0.08, 0.4, mane, 0, 0.27, -0.05, g);
    return g;
  });
  solid(MX, MZ, 11, 11);
  sign('メリーゴーランド', MX + 8.5, 2.4, -16, '#a94c83');

  // ===== ジェットコースター（園の外周。ほかの遊具と重ならない） =====
  const curve = new THREE.CatmullRomCurve3([
    [28, 0.9, 18], [28, 0.9, 11], [32, 3, -2], [38, 8, -20], [36, 14, -37], [20, 5, -40], [0, 13, -40], [-20, 5, -40],
    [-39, 11, -34], [-40, 5, -10], [-40, 9, 20], [-34, 5, 38], [-10, 13, 40], [12, 4, 40], [28, 2, 34], [28, 0.9, 25],
  ].map(([x, y, z]) => V(x, y, z)), true, 'centripetal');
  const LEN = curve.getLength();
  for (const s of [-0.35, 0.35]) {
    const points = [...Array(240).keys()].map((i) => {
      const p = curve.getPointAt(i / 240), d = curve.getTangentAt(i / 240);
      return p.add(new THREE.Vector3(d.z, 0, -d.x).normalize().multiplyScalar(s));
    });
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points, true), 480, 0.09, 6, true), 0xe0433a, 0, -Y, 0);
  }
  for (let i = 0; i < 90; i++) {
    const p = curve.getPointAt(i / 90), d = curve.getTangentAt(i / 90), h = p.y - Y - 0.2;
    box(0.9, 0.08, 0.18, 0x7a5232, p.x, p.y - Y - 0.12, p.z).rotation.y = Math.atan2(d.x, d.z);
    if (i % 3 === 0 && h > 0.8) rod(0.14, h, 0xfbf8f1, p.x, h / 2, p.z);
  }
  // 座席つきの3両編成
  const cars = [0, 1, 2].map((n) => {
    const g = group(0, 0, 0), c = n ? 0x3f78b5 : 0xe0433a;
    box(0.95, 0.1, 1.35, c, 0, 0.1, 0, g);
    for (const x of [-0.45, 0.45]) box(0.08, 0.32, 1.35, c, x, 0.3, 0, g);
    box(0.95, 0.36, 0.22, c, 0, 0.32, 0.6, g);
    box(0.7, 0.1, 0.45, 0x2c3034, 0, 0.22, -0.2, g);
    box(0.7, 0.65, 0.12, 0x2c3034, 0, 0.55, -0.48, g);
    box(0.4, 0.16, 0.14, 0xfff0dd, 0, 0.94, -0.48, g);
    for (const x of [-0.42, 0.42]) for (const z of [-0.45, 0.45]) rod(0.12, 0.1, 0x222222, x, 0.02, z, g).rotation.z = Math.PI / 2;
    g.userData.bar = group(0, 0.48, 0.25, g);
    rod(0.035, 0.85, 0xf2c230, 0, 0, 0, g.userData.bar).rotation.z = Math.PI / 2;
    return g;
  });
  function placeTrain(s) {
    cars.forEach((g, n) => {
      const u = (((s - n * 1.6) / LEN) % 1 + 1) % 1;
      g.position.copy(curve.getPointAt(u));
      g.lookAt(g.position.clone().add(curve.getTangentAt(u)));
    });
  }
  solid(28, 18, 1.8, 15);
  sign('コースター', 22, 2.6, 24, '#bd493d');

  // ===== ゴーカート =====
  const KX = -24, KZ = 18, RX = 8, RZ = 5;
  const track = (a, lane = 0) => V(KX + Math.cos(a) * (RX + lane), 0.25, KZ + Math.sin(a) * (RZ + lane));
  const road = new THREE.Shape().absellipse(0, 0, RX + 1.8, RZ + 1.8, 0, TAU);
  road.holes.push(new THREE.Path().absellipse(0, 0, RX - 1.8, RZ - 1.8, 0, TAU, true));
  add(new THREE.ShapeGeometry(road, 64).rotateX(-Math.PI / 2), 0x45494d, KX, 0.04, KZ);
  for (let i = 0; i < 56; i++) for (const l of [-1.9, 1.9]) {
    const p = track(i * TAU / 56, l);
    box(0.4, 0.2, 0.4, i % 2 ? 0xe0433a : 0xfbf8f1, p.x, 0.12, p.z);
  }
  const kart = group(0, 0, 0);
  box(0.8, 0.18, 1.2, 0xf2c230, 0, 0, 0, kart);
  box(0.55, 0.45, 0.1, 0x2c3034, 0, 0.3, -0.4, kart);
  box(0.6, 0.15, 0.3, 0xe0433a, 0, 0.12, 0.55, kart);
  for (const x of [-0.45, 0.45]) for (const z of [-0.4, 0.4]) rod(0.17, 0.14, 0x222222, x, -0.04, z, kart).rotation.z = Math.PI / 2;
  const items = [...Array(15).keys()].map((i) => {
    const cone = i % 3 === 2, lane = (i * 7) % 5 < 2 ? 0.8 : -0.8, a = (i + 0.5) * TAU / 15, p = track(a, lane);
    const m = cone ? add(new THREE.ConeGeometry(0.25, 0.6, 10), 0xf08a3c, p.x, 0.35, p.z)
      : add(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 16).rotateX(Math.PI / 2), 0xf5c518, p.x, 0.5, p.z);
    return { a, lane, cone, m, lap: -1 };
  });
  kart.position.copy(track(0, 0.8));
  solid(KX, KZ, 21, 15);
  sign('ゴーカート', KX, 2.4, 28, '#b17a20');

  // ===== 景観（決まった場所に置いて重ならないように） =====
  rod(3, 0.5, 0xfbf8f1, 0, 0.25, -26);
  rod(2.6, 0.05, 0x57b5d6, 0, 0.52, -26);
  rod(0.25, 2, 0xfbf8f1, 0, 1.2, -26);
  const drops = [...Array(30)].map(() => ball(0.08, 0xbfefff, 0, 0, 0));
  // 入場ゲートと売り場を彩るカラフルな風船
  const balloonMeshes=[];
  const balloonColors=[0xf04d58,0x3e91dc,0xffd34e,0x65bd78,0xc17ad9,0xff8fbd];
  for(const [cx,cz] of [[-5,-25],[5,-25],[4,-3],[10,-3],[-10,-3],[0,5]]) {
    for(let i=0;i<3;i++) {
      const x=cx+(i-1)*0.65, y=2.2+(i%2)*0.45, z=cz+(i%2)*0.25;
      const color=balloonColors[(i+Math.round(cx+cz)+12)%balloonColors.length];
      const b=add(new THREE.SphereGeometry(0.38,16,12),new THREE.MeshStandardMaterial({color,roughness:0.32}),x,y,z);
      b.scale.set(0.82,1.12,0.82);
      const string=add(new THREE.CylinderGeometry(0.012,0.012,0.65,6),0xf7edda,x,y-0.48,z);
      balloonMeshes.push({mesh:b,string,baseY:y,phase:balloonMeshes.length*0.8});
    }
  }
  solid(0, -26, 6, 6);
  for (const [x, z] of [[-8, -33], [8, -33], [-9, -4], [-8, 26], [8, 26], [-8, 34], [8, 34], [18, 2], [18, 30], [36, 30], [-30, 2], [-14, 2], [36, 6]]) {
    rod(0.22, 2, 0x795137, x, 1, z);
    ball(1.2, 0x39784b, x, 2.8, z);
    solid(x, z, 0.6, 0.6);
  }
  for (const x of [-4.5, 4.5]) for (const z of [-34, -20, -7, 2, 24, 32]) {
    rod(0.07, 2.6, 0x454b50, x, 1.3, z);
    ball(0.22, glow, x, 2.7, z);
    solid(x, z, 0.2, 0.2);
  }

  // ===== 画面と記録 =====
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;padding:13px 18px;margin:4px;font-size:16px;';
  const action = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:9;display:none;white-space:nowrap;');
  const hud = make('div', game, 'position:absolute;left:50%;right:auto;top:116px;transform:translateX(-50%);width:min(42vw,260px);z-index:13;display:none;padding:8px;border-radius:14px;background:rgba(0,0,0,.7);color:#fff;text-align:center;font-size:14px;pointer-events:none;');
  const info = make('div', hud, 'white-space:pre-line;');
  const track_ = make('div', hud, 'height:8px;margin-top:6px;border-radius:4px;background:#556;overflow:hidden;');
  const fill = make('div', track_, 'height:100%;background:#f2c230;');
  const pad = make('div', game, 'position:absolute;inset:0;z-index:12;display:none;touch-action:none;user-select:none;');
  const bar = make('div', pad, 'position:absolute;left:0;right:0;bottom:30px;display:flex;justify-content:center;flex-wrap:wrap;');
  const balloon = make('button', pad, 'position:absolute;width:70px;height:70px;border-radius:50%;font-size:36px;', '🎈');

  const load = (key, init) => { try { return JSON.parse(localStorage.getItem(key)) ?? init; } catch { return init; } };
  const save = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* 保存できない */ } };
  let tickets = load('sochan-ticket', 0);
  const record = load('sochan-park', { best: {}, bonus: false });
  const progress = () => `スタンプ ${Object.keys(RIDES).map((id) => (id in record.best ? '★' : '☆')).join('')}`;

  let near = null, ride = null, cat = null, clock = 0, noteTime = 0, message = '';
  let phase = '', t = 0, score = 0, lane = 0.8, arrow = '', wait = 0, ring = 0, dist = 0, angle = 0, target = 0, seatNo = 0, spin = 0, snap = true;
  const from = new THREE.Vector3(), home = new THREE.Vector3(), seat = new THREE.Vector3(), eye = new THREE.Vector3();
  const say = (text) => { message = text; noteTime = 4; };
  const moveBalloon = () => { balloon.style.left = `${10 + Math.random() * 65}%`; balloon.style.top = `${28 + Math.random() * 35}%`; };

  function input(k) {
    if (!ride || phase !== 'run') return;
    if (ride === 'kart') lane = k === 'L' ? 0.8 : -0.8;
    if (ride === 'merry' && k === 'tap' && wait <= 0) { if (Math.abs(ring) < 0.3) score += 2; wait = 0.6; }
    if (ride === 'coaster' && arrow && k !== 'tap') { score = Math.max(0, score + (k === arrow ? 2 : -1)); arrow = ''; wait = 0.8; }
  }
  balloon.addEventListener('pointerdown', (e) => { e.preventDefault(); if (phase === 'run') { score++; moveBalloon(); } });

  function start(id) {
    if (tickets < 1) return say('チケットがないよ。売り場で買ってね');
    tickets--; save('sochan-ticket', tickets); onOpen();
    ride = id; phase = 'board'; t = score = wait = dist = 0; lane = 0.8; arrow = ''; snap = true;
    home.copy(cat.position); from.copy(cat.position);
    items.forEach((i) => { i.lap = -1; i.m.visible = true; });
    if (id === 'wheel') {                       // いちばん下に来るゴンドラを待つ
      seatNo = ((Math.round((-Math.PI / 2 - angle) / (TAU / N)) - 1) % N + N) % N;
      target = -Math.PI / 2 - seatNo * TAU / N;
      while (target < angle) target += TAU;
    }
    bar.replaceChildren();
    for (const [k, label] of RIDES[id].keys || []) {
      make('button', bar, BUTTON + 'min-width:120px;font-size:22px;', label).addEventListener('pointerdown', (e) => { e.preventDefault(); input(k); });
    }
    make('button', bar, BUTTON, 'おりる').addEventListener('click', () => end(false));
    balloon.style.display = id === 'wheel' ? 'block' : 'none';
    moveBalloon();
    pad.style.display = 'block';
  }
  function end(done) {
    if (done) {
      let coins = Math.min(90, score * 3);
      record.best[ride] = Math.max(score, record.best[ride] || 0);
      const all = !record.bonus && Object.keys(RIDES).every((id) => id in record.best);
      if (all) { record.bonus = true; coins += 200; }
      save('sochan-park', record);
      addCoins(coins);
      say(`${score}点（最高${record.best[ride]}）${coins}コイン！${all ? '\n🏆 全制覇ボーナス200コインこみ' : ''}`);
    }
    cat.position.copy(home);
    cat.rotation.set(0, cat.rotation.y, 0, 'XYZ');
    ride = null;
    pad.style.display = 'none';
  }
  function use() {
    if (!near || ride) return;
    if (near !== 'booth') return start(near);
    if (!spend(PRICE)) return say('コインが足りないよ');
    tickets++; save('sochan-ticket', tickets); say('チケットを1枚買った！');
  }
  action.addEventListener('click', use);
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'KeyG') use();
    if (e.code === 'ArrowLeft') input('L');
    if (e.code === 'ArrowRight') input('R');
    if (e.code === 'Space') input('tap');
  });

  function update(delta, model, height, playing) {
    cat = model;
    const here = height > 160 && height < 180;
    stage.visible = here;
    if (ride && !here) { ride = null; pad.style.display = 'none'; }
    clock += delta; noteTime -= delta; wait -= delta;
    if (ride) t += delta;
    const running = phase === 'run', info_ = RIDES[ride];
    let done = 0;

    // 遊具の動き
    if (ride === 'wheel') {
      angle = running ? target + ease(Math.min(1, t / info_.time)) * TAU : angle + (target - angle) * Math.min(1, delta * 3);
      done = t / info_.time;
    } else angle += delta * 0.12;
    wheel.rotation.z = angle;
    gondolas.forEach((g, i) => g.position.set(WX + Math.cos(angle + i * TAU / N) * R, Y + HUB + Math.sin(angle + i * TAU / N) * R, WZ));
    const speed = ride === 'merry' ? (running ? 0.9 * Math.min(1, t / 4, Math.max(0.1, (info_.time - t) / 4)) : 0) : 0.35;
    spin += delta * speed;
    merry.rotation.y = spin;
    horses.forEach((h, i) => { h.position.y = 0.9 + Math.sin(spin * 5 + i * 2) * 0.28; });
    balloonMeshes.forEach(({mesh,string,baseY,phase})=>{const bob=Math.sin(clock*1.5+phase)*0.22;mesh.position.y=baseY+bob;string.position.y=baseY-0.48+bob;});
    drops.forEach((d, i) => {
      const u = (clock * 0.7 + i / 30) % 1, a = i * 2.4;
      d.position.set(Math.cos(a) * u * 2.2, Y + 2.2 + u * 2.4 - u * u * 4, -26 + Math.sin(a) * u * 2.2);
    });

    if (ride === 'coaster') {
      if (running) {                            // 低い所ほど速い
        const y = curve.getPointAt((dist % LEN) / LEN).y - Y;
        const v = Math.sqrt(Math.max(9, (16 - y) * 13)) * Math.min(1, t / 3, Math.max(0.2, (LEN - dist) / 20));
        dist = Math.min(LEN, dist + v * delta);
        done = dist / LEN;
        if (!arrow && wait <= 0) { arrow = Math.random() < 0.5 ? 'L' : 'R'; }
      }
      placeTrain(dist);
    } else placeTrain(0);
    cars.forEach((c) => { c.userData.bar.position.y = ride === 'coaster' ? 0.48 : 0.9; });

    if (ride) {
      // 座る場所
      let face = cat.rotation.y, tilt = 0;
      if (ride === 'wheel') { seat.copy(gondolas[seatNo].position); seat.y -= 0.9; face = 0; }
      if (ride === 'merry') { horses[0].getWorldPosition(seat).y += 0.33; face = -spin; ring = Math.sin(t * 2.6); done = t / info_.time; }
      if (ride === 'coaster') {
        const d = curve.getTangentAt((dist % LEN) / LEN);
        cars[0].updateMatrixWorld();
        seat.set(0, 0.3, -0.18).applyMatrix4(cars[0].matrixWorld);
        face = Math.atan2(d.x, d.z); tilt = -Math.asin(d.y);
      }
      if (ride === 'kart') {
        const a = running ? t / info_.time * TAU * 3 : 0;
        kart.position.copy(track(a, lane));
        face = Math.atan2(-Math.sin(a) * RX, Math.cos(a) * RZ);
        kart.rotation.y = face;
        seat.copy(kart.position).y += 0.1;
        done = t / info_.time;
        for (const i of items) {
          const lap = Math.floor(a / TAU), gap = Math.abs((a % TAU) - i.a);
          if (running && gap < 0.09 && i.lane === lane && i.lap !== lap) { i.lap = lap; score = Math.max(0, score + (i.cone ? -2 : 1)); }
          i.m.visible = i.cone || i.lap !== lap;
        }
      }
      if (phase === 'board') {                  // ぴょんと乗りこむ
        const u = Math.min(1, t / 2.2);
        cat.position.lerpVectors(from, seat, ease(u)).y += Math.sin(u * Math.PI) * 1.5;
        if (t >= 2.5) { phase = 'run'; t = 0; }
      } else cat.position.copy(seat);
      cat.rotation.set(tilt, face, 0, 'YXZ');
    }

    // 表示
    if (ride) {
      const marks = [...'－－－－－－－'];
      marks[2] = marks[4] = '★';
      marks[Math.round((ring + 1) * 3)] = '🔔';
      const extra = !running ? 'のりこみ中…' : ride === 'merry' ? marks.join('') : ride === 'coaster' ? ({ L: '⬅⬅⬅', R: '➡➡➡' }[arrow] || '…') : '';
      info.textContent = `${RIDES[ride].help}\n点 ${score}\n${extra}`;
      fill.style.width = `${Math.min(100, done * 100)}%`;
      if (running && done >= 1) end(true);
    }
    near = null;
    if (playing && here && !ride) {
      const close = ([x, z]) => Math.hypot(cat.position.x - x, cat.position.z - z) < 3.6;
      near = Math.hypot(cat.position.x - BOOTH[0], cat.position.z - BOOTH[1]) < 2.8
        ? 'booth' : Object.keys(RIDES).find((id) => close(RIDES[id].at)) || null;
      boardingMarkers.forEach(({ id, ring, arrow }, i) => {
        const pulse = 1 + Math.sin(clock * 3 + i) * 0.08;
        ring.scale.setScalar(pulse);
        arrow.position.y = 2.12 + Math.sin(clock * 3 + i) * 0.12;
      });
      info.textContent = `🎟 ${tickets}枚　${progress()}${noteTime > 0 ? `\n${message}` : ''}`;
    }
    track_.style.display = ride ? 'block' : 'none';
    hud.style.display = here && (ride || playing) ? 'block' : 'none';
    action.style.display = near ? 'block' : 'none';
    if (near) action.textContent = near === 'booth' ? `🎟 チケットを買う（${PRICE}コイン）` : `⬇ ここから乗車：${RIDES[near].name}（🎟1枚）`;
  }

  // 乗っている間のカメラ（なめらかに追う）
  function view(camera) {
    if (!ride) return false;
    const p = cat.position, a = cat.rotation.y;
    if (ride === 'wheel') eye.set(p.x + 3, p.y + 2, p.z + 8);
    else if (ride === 'merry') eye.set(MX, Y + 5, MZ + 13);
    else eye.set(p.x - Math.sin(a) * 4, p.y + 2.2, p.z - Math.cos(a) * 4);
    if (snap) { camera.position.copy(eye); snap = false; } else camera.position.lerp(eye, 0.15);
    camera.up.set(0, 1, 0);
    camera.lookAt(p.x, p.y + 0.3, p.z);
    return true;
  }
  return { update, view, isActive: () => ride !== null };
}
