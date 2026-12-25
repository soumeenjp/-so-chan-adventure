// マンホールの下の地下アスレチック
import * as THREE from 'three';

const MANHOLES = [[1.6, -12], [-1.6, 15], [12, 1.9], [-15, -1.9], [0.9, 0.8], [28, -1.8], [-1.5, -30]];
const TOP = 3;                                   // 足場の高さ（下は水）
const START = { x: 0, y: TOP, z: 128.8, angle: Math.PI };
// [手前のz, 奥のz, 高さ, 幅]
const PLATFORMS = [
  [130, 127, TOP, 1.8], [126.5, 124.5, TOP, 1.4], [123.9, 122.4, TOP, 1.4],
  [121.9, 120.4, TOP + 0.7, 1.4],                // ジャンプで上る
  [119.9, 115.9, TOP, 1.4],                      // しゃがむ
  [114.6, 110.4, TOP, 1.4],                      // 手前の穴はダッシュジャンプ
  [109.9, 108.9, TOP, 1.1], [108.6, 107.6, TOP, 1.1], [107.3, 106.3, TOP, 1.1],
  [106.2, 103, TOP, 1.4],                        // しゃがむ
  [101.6, 98, TOP, 2],                           // ゴール（手前はダッシュジャンプ）
];
const BEAMS = [118, 104.6];                      // 低い壁の位置
const CHECKPOINTS = [128.8, 123.2, 113.8, 105.8];

export function createSewer({ scene, game, block, surface, teleport, onClear, onExit }) {
  const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra });
  const stage = new THREE.Group();               // 地下はまとめて、入った時だけ表示
  stage.visible = false;
  scene.add(stage);
  const box = (x, y, z, w, h, d, material) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    stage.add(m);
    return m;
  };
  box(0, 4.25, 114, 9, 9.5, 37, mat(0x3f4a46, { side: THREE.BackSide }));   // 地下の部屋
  box(0, 0, 114, 8.9, 0.04, 36.9, mat(0x2f6f78));                           // 水
  const stone = mat(0x9a9488), edge = mat(0xd6a53a);
  for (const [z1, z2, top, width] of PLATFORMS) {
    const z = (z1 + z2) / 2, d = z1 - z2;
    box(0, top - 0.1, z, width, 0.2, d, stone);
    for (const end of [z1 - 0.05, z2 + 0.05]) box(0, top + 0.003, end, width, 0.005, 0.1, edge);
    surface(0, z, width, d, top, top, false, top - 0.2);
  }
  const beams = BEAMS.map((z) => {              // 壁ごとに別の素材（透けさせるため）
    const material = mat(0x6d5a52, { transparent: true });
    box(0, TOP + 1.16, z, 2.4, 1.7, 0.7, material);
    block(0, z, 2.6, 0.7, true, TOP, TOP + 6);   // しゃがんでいる時だけ通れる
    return { z, material };
  });
  box(0, TOP + 0.5, 98.6, 0.5, 0.5, 0.5, mat(0xf2c230, { emissive: 0x805d00 }));  // ゴールの目印

  const button = document.createElement('button');
  button.style.cssText = 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;padding:12px 18px;border:none;border-radius:10px;font-size:15px;background:#f0e6d2;color:#222;white-space:nowrap;';
  const message = document.createElement('div');
  message.style.cssText = 'position:absolute;left:50%;top:230px;transform:translateX(-50%);z-index:5;display:none;width:min(80%,320px);padding:10px;border-radius:10px;background:rgba(0,0,0,.7);color:#fff;text-align:center;font-size:14px;';
  game.append(button, message);

  let inside = false;
  let back = null;                               // 地上にもどる場所
  let near = null;
  let checkpoint = 0;
  let timer = 0;
  const say = (text) => {
    message.textContent = text;
    message.style.display = 'block';
    timer = 4;
  };

  function leave() {
    inside = false;
    stage.visible = false;
    onExit();
    teleport(back);
  }
  function use() {
    if (inside && near === 'exit') leave();
    else if (!inside && near) {
      back = { x: near[0], y: 0, z: near[1], angle: 0 };
      inside = true;
      stage.visible = true;
      checkpoint = 0;
      teleport(START);
      say('黄色いゴールをめざそう！ 低い壁は「しゃがむ」、大きな穴は「DASH」＋「JUMP」');
    }
  }
  button.addEventListener('click', use);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) use(); });

  function update(delta, p, height, playing) {
    timer -= delta;
    if (timer <= 0 || !playing) message.style.display = 'none';
    for (const { z, material } of beams) {       // 抜けた壁は透ける
      const passed = inside && p.z < z - 0.4;
      material.opacity = passed ? 0.18 : 1;
      material.depthWrite = !passed;
    }
    near = null;
    if (playing && !inside && height < 0.3) {
      near = MANHOLES.find(([x, z]) => Math.hypot(p.x - x, p.z - z) < 0.7) || null;
    }
    if (playing && inside) {
      CHECKPOINTS.forEach((z, i) => { if (i > checkpoint && p.z <= z && height > 2.8) checkpoint = i; });
      if (height < 1.5) {                        // 水に落ちた
        teleport({ ...START, z: CHECKPOINTS[checkpoint] });
        say('落ちちゃった！ とちゅうからやり直し');
      } else if (p.z < 99.6 && height > 2.8) {
        onClear();
        leave();
        say('クリア！ お魚を1匹手に入れた');
      } else if (p.z > 128.2) near = 'exit';
    }
    button.textContent = inside ? '🪜 地上にもどる' : '🕳 マンホールに入る';
    button.style.display = near ? 'block' : 'none';
  }

  function reset() { inside = false; stage.visible = false; }
  return { update, reset };
}
