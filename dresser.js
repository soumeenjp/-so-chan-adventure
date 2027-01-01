// そうちゃんの部屋のドレッサー（着せ替え）と、リュックのモデル
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { block, surface } from './map.js';
import { FEET } from './tenants.js';

const AT = { x: -15.34, y: 2.7, z: -8.95 };                    // 部屋の右の壁ぎわ
const SPOT = { x: -16.45, y: 2.7, z: -8.95, angle: -Math.PI / 2 }; // 廊下ではなくドレッサーのある部屋の内側
const KEY = 'sochan-outfits';
const CITY_ITEMS = [
  { id: 'phones', name: 'ヘッドホン', slot: 'head' },
  { id: 'pack', name: 'リュック', slot: 'back' },
  { id: 'tie', name: 'ネクタイ', slot: 'chest' },
  ...Object.entries(FEET).map(([id, v]) => ({ id, name: v[1], slot: 'feet' })),
];

// city.js の put を使ってリュックを組み立てる（胴の中心は y=0.98）
export function buildPack(put) {
  const BLUE = 0x3f78b5, NAVY = 0x24476f, TAN = 0x9a6a3c, GOLD = 0xf2c230, CREAM = 0xfff1d0;
  const add = (geometry, color, x, y, z) => put('pack', 'body', geometry, color, x, y, z);
  const soft = (w, h, d, r = 0.07) => new RoundedBoxGeometry(w, h, d, 4, r);
  add(soft(0.46, 0.34, 0.5, 0.13), BLUE, 0, 1.53, -0.02);          // 本体
  add(soft(0.48, 0.11, 0.44, 0.05), NAVY, 0, 1.69, 0.01);          // ふた
  add(soft(0.32, 0.2, 0.11, 0.05), NAVY, 0, 1.49, -0.3);           // 後ろポケット
  add(soft(0.25, 0.018, 0.02, 0.008), GOLD, 0, 1.56, -0.36);       // ファスナー
  add(new THREE.TorusGeometry(0.08, 0.018, 8, 24, Math.PI).rotateY(Math.PI / 2), TAN, 0, 1.745, 0);   // 持ち手
  for (const s of [-1, 1]) {
    add(soft(0.09, 0.18, 0.24, 0.04), NAVY, s * 0.255, 1.46, -0.02);                // 横ポケット
    add(soft(0.055, 0.24, 0.025, 0.01), TAN, s * 0.12, 1.65, -0.235);               // ふたのベルト
    add(soft(0.08, 0.055, 0.03, 0.01), GOLD, s * 0.12, 1.58, -0.255);               // 留め金
    add(new THREE.TorusGeometry(0.445, 0.024, 8, 48), TAN, 0, 0.98, s * 0.17);      // 胴に回すベルト
  }
  // 魚のチャーム
  add(new THREE.SphereGeometry(0.045, 12, 8).scale(0.4, 0.65, 1.2), CREAM, 0.315, 1.35, -0.02);
  add(new THREE.ConeGeometry(0.032, 0.05, 3).rotateX(Math.PI / 2).scale(0.4, 1, 1), CREAM, 0.315, 1.35, -0.095);
  add(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 6), GOLD, 0.312, 1.43, -0.02);
}

export function createDresser({ scene, game, pc, city, look, turn, leave }) {
  // ===== 家具 =====
  const g = new THREE.Group();
  g.position.set(AT.x, AT.y, AT.z);
  g.rotation.y = -Math.PI / 2;
  scene.add(g);
  const add = (geometry, color, x, y, z, extra) => {
    const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra }));
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const soft = (w, h, d) => new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) / 3);
  add(soft(1.16, 0.07, 0.54), 0xf4e8d8, 0, 0.6, 0);                   // 天板
  add(soft(1.06, 0.24, 0.46), 0xe8b7b0, 0, 0.45, 0);
  for (const s of [-1, 1]) {
    add(soft(0.47, 0.17, 0.03), 0xf6d5cf, s * 0.26, 0.45, 0.235);
    add(new THREE.SphereGeometry(0.025, 10, 8), 0xd8b36a, s * 0.26, 0.45, 0.265);
    for (const z of [-0.18, 0.18]) add(new THREE.CylinderGeometry(0.035, 0.018, 0.34, 10), 0x8a6240, s * 0.47, 0.17, z);
  }
  add(new THREE.CircleGeometry(0.34, 40).scale(1, 1.25, 1), 0xbfe4f5, 0, 1.09, -0.22, { roughness: 0.1, metalness: 0.35 });
  add(new THREE.TorusGeometry(0.34, 0.035, 12, 48).scale(1, 1.25, 1), 0xd8b36a, 0, 1.09, -0.215);
  add(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 12), 0xa77bd1, -0.4, 0.71, 0);
  add(new THREE.CylinderGeometry(0.065, 0.065, 0.07, 16), 0xf29ac0, 0.4, 0.67, 0.05);
  block(AT.x, AT.z, 0.54, 1.16, false, AT.y, AT.y + 0.6);
  surface(AT.x, AT.z, 0.54, 1.16, AT.y + 0.64, AT.y + 0.64, false, AT.y);

  // ===== 画面 =====
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:2px solid #d8c49b;border-radius:12px;padding:10px 12px;margin:3px;font-size:14px;font-weight:700;color:#fff8e9;background:#29443b;min-height:42px;box-shadow:0 2px 5px rgba(0,0,0,.25);';
  const start = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;', '🪞 ドレッサーで着替える');
  const panel = make('div', game, 'position:absolute;left:3%;right:3%;bottom:calc(12px + env(safe-area-inset-bottom, 0px));max-height:64%;overflow-y:auto;overscroll-behavior:contain;z-index:30;display:none;padding:10px 12px 14px;border:2px solid #d8c49b;border-radius:18px;background:rgba(20,29,25,.97);color:#fff8e9;text-align:center;touch-action:pan-y;box-sizing:border-box;box-shadow:0 6px 22px rgba(0,0,0,.4);')
  let open = false, near = false;

  // 所持品・装着中のIDを両方のセーブデータから集約する。
  // 古いセーブデータで owned が欠けていても、装着中の品は所持品として扱う。
  const all = () => [...(Array.isArray(pc.items) ? pc.items : []), ...CITY_ITEMS];
  const pcState = () => pc.outfit?.() || { owned: [], on: [] };
  const cityState = () => city.outfit?.() || { owned: [], on: [] };
  const owned = () => [...new Set([
    ...(pcState().owned || []), ...(pcState().on || []),
    ...(cityState().owned || []), ...(cityState().on || [])
  ])];
  const worn = () => [...new Set([...(pcState().on || []), ...(cityState().on || [])])];
  const apply = (list) => { pc.setOn(list); city.setOn(list); };
  const presets = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };

  function toggle(item) {
    const on = worn();
    const slotOf = (id) => all().find((i) => i.id === id)?.slot;
    // 同じ場所につけるものは入れかえる
    apply(on.includes(item.id) ? on.filter((id) => id !== item.id)
      : [...on.filter((id) => slotOf(id) !== item.slot), item.id]);
  }

  function render() {
    const scroll = panel.scrollTop;
    panel.replaceChildren();
    const button = (parent, label, action, disabled = false) => {
      const b = make('button', parent, BUTTON, label);
      b.disabled = disabled;
      b.addEventListener('click', () => { action(); if (open) render(); });
    };
    const head = make('div', panel, 'position:sticky;top:-10px;z-index:2;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:5px;padding:7px 3px 10px;margin:-10px -12px 8px;background:rgba(20,29,25,.98);border-bottom:1px solid #8d9c87;');
    make('div', head, 'width:100%;font-size:17px;font-weight:800;letter-spacing:.08em;padding:3px 0 5px;', '🪞 着せ替え');
    button(head, '↻ 回る', turn);
    button(head, 'ぜんぶ外す', () => apply([]));
    button(head, 'とじる', close);
    make('div', panel, 'font-size:13px;color:#d8e4d7;text-align:left;margin:8px 2px 5px;font-weight:700;', '所持アクセサリー');
    const list = make('div', panel, 'display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:6px;padding:3px 0 12px;');
    const ownedIds = new Set(owned());
    const equippedIds = new Set(worn());
    const items = all();
    const mine = items.filter((item) => ownedIds.has(item.id));
    if (!mine.length) {
      make('p', list, 'margin:8px;font-size:13px;', '所持アクセサリーを確認できません。お店で購入した後、ここに表示されます。');
    } else {
      for (const item of mine) {
        const selected = equippedIds.has(item.id);
        const b = make('button', list, BUTTON + `width:100%;margin:0;min-height:46px;${selected ? 'background:#e4c77f;color:#24352d;border-color:#fff0bd;' : ''}`, `${selected ? '✓ ' : ''}${item.name}`);
        b.setAttribute('aria-pressed', String(selected));
        b.addEventListener('click', () => { toggle(item); if (open) render(); });
      }
    }
    make('div', panel, 'font-size:13px;color:#d8e4d7;text-align:left;margin:4px 2px 5px;font-weight:700;', 'お気に入りコーデ');
    const saved = presets();
    for (let i = 0; i < 3; i++) {                                   // お気に入りコーデ
      const row = make('div', panel, 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;margin:5px 0;border:1px solid #65786a;border-radius:11px;background:rgba(255,255,255,.06);font-size:14px;');
      make('span', row, '', `コーデ${i + 1}`);
      button(row, '保存', () => {
        saved[i] = worn();
        try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* 保存できない */ }
      });
      button(row, '着る', () => apply(saved[i].filter((id) => owned().includes(id))), !saved[i]);
    }
    panel.scrollTop = scroll;
  }
  function close() {
    open = false;
    panel.style.display = 'none';
    leave();
  }
  function use() {
    if (!near || open) return;
    open = true;
    look(SPOT);
    start.style.display = 'none';
    panel.style.display = 'block';
    render();
  }
  start.addEventListener('click', use);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) use(); });

  function update(p, height, playing) {
    if (open && Math.abs(height - AT.y) > 0.5) close();             // タイトルへ戻った時など
    near = playing && !open && Math.abs(height - AT.y) < 0.3 && Math.hypot(p.x - SPOT.x, p.z - SPOT.z) < 0.42;
    start.style.display = near ? 'block' : 'none';
  }
  return { update, isActive: () => open, worn };
}
