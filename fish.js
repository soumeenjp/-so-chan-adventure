// 魚のモデル（頭は +X）。children[0]=体、children[1]=尾びれ（ヒレは尾と同じ素材）
import * as THREE from 'three';

export function makeFish(s, color = 0x6fa8c8) {
  const g = new THREE.Group();
  const body = new THREE.SphereGeometry(1, 32, 22);
  const p = body.attributes.position, shade = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const taper = x < 0 ? 1 + x * 0.65 : 1 - x * x * x * 0.2;      // しっぽ側を細く
    p.setXYZ(i, x * s * 1.8, y * s * 0.75 * taper, z * s * 0.45 * taper);
    const scale = (Math.sin(x * 22) * Math.sin(y * 18) > 0.3) ? 0.85 : 1;   // うろこ
    const v = (1.25 - 0.65 * y + (y < -0.3 ? (-0.3 - y) * 0.8 : 0)) * scale;     // 腹は白く、背は濃く
    shade.push(v, v, v);
  }
  body.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
  body.computeVertexNormals();
  const skin = new THREE.MeshStandardMaterial({ color, vertexColors: true, roughness: 0.3, metalness: 0.3 });
  const fin = new THREE.MeshStandardMaterial({ color, roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  g.add(new THREE.Mesh(body, skin));
  const flat = (points, x, y, z) => {
    const shape = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a * s, b * s)));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), fin);
    m.position.set(x * s, y * s, z * s);
    g.add(m);
    return m;
  };
  flat([[0.2, 0], [-0.8, 0.75], [-0.5, 0], [-0.8, -0.75]], -1.7, 0, 0);    // 尾
  flat([[0.6, 0], [-0.1, 0.55], [-0.8, 0.35], [-0.7, 0]], 0, 0.65, 0);     // 背びれ
  flat([[0.3, 0], [-0.4, -0.4], [-0.35, 0]], -0.4, -0.6, 0);               // 腹びれ
  for (const k of [-1, 1]) {
    flat([[0, 0], [-0.7, -0.3], [-0.5, 0.15]], 0.5, -0.15, k * 0.46).rotation.y = k * 0.4;
    for (const [r, c, x, z] of [[0.17, 0xffffff, 1.2, 0.31], [0.09, 0x111111, 1.23, 0.45]]) {   // 目
      const eye = new THREE.Mesh(new THREE.SphereGeometry(s * r, 12, 8), new THREE.MeshStandardMaterial({ color: c, roughness: 0.2 }));
      eye.position.set(x * s, 0.15 * s, k * z * s);
      g.add(eye);
    }
  }
  g.userData.s = s;
  return g;
}
// 魚の種類ごとの特徴
export function decorateFish(g, id) {
  const old = g.getObjectByName('features');
  if (old) g.remove(old);
  const s = g.userData.s, f = new THREE.Group();
  f.name = 'features';
  g.add(f);
  const add = (geometry, color, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.4, side: THREE.DoubleSide }));
    m.position.set(x * s, y * s, z * s);
    f.add(m);
    return m;
  };
  // 体の表面の点（x: -1〜1、a: 上下の角度、k: 左右）
  const skin = (x, a, k) => {
    const taper = x < 0 ? 1 + x * 0.65 : 1 - x * x * x * 0.2;
    const r = Math.sqrt(1 - x * x) * taper * 1.02;
    return [x * 1.8, Math.sin(a) * r * 0.75, k * Math.cos(a) * r * 0.45];
  };
  const spots = (count, color, size) => {
    for (let i = 0; i < count; i++) for (const k of [-1, 1]) {
      const p = skin(-0.7 + ((i * 0.618) % 1) * 1.25, -0.5 + ((i * 0.377) % 1) * 1.5, k);
      add(new THREE.SphereGeometry(size * s, 8, 6).scale(1, 1, 0.35), color, ...p);
    }
  };
  const fin = (points, color) =>
    add(new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x * s, y * s)))), color);

  if (id === 'hata') spots(22, 0x3a1c14, 0.08);
  if (id === 'katsuo') {
    for (const k of [-1, 1]) for (const a of [-0.25, -0.55, -0.85]) {
      const points = [-0.55, -0.25, 0.05, 0.35].map((x) => new THREE.Vector3(...skin(x, a, k)).multiplyScalar(s));
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 20, 0.022 * s, 5), 0x14233f);
    }
  }
  if (id === 'shiira') {
    fin([[1.3, 0.45], [1.2, 1.05], [0.2, 0.98], [-1.1, 0.6], [-1.2, 0.3], [0, 0.65]], 0x2a9a7a);
    spots(18, 0x1f78b4, 0.05);
  }
  if (id === 'kajiki') {
    add(new THREE.ConeGeometry(0.1 * s, 1.1 * s, 10).rotateZ(-Math.PI / 2), 0x2c3e66, 2.2, 0.02);
    fin([[0.9, 0.55], [0.6, 1.5], [0.1, 1.15], [-0.4, 1.25], [-0.9, 0.4], [0, 0.65]], 0x27408f);
  }
  if (id === 'uzu') {
    fin([[1.1, 0.55], [0.3, 0.98], [-0.8, 0.72], [-1.7, 0.2], [-0.6, 0.45], [0.4, 0.65]], 0x55662a);
    spots(30, 0xd8c85a, 0.07);
  }
  if (id === 'jinbe') {
    spots(45, 0xf4f8fa, 0.05);
    for (const k of [-1, 1]) fin([[0.6, -0.4], [-0.3, -1.15], [-0.15, -0.5]], 0x4a5a6a).position.z = k * 0.3 * s;
    add(new THREE.SphereGeometry(s, 16, 8).scale(0.13, 0.05, 0.3), 0x26323e, 1.69, -0.13);
  }
}
