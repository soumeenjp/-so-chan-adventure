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

// stage 0:芽 1:小 2:中 3:収穫できる
export function crop(parent, id, stage) {
  const b = builder(parent);
  const size = [0.35, 0.6, 0.85, 1][stage];
  [[-0.35, -0.45], [0.35, -0.45], [-0.35, 0.45], [0.35, 0.45]].forEach(([x, z], n) => {
    if (stage === 0) {
      b.rod(0x8fcf5a, 0.008, 0.008, 0.08, x, 0.04, z);
      for (const t of [0, Math.PI]) b.leaf(0x8fcf5a, 0.09, 0.05, x, 0.08, z, t + n, 0.4);
    } else if (id === 'komatsuna') {
      for (let k = 0; k < 11; k++) {
        const turn = k * 2.4 + n, lift = 0.42 + (k % 4) * 0.3;
        const length = (0.26 + (k % 3) * 0.035) * size;
        b.leaf(0xcfe8a0, length, 0.025 * size, x, 0.025, z, turn, lift);
        b.leaf(k % 2 ? 0x3f8a35 : 0x55a344, length, 0.12 * size, x, 0.045, z, turn, lift);
      }
    } else if (id === 'carrot') {
      for (let k = 0; k < 7; k++) {
        const turn = k * 0.9 + n;
        for (let j = 1; j <= 5; j++) b.leaf(0x5f9f3f, 0.13 * size, 0.035, x + Math.cos(turn) * j * 0.025, j * 0.075 * size, z - Math.sin(turn) * j * 0.025, turn + (j % 2 ? 0.7 : -0.7), 0.6);
      }
      if (stage === 3) {
        const root = new THREE.ConeGeometry(0.11, 0.3, 9).rotateZ(Math.PI);
        b.add(0xf08a2a, root, x, 0.16, z);
        b.rod(0xd9721f, 0.018, 0.025, 0.08, x, 0.33, z);
      }
    } else if (id === 'tomato') {
      b.rod(0x7e633d, 0.018, 0.026, 0.76, x + 0.06, 0.38, z);
      for (let k = 0; k < 14 * size; k++) {
        const turn = k * 2.4;
        b.leaf(k % 2 ? 0x3f8a35 : 0x4f9a3f, 0.22, 0.1, x + Math.cos(turn) * 0.07, 0.07 + k * 0.04, z + Math.sin(turn) * 0.07, turn, 0.12);
      }
      if (stage > 1) for (let k = 0; k < 6; k++) {
        const fruitY = 0.18 + k * 0.065;
        const fruitX = x + Math.cos(k * 2.1) * 0.13, fruitZ = z + Math.sin(k * 2.1) * 0.13;
        b.ball(stage === 3 ? 0xe0332a : 0x9ac04a, stage === 3 ? 0.068 : 0.04, fruitX, fruitY, fruitZ, 1, 0.9, 1);
        if (stage === 3) for (let leaf = 0; leaf < 4; leaf++) {
          const angle = leaf * Math.PI / 2;
          b.leaf(0x397b35, 0.07, 0.025, fruitX, fruitY + 0.055, fruitZ, angle, 0.5);
        }
      }
    } else {
      for (let k = 0; k < 6; k++) {
        const turn = k * 1.1 + n;
        b.leaf(k % 2 ? 0x3f7a30 : 0x5a963c, 0.3 * size, 0.24 * size, x, 0.05 + (k % 3) * 0.05, z, turn, 0.15);
      }
      if (stage === 2) b.ball(0x7fae3f, 0.08, x, 0.07, z, 1, 0.8, 1);
      if (stage === 3) {
        b.ball(0xe28a2d, 0.14, x, 0.15, z, 1.1, 0.92, 1.1);
        for (let k = 0; k < 9; k++) {
          const angle = (k * Math.PI * 2) / 9;
          b.ball(k % 2 ? 0xf29a37 : 0xe8862a, 0.09, x + Math.cos(angle) * 0.1, 0.14, z + Math.sin(angle) * 0.1, 0.75, 1.15, 0.75);
        }
        b.rod(0x5a6a2a, 0.025, 0.035, 0.13, x, 0.29, z);
      }
    }
    if (stage === 3) b.ball(0xfff6a0, 0.025, x + 0.14, 0.5, z + 0.1);      // 収穫のきらきら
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
    const x = 2.6 + i * 0.7, z = 108 + (i % 2) * 0.18, height = 1.15 + (i % 3) * 0.12;
    b.rod(0x4f8a35, 0.025, 0.04, height, x, height / 2, z);
    for (const side of [-1, 1]) {
      b.leaf(0x4f8a35, 0.34, 0.14, x + side * 0.06, height * 0.48, z, side * 0.25, 0.3);
    }
    const headY = height + 0.08;
    for (let petal = 0; petal < 12; petal++) {
      const angle = (petal * Math.PI * 2) / 12;
      b.ball(petal % 3 ? 0xf6c825 : 0xffd83d, 0.13, x + Math.cos(angle) * 0.18, headY + Math.sin(angle) * 0.18, z, 0.82, 0.58, 0.45);
    }
    b.ball(0x6b4a32, 0.14, x, headY, z + 0.015, 0.9, 0.9, 0.38);
    for (let seed = 0; seed < 7; seed++) {
      const angle = seed * 2.4;
      b.ball(0xb18a42, 0.018, x + Math.cos(angle) * 0.07, headY + Math.sin(angle) * 0.07, z + 0.07, 1, 1, 0.6);
    }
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
