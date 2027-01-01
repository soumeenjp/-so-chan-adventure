// 都市ステージのショッピングモールの見た目（外観と館内）。買い物などの仕組みは city.js
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { block as mapBlock, surface as mapSurface, cameraBlockers } from './map.js';

const Z = 205;                                   // 館内の南北の位置
const F = 2.6;                                   // 2階の高さ
const WHITE = 0xf7f3ea, BEIGE = 0xe6d6b8, BLUE = 0x1f63b5, GLASS = 0x8fc6e6, DARK = 0x2c3034,
  WOOD = 0xb98a5c, GREEN = 0x4f8a45, GRAY = 0x9aa3a6, RED = 0xd8433a, YELLOW = 0xf2c230, ASPHALT = 0x55565c;

export function buildMall({ city, stage: hall, Y, M }) {
  const stage = new THREE.Group();                 // 館内（中の座標は床が y=0）
  stage.position.set(0, M, Z);
  hall.add(stage);
  const block = (x, z, w, d, crawl = false, y1 = -1, y2 = 50) => mapBlock(x, z + Z, w, d, crawl, M + y1, M + y2);
  const surface = (x, z, w, d, y, y2 = y, slide = false, base = 0) => mapSurface(x, z + Z, w, d, M + y, M + y2, slide, M + base);
  const parts = new Map();
  const add = (color, g, x, y, z) => {
    if (g.index) g = g.toNonIndexed();
    g.translate(x, y, z);
    if (!parts.has(color)) parts.set(color, []);
    parts.get(color).push(g);
  };
  // y は中心の高さ
  const box = (c, w, h, d, x, y, z) => add(c, new THREE.BoxGeometry(w, h, d), x, y, z);
  const ball = (c, r, x, y, z) => add(c, new THREE.IcosahedronGeometry(r, 1), x, y, z);
  const rod = (c, r, h, x, y, z) => add(c, new THREE.CylinderGeometry(r, r, h, 10), x, y, z);
  const solid = (c, w, h, d, x, z) => { box(c, w, h, d, x, h / 2, z); block(x, z, w, d, false, -1, h); };
  const shield = (w, h, d, x, y, z) => {           // カメラがめり込まない壁
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
    m.position.set(x, M + y, z + Z);
    m.updateMatrixWorld();
    cameraBlockers.push(m);
  };
  const sign = (text, w, h, x, y, z, bg, turn = 0) => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = Math.round(512 * h / w);
    const t = c.getContext('2d');
    // 百貨店風サイン: アイボリーの縁、深い色面、金のアクセント
    t.fillStyle = '#eee5d4'; t.fillRect(0, 0, c.width, c.height);
    t.fillStyle = bg; t.fillRect(7, 7, c.width - 14, c.height - 14);
    t.strokeStyle = '#e6c879'; t.lineWidth = Math.max(3, c.height * 0.035);
    t.strokeRect(13, 13, c.width - 26, c.height - 26);
    t.fillStyle = '#fffaf0'; t.textAlign = 'center'; t.textBaseline = 'middle';
    t.font = `700 ${Math.min(c.height * 0.56, 86)}px "Noto Sans JP", "Yu Gothic", sans-serif`;
    t.shadowColor = 'rgba(0,0,0,.3)'; t.shadowBlur = 3; t.shadowOffsetY = 2;
    t.fillText(text, c.width / 2, c.height / 2, c.width - 46);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.rotation.y = turn;
    stage.add(m);
  };
  const tree = (x, z, s = 1) => {
    solid(WHITE, 0.7 * s, 0.35 * s, 0.7 * s, x, z);
    rod(0x6b4a32, 0.06 * s, 1.1 * s, x, 0.8 * s, z);
    ball(GREEN, 0.5 * s, x, 1.5 * s, z);
    ball(0x67a355, 0.32 * s, x + 0.3 * s, 1.75 * s, z);
  };

  // ===== 外壁（正面の中央が入口） =====
  const wall = (c, w, h, d, x, z) => { solid(c, w, h, d, x, z); shield(w, h, d, x, h / 2, z); };
  wall(BEIGE, 0.3, 5.6, 30, -16, -97);
  wall(BEIGE, 0.3, 5.6, 30, 16, -97);
  wall(BEIGE, 32, 5.6, 0.3, 0, -112);
  for (const s of [-1, 1]) wall(BEIGE, 13, 5.6, 0.3, s * 9.5, -82);
  box(BEIGE, 6, 2.6, 0.3, 0, 4.3, -82);
  solid(GLASS, 6, 3, 0.1, 0, -82);                                 // 出口のガラス扉
  shield(6, 5.6, 0.3, 0, 2.8, -82);

  // ===== 床、天窓 =====
  // 1階の床: 見た目のタイルだけでなく、floorAt が参照する歩行面も登録する
  surface(0, -97, 32, 30, 0.02, 0.02, false, 0);

  for (let x = -15; x <= 15; x += 2) for (let z = -111; z <= -83; z += 2) {
    box((x + z) % 4 ? 0xf1e9da : 0xded2bd, 2, 0.012, 2, x, 0.012, z);
  }
  for (let x = -16; x <= 16; x += 4) box(WHITE, 0.14, 0.14, 30, x, 5.75, -97);
  for (let z = -108; z <= -86; z += 4) box(WHITE, 32, 0.14, 0.14, 0, 5.75, z);

  // ===== 2階の通路と手すり =====
  const slab = (w, d, x, z) => {
    box(WHITE, w, 0.12, d, x, F - 0.06, z);
    surface(x, z, w, d, F, F, false, F - 0.12);
  };
  slab(32, 8, 0, -108);
  for (const s of [-1, 1]) slab(4, 22, s * 14, -93);
  const rail = (w, d, x, z) => {
    box(GLASS, w, 0.06, d, x, F + 0.55, z);
    box(GRAY, w, 0.05, d, x, F + 0.08, z);
    const n = Math.ceil(Math.max(w, d) / 1.5);
    for (let i = 0; i <= n; i++) box(GRAY, 0.05, 0.55, 0.05, x + (w > d ? w * (i / n - 0.5) : 0), F + 0.28, z + (d > w ? d * (i / n - 0.5) : 0));
    block(x, z, w, d, false, F - 0.1, F + 1);
  };
  for (const s of [-1, 1]) {
    rail(10.5, 0.08, s * 6.75, -104);
    rail(0.08, 22, s * 12, -93);
    for (const z of [-104, -96, -82.5]) rod(WHITE, 0.16, F, s * 12, F / 2, z), block(s * 12, z, 0.32, 0.32, false, -1, F);
  }

  // ===== エスカレーター（左が上り、右が下り） =====
  const steps = [-0.75, 0.75].map((x, n) => {
    surface(x, -101, 1.4, 6, 0, F).alongZ = true;
    add(DARK, new THREE.BoxGeometry(1.3, 0.1, Math.hypot(6, F)).rotateX(Math.atan2(F, 6)), x, F / 2 - 0.08, -101);
    box(YELLOW, 1.3, 0.01, 0.15, x, 0.025, -97.9);
    const moving = [...Array(12).keys()].map(() => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.03, 0.08), new THREE.MeshBasicMaterial({ color: YELLOW }));
      stage.add(m);
      return m;
    });
    return { x, dir: n ? 1 : -1, moving };
  });
  for (const x of [-1.45, 0, 1.45]) {
    for (const [dy, c, h] of [[0.2, GLASS, 0.3], [0.4, DARK, 0.08]]) {
      add(c, new THREE.BoxGeometry(0.1, h, Math.hypot(6, F)).rotateX(Math.atan2(F, 6)), x, F / 2 + dy, -101);
    }
    block(x, -101, 0.1, 6, false, -1, F + 1);
  }

  // ===== アパレルショップ（左） =====
  sign('FASHION', 6, 0.7, -10, 2.15, -92, '#2c3034', Math.PI / 2);
  for (const z of [-95, -89]) box(DARK, 0.12, 1.8, 0.12, -10, 0.9, z);
  const clothes = [WHITE, 0x34476b, 0x8fa9bd, BEIGE, DARK, 0xd9668a];
  for (const [x, z] of [[-14.3, -100], [-14.3, -95.5], [-14.3, -88], [-12, -88]]) {
    box(GRAY, 0.05, 0.05, 2.4, x, 0.9, z);
    for (const dz of [-1.2, 1.2]) box(GRAY, 0.05, 0.9, 0.05, x, 0.45, z + dz);
    for (let k = 0; k < 9; k++) box(clothes[k % 6], 0.45, 0.55, 0.1, x, 0.58, z - 1 + k * 0.25);
    block(x, z, 0.5, 2.4, false, -1, 1);
  }
  solid(WOOD, 1.2, 0.45, 1.8, -12, -94);
  for (let k = 0; k < 6; k++) box([BLUE, WHITE, GRAY][k % 3], 0.4, 0.14, 0.4, -12.3 + (k % 2) * 0.6, 0.52, -94.6 + Math.floor(k / 2) * 0.6);
  for (const [z, c] of [[-91.5, BLUE], [-85, WHITE]]) {            // マネキン
    rod(GRAY, 0.04, 0.5, -10.8, 0.25, z);
    add(c, new THREE.CylinderGeometry(0.14, 0.24, 0.6, 10), -10.8, 0.8, z);
    ball(BEIGE, 0.13, -10.8, 1.25, z);
    block(-10.8, z, 0.4, 0.4);
  }
  sign('SALE 50% OFF', 1.2, 0.8, -9.6, 0.7, -88.2, '#d8433a', 0.4);

  // ===== スーパーマーケット（右） =====
  sign('🛒 SUPER MARKET', 8, 0.75, 10, 2.15, -92, '#3f8a45', -Math.PI / 2);
  for (const x of [11.5, 14]) for (const z of [-99, -93.5]) {      // 商品棚
    solid(WHITE, 0.7, 1.2, 3.6, x, z);
    for (let y = 0; y < 3; y++) for (let k = 0; k < 11; k++) {
      box([RED, YELLOW, BLUE, GREEN, 0xf08a3c][(k + y) % 5], 0.82, 0.24, 0.24, x, 0.25 + y * 0.36, z - 1.5 + k * 0.3);
    }
  }
  [[-89, RED], [-87.3, 0xf08a3c], [-85.6, GREEN]].forEach(([z, c]) => {   // 青果台
    solid(WOOD, 1.8, 0.45, 1.1, 11.5, z);
    for (let i = 0; i < 24; i++) ball(c, 0.12, 10.83 + (i % 6) * 0.27, 0.54, z - 0.38 + Math.floor(i / 6) * 0.25);
  });
  sign('新鮮な野菜・果物', 1.5, 0.8, 9.6, 0.65, -87.3, '#2c3034', -Math.PI / 2);

  // ===== 中央広場と2階の店 =====
  for (const [x, z] of [[-5, -97], [-5, -90], [5, -97], [5, -90]]) tree(x, z, 1.2);
  for (const x of [-4.8, 4.8]) {
    solid(WOOD, 1.8, 0.3, 0.55, x, -93.5);
    surface(x, -93.5, 1.8, 0.55, 0.3);
  }
  for (const x of [-7, 7]) sign('🛍 Shopping Mall', 1.6, 2.2, x, 4, -100, '#3f8fd9');
  sign('🍴 フードコート', 6, 0.8, 0, F + 2.2, -111.7, '#e8892b');
  for (const x of [-9, -5, 5, 9]) {
    rod(WHITE, 0.5, 0.06, x, F + 0.45, -108.5);
    rod(GRAY, 0.06, 0.45, x, F + 0.22, -108.5);
    for (const s of [-0.8, 0.8]) box(RED, 0.3, 0.3, 0.3, x + s, F + 0.15, -108.5);
    block(x, -108.5, 1, 1, false, F - 0.1, F + 1);
  }

  for (const [color, list] of parts) {
    const glass = color === GLASS;
    const m = new THREE.Mesh(mergeGeometries(list),
      new THREE.MeshStandardMaterial({ color, roughness: 0.7, transparent: glass, opacity: glass ? 0.6 : 1 }));
    m.receiveShadow = true;
    m.castShadow = !glass;
    stage.add(m);
  }

  // ===== 外観（都市の北の端。正面は南向き） =====
  const outer = new THREE.Group();
  outer.position.y = Y;
  city.add(outer);
  const mats = {};
  const part = (c, w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    outer.add(m);
    return m;
  };
  const front = part(BEIGE, 26, 6, 7, 0, 3, 130.5);
  front.updateWorldMatrix(true, false);
  cameraBlockers.push(front);
  mapBlock(0, 130.5, 26, 7, false, Y - 0.5, Y + 7);
  part(WHITE, 26.4, 0.3, 7.4, 0, 6.15, 130.5);
  part(WHITE, 8, 0.18, 1.4, 0, 2.6, 126.4);                        // ひさし
  part(DARK, 5.2, 2.4, 0.06, 0, 1.2, 126.97);
  for (const x of [-1.9, -0.65, 0.65, 1.9]) part(GLASS, 1.15, 2.2, 0.06, x, 1.15, 126.92);
  for (const s of [-1, 1]) for (let x = 4; x <= 12; x += 2) {
    for (const y of [1.4, 3.9]) part(GLASS, 1.6, 1.7, 0.06, s * x, y, 126.96);
    if (x % 4 === 0) {                                              // 植え込み
      part(WOOD, 1.2, 0.35, 0.6, s * x, 0.18, 126.3);
      part(GREEN, 1.1, 0.35, 0.5, s * x, 0.5, 126.3);
      mapBlock(s * x, 126.3, 1.2, 0.6, false, Y - 0.5, Y + 0.7);
    }
  }
  for (let k = 0; k < 9; k++) {                                     // 右の丸いガラス塔
    const a = -1.2 + k * 0.3;
    part(GLASS, 0.75, 4.6, 0.1, -9 - Math.sin(a) * 2.6, 5, 127 - Math.cos(a) * 1.1).rotation.y = a * 0.6;
  }
  const label = (text, w, h, x, y, bg) => {
    sign(text, w, h, 0, 0, 0, bg, Math.PI);
    const m = stage.children[stage.children.length - 1];
    m.position.set(x, y, 126.8);
    outer.add(m);
  };
  label('🛍 Shopping Mall', 8, 1.5, 0, 4.7, '#1f63b5');
  [['👕 アパレル', '#c9486a', 4.3], ['🛒 スーパー', '#3f8a45', 3.55], ['🍴 フードコート', '#e8892b', 2.8]]
    .forEach(([t, c, y]) => label(t, 2.8, 0.65, 7, y, c));

  // ===== エスカレーター =====
  return (delta, time, p, height, playing) => {
    for (const s of steps) {
      s.moving.forEach((m, i) => {
        const t = ((i / 12 - time * 0.1 * s.dir) % 1 + 1) % 1;      // 0=下 1=上
        m.position.set(s.x, t * F + 0.01, -98 - t * 6);
      });
      const t = (-98 - (p.z - Z)) / 6;                              // 乗っていると運ばれる
      if (playing && Math.abs(p.x - s.x) < 0.65 && t > 0 && t < 1 && Math.abs(height - M - t * F) < 0.15) p.z += s.dir * 0.5 * delta;
    }
  };
}
