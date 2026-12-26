// 自宅の目印: 門のアーチ、屋根の上のマーク、方向の案内
import * as THREE from 'three';
import { block } from './map.js';

const GATE = { x: -8.45, z: -6.6 };

export function createHome({ scene, game, camera }) {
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
  const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: label('🏠 おうち ▼', 384, 120, '#e8842f') }));
  marker.scale.set(3.2, 1, 1);
  scene.add(marker);

  const hud = document.createElement('div');
  hud.style.cssText = 'position:absolute;left:50%;top:68px;transform:translateX(-50%);z-index:4;display:none;padding:4px 10px;border-radius:14px;background:rgba(0,0,0,.6);color:#fff;font-size:13px;white-space:nowrap;pointer-events:none;';
  game.appendChild(hud);
  const forward = new THREE.Vector3();
  let time = 0;

  function update(delta, p, playing) {
    time += delta;
    marker.position.set(-13, 8.6 + Math.sin(time * 2) * 0.25, -12.5);
    const dx = GATE.x - p.x, dz = GATE.z - p.z, far = Math.hypot(dx, dz);
    hud.style.display = playing && far > 9 && p.z < 90 ? 'block' : 'none';
    camera.getWorldDirection(forward);
    const angle = Math.atan2(forward.x * dz - forward.z * dx, forward.x * dx + forward.z * dz);
    const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(Math.round(angle / (Math.PI / 4)) + 8) % 8];
    hud.textContent = `🏠 おうち ${arrow} ${Math.round(far)}m`;
  }
  return { update };
}
