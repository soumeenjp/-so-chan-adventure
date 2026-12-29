// 田舎の風景と作物の形（座標は田舎ステージの中。y=0 が地面）
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// 色ごとに形をまとめて描く
function builder(parent) {
  const parts = new Map();
  const add = (color, geometry, x, y, z) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.translate(x, y, z);
    if (!parts.has(color)) parts.set(color, []);
    parts.get(color).push(g);
  };
  return {
    add,
    box: (c, w, h, d, x, y, z) => add(c, new THREE.BoxGeometry(w, h, d), x, y, z),
    ball: (c, r, x, y, z, sx = 1, sy = 1, sz = 1) => add(c, new THREE.SphereGeometry(r, 10, 7).scale(sx, sy, sz), x, y, z),
    rod: (c, r1, r2, h, x, y, z) => add(c, new THREE.CylinderGeometry(r1, r2, h, 7), x, y, z),
    cone: (c, r, h, x, y, z, n = 7) => add(c, new THREE.ConeGeometry(r, h, n), x, y, z),
    leaf: (c, length, width, x, y, z, turn, lift) =>
      add(c, new THREE.SphereGeometry(1, 8, 6).scale(length / 2, 0.008, width / 2).translate(length / 2, 0, 0).rotateZ(lift).rotateY(turn), x, y, z),
    finish() {
      for (const [color, list] of parts) {
        const mesh = new THREE.Mesh(mergeGeometries(list), new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
        mesh.receiveShadow = mesh.castShadow = true;
        parent.add(mesh);
      }
    },
  };
}

// stage 0:芽 1:小 2:中 3:収穫できる（y=0 が畝の上。実や葉はかならず茎でつなぐ）
export function crop(parent, id, stage) {
  const b = builder(parent);
  const size = [0.35, 0.55, 0.8, 1][stage];
  const UP = new THREE.Vector3(0, 1, 0);
  const stem = (color, r, from, to) => {                    // 2点を結ぶ茎
    const d = new THREE.Vector3(...to).sub(new THREE.Vector3(...from)), length = d.length();
    const g = new THREE.CylinderGeometry(r * 0.7, r, length, 6).translate(0, length / 2, 0)
      .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
    b.add(color, g, ...from);
  };
  const spots = id === 'pumpkin' && stage > 0 ? [[0, -0.36], [0, 0.36]] : [[-0.35, -0.45], [0.35, -0.45], [-0.35, 0.45], [0.35, 0.45]];
  spots.forEach(([x, z], n) => {
    if (stage === 0) {
      stem(0x8fcf5a, 0.008, [x, 0, z], [x, 0.07, z]);
      for (const t of [0, Math.PI]) b.leaf(0x8fcf5a, 0.08, 0.05, x, 0.07, z, t + n, 0.35);
    } else if (id === 'komatsuna') {
      for (let k = 0; k < 9; k++) {
        const turn = k * 2.4 + n, lift = 0.7 + (k % 3) * 0.3;
        const end = [x + Math.cos(turn) * Math.cos(lift) * 0.09 * size, Math.sin(lift) * 0.09 * size, z - Math.sin(turn) * Math.cos(lift) * 0.09 * size];
        stem(0xcfe8a0, 0.014 * size, [x, 0, z], end);
        b.leaf(k % 2 ? 0x3f8a35 : 0x55a344, 0.2 * size, 0.13 * size, ...end, turn, lift);
      }
    } else if (id === 'carrot') {
      if (stage === 3) {                                    // 土から少しだけ出たにんじん
        b.rod(0xf08a2a, 0.055, 0.065, 0.06, x, 0.02, z);
        b.ball(0xf08a2a, 0.055, x, 0.05, z, 1, 0.45, 1);
      }
      for (let k = 0; k < 6; k++) {
        const turn = k * 1.05 + n, at = (t) => [x + Math.cos(turn) * t * 0.14 * size, 0.05 + t * 0.26 * size, z - Math.sin(turn) * t * 0.14 * size];
        stem(0x6aa843, 0.008, at(0), at(1));
        for (const t of [0.45, 0.65, 0.85, 1]) {
          for (const side of [-0.9, 0.9]) b.leaf(0x5f9f3f, 0.07 * size, 0.022, ...at(t), turn + side, 0.5);
        }
      }
    } else if (id === 'tomato') {
      const h = 0.55 * size;
      b.rod(0xb08a5a, 0.01, 0.01, h + 0.06, x + 0.03, (h + 0.06) / 2, z);      // 支柱
      stem(0x4f8a35, 0.016, [x, 0, z], [x, h, z]);
      for (let k = 0; k < 6; k++) {
        const turn = k * 2.4 + n, y = h * (0.2 + k * 0.15), end = [x + Math.cos(turn) * 0.09 * size, y + 0.03, z - Math.sin(turn) * 0.09 * size];
        stem(0x4f8a35, 0.007, [x, y, z], end);
        for (const side of [-0.7, 0, 0.7]) b.leaf(k % 2 ? 0x3f8a35 : 0x4f9a3f, 0.11 * size, 0.06 * size, ...end, turn + side, -0.15);
      }
      if (stage > 1) for (let k = 0; k < 4; k++) {
        const turn = k * 2.4 + 1.2 + n, y = h * (0.3 + k * 0.17);
        const fx = x + Math.cos(turn) * 0.055, fz = z - Math.sin(turn) * 0.055, r = stage === 3 ? 0.038 : 0.024;
        stem(0x4f8a35, 0.005, [x, y + 0.04, z], [fx, y + r, fz]);
        b.ball(stage === 3 ? 0xe0332a : 0x9ac04a, r, fx, y, fz);
        b.cone(0x3f7a30, r * 0.6, 0.014, fx, y + r, fz, 5);
      }
    } else {
      for (let k = 0; k < 7; k++) {
        const turn = k * 0.9 + n, reach = 0.17 * size;
        const end = [x + Math.cos(turn) * reach, 0.05 + (k % 3) * 0.03, z - Math.sin(turn) * reach];
        stem(0x5a7a30, 0.01, [x, 0.01, z], end);
        b.leaf(k % 2 ? 0x3f7a30 : 0x5a963c, 0.17 * size, 0.17 * size, ...end, turn, 0.12);
      }
      if (stage >= 2) {
        const r = stage === 3 ? 0.065 : 0.038;
        for (let k = 0; k < 8; k++) {
          b.ball(stage === 3 ? (k % 2 ? 0xe8862a : 0xd9721f) : 0x7fae3f, r, x + Math.cos(k * 0.785) * r * 0.7, r * 1.05, z + Math.sin(k * 0.785) * r * 0.7, 1, 1.05, 1);
        }
        stem(0x5a6a2a, 0.014, [x, r * 1.8, z], [x + 0.02, r * 1.8 + 0.07, z]);
      }
    }
  });
  b.finish();
}

export function buildCountry(stage) {
  const b = builder(stage);
  // 畑の柵、用水路、道具
  for (let z = 107.2; z <= 116.8; z += 0.8) b.rod(0x8a6240, 0.04, 0.05, 0.45, -7.2, 0.22, z);
  b.box(0x8a6240, 0.05, 0.06, 9.6, -7.2, 0.36, 112);
  b.box(0x8d8880, 0.7, 0.03, 11, -8, 0.015, 112);
  b.box(0x66b8cf, 0.46, 0.012, 11, -8, 0.036, 112);
  for (let k = 0; k < 4; k++) b.box(0x8a5c3a, 0.9, 0.07, 0.3, -8, 0.09, 110 + k * 0.01 + (k > 1 ? 4 : 0));
  // 茅ぶき屋根のむね、えんがわ、障子、薪
  for (let k = -3; k <= 3; k++) b.rod(0x6e5a30, 0.09, 0.09, 0.5, 6 + k * 0.17, 3.85, 111);
  b.box(0x8a5c3a, 4.2, 0.14, 0.7, 6, 0.28, 109.2);
  for (const x of [6.6, 7.4]) {
    b.box(0xfdf8e8, 0.7, 1.05, 0.04, x, 0.9, 109.47);
    for (const dy of [-0.3, 0, 0.3]) b.box(0x6e4630, 0.72, 0.025, 0.02, x, 0.9 + dy, 109.44);
    b.box(0x6e4630, 0.025, 1.07, 0.02, x, 0.9, 109.44);
  }
  for (let i = 0; i < 18; i++) b.add(0xa87748, new THREE.CylinderGeometry(0.09, 0.09, 0.5, 8).rotateZ(Math.PI / 2), 8.4, 0.09 + Math.floor(i / 6) * 0.17, 110.4 + (i % 6) * 0.19);
  for (let i = 0; i < 9; i++) b.ball(0xf08a2a, 0.06, 4.3 + i * 0.13, 1.45, 109.4, 0.8, 1.2, 0.8);       // 干し柿
  // 稲の天日干し
  for (const x of [2.2, 5.2, 8.2]) b.rod(0x8a6240, 0.04, 0.05, 1.1, x, 0.55, 114.4);
  b.box(0x8a6240, 6.2, 0.06, 0.06, 5.2, 1.02, 114.4);
  for (let i = 0; i < 22; i++) b.cone(0xd9b64a, 0.13, 0.55, 2.45 + i * 0.26, 0.76, 114.4);
  // ひまわりとコスモス
  for (let i = 0; i < 10; i++) {
    const x = 2.6 + i * 0.7, z = 108;
    b.rod(0x4f8a35, 0.02, 0.025, 0.9, x, 0.45, z);
    b.ball(0xf6c825, 0.17, x, 0.95, z, 1, 1, 0.3);
    b.ball(0x6b4a32, 0.07, x, 0.95, z - 0.05, 1, 1, 0.4);
    b.leaf(0x4f8a35, 0.24, 0.12, x, 0.4, z, i, 0.3);
  }
  for (let i = 0; i < 160; i++) {
    const x = ((i * 3.73) % 19) - 9.5, z = 104 + ((i * 7.31) % 23);
    if ((x > -8.6 && x < -1.6 && z < 117) || Math.abs(x) < 1.1 || (x > 1.8 && z > 107)) continue;
    b.cone(i % 2 ? 0x6f9a3c : 0x8fba50, 0.08, 0.2, x, 0.1, z, 5);
    if (i % 3 === 0) { b.rod(0x6f9a3c, 0.008, 0.008, 0.3, x + 0.12, 0.15, z); b.ball([0xf29ac0, 0xffffff, 0xd9668a][i % 9 / 3], 0.06, x + 0.12, 0.31, z, 1, 0.4, 1); }
  }
  // 飛び石、お地蔵さま、駅の屋根と看板の柱
  for (let z = 104; z < 126; z += 0.7) b.ball(0xa8a196, 0.3, Math.sin(z) * 0.25, 0.01, z, 1, 0.08, 0.8);
  for (let i = 0; i < 3; i++) {
    const x = 1.6 + i * 0.5;
    b.rod(0x9c978c, 0.11, 0.15, 0.36, x, 0.18, 106);
    b.ball(0xaaa59a, 0.12, x, 0.48, 106);
    b.box(0xd9463c, 0.22, 0.14, 0.04, x, 0.31, 105.88);
  }
  b.add(0x8a3b2f, new THREE.BoxGeometry(3.8, 0.1, 1.1).rotateX(-0.25), -2.75, 2.32, 102);
  // 杉の林
  for (let i = 0; i < 70; i++) {
    const side = i % 2 ? 1 : -1, x = side * (11.2 + ((i * 1.7) % 6)), z = 97 + ((i * 5.3) % 36), h = 2.2 + (i % 4) * 0.6;
    b.rod(0x6b4a32, 0.1, 0.14, 1, x, 0.5, z);
    for (let k = 0; k < 3; k++) b.cone(k % 2 ? 0x2f6a3f : 0x3f7a48, 0.9 - k * 0.22, h * 0.45, x, 0.9 + k * h * 0.22, z);
  }
  // 雲と、遠くの山の雪
  for (let i = 0; i < 9; i++) {
    const x = -30 + i * 7.5, z = 134 + (i % 3) * 5, y = 13 + (i % 4) * 2;
    for (let k = 0; k < 4; k++) b.ball(0xffffff, 1.3 - (k % 2) * 0.4, x + k * 1.4, y + (k % 2) * 0.4, z, 1.3, 0.6, 1);
  }
  for (const i of [3, 7, 11, 15]) {
    const a = (i / 16) * Math.PI * 2, h = 9 + (i % 4) * 3;
    b.cone(0xf4f8fa, (11 + (i % 3) * 2) * 0.22, h * 0.22, Math.cos(a) * 36, h * 0.89 - 0.45, 114 + Math.sin(a) * 36);
  }
  b.finish();
}
