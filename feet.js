// 靴と靴下。実際の足の頂点を測って作る
import * as THREE from 'three';

export function buildFeet(cat, put) {
  cat.updateMatrixWorld(true);
  let paws = [];
  cat.traverse((o) => { if (/paw/i.test(o.name) && !/end|tip/i.test(o.name)) paws.push(o); });
  if (paws.some((o) => o.isBone)) paws = paws.filter((o) => o.isBone);
  // モデル本体の頂点（猫のローカル座標）。付けたアクセサリーは除く
  const points = [];
  cat.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    for (let i = 0; i < o.geometry.attributes.position.count; i++) {
      points.push(cat.worldToLocal(o.localToWorld(o.getVertexPosition(i, new THREE.Vector3()))));
    }
  });
  const ground = points.reduce((m, v) => Math.min(m, v.y), Infinity);
  const measure = (p, y1, y2, back, front) => new THREE.Box3().setFromPoints(points.filter((v) =>
    Math.abs(v.x - p.x) < 0.19 && v.z - p.z > -back && v.z - p.z < front && v.y >= ground + y1 && v.y < ground + y2));

  for (const paw of paws) {
    const p = cat.worldToLocal(paw.getWorldPosition(new THREE.Vector3()));
    const foot = measure(p, 0, 0.17, 0.22, 0.34), leg = measure(p, 0.2, 0.34, 0.2, 0.2);
    if (foot.isEmpty() || leg.isEmpty()) continue;
    const f = foot.getCenter(new THREE.Vector3()), fs = foot.getSize(new THREE.Vector3());
    const l = leg.getCenter(new THREE.Vector3()), ls = leg.getSize(new THREE.Vector3());
    const rx = fs.x / 2 + 0.02, rz = fs.z / 2 + 0.02;
    const lx = ls.x / 2 + 0.025, lz = ls.z / 2 + 0.025;
    const add = (id, g, color, c, y) => put(id, paw.name, g, color, c.x, ground + y, c.z);
    // 足の甲を包む丸い形と、脚を包む筒
    const toe = (k) => new THREE.SphereGeometry(1, 24, 16).scale(rx * k, 0.12 * k, rz * k);
    const tube = (k, h) => new THREE.CylinderGeometry(1, 1, h, 24, 1, true).scale(lx * k, 1, lz * k);
    const disc = (k, h) => new THREE.CylinderGeometry(1, 1, h, 24).scale(rx * k, 1, rz * k);
    const rim = (k) => new THREE.TorusGeometry(1, 0.14, 8, 28).rotateX(Math.PI / 2).scale(lx * k, lx * k, lz * k);

    add('boots', toe(1.15), 0xf2c230, f, 0.085);
    add('boots', disc(1.18, 0.04), 0x8a6210, f, 0.02);
    add('boots', tube(1.18, 0.3), 0xf2c230, l, 0.23);
    add('boots', rim(1.18), 0xffdf69, l, 0.38);

    add('sneakers', toe(1.1), 0xd8433a, f, 0.085);
    add('sneakers', disc(1.15, 0.045), 0xf8f6ee, f, 0.022);
    add('sneakers', rim(1.1), 0xf8f6ee, l, 0.17);

    for (const [id, base, band] of [['sockStripe', 0x2467a8, 0xffffff], ['sockPink', 0xf29ac0, 0xffd5e5], ['sockDots', 0xfff6e8, 0xe9d9bd]]) {
      add(id, toe(1.04), base, f, 0.08);
      add(id, tube(1.02, 0.24), base, l, 0.21);
      add(id, rim(1.02), band, l, 0.33);
      if (id === 'sockStripe') for (const y of [0.18, 0.25]) add(id, tube(1.05, 0.03), band, l, y);
      if (id === 'sockDots') for (let k = 0; k < 8; k++) {
        const a = k * Math.PI / 4;
        put(id, paw.name, new THREE.SphereGeometry(0.018, 8, 6), 0xd8433a,
          l.x + Math.sin(a) * lx * 1.04, ground + 0.18 + (k % 2) * 0.08, l.z + Math.cos(a) * lz * 1.04);
      }
    }
  }
}
