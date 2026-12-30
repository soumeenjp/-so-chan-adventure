// 田舎の風景、駅と電車、作物の形（高さ Y に作る。parent の中では y=0 が地面）
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { block, surface } from './map.js';

const Y = 60;

// 色ごとに形をまとめて描く
function builder(parent) {
  const parts = new Map();
  const add = (color, geometry, x, y, z) => {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.translate(x, y, z);
    if (!parts.has(color)) parts.set(color, []);
    parts.get(color).push(g);
  };
  const UP = new THREE.Vector3(0, 1, 0);
  return {
    add,
    box: (c, w, h, d, x, y, z) => add(c, new THREE.BoxGeometry(w, h, d), x, y, z),
    ball: (c, r, x, y, z, sx = 1, sy = 1, sz = 1) => add(c, new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz), x, y, z),
    rod: (c, r1, r2, h, x, y, z) => add(c, new THREE.CylinderGeometry(r1, r2, h, 10), x, y, z),
    cone: (c, r, h, x, y, z, n = 10) => add(c, new THREE.ConeGeometry(r, h, n), x, y, z),
    stem(c, r, from, to) {                                  // 2点を結ぶ茎
      const d = new THREE.Vector3(...to).sub(new THREE.Vector3(...from)), length = d.length();
      add(c, new THREE.CylinderGeometry(r * 0.7, r, length, 6).translate(0, length / 2, 0)
        .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())), ...from);
    },
    // 先が少し垂れる、丸みのある葉
    leaf(c, length, width, x, y, z, turn, lift) {
      const g = new THREE.PlaneGeometry(1, 1, 8, 4), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = p.getX(i) + 0.5, s = p.getY(i) * 2;
        const half = Math.sin(Math.PI * Math.min(0.96, t * 0.9 + 0.04)) * width / 2;
        p.setXYZ(i, t * length, s * s * half * 0.5 - t * t * length * 0.25, s * half);
      }
      g.computeVertexNormals();
      add(c, g.rotateZ(lift).rotateY(turn), x, y, z);
    },
    finish() {
      for (const [color, list] of parts) {
        const mesh = new THREE.Mesh(mergeGeometries(list),
          new THREE.MeshStandardMaterial({ color, roughness: 0.75, side: THREE.DoubleSide }));
        mesh.receiveShadow = mesh.castShadow = true;
        parent.add(mesh);
      }
    },
  };
}

// stage 0:芽 1:小 2:中 3:収穫できる
export function crop(parent, id, stage) {
  const b = builder(parent);
  const size = [0.35, 0.55, 0.8, 1][stage];
  const spots = id === 'pumpkin' && stage > 0
    ? [[0, -0.38], [0, 0.38]]
    : [[-0.35, -0.45], [0.35, -0.45], [-0.35, 0.45], [0.35, 0.45]];

  spots.forEach(([x, z], n) => {
    const dir = (turn, r, y) => [
      x + Math.cos(turn) * r,
      y,
      z - Math.sin(turn) * r
    ];

    if (stage === 0) {
      b.stem(0x9ad65c, 0.009, [x, 0, z], [x, 0.07, z]);
      for (const t of [0, Math.PI]) {
        b.leaf(0x9ad65c, 0.08, 0.06, x, 0.07, z, t + n, 0.45);
      }

    } else if (id === 'komatsuna') {
      for (let k = 0; k < 11; k++) {
        const turn = k * 2.4 + n;
        const inner = k / 11;
        const end = dir(
          turn,
          (0.09 - inner * 0.06) * size,
          (0.07 + inner * 0.1) * size
        );
        b.stem(0xdcefb4, 0.015 * size, [x, 0, z], end);
        b.leaf(
          [0x2f7d32, 0x43973a, 0x63b348][k % 3],
          0.2 * size,
          0.14 * size,
          ...end,
          turn,
          0.55 + inner * 0.8
        );
      }

    } else if (id === 'carrot') {
      if (stage >= 2) {
        const r = stage === 3 ? 0.07 : 0.045;
        b.rod(0xf5832a, r, r * 0.85, 0.08, x, 0.02, z);
        b.ball(0xf5832a, r, x, 0.06, z, 1, 0.5, 1);
        for (const y of [0.025, 0.05]) {
          b.rod(0xd9691c, r * 1.01, r * 1.01, 0.005, x, y, z);
        }
      }
      for (let k = 0; k < 7; k++) {
        const turn = k * 0.9 + n;
        const at = (t) => dir(
          turn,
          t * 0.15 * size,
          0.07 + Math.sin(t * 1.9) * 0.27 * size
        );
        b.stem(0x78b84a, 0.008, at(0), at(0.55));
        b.stem(0x78b84a, 0.005, at(0.55), at(1));
        for (const t of [0.4, 0.55, 0.7, 0.85, 1]) {
          for (const side of [-1.1, 0, 1.1]) {
            b.leaf(
              k % 2 ? 0x4f9a35 : 0x6db545,
              0.065 * size,
              0.018,
              ...at(t),
              turn + side,
              0.4
            );
          }
        }
      }

    } else if (id === 'bean') {
      // 豆：つると細長いさや
      const h = 0.45 * size;
      b.stem(0x4f8a35, 0.012, [x, 0, z], [x, h, z]);

      for (let k = 0; k < 5; k++) {
        const turn = k * 1.25 + n;
        const y = h * (0.25 + k * 0.14);
        const end = dir(turn, 0.13 * size, y);
        b.stem(0x4f8a35, 0.006, [x, y, z], end);
        b.leaf(
          k % 2 ? 0x4c963d : 0x68ad4b,
          0.13 * size,
          0.085 * size,
          ...end,
          turn,
          0.25
        );
      }

      if (stage >= 2) {
        for (let k = 0; k < 3; k++) {
          const turn = k * 2.1 + n;
          const y = h * (0.35 + k * 0.18);
          const end = dir(turn, 0.2 * size, y);
          b.stem(0x4f8a35, 0.005, [x, y, z], end);
          b.ball(
            0x75b94d,
            0.075 * size,
            ...end,
            0.45,
            1.8,
            0.45
          );
        }
      }

    } else if (id === 'potato') {
      // じゃがいも：地面に広がる葉と土の中のいも
      for (let k = 0; k < 7; k++) {
        const turn = k * 0.9 + n;
        const end = dir(turn, 0.16 * size, 0.12 * size);
        b.stem(0x4f8a35, 0.009, [x, 0, z], end);
        b.leaf(
          k % 2 ? 0x43823b : 0x5d9b42,
          0.14 * size,
          0.11 * size,
          ...end,
          turn,
          0.35
        );
      }

      if (stage >= 2) {
        const r = stage === 3 ? 0.09 : 0.055;
        b.ball(0xc9a46a, r, x, 0.035, z, 1.2, 0.65, 0.9);
        b.ball(0xc9a46a, r * 0.75, x + 0.09, 0.03, z + 0.07, 1.1, 0.65, 0.9);
      }

    } else if (id === 'onion') {
      // 玉ねぎ：根元の丸い球と上に伸びる葉
      const r = stage === 3 ? 0.105 : 0.07;
      if (stage >= 2) {
        b.ball(
          stage === 3 ? 0xd9a04a : 0xbca16d,
          r,
          x,
          r * 0.75,
          z,
          1,
          1.15,
          1
        );
        b.rod(0x8b9b42, 0.008, 0.008, 0.035, x, r * 1.8, z);
      }

      for (let k = 0; k < 5; k++) {
        const turn = k * 1.25 + n;
        const end = dir(
          turn,
          0.07 * size,
          0.25 * size + (k % 2) * 0.08
        );
        b.stem(0x6d9d43, 0.009, [x, 0.02, z], end);
        b.leaf(
          k % 2 ? 0x5a9139 : 0x78a94b,
          0.22 * size,
          0.035 * size,
          ...end,
          turn,
          0.5
        );
      }

    } else if (id === 'tomato') {
      const h = 0.6 * size;
      b.rod(0xc9a873, 0.011, 0.011, h + 0.1, x + 0.035, (h + 0.1) / 2, z);
      b.stem(0x4f8a35, 0.017, [x, 0, z], [x, h, z]);

      for (let k = 0; k < 7; k++) {
        const turn = k * 2.4 + n;
        const y = h * (0.15 + k * 0.13);
        const end = dir(turn, 0.1 * size, y + 0.03);
        b.stem(0x4f8a35, 0.007, [x, y, z], end);
        for (const side of [-0.9, 0, 0.9]) {
          b.leaf(
            k % 2 ? 0x357a30 : 0x4a9a3a,
            0.11 * size,
            0.055 * size,
            ...end,
            turn + side,
            0.1
          );
        }
      }

      if (stage === 1) return;

      for (let k = 0; k < 3; k++) {
        const turn = k * 2.1 + 1.2 + n;
        const y = h * (0.35 + k * 0.2);
        const r = stage === 3 ? 0.036 : 0.022;
        const hub = dir(turn, 0.065, y + 0.04);
        b.stem(0x4f8a35, 0.006, [x, y + 0.04, z], hub);

        for (const [dt, dy] of [[-0.5, -0.02], [0.5, -0.025], [0, -0.075]]) {
          const [fx, fy, fz] = dir(turn + dt, 0.085, y + 0.04 + dy);
          b.stem(0x4f8a35, 0.003, hub, [fx, fy + r, fz]);
          b.ball(stage === 3 ? 0xe8382c : 0xa9cc4a, r, fx, fy, fz);
          b.cone(0x3f7a30, r * 0.7, 0.012, fx, fy + r, fz, 5);
        }
      }
      b.ball(0xf7d93a, 0.022, x, h + 0.02, z, 1, 0.45, 1);

    } else {
      // かぼちゃ：つる、大きな葉、筋のある実
      for (let k = 0; k < 8; k++) {
        const turn = k * 0.8 + n;
        const end = dir(turn, 0.22 * size, 0.07 + (k % 3) * 0.035);
        b.stem(0x5f8a32, 0.011, [x, 0.01, z], end);
        b.leaf(
          k % 2 ? 0x3d7a2e : 0x5c9a3a,
          0.17 * size,
          0.19 * size,
          ...end,
          turn,
          0.15
        );
      }

      if (stage === 1) {
        b.cone(0xf6c224, 0.045, 0.06, x, 0.1, z, 5);
        return;
      }

      const r = stage === 3 ? 0.085 : 0.048;
      for (let k = 0; k < 9; k++) {
        const a = k * Math.PI * 2 / 9;
        b.ball(
          stage === 3
            ? (k % 2 ? 0xee8c24 : 0xd96f16)
            : (k % 2 ? 0x86b544 : 0x6f9c36),
          r * 0.68,
          x + Math.cos(a) * r * 0.6,
          r * 0.82,
          z + Math.sin(a) * r * 0.6,
          1,
          1.2,
          1
        );
      }
      b.stem(
        0x6b5a2a,
        0.018,
        [x, r * 1.55, z],
        [x + 0.025, r * 1.55 + 0.07, z]
      );
    }
  });

  b.finish();
}

// 海の駅と同じ形の電車（5両）
function train(b, x, z) {
  for (const i of [-2, -1, 0, 1, 2]) {
    const cx = x + i * 3.9;
    b.box(0xf4efe2, 3.7, 1.5, 1.6, cx, 1.15, z);
    b.box(0x2f9e8f, 3.72, 0.22, 1.62, cx, 0.8, z);
    b.box(0x2f6f78, 3.6, 0.18, 1.45, cx, 1.99, z);
    for (const dx of [-1.3, -0.65, 0.65, 1.3]) b.box(0x86b8d6, 0.48, 0.55, 1.63, cx + dx, 1.38, z);
    b.box(0xc9d0d8, 0.55, 1.2, 1.64, cx, 1.05, z);
    for (const dx of [-1.25, 1.25]) for (const s of [-0.6, 0.6]) {
      b.add(0x222428, new THREE.CylinderGeometry(0.25, 0.25, 0.14, 14).rotateX(Math.PI / 2), cx + dx, 0.34, z + s);
    }
  }
  for (const s of [-1, 1]) b.ball(0xfff2b0, 0.11, x + s * 9.65, 0.8, z + 0.5);
}

// 風景をすべて作る。戻り値は回る水車
export function buildCountry(stage) {
  const b = builder(stage);
  const wall = (x, z, w, d) => block(x, z, w, d, false, Y - 1, Y + 6);
  const gable = (color, w, h, d, x, y, z) => {             // 三角屋根（むねは左右方向）
    const s = new THREE.Shape([[-d / 2, 0], [d / 2, 0], [0, h]].map((p) => new THREE.Vector2(...p)));
    b.add(color, new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).translate(0, 0, -w / 2).rotateY(Math.PI / 2), x, y, z);
  };

  // 地面、山、道
  b.box(0x86b357, 120, 0.1, 120, 0, -0.06, 114);
  surface(0, 113.5, 20, 29, Y, Y, false, Y - 0.2);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, h = 9 + (i % 4) * 3, r = 11 + (i % 3) * 2;
    const x = Math.cos(a) * 36, z = 114 + Math.sin(a) * 36;
    b.cone(i % 2 ? 0x5a8a62 : 0x74a070, r, h, x, h / 2 - 0.5, z, 24);
    if (i % 4 === 3) b.cone(0xf4f8fa, r * 0.23, h * 0.22, x, h * 0.89 - 0.45, z, 24);
  }
  b.box(0xd8bf8e, 1.6, 0.012, 24, 0, 0.004, 115);
  for (let z = 104; z < 126; z += 0.7) b.ball(0xbab3a6, 0.3, Math.sin(z) * 0.25, 0.012, z, 1, 0.08, 0.8);
  for (const [x, z, w, d] of [[-10, 113.5, 0.2, 29], [10, 113.5, 0.2, 29], [0, 128, 20, 0.2], [0, 99, 20, 0.2]]) wall(x, z, w, d);
  for (const x of [-10, 10]) {
    for (let z = 104; z <= 128; z += 1.5) b.rod(0x8a6240, 0.06, 0.07, 0.65, x, 0.32, z);
    for (const y of [0.3, 0.52]) b.box(0xa47a4a, 0.06, 0.07, 24, x, y, 116);
  }

  // 線路、トンネル、電車
  b.box(0x7b756c, 30, 0.03, 2, 0, 0.015, 99.6);
  for (let x = -14.7; x < 15; x += 0.6) b.box(0x6b4a32, 0.22, 0.04, 1.6, x, 0.045, 99.6);
  for (const s of [-0.55, 0.55]) b.box(0x9aa3a6, 30, 0.07, 0.08, 0, 0.09, 99.6 + s);
  for (const s of [-1, 1]) {
    b.box(0x8d8880, 1.4, 3.2, 4, s * 14.5, 1.6, 99.6);
    b.box(0x141416, 1.45, 2.4, 2.1, s * 14.48, 1.2, 99.6);
  }
  train(b, 0, 99.6);
  wall(0, 99.6, 19.5, 1.7);

  // ホーム、屋根、ベンチ、駅名
  b.box(0xb9b4aa, 12, 0.3, 2.4, 0, 0.15, 102);
  b.box(0xf2c230, 12, 0.01, 0.18, 0, 0.306, 100.95);
  surface(0, 102, 12, 2.4, Y + 0.3, Y + 0.3, false, Y);
  for (const x of [-5, -2]) { b.rod(0x3d5a55, 0.07, 0.07, 2.3, x, 1.45, 103); wall(x, 103, 0.16, 0.16); }
  b.box(0x9c4a3a, 4.4, 0.14, 1.8, -3.5, 2.65, 102.6);
  for (const x of [-3.5, 3.5]) {
    b.box(0x8a5c3a, 1.6, 0.1, 0.45, x, 0.6, 102.85);
    b.box(0x8a5c3a, 1.6, 0.4, 0.08, x, 0.9, 103.08);
    for (const dx of [-0.7, 0.7]) b.box(0x3d5a55, 0.08, 0.3, 0.4, x + dx, 0.45, 102.85);
  }
  const c = document.createElement('canvas');
  c.width = 384; c.height = 96;
  const t = c.getContext('2d');
  t.fillStyle = '#fff'; t.fillRect(0, 0, 384, 96);
  t.fillStyle = '#2f9e8f'; t.fillRect(0, 76, 384, 20);
  t.fillStyle = '#222'; t.font = 'bold 48px sans-serif'; t.textAlign = 'center';
  t.fillText('いなか駅', 192, 58);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
  sign.position.set(3.5, 1.9, 103.15);
  stage.add(sign);
  for (const x of [2.5, 4.5]) b.rod(0x3d5a55, 0.04, 0.04, 1.6, x, 1.1, 103.18);

  // 茅ぶきの家（しっくい壁、木の柱、縁側、障子）
  b.box(0x8d8880, 4.2, 0.2, 3.2, 6, 0.1, 111);
  b.box(0xf7efdc, 4, 1.6, 3, 6, 1, 111);
  for (const dx of [-2, -0.7, 0.7, 2]) b.box(0x5b3a28, 0.12, 1.6, 3.04, 6 + dx, 1, 111);
  b.box(0x5b3a28, 4.06, 0.12, 3.06, 6, 1.75, 111);
  gable(0xb89452, 4.8, 1.9, 4, 6, 1.8, 111);
  gable(0x9c7c42, 4.9, 0.6, 1.3, 6, 3.2, 111);
  b.box(0x5b3a28, 5, 0.14, 0.2, 6, 3.82, 111);
  for (let k = -2; k <= 2; k++) b.box(0x5b3a28, 0.14, 0.12, 0.6, 6 + k, 3.88, 111);
  b.box(0xa87748, 4.2, 0.12, 0.6, 6, 0.3, 109.2);
  for (const x of [5.3, 6, 6.7]) {
    b.box(0xfdf8e8, 0.62, 1.05, 0.04, x, 0.9, 109.47);
    for (const dy of [-0.5, -0.17, 0.17, 0.5]) b.box(0x6e4630, 0.66, 0.025, 0.02, x, 0.9 + dy, 109.44);
    for (const dx of [-0.31, 0, 0.31]) b.box(0x6e4630, 0.025, 1.02, 0.02, x + dx, 0.9, 109.44);
  }
  for (let i = 0; i < 10; i++) b.ball(0xe8761f, 0.055, 4.2 + i * 0.1, 1.5 - (i % 2) * 0.1, 109.4, 0.9, 1.2, 0.9);
  for (let i = 0; i < 18; i++) b.add(0xa87748, new THREE.CylinderGeometry(0.09, 0.09, 0.5, 8).rotateZ(Math.PI / 2), 8.5, 0.09 + Math.floor(i / 6) * 0.17, 110.3 + (i % 6) * 0.19);
  wall(6, 111, 4, 3);

  // 田んぼ（あぜ道、水、稲の株）と稲の天日干し
  for (const [x, z] of [[4, 117.5], [7.5, 117.5], [4, 123], [7.5, 123]]) {
    b.box(0x8a6a45, 3.3, 0.08, 5, x, 0.02, z);
    b.box(0x79a9a4, 3.05, 0.02, 4.75, x, 0.065, z);
    for (let i = 0; i < 40; i++) for (const k of [-1, 0, 1]) {
      b.leaf(k ? 0x9bc24a : 0xb5d35a, 0.25, 0.035, x - 1.3 + (i % 5) * 0.65, 0.07, z - 2.1 + Math.floor(i / 5) * 0.6, k * 2.1 + i, 1.2);
    }
    wall(x, z, 3.3, 5);
  }
  for (const x of [2.2, 5.2, 8.2]) b.rod(0x8a6240, 0.04, 0.05, 1.1, x, 0.55, 114.4);
  b.box(0x8a6240, 6.2, 0.06, 0.06, 5.2, 1.02, 114.4);
  for (let i = 0; i < 24; i++) { b.cone(0xe0bd4e, 0.13, 0.55, 2.4 + i * 0.25, 0.76, 114.4); b.rod(0x8a6a2a, 0.05, 0.05, 0.05, 2.4 + i * 0.25, 1.02, 114.4); }

  // 鳥居、社、お地蔵さま
  for (const dx of [-1, 1]) {
    b.rod(0xd0442c, 0.11, 0.13, 2.3, -5 + dx, 1.15, 123);
    b.rod(0x2c2622, 0.16, 0.18, 0.2, -5 + dx, 0.1, 123);
    wall(-5 + dx, 123, 0.3, 0.3);
  }
  b.box(0x2c2622, 3, 0.12, 0.34, -5, 2.45, 123);
  b.box(0xd0442c, 2.8, 0.16, 0.28, -5, 2.31, 123);
  b.box(0xd0442c, 2.3, 0.14, 0.18, -5, 1.95, 123);
  b.box(0x8d8880, 1.8, 0.2, 1.4, -5, 0.1, 126);
  b.box(0x9a6a44, 1.2, 0.8, 0.9, -5, 0.6, 126);
  b.box(0x4a2c1c, 0.5, 0.6, 0.02, -5, 0.55, 125.54);
  gable(0x4a5a56, 1.8, 0.7, 1.5, -5, 1, 126);
  wall(-5, 126, 1.4, 1);
  for (let i = 0; i < 3; i++) {
    const x = 1.6 + i * 0.5;
    b.rod(0x9c978c, 0.11, 0.15, 0.36, x, 0.18, 106);
    b.ball(0xaaa59a, 0.12, x, 0.48, 106);
    b.ball(0xd9463c, 0.11, x, 0.33, 105.9, 1, 0.8, 0.4);
  }

  // 水車小屋の水車
  const wheel = new THREE.Group();
  wheel.position.set(8.4, 1, 105.5);
  stage.add(wheel);
  const w = builder(wheel);
  for (const s of [-0.2, 0.2]) w.add(0x6e4630, new THREE.TorusGeometry(0.9, 0.06, 8, 32), 0, 0, s);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    w.add(0x8a6240, new THREE.BoxGeometry(0.9, 0.06, 0.06).translate(0.45, 0, 0).rotateZ(a), 0, 0, 0);
    w.add(0xa47a4a, new THREE.BoxGeometry(0.26, 0.05, 0.5).translate(0.9, 0, 0).rotateZ(a), 0, 0, 0);
  }
  w.finish();
  for (const s of [-0.38, 0.38]) b.box(0x5b3a28, 0.16, 1.1, 0.14, 8.4, 0.55, 105.5 + s);
  b.box(0x66b8cf, 2.4, 0.02, 0.8, 8.4, 0.02, 105.5);
  wall(8.4, 105.5, 1.9, 0.9);

  // 柿の木と竹林
  for (const [x, z] of [[-8.3, 106], [8.5, 126.5], [-8.5, 121]]) {
    b.rod(0x6b4a32, 0.14, 0.24, 1.8, x, 0.9, z);
    for (const s of [-1, 1]) b.stem(0x6b4a32, 0.09, [x, 1.3, z], [x + s * 0.6, 2.2, z]);
    for (const [dx, dy, r] of [[0, 2.75, 0.85], [-0.65, 2.35, 0.65], [0.65, 2.35, 0.65]]) b.ball(0x5f9a40, r, x + dx, dy, z, 1, 0.8, 1);
    for (let i = 0; i < 12; i++) b.ball(0xf2821f, 0.1, x + Math.cos(i * 2.4) * 0.9, 1.95 + (i % 4) * 0.27, z + Math.sin(i * 2.4) * 0.75);
    wall(x, z, 0.4, 0.4);
  }
  for (let i = 0; i < 24; i++) {
    const x = -9.4 + (i % 3) * 0.3, z = 108 + i * 0.45, h = 2.4 + (i % 4) * 0.25;
    b.rod(0x86ad45, 0.035, 0.05, h, x, h / 2, z);
    for (let y = 0.4; y < h; y += 0.45) b.rod(0x5f8030, 0.055, 0.055, 0.03, x, y, z);
    for (let k = 0; k < 6; k++) b.leaf(0x6f9a3c, 0.35, 0.07, x, h - (k % 3) * 0.2, z, k * 1.1 + i, 0.3);
  }

  // かかし
  b.rod(0x8a6240, 0.04, 0.04, 1.2, -1.1, 0.6, 118.2);
  b.box(0x8a6240, 0.95, 0.07, 0.07, -1.1, 0.95, 118.2);
  b.cone(0x3f6f9a, 0.32, 0.6, -1.1, 0.82, 118.2);
  b.ball(0xf6e6c4, 0.19, -1.1, 1.28, 118.2);
  for (const dx of [-0.07, 0.07]) b.ball(0x2c2622, 0.025, -1.1 + dx, 1.3, 118.02);
  b.cone(0xe2c477, 0.4, 0.24, -1.1, 1.5, 118.2, 20);

  // 畑の木枠と立て札
  for (let i = 0; i < 12; i++) {
    const x = -6 + (i % 3) * 1.6, z = 108.5 + Math.floor(i / 3) * 2.2;
    for (const s of [-1, 1]) {
      b.box(0xa47a4a, 0.07, 0.13, 1.74, x + s * 0.69, 0.065, z);
      b.box(0xa47a4a, 1.45, 0.13, 0.07, x, 0.065, z + s * 0.84);
    }
    b.box(0x8a6240, 0.04, 0.28, 0.04, x + 0.6, 0.14, z - 0.9);
    b.box(0xf4e3c1, 0.22, 0.14, 0.03, x + 0.6, 0.3, z - 0.9);
  }
  // 畑の柵と用水路
  for (let z = 107.2; z <= 116.8; z += 0.8) b.rod(0x8a6240, 0.04, 0.05, 0.45, -7.2, 0.22, z);
  b.box(0x8a6240, 0.05, 0.06, 9.6, -7.2, 0.36, 112);
  b.box(0x8d8880, 0.7, 0.03, 11, -8, 0.015, 112);
  b.box(0x66b8cf, 0.46, 0.012, 11, -8, 0.036, 112);
  for (const z of [110, 114]) b.box(0x8a5c3a, 0.9, 0.07, 0.3, -8, 0.09, z);

  // ひまわり、草花
  for (let i = 0; i < 10; i++) {
    const x = 2.6 + i * 0.7, z = 108, h = 0.85 + (i % 3) * 0.1;
    b.rod(0x4f8a35, 0.02, 0.025, h, x, h / 2, z);
    for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6;
      b.ball(0xf9c623, 0.07, x + Math.cos(a) * 0.14, h + Math.sin(a) * 0.14, z, 1, 1, 0.3);
    }
    b.ball(0x6b4a32, 0.1, x, h, z - 0.02, 1, 1, 0.45);
    for (const s of [0, Math.PI]) b.leaf(0x4f8a35, 0.24, 0.13, x, h * 0.45, z, s + i, 0.4);
  }
  for (let i = 0; i < 160; i++) {
    const x = ((i * 3.73) % 19) - 9.5, z = 104 + ((i * 7.31) % 23);
    if ((x > -8.6 && x < -1.6 && z < 117) || Math.abs(x) < 1.1 || (x > 1.8 && z > 107)) continue;
    for (let k = 0; k < 3; k++) b.leaf(i % 2 ? 0x6f9a3c : 0x98c457, 0.18, 0.04, x, 0, z, k * 2.1 + i, 1);
    if (i % 3) continue;
    const color = [0xf29ac0, 0xffffff, 0xd9668a][i % 9 / 3];
    b.rod(0x6f9a3c, 0.008, 0.008, 0.3, x + 0.12, 0.15, z);
    for (let k = 0; k < 6; k++) b.ball(color, 0.035, x + 0.12 + Math.cos(k * 1.05) * 0.045, 0.31, z + Math.sin(k * 1.05) * 0.045, 1, 0.35, 1);
    b.ball(0xf7d24a, 0.022, x + 0.12, 0.32, z);
  }

  // 杉の林（線路の上は空ける）と雲
  for (let i = 0; i < 70; i++) {
    const x = (i % 2 ? 1 : -1) * (11.2 + ((i * 1.7) % 6)), z = 97 + ((i * 5.3) % 36), h = 2.2 + (i % 4) * 0.6;
    if (z < 102.5) continue;
    b.rod(0x6b4a32, 0.1, 0.14, 1, x, 0.5, z);
    for (let k = 0; k < 4; k++) b.cone(k % 2 ? 0x2f6a3f : 0x3f7a48, 0.95 - k * 0.18, h * 0.38, x, 0.9 + k * h * 0.18, z);
  }
  for (let i = 0; i < 9; i++) {
    const x = -30 + i * 7.5, z = 134 + (i % 3) * 5, y = 13 + (i % 4) * 2;
    for (let k = 0; k < 5; k++) b.ball(0xffffff, 1.4 - Math.abs(k - 2) * 0.35, x + k * 1.2, y + (k % 2) * 0.4, z, 1.2, 0.7, 1);
  }
  b.finish();
  return wheel;
}
