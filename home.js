// 自宅の目印: 門のアーチ
import * as THREE from 'three';
import { block } from './map.js';

const GATE = { x: -8.45, z: -6.6 };

export function createHome({ scene }) {
  const label = (text, w, h, bg) => {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const t = c.getContext('2d');
    t.fillStyle = bg; t.beginPath(); t.roundRect(0, 0, w, h, 30); t.fill();
    t.fillStyle = '#fff'; t.font = 'bold 54px sans-serif';
    t.textAlign = 'center'; t.textBaseline = 'middle';
    t.fillText(text, w / 2, h / 2);
    const texture = new THREE.CanvasTexture(c);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };
  const add = (geometry, color, x, y, z) => {
    const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color }));
    m.position.set(x, y, z);
    m.castShadow = true;
    scene.add(m);
    return m;
  };
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.14, 1.9, 0.14), 0x8a3b2f, GATE.x + s * 0.85, 0.95, GATE.z);
    block(GATE.x + s * 0.85, GATE.z, 0.14, 0.14);
    add(new THREE.SphereGeometry(0.1, 12, 8), 0xffd27a, GATE.x + s * 0.85, 2.35, GATE.z).material.emissive.set(0xffb340);
  }
  const board = add(new THREE.BoxGeometry(1.85, 0.42, 0.08), 0xffffff, GATE.x, 2.05, GATE.z);
  board.material.map = label('🐾 そうちゃんの家', 512, 116, '#a8432f');
  function update() {}                          // 方向の案内は地図（worldmap.js）へ移動
  return { update };
}
