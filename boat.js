// 船のモデル（船首は +Z）
import * as THREE from 'three';

export function makeBoat(parent, x, z) {
  const boat = new THREE.Group();
  boat.position.set(x, 0, z);
  parent.add(boat);
  const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...extra });
  const add = (geometry, color, px, py, pz, extra) => {
    const m = new THREE.Mesh(geometry, mat(color, extra));
    m.position.set(px, py, pz);
    m.castShadow = m.receiveShadow = true;
    boat.add(m);
    return m;
  };
  const box = (w, h, d, color, px, py, pz) => add(new THREE.BoxGeometry(w, h, d), color, px, py, pz);
  const rod = (r, h, color, px, py, pz) => add(new THREE.CylinderGeometry(r, r, h, 10), color, px, py, pz);
  // 先のとがった船体を重ねる
  const hull = (scale, depth, color, y) => {
    const s = new THREE.Shape();
    s.moveTo(-0.55, -1.6);
    s.lineTo(0.55, -1.6);
    s.quadraticCurveTo(0.95, 0.2, 0, 2);
    s.quadraticCurveTo(-0.95, 0.2, -0.55, -1.6);
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.03, curveSegments: 24 });
    g.rotateX(Math.PI / 2).scale(scale, 1, scale);
    add(g, color, 0, y, 0);
  };
  hull(0.86, 0.16, 0x1f3f66, 0.16);                    // 船底
  hull(1, 0.2, 0xc7402f, 0.34);
  hull(1.04, 0.06, 0xfbf8f1, 0.42);                    // 白い線
  hull(0.92, 0.03, 0xb98a5c, 0.47);                    // 甲板
  for (let i = -5; i <= 5; i++) box(0.012, 0.01, 2.3, 0x7a5232, i * 0.1, 0.505, -0.2);
  // 手すり
  for (const s of [-1, 1]) {
    const points = [[0.55, -1.5], [0.7, -0.6], [0.68, 0.3], [0.45, 1.1], [0.05, 1.85]];
    for (const [px, pz] of points) rod(0.018, 0.34, 0xfbf8f1, s * px, 0.64, pz);
    const curve = new THREE.CatmullRomCurve3(points.map(([px, pz]) => new THREE.Vector3(s * px, 0.81, pz)));
    add(new THREE.TubeGeometry(curve, 24, 0.025, 6), 0x8a5c3a, 0, 0, 0);
  }
  // 操だ室と丸窓、屋根、えんとつ
  box(0.9, 0.62, 1, 0xfbf8f1, 0, 0.8, -0.65);
  box(0.92, 0.24, 0.72, 0x86b8d6, 0, 0.93, -0.65);
  box(0.62, 0.24, 1.02, 0x86b8d6, 0, 0.93, -0.65);
  box(1.08, 0.09, 1.2, 0x2467a8, 0, 1.15, -0.65);
  for (const s of [-1, 1]) for (const pz of [-0.95, -0.4]) {
    add(new THREE.TorusGeometry(0.07, 0.018, 8, 20), 0xf2c230, s * 0.465, 0.66, pz, { metalness: 0.5 }).rotation.y = Math.PI / 2;
  }
  rod(0.13, 0.4, 0xc7402f, 0, 1.38, -0.9);
  rod(0.14, 0.09, 0x222428, 0, 1.6, -0.9);
  // うきわ
  for (const s of [-1, 1]) {
    const ring = add(new THREE.TorusGeometry(0.17, 0.055, 10, 24), 0xfbf8f1, s * 0.74, 0.63, -0.1);
    ring.rotation.y = Math.PI / 2;
    for (let k = 0; k < 4; k++) box(0.13, 0.07, 0.07, 0xe0433a, s * 0.74, 0.63 + Math.sin(k * Math.PI / 2) * 0.17, -0.1 + Math.cos(k * Math.PI / 2) * 0.17);
  }
  // マスト、帆、旗
  rod(0.035, 2.1, 0x6b4a32, 0, 1.5, 0.5);
  const sail = new THREE.Shape([[0, 0], [1, 0], [0, 1.6]].map((p) => new THREE.Vector2(...p)));
  add(new THREE.ShapeGeometry(sail).rotateY(-Math.PI / 2), 0xfff6e8, 0, 0.85, 0.55, { side: THREE.DoubleSide });
  box(0.02, 0.22, 0.36, 0xf2c230, 0, 2.42, 0.32);
  return boat;
}
