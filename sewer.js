// マンホールの下の地下アスレチック（レベル制）
import * as THREE from 'three';

const MANHOLES = [[1.6, -12], [-1.6, 15], [12, 1.9], [-15, -1.9], [0.9, 0.8], [28, -1.8], [-1.5, -30]];
const TOP = 3;
const START = { x: 0, y: TOP, z: 128.8, angle: Math.PI };
const BEAMS = [118, 104.6];
const CHECKPOINTS = [128.8, 123.2, 113.8, 105.8];
const KEY = 'sochan-sewer-level';

// [手前のz, 奥のz, 高さの差, 幅, 左右の位置, 動く幅]
const LEVELS = [
  { name: 'レベル1 かんたん', reward: 1, water: 0x2f6f78, list: [
    [130, 127, 0, 1.8], [126.6, 124.4, 0, 1.6], [124, 122, 0, 1.6], [121.7, 115.9, 0, 1.6],
    [115.4, 110.4, 0, 1.6], [110, 106.6, 0, 1.4], [106.3, 103, 0, 1.6], [102.5, 98, 0, 2]
  ]},
  { name: 'レベル2 ふつう', reward: 2, water: 0x4a6f3a, list: [
    [130, 127, 0, 1.8], [126.5, 124.5, 0, 1.4], [123.9, 122.4, 0, 1.4], [121.9, 120.4, 0.6, 1.4], [119.9, 115.9, 0, 1.4],
    [114.6, 110.4, 0, 1.4], [109.9, 108.9, 0, 1.1], [108.6, 107.6, 0, 1.1], [107.3, 106.3, 0, 1.1], [106.2, 103, 0, 1.4], [101.6, 98, 0, 2]
  ]},
  { name: 'レベル3 むずかしい', reward: 3, water: 0x7a3530, list: [
    [130, 127, 0, 1.6], [126.4, 125.2, 0.3, 0.9, 0.6], [124.6, 122.4, 0, 1], [121.8, 120.6, 0, 1.1, 0, 0.9], [119.9, 115.9, 0, 0.9],
    [114.8, 113, 0, 0.9], [112.3, 111.2, 0, 1, 0, 1], [110.5, 109.4, 0.3, 0.9, -0.6], [108.7, 107.6, 0.6, 0.9, 0.5], [106.6, 103, 0, 0.9],
    [101.8, 100.6, 0, 1, 0, 1.1], [100, 98, 0, 1.6]
  ]},
  { name: 'レベル4 とてもむずかしい', reward: 4, water: 0x5a3a7a, list: [
    [130, 127, 0, 1.4], [126.2, 124.6, 0.3, 1, -0.5], [123.9, 122.3, 0, 1], [121.4, 120, 0.6, 0.9, 0.6, 0.8],
    [119.4, 116.8, 0, 0.9, -0.6], [115.6, 114.2, 0.3, 0.8, 0.5], [112.8, 111.4, 0, 0.8, -0.4, 0.9],
    [110.6, 109.2, 0, 0.8, 0.7, 1], [108.4, 107.2, 0.6, 0.8, 0], [106.4, 103.2, 0, 0.8, 0],
    [102.2, 100.8, 0, 1, 0, 0.6], [100.2, 98, 0, 1.6]
  ]},
  { name: 'レベル5 さいきょう', reward: 5, water: 0x2a2a2a, list: [
    [130, 127, 0, 1.3], [126.4, 124.8, 0.4, 0.9, 0.7, 0.9], [124, 122.4, 0, 0.9, -0.6], [121.8, 120.4, 0.7, 0.8, 0.2],
    [119.6, 116.4, 0, 0.8, -0.8, 1.1], [115.4, 113.8, 0.2, 0.8, 0.8], [113, 111.6, 0.6, 0.7, -0.2, 0.7],
    [110.6, 109.2, 0, 0.7, 0.8, 0.9], [108.4, 107.2, 0.4, 0.7, -0.8], [106.6, 103.2, 0.6, 0.8, 0],
    [102.4, 101, 0, 0.9, 0.7, 1], [100.6, 98, 0, 1.2, -0.2]
  ]}
];

export function createSewer({ scene, game, block, surface, teleport, onClear, onExit }) {
  const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra });
  const stage = new THREE.Group();
  stage.visible = false;
  scene.add(stage);
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const box = (x, y, z, w, h, d, material) => {
    const m = new THREE.Mesh(unit, material);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.receiveShadow = true;
    stage.add(m);
    return m;
  };

  box(0, 4.25, 114, 9, 9.5, 37, mat(0x3f4a46, { side: THREE.BackSide }));
  const water = box(0, 0, 114, 8.9, 0.04, 36.9, mat(0x2f6f78));
  const stone = mat(0x9a9488), moving = mat(0xb98a5c), edge = mat(0xd6a53a);

  const slots = Array.from({ length: Math.max(...LEVELS.map((l) => l.list.length)) }, () => ({
    mesh: box(0, 0, 0, 1, 0.2, 1, stone),
    lines: [box(0, 0, 0, 1, 0.01, 0.1, edge), box(0, 0, 0, 1, 0.01, 0.1, edge)],
    area: surface(0, -500, 0.1, 0.1, 0),
    x: 0,
    data: null
  }));

  function place(slot, x) {
    const [z1, z2, rise, width] = slot.data;
    const top = TOP + rise;
    slot.x = x;
    slot.mesh.position.set(x, top - 0.1, (z1 + z2) / 2);
    slot.mesh.scale.set(width, 0.2, z1 - z2);
    slot.lines.forEach((line, i) => {
      line.position.set(x, top + 0.006, i ? z2 + 0.05 : z1 - 0.05);
      line.scale.x = width;
    });
    Object.assign(slot.area, {
      x1: x - width / 2,
      x2: x + width / 2,
      z1: z2,
      z2: z1,
      y: top,
      y2: top,
      base: top - 0.2
    });
  }

  let level = 0;

  function build(n) {
    level = n;
    water.material.color.set(LEVELS[n].water);
    slots.forEach((slot, i) => {
      slot.data = LEVELS[n].list[i] || null;
      slot.mesh.visible = slot.lines[0].visible = slot.lines[1].visible = !!slot.data;
      if (!slot.data) {
        Object.assign(slot.area, { z1: -501, z2: -500, y: 0, y2: 0 });
        return;
      }
      slot.mesh.material = slot.data[5] ? moving : stone;
      place(slot, slot.data[4] || 0);
    });
  }

  const beams = BEAMS.map((z) => {
    const material = mat(0x6d5a52, { transparent: true });
    box(0, TOP + 1.16, z, 2.4, 1.7, 0.7, material);
    block(0, z, 2.6, 0.7, true, TOP, TOP + 6);
    return { z, material };
  });

  box(0, TOP + 0.5, 98.6, 0.5, 0.5, 0.5, mat(0xf2c230, { emissive: 0x805d00 }));

  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };

  const BUTTON = 'border:none;border-radius:12px;padding:12px 18px;margin:5px;font-size:15px;';
  const button = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;');
  const message = make('div', game, 'position:absolute;left:50%;top:230px;transform:translateX(-50%);z-index:5;display:none;width:min(80%,320px);padding:10px;border-radius:10px;background:rgba(0,0,0,.7);color:#fff;text-align:center;font-size:14px;');
  const menu = make('div', game, 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:11;display:none;flex-direction:column;width:min(84%,300px);padding:14px;border-radius:16px;background:rgba(0,0,0,.85);color:#fff;text-align:center;');

  let inside = false, back = null, near = null, checkpoint = null, timer = 0, time = 0;

  const say = (text) => {
    message.textContent = text;
    message.style.display = 'block';
    timer = 4;
  };

  const unlocked = () => {
    try {
      return Number(localStorage.getItem(KEY)) || 0;
    } catch {
      return 0;
    }
  };

  function enter(n) {
    menu.style.display = 'none';
    build(n);
    inside = true;
    stage.visible = true;
    checkpoint = null;
    teleport(START);
    say(`${LEVELS[n].name}　クリアで⭐${LEVELS[n].reward}`);
  }

  function choose() {
    menu.replaceChildren();
    make('p', menu, 'margin-bottom:6px;', '地下アスレチック');
    LEVELS.forEach((l, i) => {
      const locked = i > unlocked();
      const b = make('button', menu, BUTTON, locked ? `🔒 ${l.name}` : `${l.name}　⭐${l.reward}`);
      b.disabled = locked;
      b.addEventListener('click', () => enter(i));
    });
    make('button', menu, BUTTON, 'やめる').addEventListener('click', () => {
      menu.style.display = 'none';
    });
    menu.style.display = 'flex';
  }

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
      choose();
    }
  }

  button.addEventListener('click', use);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyG' && !e.repeat) use();
  });

  function update(delta, p, height, playing) {
    timer -= delta;
    time += delta;
    if (timer <= 0 || !playing) message.style.display = 'none';

    for (const slot of slots) {
      const amp = slot.data?.[5];
      if (!inside || !amp) continue;
      const riding = Math.abs(height - slot.area.y) < 0.1 &&
        p.z > slot.area.z1 - 0.1 &&
        p.z < slot.area.z2 + 0.1 &&
        Math.abs(p.x - slot.x) < slot.data[3] / 2 + 0.1;
      const x = Math.sin(time * 1.3 + slot.data[0]) * amp;
      if (riding) p.x += x - slot.x;
      place(slot, x);
    }

    for (const { z, material } of beams) {
      const passed = inside && p.z < z - 0.4;
      material.opacity = passed ? 0.18 : 1;
      material.depthWrite = !passed;
    }

    near = null;

    if (playing && !inside && height < 0.3) {
      near = MANHOLES.find(([x, z]) => Math.hypot(p.x - x, p.z - z) < 0.7) || null;
    }

    if (!near && !inside) menu.style.display = 'none';

    if (playing && inside) {
      // 最後に乗った動かない足場をチェックポイントにする
      for (const s of slots) {
        if (
          s.data &&
          !s.data[5] &&
          Math.abs(height - s.area.y) < 0.05 &&
          p.z > s.area.z1 &&
          p.z < s.area.z2 &&
          Math.abs(p.x - s.x) < s.data[3] / 2
        ) {
          checkpoint = {
            x: s.x,
            y: s.area.y,
            z: (s.area.z1 + s.area.z2) / 2
          };
        }
      }

      if (height < 1.5) {
        teleport({ ...START, ...checkpoint });
        say('落ちちゃった！ とちゅうからやり直し');
      } else if (p.z < 99.6 && height > 2.8) {
        const { reward } = LEVELS[level];
        for (let i = 0; i < reward; i++) onClear();
        try {
          localStorage.setItem(KEY, Math.max(unlocked(), level + 1));
        } catch {
          /* 保存できない */
        }
        leave();
        say(`クリア！ ⭐メダルを${reward}枚手に入れた`);
      } else if (p.z > 128.2) {
        near = 'exit';
      }
    }

    button.textContent = inside ? '🪜 地上にもどる' : '🕳 マンホールに入る';
    button.style.display = near ? 'block' : 'none';
  }

  function reset() {
    inside = false;
    stage.visible = false;
    menu.style.display = 'none';
  }

  return { update, reset };
}
