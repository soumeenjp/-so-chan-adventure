// レストランの見た目（仕組みは restaurant.js）。座標は店の中心からの距離、正面は +Z
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { block, cameraBlockers } from './map.js';

const STONE = 0xe6d9c3, TRIM = 0xc9b99d, DARK = 0x2b211d, WOOD = 0x5a3524, FLOOR = 0xb98a5c, WINE = 0x7a1f2c,
  GOLD = 0xd9ad55, WHITE = 0xfbf8f1, GREEN = 0x3f7040, STEEL = 0xbfc5c9, COPPER = 0xb8683c, MARBLE = 0x4a342a,
  RED = 0xb8262e, GLASS = 0x9fc4d8, GLOW = 0xffd98a;

export function buildRestaurantLook(scene, AT) {
  const make = (parent) => {                       // 色ごとにまとめて描く
    const parts = new Map();
    const add = (c, g, x, y, z) => {
      if (g.index) g = g.toNonIndexed();
      g.translate(AT.x + x, y, AT.z + z);
      if (!parts.has(c)) parts.set(c, []);
      parts.get(c).push(g);
    };
    return {
      add,
      box: (c, w, h, d, x, y, z) => add(c, new THREE.BoxGeometry(w, h, d), x, y, z),
      rod: (c, r1, r2, h, x, y, z) => add(c, new THREE.CylinderGeometry(r1, r2, h, 14), x, y, z),
      ball: (c, r, x, y, z) => add(c, new THREE.IcosahedronGeometry(r, 1), x, y, z),
      finish() {
        for (const [color, list] of parts) {
          const glass = color === GLASS;
          const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({
            color, roughness: color === MARBLE || color === STEEL ? 0.25 : 0.7,
            transparent: glass, opacity: glass ? 0.3 : 1, depthWrite: !glass,
            emissive: color === GLOW ? 0xffb340 : 0x000000,
          }));
          m.receiveShadow = true;
          m.castShadow = !glass && color !== GLOW;
          parent.add(m);
        }
      },
    };
  };
  const b = make(scene);
  const upper = new THREE.Group();                 // 2階部分（店に入ると隠れる）
  scene.add(upper);
  const u = make(upper);
  const solid = (x, z, w, d) => block(AT.x + x, AT.z + z, w, d);
  const shield = (w, h, d, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
    m.position.set(AT.x + x, y, AT.z + z);
    m.updateMatrixWorld();
    cameraBlockers.push(m);
  };
  const picture = (parent, w, h, draw, x, y, z) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: Math.round(512 * h / w) });
    const t = canvas.getContext('2d');
    t.textAlign = 'center';
    draw(t, canvas.height);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map }));
    m.position.set(AT.x + x, y, AT.z + z);
    parent.add(m);
  };
  const text = (t, s, y, size, color, font = 'serif') => {
    t.fillStyle = color; t.font = `bold ${size}px ${font}`; t.fillText(s, 256, y, 490);
  };

  // ===== 床と壁 =====
  for (let k = 0; k < 20; k++) b.box(k % 2 ? FLOOR : 0xa97a50, 8, 0.02, 0.29, 0, 0.012, -2.85 + k * 0.3);
  for (const [w, d, x, z] of [[8, 0.2, 0, -3], [0.2, 6, -4, 0], [0.2, 6, 4, 0]]) {
    b.box(STONE, w, 2, d, x, 1, z);
    b.box(WOOD, w + 0.04, 0.55, d + 0.04, x, 0.28, z);
    b.box(TRIM, w + 0.1, 0.1, d + 0.1, x, 2.05, z);
    shield(w, 2, d, x, 1, z);
    solid(x, z, w, d);
  }
  // 正面: 大きなガラス窓と開いた両開きドア
  for (const s of [-1, 1]) {
    b.box(STONE, 2.9, 0.4, 0.22, s * 2.55, 0.2, 3);
    b.box(GLASS, 2.5, 1.35, 0.04, s * 2.55, 1.075, 3);
    b.box(STONE, 2.9, 0.25, 0.22, s * 2.55, 1.875, 3);
    for (const dx of [-1.25, -0.42, 0.42, 1.25]) b.box(DARK, 0.06, 1.4, 0.1, s * 2.55 + dx, 1.08, 3);
    b.box(STONE, 0.24, 2, 0.3, s * 3.98, 1, 3);
    b.box(STONE, 0.24, 2, 0.3, s * 1.2, 1, 3);
    shield(2.9, 2, 0.2, s * 2.55, 1, 3);
    solid(s * 2.55, 3, 2.9, 0.24);
    // ドア（内側に開いている）、壁のランプ
    b.box(DARK, 0.07, 1.8, 0.85, s * 1.02, 0.9, 2.52);
    b.box(GLASS, 0.09, 1.45, 0.65, s * 1.02, 0.98, 2.52);
    b.box(GOLD, 0.11, 0.5, 0.04, s * 0.99, 0.95, 2.25);
    b.box(GLOW, 0.12, 0.28, 0.08, s * 1.2, 1.45, 3.2);
    b.box(DARK, 0.16, 0.04, 0.1, s * 1.2, 1.61, 3.2);
    // 赤い日よけ
    b.add(WINE, new THREE.BoxGeometry(2.7, 0.07, 0.65).rotateX(0.45), s * 2.55, 1.86, 3.38);
    b.box(WINE, 2.7, 0.14, 0.04, s * 2.55, 1.66, 3.68);
    // 花壇と足元の明かり、丸い植木
    b.box(TRIM, 2.3, 0.3, 0.4, s * 2.75, 0.15, 3.38);
    for (let k = 0; k < 11; k++) b.ball(k % 2 ? GREEN : 0x56884a, 0.17, s * (1.75 + k * 0.2), 0.4, 3.38);
    for (const x of [2, 3.5]) b.ball(GLOW, 0.05, s * x, 0.34, 3.6);
    solid(s * 2.75, 3.38, 2.3, 0.4);
    b.box(DARK, 0.3, 0.5, 0.3, s * 1.38, 0.25, 3.45);
    b.ball(GREEN, 0.24, s * 1.38, 0.72, 3.45);
    solid(s * 1.38, 3.45, 0.3, 0.3);
  }
  b.box(RED, 1.5, 0.012, 1.3, 0, 0.03, 3.55);
  // ひさし、看板
  u.box(DARK, 3, 0.16, 0.85, 0, 2.14, 3.3);
  for (const x of [-0.9, 0, 0.9]) u.ball(GLOW, 0.05, x, 2.04, 3.55);
  u.box(DARK, 2.5, 0.95, 0.12, 0, 2.73, 3.05);
  picture(upper, 2.4, 0.88, (t, h) => {
    t.fillStyle = '#2b211d'; t.fillRect(0, 0, 512, h);
    text(t, 'R', 62, 52, '#e8c47a');
    text(t, 'Restaurant', h - 40, 92, '#f1d28f');
  }, 0, 2.73, 3.12);
  // 2階の外壁と窓
  for (const s of [-1, 1]) {
    u.box(STONE, 2.7, 1.3, 0.22, s * 2.65, 2.75, 3);
    for (const x of [2, 3.3]) { u.box(DARK, 0.75, 0.8, 0.04, s * x, 2.75, 3.12); u.box(GLOW, 0.62, 0.68, 0.02, s * x, 2.75, 3.15); }
  }
  u.box(TRIM, 8.3, 0.14, 0.4, 0, 3.45, 3);
  // 壁を天井の高さまで（店に入ると2階部分と一緒に隠れる）
  u.box(STONE, 2.6, 1.3, 0.18, 0, 2.75, 2.96);          // 看板の裏
  u.box(STONE, 8, 1.3, 0.2, 0, 2.75, -3);               // 奥
  u.box(TRIM, 8.3, 0.14, 0.4, 0, 3.45, -3);
  for (const s of [-1, 1]) {                            // 左右
    u.box(STONE, 0.2, 1.3, 6, s * 4, 2.75, 0);
    u.box(TRIM, 0.4, 0.14, 6.4, s * 4, 3.45, 0);
  }
  // メニュー看板、街灯、木
  b.box(WOOD, 0.75, 0.98, 0.08, -1.9, 0.54, 3.85);
  picture(scene, 0.65, 0.86, (t, h) => {
    t.fillStyle = '#1d1a18'; t.fillRect(0, 0, 512, h);
    text(t, 'Menu', 120, 120, '#fff', 'cursive');
    ['Steak', 'Pasta', 'Fish Plate', 'Dessert', 'Wine'].forEach((s, i) => text(t, s, 230 + i * 80, 58, '#fff'));
  }, -1.9, 0.56, 3.9);
  solid(-1.9, 3.85, 0.75, 0.2);
  b.box(DARK, 0.07, 2.4, 0.07, 3.85, 1.2, 3.8);
  b.box(GLOW, 0.2, 0.25, 0.2, 3.85, 2.5, 3.8);
  b.box(DARK, 0.28, 0.06, 0.28, 3.85, 2.66, 3.8);
  solid(3.85, 3.8, 0.12, 0.12);
  b.rod(0x6b4a32, 0.08, 0.12, 1.8, -4.45, 0.9, 3.4);
  for (const [dx, y, r] of [[0, 2.2, 0.55], [0.25, 2.65, 0.4], [-0.25, 2.55, 0.38]]) b.ball(GREEN, r, -4.45 + dx, y, 3.4);
  solid(-4.45, 3.4, 0.25, 0.25);

  // ===== オープンキッチン =====
  // キッチン奥の壁：冷たい金属色をやめ、客席側の石壁と調和するアイボリー仕上げ
  b.box(0xe8ddca, 3.9, 1.2, 0.05, 1.05, 1.15, -2.87);
  for (const x of [-0.95, 3.05]) b.box(WOOD, 0.14, 2, 0.2, x, 1, -2.82);
  b.box(WOOD, 4.14, 0.18, 0.2, 1.05, 1.98, -2.82);
  // 壁面の上下に細い化粧縁を通し、パネルの継ぎ目を自然に整える
  b.box(TRIM, 3.9, 0.055, 0.075, 1.05, 1.76, -2.82);
  b.box(TRIM, 3.9, 0.045, 0.075, 1.05, 0.55, -2.82);
  for (const x of [0.08, 1.05, 2.02]) b.box(TRIM, 0.025, 1.08, 0.025, x, 1.15, -2.82);
  b.box(MARBLE, 3.9, 0.55, 0.68, 1.05, 0.28, -2.45);
  b.box(STEEL, 3.96, 0.07, 0.76, 1.05, 0.59, -2.45);
  b.box(GLOW, 3.9, 0.03, 0.02, 1.05, 0.52, -2.1);
  solid(1.05, -2.45, 3.96, 0.76);
  b.box(STEEL, 1.9, 0.18, 0.45, 0.8, 1.72, -2.62);
  b.rod(COPPER, 0.012, 0.012, 1.2, 2.3, 1.52, -2.8);
  for (let i = 0; i < 4; i++) b.add(COPPER, new THREE.CylinderGeometry(0.11, 0.09, 0.07, 14).rotateX(Math.PI / 2), 1.9 + i * 0.28, 1.34, -2.8);
  for (const x of [-0.1, 0.5, 2.6]) { b.rod(COPPER, 0.13, 0.11, 0.15, x, 0.7, -2.4); b.rod(DARK, 0.14, 0.14, 0.02, x, 0.79, -2.4); }
  // シェフの置物は配置しない
  // クエスト看板（奥の壁の左）
  b.box(WOOD, 1.72, 1.12, 0.08, -2.6, 0.95, -2.87);
  picture(scene, 1.6, 1, (t, h) => {
    t.fillStyle = '#2f4438'; t.fillRect(0, 0, 512, h);
    text(t, '📋 クエスト看板', 70, 44, '#f1d28f');
    text(t, '🥗 🍳 🐟', 180, 70, '#fff');
    text(t, '🥘 🍲 🎃', 280, 70, '#fff');
  }, -2.6, 0.95, -2.82);
  // ワイン棚、花の台
  b.box(DARK, 0.3, 1.5, 1.2, -3.75, 0.75, -1);
  for (let y = 0.3; y < 1.4; y += 0.32) for (let k = 0; k < 7; k++) b.rod(k % 3 ? WINE : GREEN, 0.045, 0.045, 0.24, -3.56, y, -1.45 + k * 0.15);
  solid(-3.75, -1, 0.3, 1.2);
  const flowers = (x, y, z) => {
    b.rod(GLASS, 0.05, 0.035, 0.14, x, y + 0.07, z);
    for (let k = 0; k < 6; k++) b.ball(k % 3 ? WHITE : 0xf6e3a0, 0.05, x + Math.cos(k) * 0.06, y + 0.18 + (k % 2) * 0.04, z + Math.sin(k) * 0.06);
  };
  b.box(WOOD, 0.35, 0.6, 0.8, 3.7, 0.3, -1.2);
  flowers(3.7, 0.6, -1.2);
  solid(3.7, -1.2, 0.35, 0.8);

  // ===== 客席（白いクロスと茶色の椅子） =====
  for (const x of [-2.3, 2.3]) {
    b.box(WHITE, 1, 0.04, 0.85, x, 0.5, 0.8);
    b.box(WHITE, 0.94, 0.26, 0.79, x, 0.36, 0.8);
    b.box(DARK, 0.1, 0.25, 0.1, x, 0.12, 0.8);
    flowers(x, 0.52, 0.8);
    for (const s of [-1, 1]) {
      for (const dz of [-0.22, 0.22]) {
        b.rod(WHITE, 0.11, 0.11, 0.015, x + s * 0.3, 0.53, 0.8 + dz);
        b.rod(GLASS, 0.04, 0.015, 0.14, x + s * 0.14, 0.59, 0.8 + dz);
      }
      const cx = x + s * 0.75;
      b.box(WOOD, 0.34, 0.08, 0.38, cx, 0.28, 0.8);
      b.box(DARK, 0.26, 0.26, 0.3, cx, 0.12, 0.8);
      b.box(WOOD, 0.08, 0.55, 0.38, cx + s * 0.17, 0.56, 0.8);
      solid(cx, 0.8, 0.34, 0.38);
    }
    solid(x, 0.8, 1, 0.85);
  }
  // シャンデリア（2階と一緒に隠れないよう、高い位置に置く）
  b.rod(GOLD, 0.015, 0.015, 0.5, 0, 2.55, 0.3);
  b.add(GOLD, new THREE.TorusGeometry(0.45, 0.025, 8, 32).rotateX(Math.PI / 2), 0, 2.3, 0.3);
  for (let i = 0; i < 8; i++) {
    const x = Math.cos(i * 0.785) * 0.45, z = 0.3 + Math.sin(i * 0.785) * 0.45;
    b.rod(GLOW, 0.05, 0.09, 0.13, x, 2.42, z);
  }
  b.finish();
  u.finish();
  return (p) => { upper.visible = !(Math.abs(p.x - AT.x) < 4.2 && Math.abs(p.z - AT.z) < 3.3); };
}
