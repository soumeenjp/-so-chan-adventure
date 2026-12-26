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
    const v = (y < -0.25 ? 1.9 : y > 0.55 ? 0.55 : 1) * scale;     // 腹は白く、背は濃く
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
  return g;
}
