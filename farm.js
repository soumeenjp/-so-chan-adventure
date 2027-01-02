// 田舎ステージ（高さ60に作る）: 畑、料理、八百屋で販売
import * as THREE from 'three';
import { block, surface } from './map.js';
import { crop, buildCountry } from './farmscene.js';

const Y = 60, KEY = 'sochan-farm';
const CROPS = {
  komatsuna: { name: 'こまつな', icon: '🥬', seed: 1, sell: 3, sec: 60, color: 0x4f9a3f },
  carrot: { name: 'にんじん', icon: '🥕', seed: 2, sell: 6, sec: 150, color: 0xf08a3c },
  tomato: { name: 'トマト', icon: '🍅', seed: 3, sell: 10, sec: 300, color: 0xe0433a },
  pumpkin: { name: 'かぼちゃ', icon: '🎃', seed: 5, sell: 20, sec: 600, color: 0xd9822b },
  bean: { name: '豆', icon: '🫘', seed: 2, sell: 7, sec: 180, color: 0x6fb556 },
  potato: { name: 'じゃがいも', icon: '🥔', seed: 3, sell: 9, sec: 240, color: 0xc9a46a },
  onion: { name: '玉ねぎ', icon: '🧅', seed: 3, sell: 11, sec: 360, color: 0xd9a04a },
};

const RECIPES = [
  ['おひたし', '🥗', { komatsuna: 2 }],
  ['にんじんしりしり', '🍳', { carrot: 2 }],
  ['トマトスープ', '🍲', { tomato: 2, carrot: 1 }],
  ['かぼちゃの煮物', '🍛', { pumpkin: 1, carrot: 1 }],
  ['田舎の定食', '🍱', { komatsuna: 1, tomato: 1, pumpkin: 1 }],
];

const KITCHEN = { x: -16.4, z: -15.4 };
const GREENGROCER = { x: -41, z: 5.8 };

export function createFarm({ scene, game, teleport, onOpen, spend, addCoins, achieve }) {
  let save = { plots: Array(12).fill(null), stock: {}, got: {} };

  try {
    save = { ...save, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    /* 保存なし */
  }

  const store = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(save));
    } catch {
      /* 保存できない */
    }
  };

  const materials = {};
  const mat = (color) => materials[color] ||= new THREE.MeshStandardMaterial({
    color,
    roughness: 0.85
  });

  const mesh = (parent, geometry, color, x, y, z) => {
    const m = new THREE.Mesh(geometry, mat(color));
    m.position.set(x, y, z);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const stage = new THREE.Group();
  stage.position.y = Y;
  stage.visible = false;
  scene.add(stage);

  const box = (w, h, d, color, x, y, z, parent = stage) =>
    mesh(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z);

  const rod = (r1, r2, h, color, x, y, z, parent = stage) =>
    mesh(parent, new THREE.CylinderGeometry(r1, r2, h, 12), color, x, y, z);

  const ball = (r, color, x, y, z, parent = stage) =>
    mesh(parent, new THREE.SphereGeometry(r, 12, 9), color, x, y, z);

  const cone = (r, h, color, x, y, z, n = 12) =>
    mesh(stage, new THREE.ConeGeometry(r, h, n), color, x, y, z);

  const wall = (x, z, w, d) =>
    block(x, z, w, d, false, Y - 1, Y + 6);

  // ===== 田舎の風景を生成 =====
  const wheel = buildCountry(stage);

  // ===== 畑 =====
  const plots = save.plots.map((_, i) => {
    const x = -6 + (i % 3) * 1.6;
    const z = 108.5 + Math.floor(i / 3) * 2.2;

    box(1.3, 0.09, 1.6, 0x6b4a32, x, 0.045, z);

    for (const dx of [-0.35, 0.35]) {
      box(0.3, 0.05, 1.5, 0x7d5a3c, x + dx, 0.1, z);
    }

    return { x, z, plants: null, shown: '' };
  });

  function grow(i) {
    const plot = plots[i];
    const data = save.plots[i];

    let sprinkler = false;
    try { sprinkler = !!JSON.parse(localStorage.getItem('sochan-mine-effects'))?.sprinkler; } catch { /* 効果なし */ }
    const rate = data
      ? Math.min(1, (Date.now() - data.at) / (CROPS[data.id].sec * 1000) * (sprinkler ? 2 : 1))
      : 0;

    const state = data ? `${data.id}${Math.floor(rate * 3)}` : '';

    if (state === plot.shown) return rate;

    plot.shown = state;

    if (plot.plants) {
      stage.remove(plot.plants);
      plot.plants.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
    }

    plot.plants = null;

    if (!data) return 0;

    const g = plot.plants = new THREE.Group();
    g.position.set(plot.x, 0.122, plot.z);
    stage.add(g);

    crop(g, data.id, Math.floor(rate * 3));

    return rate;
  }

  // ===== 画面 =====
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };

  const BUTTON = 'border:none;border-radius:12px;padding:11px 16px;margin:4px;font-size:14px;white-space:pre-line;';

  const action = make(
    'button',
    game,
    BUTTON + 'position:absolute;left:50%;bottom:225px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;'
  );

  const overlay = make(
    'div',
    game,
    'position:absolute;inset:0;z-index:9;display:none;overflow-y:auto;background:rgba(16,24,40,.95);color:#fff;text-align:center;padding:70px 14px 24px;touch-action:pan-y;'
  );

  const note = make(
    'div',
    game,
    'position:absolute;left:50%;top:230px;transform:translateX(-50%);z-index:12;display:none;width:min(80%,300px);padding:10px;background:rgba(0,0,0,.7);color:#fff;text-align:center;border-radius:14px;'
  );

  const fade = make(
    'div',
    game,
    'position:absolute;inset:0;z-index:12;display:none;align-items:center;justify-content:center;background:#2f4a2a;color:#fff;font-size:20px;'
  );

  let near = null;
  let open = false;
  let ride = null;
  let timer = 0;
  let moved = false;
  let noteTime = 0;

  const say = (text) => {
    note.textContent = text;
    note.style.display = 'block';
    noteTime = 3;
  };

  const close = () => {
    open = false;
    overlay.style.display = 'none';
  };

  function panel(title) {
    open = true;
    onOpen();

    overlay.style.display = 'block';
    overlay.replaceChildren();

    make('h2', overlay, 'margin-bottom:10px;', title);

    make(
      'p',
      overlay,
      'margin-bottom:8px;',
      Object.entries(CROPS)
        .map(([id, c]) => `${c.icon}${save.stock[id] || 0}`)
        .join('　')
    );
  }

  const button = (label, run, disabled) => {
    const b = make('button', make('div', overlay, ''), BUTTON, label);
    b.disabled = !!disabled;
    b.addEventListener('click', run);
  };

  function seeds(i) {
    panel('種をまく');

    for (const [id, c] of Object.entries(CROPS)) {
      button(
        `${c.icon} ${c.name}　🪙${c.seed}（${c.sec / 60}分で収穫）`,
        () => {
          if (!spend(c.seed)) {
            say('コインが足りないよ');
            return;
          }

          save.plots[i] = { id, at: Date.now() };
          store();
          close();
          say(`${c.name}の種をまいた`);
        }
      );
    }

    button('やめる', close);
  }

  function kitchen(message = '何を作る？') {
    panel('🍳 キッチン');

    make('p', overlay, 'margin:8px;', message);

    for (const [name, icon, need] of RECIPES) {
      const list = Object.entries(need);

      button(
        `${icon} ${name}（${list.map(([id, n]) => CROPS[id].icon + n).join(' ')}）`,
        () => {
          for (const [id, n] of list) {
            save.stock[id] -= n;
          }

          store();
          achieve('cook');
          kitchen(`${icon} ${name}ができた！ いただきます 😋`);
        },
        list.some(([id, n]) => (save.stock[id] || 0) < n)
      );
    }

    button('とじる', close);
  }

  function market(message = '野菜を買い取るよ！') {
    panel('🥕 八百屋');

    make('p', overlay, 'margin:8px;', message);

    for (const [id, c] of Object.entries(CROPS)) {
      const n = save.stock[id] || 0;

      if (n) {
        button(
          `${c.icon} ${c.name} ×${n}　ぜんぶ売る 🪙${n * c.sell}`,
          () => {
            save.stock[id] = 0;
            store();
            addCoins(n * c.sell);
            achieve('vegSale');
            market(`${n * c.sell}コインで買い取ったよ`);
          }
        );
      }
    }

    button('とじる', close);
  }

  function use() {
    if (!near || open || ride) return;

    if (near === 'toFarm' || near === 'toTown') {
      ride = near;
      timer = 0;
      moved = false;
      onOpen();

      fade.textContent = ride === 'toFarm'
        ? '🚃 ガタンゴトン… 田舎へ'
        : '🚃 ガタンゴトン… 街へ';

      fade.style.display = 'flex';

    } else if (near === 'kitchen') {
      kitchen();

    } else if (near === 'market') {
      market();

    } else {
      const i = near.plot;
      const data = save.plots[i];

      if (!data) {
        seeds(i);
        return;
      }

      if (grow(i) < 1) {
        say(`${CROPS[data.id].name}はあと${Math.ceil(CROPS[data.id].sec - (Date.now() - data.at) / 1000)}秒`);
        return;
      }

      save.stock[data.id] = (save.stock[data.id] || 0) + 2;
      save.got[data.id] = true;
      save.plots[i] = null;

      store();
      achieve('harvest');

      if (Object.keys(save.got).length >= Object.keys(CROPS).length) {
        achieve('allCrop');
      }

      say(`${CROPS[data.id].name}を2つ収穫した！`);
    }
  }

  action.addEventListener('click', use);

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyG' && !e.repeat) use();
  });

  const at = (p, spot, r) =>
    Math.hypot(p.x - spot.x, p.z - spot.z) < r;

  function update(delta, p, height, playing) {
    noteTime -= delta;

    if (noteTime <= 0) {
      note.style.display = 'none';
    }

    stage.visible = height > 50 && height < 70;

    if (stage.visible) {
      wheel.rotation.z += delta * 0.8;
      plots.forEach((_, i) => grow(i));
      achieve('farmTrip');
    }

    if (ride) {
      timer += delta;

      if (timer > 1 && !moved) {
        moved = true;

        teleport(
          ride === 'toFarm'
            ? { x: 0, y: Y + 0.3, z: 102.4, angle: 0 }
            : { x: 18, y: 0.3, z: -21.1, angle: 0 }
        );
      }

      if (timer > 2.2) {
        ride = null;
        fade.style.display = 'none';
      }
    }

    near = null;
    let label = '';

    if (playing && !open && !ride) {
      if (stage.visible) {
        const i = plots.findIndex(
          (q) => Math.abs(p.x - q.x) < 0.75 &&
                 Math.abs(p.z - q.z) < 0.9
        );

        if (p.z < 101.8) {
          near = 'toTown';
          label = '🚃 電車で街へもどる';

        } else if (i >= 0) {
          near = { plot: i };

          const data = save.plots[i];

          label = !data
            ? '🌱 種をまく'
            : grow(i) >= 1
              ? `🧺 ${CROPS[data.id].name}を収穫`
              : '👀 育ちぐあいを見る';
        }

      } else if (
        p.z < -20.8 &&
        p.z > -22.8 &&
        Math.abs(p.x - 18) < 10 &&
        height < 0.6
      ) {
        near = 'toFarm';
        label = '🚃 電車で田舎へ行く';

      } else if (
        height < 0.5 &&
        at(p, GREENGROCER, 1.6)
      ) {
        near = 'market';
        label = '🥕 野菜を売る';
      }
    }

    // 駅の移動ボタンは train.js の共通メニューに一本化する
    action.style.display = near && near !== 'toFarm' && near !== 'toTown' ? 'block' : 'none';

    if (near && near !== 'toFarm' && near !== 'toTown') {
      action.textContent = label;
    }
  }

  return {
    update,
    isActive: () => open || ride !== null,
    count: (id) => save.stock[id] || 0,
    use: (id, n) => {
      save.stock[id] -= n;
      store();
    }
  };
}
