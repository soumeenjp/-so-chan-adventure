// パソコン・ゲーム機: 買い物と2Dミニゲーム
import * as THREE from 'three';
import { createShopUI } from './pcui.js';

const ITEMS = [
  { id: 'collar', name: '赤いくびわ', price: 30, slot: 'neck' },
  { id: 'gemcollar', name: '豪華な宝石の首飾り', price: 0, slot: 'neck' },
  { id: 'bell', name: '金のすず', price: 45, slot: 'bell' },
  { id: 'ribbon', name: 'ピンクのリボン', price: 60, slot: 'ear' },
  { id: 'glasses', name: 'まるめがね', price: 80, slot: 'eyes' },
  { id: 'hat', name: 'むぎわら帽子', price: 100, slot: 'head' },
];

// そうちゃんマートのレジで、お魚を使って買う
const KOKA_ITEMS = [
  { id: 'bandana', name: '青いバンダナ', price: 1, slot: 'front' },
  { id: 'shades', name: 'サングラス', price: 2, slot: 'eyes' },
  { id: 'cape', name: '赤いマント', price: 3, slot: 'back' },
  { id: 'crown', name: '金の王冠', price: 5, slot: 'head' },
  { id: 'mustache', name: 'ちょびひげ', price: 2, slot: 'face' },
  { id: 'bowtie', name: '蝶ネクタイ', price: 3, slot: 'chest' },
  { id: 'halo', name: '天使の輪', price: 4, slot: 'halo' },
  { id: 'wings', name: '天使の羽', price: 8, slot: 'wings' },
];

const ALL = [...ITEMS, ...KOKA_ITEMS];
const REGISTER = { x: 9.2, z: -9.4 };

const FOODS = [
  { id: 'kibble', name: 'カリカリ', price: 3, color: 0x9a6232 },
  { id: 'tuna', name: 'まぐろ缶', price: 8, color: 0xc96a6a },
  { id: 'treat', name: 'とくせいごはん', price: 15, color: 0xf0c04a },
];

const DRESSER = { x: -13.4, z: -15.4 };
const SPOTS = [
  { x: -9.4, z: -8.8 },
  { x: -8.1, z: -11.7 }
];

const SAVE_KEY = 'sochan-save';

export function createPC(game, onOpen, achieve = () => {}) {

  // ===== 保存データ =====
  let save = {
    coins: 10,
    koka: 0,
    food: {},
    owned: [],
    on: [],
    outfits: [null, null, null, null]
  };

  try {
    save = { ...save, ...JSON.parse(localStorage.getItem(SAVE_KEY)) };
  } catch {
    /* 保存なし */
  }
  // そうちゃんマートのキッチン用品・食材（旧セーブにも対応）
  save.kitchen ||= {};

  // 画面の上に、コインと硬貨をいつも表示
  const hud = document.createElement('div');

  hud.style.cssText =
    'position:absolute;left:50%;top:16px;transform:translateX(-50%);z-index:10;padding:6px 10px;border-radius:16px;background:rgba(0,0,0,.6);color:#fff;font-size:13px;white-space:pre;text-align:center;pointer-events:none;';

  game.appendChild(hud);

  const showMoney = () => {
    hud.textContent = `🪙 コイン ${save.coins}\n⭐ メダル ${save.koka}`;
  };

  showMoney();
  hud.style.display = 'none';
  const setHudVisible = (visible) => { hud.style.display = visible ? 'block' : 'none'; };

  const store = () => {
    showMoney();

    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      /* 保存できない */
    }
  };

  // ===== アクセサリー =====
  const models = {};

  const refresh = () => {
    for (const id in models) {
      for (const part of models[id]) {
        part.visible = save.on.includes(id);
      }
    }
  };

  function dressUp(cat, target = models) {
    // モデル読み込み直後（大きさを変える前）に呼ぶ
    cat.updateMatrixWorld(true);

    const make = (id, bone, geometry, color, x, y, z, extra) => {
      const mesh = new THREE.Mesh(
        geometry,
        new THREE.MeshStandardMaterial({
          color,
          roughness: 0.5,
          ...extra
        })
      );

      mesh.position.set(x, y, z);
      cat.add(mesh);
      cat.updateMatrixWorld(true);

      (cat.getObjectByName(bone) || cat).attach(mesh);

      (target[id] ||= []).push(mesh);

      return mesh;
    };

    const axis = new THREE.Vector3(0, 0.32, 0.27).normalize();

    const ring = new THREE.TorusGeometry(0.285, 0.035, 8, 32)
      .applyQuaternion(
        new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 0, 1),
          axis
        )
      );

    make('collar', 'neck', ring, 0xc8323c, 0, 1.25, 0.6);
    const gemRing = new THREE.TorusGeometry(0.31, 0.045, 10, 40).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1), axis));
    make('gemcollar', 'neck', gemRing, 0xf2c230, 0, 1.25, 0.6, { metalness: 0.8, roughness: 0.2 });
    for (let i=0;i<7;i++) { const a=i/7*Math.PI*2; make('gemcollar','neck',new THREE.OctahedronGeometry(0.055),[0xe52c4b,0x267de0,0x25a86a][i%3],Math.sin(a)*0.31,1.25+Math.cos(a)*0.31,0.6,{emissive:0x241020,roughness:0.12}); }

    make(
      'bell',
      'neck',
      new THREE.SphereGeometry(0.075, 16, 12),
      0xf2c230,
      0,
      1.04,
      0.86
    );

    for (const s of [-1, 1]) {
      const wing = new THREE.ConeGeometry(0.09, 0.17, 12)
        .rotateZ(s * Math.PI / 2);

      make('ribbon', 'head', wing, 0xf07aa8,
        0.25 + s * 0.08, 1.82, 1.1);

      make(
        'glasses',
        'head',
        new THREE.TorusGeometry(0.11, 0.016, 8, 24),
        0x333844,
        s * 0.155,
        1.56,
        1.25
      );
    }

    make(
      'ribbon',
      'head',
      new THREE.SphereGeometry(0.045, 12, 8),
      0xd9588a,
      0.25,
      1.82,
      1.1
    );

    make(
      'glasses',
      'head',
      new THREE.BoxGeometry(0.1, 0.018, 0.018),
      0x333844,
      0,
      1.57,
      1.25
    );

    make(
      'hat',
      'head',
      new THREE.CylinderGeometry(0.33, 0.33, 0.03, 24),
      0xe2c477,
      0,
      1.84,
      0.85
    );

    make(
      'hat',
      'head',
      new THREE.CylinderGeometry(0.17, 0.2, 0.18, 24),
      0xe2c477,
      0,
      1.94,
      0.85
    );

    make(
      'hat',
      'head',
      new THREE.CylinderGeometry(0.205, 0.205, 0.05, 24),
      0xc8323c,
      0,
      1.88,
      0.85
    );

    // ----- お魚で交換するアクセサリー -----
    const GOLD = {
      metalness: 0.45,
      roughness: 0.25,
      emissive: 0x3a2800
    };

    const tube = (points, r) => new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        points.map((p) => new THREE.Vector3(...p))
      ),
      24,
      r,
      8
    );

    // u, v (0〜1) から布の形を作る
    const cloth = (fn, nu, nv) => {
      const g = new THREE.PlaneGeometry(1, 1, nu, nv);
      const p = g.attributes.position;

      for (let i = 0; i < p.count; i++) {
        p.setXYZ(
          i,
          ...fn(p.getX(i) + 0.5, 0.5 - p.getY(i))
        );
      }

      g.computeVertexNormals();

      return g;
    };

    const both = { side: THREE.DoubleSide };

    // 水玉バンダナ
    const flap = (u, v) => {
      const x = (u - 0.5) * 0.5 * (1 - v);

      return [
        x,
        1.13 - v * 0.34,
        0.945 - v * 0.14 - x * x * 1.6
      ];
    };

    make(
      'bandana',
      'neck',
      cloth(flap, 16, 10),
      0x2f6fd0,
      0,
      0,
      0,
      both
    );

    make('bandana', 'neck', ring.clone(), 0x2458a8, 0, 1.25, 0.6);

    make(
      'bandana',
      'neck',
      tube([0, 0.5, 1].map((u) => flap(u, 0)), 0.022),
      0xffffff,
      0,
      0,
      0
    );

    for (const [u, v] of [
      [0.3, 0.2],
      [0.55, 0.18],
      [0.78, 0.22],
      [0.42, 0.45],
      [0.66, 0.46],
      [0.52, 0.72]
    ]) {
      const [x, y, z] = flap(u, v);

      make(
        'bandana',
        'neck',
        new THREE.SphereGeometry(0.018, 8, 6),
        0xffffff,
        x,
        y,
        z + 0.008
      );
    }

    // 金ぶちサングラス
    for (const s of [-1, 1]) {
      make(
        'shades',
        'head',
        new THREE.SphereGeometry(0.115, 24, 16).scale(1.1, 0.92, 0.18),
        0x0c1020,
        s * 0.155,
        1.555,
        1.245,
        { metalness: 0.6, roughness: 0.08 }
      );

      make(
        'shades',
        'head',
        new THREE.TorusGeometry(0.115, 0.012, 10, 32).scale(1.1, 0.92, 1),
        0xf2c230,
        s * 0.155,
        1.555,
        1.25,
        GOLD
      );

      make(
        'shades',
        'head',
        new THREE.SphereGeometry(0.018, 8, 6).scale(1.8, 0.7, 0.3),
        0xffffff,
        s * 0.155 - 0.035,
        1.595,
        1.268,
        { emissive: 0x888888 }
      );

      make(
        'shades',
        'head',
        tube([
          [s * 0.28, 1.57, 1.245],
          [s * 0.38, 1.62, 1.13],
          [s * 0.41, 1.68, 0.92]
        ], 0.011),
        0xf2c230,
        0,
        0,
        0,
        GOLD
      );
    }

    make(
      'shades',
      'head',
      tube([
        [-0.04, 1.58, 1.25],
        [0, 1.61, 1.27],
        [0.04, 1.58, 1.25]
      ], 0.01),
      0xf2c230,
      0,
      0,
      0,
      GOLD
    );

    // 王さまのマント
    const drape = (u, v) => {
      const a = (u - 0.5) * (2.3 + v * 0.5);
      const r = 0.425 + v * 0.06 + Math.sin(u * Math.PI * 9) * 0.018 * v;

      return [
        Math.sin(a) * r,
        0.98 + Math.cos(a) * r,
        0.22 - v * 1.02
      ];
    };

    const edge = (fn) =>
      [...Array(13).keys()].map((i) => drape(...fn(i / 12)));

    make(
      'cape',
      'body',
      cloth(drape, 36, 16),
      0xb81f32,
      0,
      0,
      0,
      { ...both, roughness: 0.75 }
    );

    for (const line of [
      edge((t) => [0, t]),
      edge((t) => [1, t]),
      edge((t) => [t, 1])
    ]) {
      make('cape', 'body', tube(line, 0.022), 0xf2c230, 0, 0, 0, GOLD);
    }

    for (let i = 0; i <= 14; i++) {
      const [x, y, z] = drape(i / 14, 0);

      make(
        'cape',
        'body',
        new THREE.IcosahedronGeometry(0.072, 1),
        0xfaf7ef,
        x,
        y,
        z
      );

      if (i % 3 === 1) {
        make(
          'cape',
          'body',
          new THREE.SphereGeometry(0.018, 8, 6),
          0x222222,
          x,
          y + 0.066,
          z
        );
      }
    }

    // 宝石つきの王冠
    const band = (r, h) =>
      new THREE.CylinderGeometry(r, r * 0.92, h, 32, 1, true);

    make(
      'crown',
      'head',
      band(0.19, 0.11),
      0xf2c230,
      0,
      1.88,
      0.85,
      { ...GOLD, ...both }
    );

    make(
      'crown',
      'head',
      new THREE.SphereGeometry(
        0.165, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2
      ).scale(1, 0.85, 1),
      0x8e1b3a,
      0,
      1.9,
      0.85
    );

    for (const y of [1.83, 1.935]) {
      make(
        'crown',
        'head',
        new THREE.TorusGeometry(
          y > 1.9 ? 0.19 : 0.177,
          0.014,
          8,
          40
        ).rotateX(Math.PI / 2),
        0xffd95a,
        0,
        y,
        0.85,
        GOLD
      );
    }

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const x = Math.sin(a) * 0.183;
      const z = 0.85 + Math.cos(a) * 0.183;
      const tall = i % 2 ? 0.08 : 0.14;

      make(
        'crown',
        'head',
        new THREE.ConeGeometry(0.042, tall, 4),
        0xf2c230,
        x,
        1.93 + tall / 2,
        z,
        GOLD
      );

      make(
        'crown',
        'head',
        new THREE.SphereGeometry(0.022, 10, 8),
        0xfff3d0,
        x,
        1.945 + tall,
        z,
        GOLD
      );

      make(
        'crown',
        'head',
        new THREE.OctahedronGeometry(0.03),
        [0xe0243f, 0x2a7de1, 0x25a86a, 0x2a7de1][i % 4],
        x * 1.04,
        1.882,
        0.85 + Math.cos(a) * 0.192,
        { metalness: 0.2, roughness: 0.05, emissive: 0x220011 }
      );
    }

    // ----- メダルで交換する追加アクセサリー -----
    for (const s of [-1, 1]) {

      // ちょびひげ
      for (let k = 0; k <= 10; k++) {
        const t = k / 10;

        make(
          'mustache',
          'head',
          new THREE.SphereGeometry(0.028 * (1 - 0.75 * t), 10, 8),
          0x3a2a22,
          s * (0.012 + t * 0.13),
          1.445 - Math.sin(t * Math.PI) * 0.025 + t * t * 0.055,
          1.315 - t * t * 0.06
        );
      }

      // 蝶ネクタイ
      const bow = (u, v) => [
        s * (0.015 + u * 0.12),
        1.03 + (0.5 - v) * (0.035 + u * 0.085),
        0.915 - u * 0.025 + Math.sin(v * Math.PI * 3) * 0.01 * u
      ];

      make(
        'bowtie',
        'neck',
        cloth(bow, 10, 12),
        0xc8323c,
        0,
        0,
        0,
        both
      );

      for (const [u, v] of [
        [0.45, 0.35],
        [0.75, 0.65],
        [0.8, 0.22]
      ]) {
        const [x, y, z] = bow(u, v);

        make(
          'bowtie',
          'neck',
          new THREE.SphereGeometry(0.009, 8, 6),
          0xffffff,
          x,
          y,
          z + 0.01
        );
      }

      // 天使の羽
      for (const [count, scale, front, color] of [
        [8, 1, 0, 0xf4f6ff],
        [6, 0.6, 0.025, 0xffffff]
      ]) {
        for (let i = 0; i < count; i++) {
          const t = i / (count - 1);
          const a = 1.15 - t * 1.35;
          const len = (0.55 - t * 0.27) * scale;

          const feather = new THREE.SphereGeometry(1, 16, 10)
            .scale(len / 2, 0.045, 0.014)
            .rotateZ(s > 0 ? a : Math.PI - a);

          make(
            'wings',
            'body',
            feather,
            color,
            s * (0.2 + Math.cos(a) * len / 2),
            1.32 + Math.sin(a) * len / 2,
            -0.08 + front - t * 0.05,
            { emissive: 0x333844, roughness: 0.8 }
          );
        }
      }
    }

    make(
      'bowtie',
      'neck',
      new THREE.SphereGeometry(0.032, 14, 10).scale(1, 1.2, 0.8),
      0x9e1f2c,
      0,
      1.03,
      0.92
    );

    // 天使の輪
    make(
      'halo',
      'head',
      new THREE.TorusGeometry(0.17, 0.018, 12, 48).rotateX(Math.PI / 2),
      0xffe680,
      0,
      2.28,
      0.85,
      { ...GOLD, emissive: 0xb08a10 }
    );

    make(
      'halo',
      'head',
      new THREE.TorusGeometry(0.17, 0.045, 12, 48).rotateX(Math.PI / 2),
      0xfff3b0,
      0,
      2.28,
      0.85,
      {
        transparent: true,
        opacity: 0.25,
        emissive: 0xffd84f,
        depthWrite: false
      }
    );

    for (const [x, y] of [
      [-0.21, 2.34],
      [0.2, 2.24],
      [0.08, 2.39]
    ]) {
      make(
        'halo',
        'head',
        new THREE.OctahedronGeometry(0.022).scale(0.5, 1.4, 0.5),
        0xffffff,
        x,
        y,
        0.88,
        { emissive: 0xffe680 }
      );
    }

    refresh();
  }

  // ===== 画面の部品 =====
  const BUTTON =
    'padding:12px 18px;margin:4px;border:none;border-radius:10px;font-size:15px;cursor:pointer;background:#f0e6d2;color:#222;';

  function element(tag, parent, style, text = '') {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  }

  function button(parent, label, action) {
    const b = element('button', parent, BUTTON, label);
    b.addEventListener('click', action);
    return b;
  }

  const touch = element(
    'button',
    game,
    BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;',
    '💻 さわる'
  );

  const overlay = element(
    'div',
    game,
    'position:absolute;inset:0;z-index:9;display:none;overflow-y:auto;background:rgba(16,24,40,.94);color:#fff;text-align:center;padding:20px;touch-action:manipulation;'
  );

  let open = false;
  let loop = 0;
  let keyHandler = null;

  function stopGame() {
    cancelAnimationFrame(loop);

    if (keyHandler) {
      window.removeEventListener('keydown', keyHandler);
    }

    keyHandler = null;
  }

  function close() {
    stopGame();
    open = false;
    overlay.style.display = 'none';
  }

  function wear(item) {
    const slot = item.slot;

    save.on = save.on.filter(
      (id) => ALL.find((i) => i.id === id)?.slot !== slot
    );

    save.on.push(item.id);

    // 金の王冠は、購入ではなく装備したときに実績を達成
    if (item.id === 'crown') achieve('crown');
  }

  function screen(title) {
    stopGame();
    overlay.replaceChildren();

    element('h2', overlay, 'margin-bottom:8px;', title);

    element('p', overlay, 'margin-top:28px;', '');
  }

  function menu() {
    screen('そうちゃんのパソコン');

    button(overlay, '🛍 買い物', () => shop());
    button(overlay, '🎮 ミニゲーム', miniGame);
    button(overlay, 'とじる', close);
  }

  // ===== 買い物 =====
  function registerShop() {
    screen('そうちゃんマート レジ');

    button(overlay, '🍚 ごはんを買う（コイン）', foodShop);

    button(
      overlay,
      '🐟 アクセサリー（お魚）',
      () => shop(KOKA_ITEMS, 'koka', 'お魚', 'お魚ショップ', registerShop)
    );

    button(overlay, 'とじる', close);
  }

  function foodShop() {
    screen('ごはん売り場');

    for (const food of FOODS) {
      const have = save.food[food.id] || 0;

      const b = button(
        element('div', overlay, ''),
        `${food.name}（${food.price}コイン） 持っている: ${have}`,
        () => {
          save.coins -= food.price;
          save.food[food.id] = have + 1;
          store();
          foodShop();
        }
      );

      if (save.coins < food.price) {
        b.disabled = true;
        b.style.opacity = 0.5;
      }
    }

    button(overlay, 'もどる', registerShop);
  }

  function shop(
    list = ITEMS,
    money = 'coins',
    unit = 'コイン',
    title = 'アクセサリーショップ',
    back = menu
  ) {
    screen(title);

    for (const item of list) {
      const owned = save.owned.includes(item.id);
      const on = save.on.includes(item.id);

      const label = !owned
        ? `${item.name}（${money === 'koka' ? `お魚${item.price}匹` : `${item.price}${unit}`}）`
        : `${item.name}: ${on ? 'はずす' : 'つける'}`;

      const b = button(
        element('div', overlay, ''),
        label,
        () => {
          if (!owned) {
            save[money] -= item.price;
            save.owned.push(item.id);
            achieve('shop');

            wear(item);
          } else if (on) {
            save.on = save.on.filter((id) => id !== item.id);
          } else {
            wear(item);
          }

          store();
          refresh();

          shop(list, money, unit, title, back);
        }
      );

      if (!owned && save[money] < item.price) {
        b.disabled = true;
        b.style.opacity = 0.5;
      }
    }

    button(
      overlay,
      back === close ? 'とじる' : 'もどる',
      back
    );
  }

  // ===== 2Dアクション: 箱をよけて魚を集める =====
  function miniGame() {
    screen('おさかなダッシュ');

    element(
      'p',
      overlay,
      'margin-bottom:8px;',
      'タップ / スペースでジャンプ（2段ジャンプできます）'
    );

    const canvas = element(
      'canvas',
      overlay,
      'position:static;display:block;margin:0 auto 8px;width:100%;max-width:640px;height:auto;pointer-events:auto;touch-action:none;border-radius:10px;'
    );

    canvas.width = 640;
    canvas.height = 320;

    button(overlay, 'やめる', menu);

    const c = canvas.getContext('2d');
    const GROUND = 270;

    const cat = {
      x: 90,
      y: GROUND,
      vy: 0,
      jumps: 0
    };

    let things = [];
    let time = 30;
    let lives = 3;
    let fish = 0;
    let wait = 0.8;
    let safe = 0;
    let last = performance.now();

    const jump = () => {
      if (cat.jumps >= 2) return;

      cat.vy = -520;
      cat.jumps += 1;
    };

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      jump();
    });

    keyHandler = (e) => {
      if (e.code !== 'Space') return;

      e.preventDefault();

      if (!e.repeat) {
        jump();
      }
    };

    window.addEventListener('keydown', keyHandler);

    const rect = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };

    function drawCat() {
      const { x, y } = cat;

      c.globalAlpha =
        safe > 0 && Math.floor(safe * 10) % 2 ? 0.3 : 1;

      rect(x - 26, y - 34, 48, 24, '#fff');
      rect(x - 18, y - 34, 24, 10, '#7d6950');
      rect(x + 10, y - 54, 30, 26, '#fff');
      rect(x + 10, y - 54, 30, 9, '#7d6950');
      rect(x + 10, y - 62, 8, 9, '#7d6950');
      rect(x + 32, y - 62, 8, 9, '#7d6950');
      rect(x + 29, y - 43, 4, 5, '#222');
      rect(x - 34, y - 50, 8, 24, '#7d6950');

      const step = cat.jumps
        ? 0
        : Math.sin(performance.now() / 60) * 5;

      for (const dx of [-24, -12, 6, 16]) {
        rect(
          x + dx,
          y - 12,
          6,
          12 - Math.abs(step) * (dx % 8 ? 1 : 0),
          '#eee'
        );
      }

      c.globalAlpha = 1;
    }

    function frame(now) {
      const dt = Math.min((now - last) / 1000, 0.05);

      last = now;
      time -= dt;
      safe -= dt;
      wait -= dt;

      cat.vy += 1400 * dt;
      cat.y = Math.min(GROUND, cat.y + cat.vy * dt);

      if (cat.y === GROUND) {
        cat.vy = 0;
        cat.jumps = 0;
      }

      if (wait <= 0) {
        const isFish = Math.random() < 0.55;

        things.push({
          fish: isFish,
          x: 670,
          y: isFish
            ? GROUND - 30 - Math.random() * 120
            : GROUND - 18
        });

        wait = 0.7 + Math.random() * 0.6;
      }

      rect(0, 0, 640, 320, '#9fd0ea');
      rect(0, GROUND, 640, 50, '#6f8a4e');

      for (const t of things) {
        t.x -= (240 + (30 - time) * 5) * dt;

        const hit =
          Math.abs(t.x - cat.x - 8) < 34 &&
          Math.abs(t.y - (cat.y - 30)) 
  < (t.fish ? 38 : 30);
        if (hit && t.fish) { fish += 1; t.done = true; }
        if (hit && !t.fish && safe <= 0) { lives -= 1; safe = 1.2; }
        if (t.fish) {
          c.fillStyle = '#f08a3c';
          c.beginPath();
          c.ellipse(t.x, t.y, 16, 9, 0, 0, 7);
          c.moveTo(t.x + 12, t.y);
          c.lineTo(t.x + 28, t.y - 9);
          c.lineTo(t.x + 28, t.y + 9);
          c.fill();
        } else {
          rect(t.x - 16, t.y - 18, 32, 36, '#a0714a');
        }
      }
      things = things.filter((t) => !t.done && t.x > -40);
      drawCat();
      c.fillStyle = '#222';
      c.font = '20px sans-serif';
      c.fillText(`魚 ${fish}　のこり ${Math.max(0, Math.ceil(time))}秒　${'♥'.repeat(Math.max(0, lives))}`, 14, 28);
      if (time > 0 && lives > 0) { loop = requestAnimationFrame(frame); return; }
      const reward = Math.floor(fish / 2);             // 魚2匹 = 1コイン
      save.coins += reward;
      if (fish >= 10) achieve('dash');
      store();
      stopGame();
      element('p', overlay, 'margin:10px;font-size:18px;', `おしまい！ ${reward}コインもらいました`);
      button(overlay, 'もう一回', miniGame);
    }
    loop = requestAnimationFrame(frame);
  }
({ screen, menu, registerShop, foodShop, shop } = createShopUI({ overlay, save, store, refresh, wear, close, miniGame, stopGame, achieve, ITEMS, KOKA_ITEMS, FOODS }));
  let wardrobe = () => [];
  function dresser() {
    screen('🪞 ドレッサー');
    const list = [
      ...ALL.filter((i) => save.owned.includes(i.id)).map((i) => ({
        name: i.name,
        on: save.on.includes(i.id),
        toggle: () => {
          if (save.on.includes(i.id)) save.on = save.on.filter((id) => id !== i.id);
          else wear(i);
          store();
          refresh();
        }
      })),
      ...wardrobe()
    ];
    if (!list.length) element('p', overlay, 'margin:12px;', 'アクセサリーを買うと、ここで着替えられます');
    for (const a of list) {
      button(element('div', overlay, ''), (a.on ? '✅ ' : '') + a.name, () => { a.toggle(); dresser(); });
    }
    button(overlay, 'とじる', close);
  }

  // ===== さわる =====
  let near = null;                           // 'pc' か 'register'
  function use() {
    if (!near || open) return;
    open = true;
    onOpen();
    overlay.style.display = 'block';
    touch.style.display = 'none';
    if (near === 'register') registerShop();
    else if (near === 'dresser') dresser();
    else menu();
  }
  touch.addEventListener('click', use);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG') use(); });

  function update(position, height, playing) {
    const distance = (s) => Math.hypot(position.x - s.x, position.z - s.z);
    near = null;
    if (playing && height > 2.5 && height < 3.9 && SPOTS.some((s) => distance(s) < 1.0)) near = 'pc';
    if (playing && height < 1.6 && distance(REGISTER) < 1.8) near = 'register';
    touch.textContent = near === 'register' ? '🏪 レジを使う' : near === 'dresser' ? '🪞 着替える' : '💻 さわる';
    touch.style.display = near && !open ? 'block' : 'none';
  }

  const addKoka = (n) => { save.koka += n; store(); };

  // そうちゃんマートで購入したキッチン用品・食材の在庫API
  const kitchenCount = (id) => save.kitchen?.[id] || 0;
  const kitchenUse = (id, n = 1) => {
    const have = kitchenCount(id);
    if (have < n) return false;
    save.kitchen[id] = have - n;
    store();
    return true;
  };

  const addCoins = (n) => { save.coins += n; store(); };
  const unlockAccessory = (id) => { const item = ALL.find((v) => v.id === id); if (!item) return; if (!save.owned.includes(id)) save.owned.push(id); wear(item); store(); refresh(); };

  const takeFood = () => {                     // 高いごはんから使う
    const food = [...FOODS].reverse().find((f) => save.food[f.id] > 0);
    if (!food) return null;
    save.food[food.id] -= 1;
    store();
    return food;
  };

    const spend = (n) => { if (save.coins < n) return false; save.coins -= n; store(); return true; };

  const outfit = () => ({ owned: save.owned, on: save.on });
  const setOn = (list) => {
    save.on = list.filter((id) => ALL.some((i) => i.id === id));
    store();
    refresh();
  };

  return { items: ALL, outfit, setOn, dressUp, update, addKoka, addCoins, spend, takeFood, kitchenCount, kitchenUse, unlockAccessory, setHudVisible, setWardrobe: (f) => { wardrobe = f; }, isOpen: () => open };
}
