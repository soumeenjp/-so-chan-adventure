
// マンホールの下の地下アスレチック
import * as THREE from 'three';

const MANHOLES = [
  [1.6, -12], [-1.6, 15], [12, 1.9],
  [-15, -1.9], [0.9, 0.8], [28, -1.8], [-1.5, -30]
];

const TOP = 3;
const START = { x: 0, y: TOP, z: 128.8, angle: Math.PI };

// [手前のz, 奥のz, 高さ, 幅]
const PLATFORMS = [
  [130, 127, TOP, 1.8],
  [126.5, 124.5, TOP, 1.4],
  [123.9, 122.4, TOP, 1.4],
  [121.9, 120.4, TOP + 0.7, 1.4],
  [119.9, 115.9, TOP, 1.4],
  [114.4, 110.4, TOP, 1.4],
  [109.95, 109.15, TOP, 0.9],
  [108.7, 107.9, TOP, 0.9],
  [107.45, 106.65, TOP, 0.9],
  [106.2, 103, TOP, 1.4],

  // 最後の足場を短く調整
  [101.3, 99.5, TOP, 2]
];

const BEAMS = [118, 104.6];
const CHECKPOINTS = [128.8, 123.2, 113.8, 105.8];

export function createSewer({
  scene, game, block, surface, teleport, onClear, onExit
}) {

  const mat = (color, extra) =>
    new THREE.MeshStandardMaterial({
      color,
      roughness: 0.9,
      ...extra
    });

  const box = (x, y, z, w, h, d, material) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      material
    );

    m.position.set(x, y, z);
    m.receiveShadow = true;
    scene.add(m);

    return m;
  };

  // 地下の部屋
  box(
    0, 4.25, 114,
    9, 9.5, 37,
    mat(0x3f4a46, { side: THREE.BackSide })
  );

  // 水
  box(
    0, 0, 114,
    8.9, 0.04, 36.9,
    mat(0x2f6f78)
  );

  const stone = mat(0x9a9488);
  const edge = mat(0xd6a53a);
  const wall = mat(0x6d5a52);

  // 足場を設置
  for (const [z1, z2, top, width] of PLATFORMS) {

    const z = (z1 + z2) / 2;
    const d = z1 - z2;

    box(
      0, top - 0.1, z,
      width, 0.2, d,
      stone
    );

    for (const end of [z1 - 0.05, z2 + 0.05]) {
      box(
        0, top + 0.003, end,
        width, 0.005, 0.1,
        edge
      );
    }

    surface(0, z, width, d, top, top, false, top - 0.2);
  }

  // 低い壁
  for (const z of BEAMS) {

    box(
      0, TOP + 1.16, z,
      2.4, 1.7, 0.7,
      wall
    );

    block(0, z, 2.6, 0.7, true, TOP, TOP + 6);
  }

  // ゴールの目印
  box(
    0, TOP + 0.5, 100.1,
    0.5, 0.5, 0.5,
    mat(0xf2c230, { emissive: 0x805d00 })
  );

  // 操作ボタン
  const button = document.createElement('button');

  button.style.cssText =
    'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:4;display:none;padding:12px 18px;border:none;border-radius:10px;font-size:15px;background:#f0e6d2;color:#222;white-space:nowrap;';

  // メッセージ
  const message = document.createElement('div');

  message.style.cssText =
    'position:absolute;left:50%;top:230px;transform:translateX(-50%);z-index:5;display:none;width:min(80%,320px);padding:10px;border-radius:10px;background:rgba(0,0,0,.7);color:#fff;text-align:center;font-size:14px;';

  game.append(button, message);

  let inside = false;
  let back = null;
  let near = null;
  let checkpoint = 0;
  let timer = 0;

  const say = (text) => {
    message.textContent = text;
    message.style.display = 'block';
    timer = 4;
  };

  // 地上に戻る
  function leave() {
    inside = false;
    onExit();
    teleport(back);
  }

  // ボタン操作
  function use() {

    if (inside && near === 'exit') {
      leave();

    } else if (!inside && near) {

      back = {
        x: near[0],
        y: 0,
        z: near[1],
        angle: 0
      };

      inside = true;
      checkpoint = 0;

      teleport(START);

      say(
        '黄色いゴールをめざそう！ 低い壁は「しゃがむ」、大きな穴は「DASH」＋「JUMP」'
      );
    }
  }

  button.addEventListener('click', use);

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyG' && !e.repeat) use();
  });

  // 毎フレーム更新
  function update(delta, p, height, playing) {

    timer -= delta;

    if (timer <= 0 || !playing) {
      message.style.display = 'none';
    }

    near = null;

    // マンホールに近づいたとき
    if (playing && !inside && height < 0.3) {

      near = MANHOLES.find(([x, z]) =>
        Math.hypot(p.x - x, p.z - z) < 0.7
      ) || null;
    }

    if (playing && inside) {

      // チェックポイント
      CHECKPOINTS.forEach((z, i) => {
        if (i > checkpoint && p.z <= z && height > 2.8) {
          checkpoint = i;
        }
      });

      // 水に落ちた場合
      if (height < 1.5) {

        teleport({
          ...START,
          z: CHECKPOINTS[checkpoint]
        });

        say('落ちちゃった！ とちゅうからやり直し');

      // ゴール判定
      } else if (p.z < 101 && height > 2.8) {

        onClear();
        leave();

        say('クリア！ 硬貨を1枚手に入れた');

      // 地上に戻る位置
      } else if (p.z > 128.2) {

        near = 'exit';
      }
    }

    button.textContent = inside
      ? '🪜 地上にもどる'
      : '🕳 マンホールに入る';

    button.style.display = near ? 'block' : 'none';
  }

  function reset() {
    inside = false;
  }

  return {
    update,
    reset
  };
}
