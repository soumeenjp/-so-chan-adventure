// 地図と道案内。地図は上が北（-Z）
import { isBlocked } from './map.js';

// r: 四角 [色, x1, z1, x2, z2]　spots: [絵, 名前, x, z]
const STAGES = {
  forest: { name: '森', bounds: [-70, 44, 70, 184], bg: '#4d6b38',
    r: [['#5a3d28', -70, 44, 70, 184], ['#3f8fb5', 3.8, 96, 6.6, 132], ['#a8956a', 5.2, 96, 5.2, 132], ['#806044', -33.8, 92.2, -26.2, 99.8], ['#806044', 26.2, 92.2, 33.8, 99.8], ['#806044', -33.8, 124.2, -26.2, 131.8], ['#806044', 26.2, 124.2, 33.8, 131.8], ['#806044', 13.2, 110.2, 20.8, 117.8]],
    spots: [['⛺', 'キャンプ', -2.5, 105], ['🌲', '森の入口', -1, 102], ['🏚', '管理小屋', -30, 96], ['🏡', '山小屋', 30, 96], ['📦', '廃倉庫', -30, 128], ['🔬', '研究小屋', 30, 128], ['🛖', '見張り小屋', 17, 114], ['🪵', '炭焼き小屋', -46, 70], ['🏹', '猟師小屋', 46, 70], ['⛪', '古い教会', -46, 160], ['⚡', '発電小屋', 46, 160], ['🌙', '夜の道', -18, 142]] },
  town: { name: '街', bounds: [-46, -46, 46, 46], bg: '#86a866',
    r: [['#777', -46, -4, 46, 4], ['#777', -3.5, -46, 3.5, 46], ['#999', -45, -37.5, 45, -34.5], ['#999', -45, 39.5, -3.5, 42], ['#999', 3.5, 36.5, 45, 39], ['#999', -45, 25, -22.6, 27], ['#999', -24.4, 4, -22.6, 27], ['#999', 34, 4, 36.4, 30],
      ['#555', -46, -24.5, 46, -22.5], ['#d9b98c', -19, -17, -7, -8], ['#e9a35f', 7, -17, 21, -7], ['#d65f6f', -21, 7.5, -10, 16.5], ['#c9a374', 6, 6.1, 32, 29], ['#3f8fa0', -20, 24, -10, 32]],
    spots: [['🏠', 'おうち', -8.45, -5.8], ['🍽', 'レストラン', 40, -5],　['🏪', 'そうちゃんマート', 14, -5.6], ['🎮', 'ゲームセンター', -15.5, 6.3], ['🎣', '釣り堀', -15, 23.4], ['🐟', '魚屋', -27.3, 5.6], ['🎠', 'ブランコ', 13.5, 15.2], ['🚉', 'そうちゃん駅', 18, -20]] },
  beach: { name: '海辺', bounds: [10, 92, 46, 134], bg: '#ecd6a0',
    r: [['#555', 10, 94.5, 46, 96.5], ['#b9b4aa', 16, 96.8, 40, 100.5], ['#cfc4b0', 11.5, 100.5, 44.5, 112.4], ['#3f8fa0', 10, 121, 46, 134], ['#9a7048', 20, 119.5, 22, 129.5]],
    spots: [['🚉', 'うみべ駅', 28, 98.2], ['⛲', '噴水広場', 28, 104.8], ['🏛', '美術館', 40.5, 105.8], ['🏖', '海の家', 39, 114.6], ['⛵', '島への船', 21, 126], ['🎣', '桟橋の釣り場', 21, 128.6]] },
  island: { name: '島', bounds: [-44, 100, -8, 130], bg: '#3f8fa0',
    r: [['#ecd6a0', -40, 103, -16, 127], ['#86a866', -36, 108, -22, 122], ['#9a7048', -17, 114, -10.7, 116]],
    spots: [['⛵', '港への船', -12.6, 115], ['⛏', '鉱山', -20.5, 113.2], ['🎁', '岩山の宝箱', -33, 117.3]] },
  farm: { name: '田舎', bounds: [-11, 98, 11, 129], bg: '#7fa650',
    r: [['#cbb084', -0.8, 103, 0.8, 127], ['#b9b4aa', -6, 100.8, 6, 103.2], ['#6b4a32', -6.7, 107.6, -2.1, 116.2], ['#6a8f8a', 2.3, 115, 9.2, 125.5], ['#a8894a', 4, 109.5, 8, 112.5]],
    spots: [['🚉', '田舎駅', 0, 101.3], ['🌱', '畑', -4.4, 111], ['⛩', '神社', -5, 122]] },
  sewer: { name: '地下', bounds: [-16, 95, 16, 133], bg: '#222', r: [['#2f6f78', -4.5, 95.5, 4.5, 132.5]],
    spots: [['⭐', 'ゴール', 0, 99], ['🪜', '出口', 0, 128.8]] },
  cave: { name: '洞窟', bounds: [-7, 98, 7, 114], bg: '#222', r: [['#55483c', -4.95, 100, 4.95, 112.1]],
    spots: [['☀', '入口', -4.4, 100.55]] },
};
const stageOf = (p, height) => height > 160 && height < 180 ? 'park' : height > 150 ? 'tower' : height > 115 ? 'mall' : height > 95 ? 'city' : height > 75 ? 'forest' : height > 50 ? 'farm' : height > 30 ? 'museum' : height > 15 ? 'cave' : p.z <= 90 ? 'town' : p.x > 6 ? 'beach' : p.x < -8 ? 'island' : 'sewer';
// 別のステージへ行くときに、まず向かう場所
const VIA = { town: { farm: 'そうちゃん駅', beach: 'そうちゃん駅', island: 'そうちゃん駅', forest: 'そうちゃん駅' }, beach: { farm: 'うみべ駅', town: 'うみべ駅', island: '島への船', forest: 'うみべ駅' }, farm: { town: '田舎駅', beach: '田舎駅', island: '田舎駅', forest: '田舎駅' }, island: { town: '港への船', beach: '港への船', forest: '港への船' }, forest: { town: '森の入口', beach: '森の入口', farm: '森の入口', island: '森の入口' } };
Object.assign(STAGES, {
  city: { name: '都市', bounds: [-32, 91, 32, 137], bg: '#8f9296',
    r: [['#45464c', -3, 98, 3, 128], ['#b9b4aa', -18, 95, 18, 99.4], ['#f1e3c4', -13, 127, 13, 134]],
    spots: [['🚉', 'シティ駅', 0, 98], ['🛍', 'ショッピングセンター', 0, 126], ['🗼', 'チャレンジタワー', 5.2, 106]] },
  mall: { name: 'モール', bounds: [-17, 91, 17, 125], bg: '#e8e2d4',
    r: [['#6d6e72', -1.45, 101, 1.45, 107]],
    spots: [['👕', 'アパレル', -10, 113], ['🛒', 'スーパー', 10, 113], ['🚪', '出口', 0, 121]] },
});
Object.assign(VIA.town, { city: 'そうちゃん駅', mall: 'そうちゃん駅' });
VIA.city = { town: 'シティ駅', beach: 'シティ駅', farm: 'シティ駅', island: 'シティ駅', forest: 'シティ駅', mall: 'ショッピングセンター' };
VIA.mall = { town: '出口', beach: '出口', farm: '出口', island: '出口', forest: '出口', city: '出口' };
STAGES.park = { name: '遊園地', bounds: [-17, -17, 17, 17], bg: '#8fb56a', r: [['#6b4a32', -11, 7.2, 11, 8.8]],
  spots: [['🎡', '観覧車', -8.8, -8.8], ['🎠', 'メリー', 8, -5.6], ['🎢', 'コースター', 9.8, 7.2], ['🏎', 'ゴーカート', -5, 7.2], ['🎟', '売り場', 2.8, -2.4], ['🚉', '遊園地駅', 0, 3.2]] };
VIA.park = Object.fromEntries(Object.keys(STAGES).map((k) => [k, '遊園地駅']));
Object.assign(VIA.town, { park: 'そうちゃん駅' });
Object.assign(VIA.beach, { park: 'うみべ駅' });
Object.assign(VIA.city, { park: 'シティ駅' });
const find = (stage, name) => STAGES[stage].spots.find((s) => s[1] === name);

// 壁をよける道を探す（A*）。見つからなければ直線
function route(from, to, y) {
  const G = 0.7, key = (x, z) => `${x},${z}`;
  const world = (i, k) => [from.x + i * G, from.z + k * G];
  const rest = (i, k) => Math.hypot(from.x + i * G - to[0], from.z + k * G - to[1]);
  const open = [{ i: 0, k: 0, cost: 0, f: rest(0, 0), prev: null }], seen = new Map([[key(0, 0), 0]]);
  for (let n = 0; open.length && n < 6000; n++) {
    let best = 0;
    for (let j = 1; j < open.length; j++) if (open[j].f < open[best].f) best = j;
    const node = open.splice(best, 1)[0];
    if (rest(node.i, node.k) < 1.2) {
      const path = [to];
      for (let m = node; m.prev; m = m.prev) path.unshift(world(m.i, m.k));
      return path;
    }
    const [x, z] = world(node.i, node.k);
    for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const i = node.i + di, k = node.k + dk, cost = node.cost + Math.hypot(di, dk) * G;
      if (seen.get(key(i, k)) <= cost) continue;
      let blocked = false;
      for (let t = 0; t < 4 && !blocked; t++) {
        blocked = isBlocked(
          x + di * G * t / 4,
          z + dk * G * t / 4,
          x + di * G * (t + 1) / 4,
          z + dk * G * (t + 1) / 4,
          y,
          false,
        );
      }
      if (blocked) continue;
      seen.set(key(i, k), cost);
      open.push({ i, k, cost, f: cost + rest(i, k), prev: node });
    }
  }
  return [to];
}

export function createWorldMap({ game, camera, onOpen, teleport }) {
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:10px;padding:9px 12px;margin:3px;font-size:14px;';
  const button = make('button', game, 'position:absolute;left:16px;top:152px;z-index:4;display:none;width:72px;height:52px;border-radius:14px;font-size:13px;', '🗺 地図');
  const overlay = make('div', game, 'position:absolute;inset:0;z-index:11;display:none;overflow-y:auto;background:rgba(16,24,40,.96);color:#fff;text-align:center;padding:16px 8px;touch-action:pan-y;');
  const tabs = make('div', overlay, '');
  const canvas = make('canvas', overlay, 'position:static;display:block;width:100%;max-width:420px;height:auto;margin:8px auto;border-radius:12px;pointer-events:auto;');
  canvas.width = canvas.height = 420;
  const c = canvas.getContext('2d');
  const ask = make('div', overlay, 'min-height:56px;');
  make('button', overlay, BUTTON, 'とじる').addEventListener('click', () => close());
  const hud = make('button', game, 'position:absolute;left:50%;top:76px;transform:translateX(-50%);z-index:4;display:none;padding:6px 12px;border-radius:14px;font-size:13px;white-space:nowrap;');

  let open = false, shown = 'town', me = null, here = 'town', goal = null, path = [], timer = 0;
  const view = () => {
    const [x1, z1, x2, z2] = STAGES[shown].bounds;
    const k = 420 / Math.max(x2 - x1, z2 - z1);
    return { k, X: (x) => 210 + (x - (x1 + x2) / 2) * k, Z: (z) => 210 + (z - (z1 + z2) / 2) * k };
  };
  function draw() {
    const stage = STAGES[shown], { k, X, Z } = view();
    c.fillStyle = stage.bg; c.fillRect(0, 0, 420, 420);
    for (const [color, x1, z1, x2, z2] of stage.r) { c.fillStyle = color; c.fillRect(X(x1), Z(z1), (x2 - x1) * k, (z2 - z1) * k); }
    if (path.length && goal?.stage === shown && here === shown) {
      c.strokeStyle = '#ff3b6b'; c.lineWidth = 4; c.setLineDash([8, 5]); c.beginPath();
      c.moveTo(X(me.position.x), Z(me.position.z));
      for (const [x, z] of path) c.lineTo(X(x), Z(z));
      c.stroke(); c.setLineDash([]);
    }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const [icon, name, x, z] of stage.spots) {
      c.fillStyle = goal?.name === name ? '#ffd84f' : '#fff';
      c.beginPath(); c.arc(X(x), Z(z), 14, 0, 7); c.fill();
      c.font = '18px sans-serif'; c.fillStyle = '#000'; c.fillText(icon, X(x), Z(z) + 1);
      c.font = 'bold 11px sans-serif'; c.lineWidth = 3; c.strokeStyle = '#000'; c.fillStyle = '#fff';
      c.strokeText(name, X(x), Z(z) + 22); c.fillText(name, X(x), Z(z) + 22);
    }
    if (me && here === shown) {                        // 現在地
      c.save();
      c.translate(X(me.position.x), Z(me.position.z));
      c.rotate(Math.PI - me.rotation.y);
      c.fillStyle = '#ff2d2d'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath();
      c.moveTo(0, -13); c.lineTo(9, 10); c.lineTo(0, 5); c.lineTo(-9, 10); c.closePath();
      c.stroke(); c.fill();
      c.restore();
    }
  }
  function show(stage) {
    shown = stage;
    ask.replaceChildren();
    make('p', ask, 'font-size:13px;', stage === here ? '▲ が現在地。施設を押すと道案内できます' : '施設を押すと道案内できます');
    for (const b of tabs.children) b.style.opacity = b.dataset.id === stage ? '1' : '0.55';
    draw();
  }
  for (const [id, stage] of Object.entries(STAGES).filter(([id]) => !['sewer','cave'].includes(id))) {
    const b = make('button', tabs, BUTTON, stage.name);
    b.dataset.id = id;
    b.addEventListener('click', () => show(id));
  }
  function close() { open = false; overlay.style.display = 'none'; }
  button.addEventListener('click', () => {
    if (!me) return;
    open = true;
    onOpen();
    overlay.style.display = 'block';
    show(STAGES[here] ? here : here === 'tower' ? 'city' : 'beach');
  });
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect(), { X, Z } = view();
    const x = (e.clientX - rect.left) * 420 / rect.width, y = (e.clientY - rect.top) * 420 / rect.height;
    const near = STAGES[shown].spots.map((s) => [Math.hypot(X(s[2]) - x, Z(s[3]) - y), s]).sort((a, b) => a[0] - b[0])[0];
    if (!near || near[0] > 28) return;
    const [icon, name, gx, gz] = near[1];
    ask.replaceChildren();
    if (shown === 'forest') {
      make('p', ask, 'font-size:16px;font-weight:700;margin:8px 0;color:#ffd84f;', '🌲 森へはファストトラベルできません');
      make('p', ask, 'font-size:12px;color:#ddd;margin-bottom:8px;', '森の入口から歩いて向かってね。');
      make('button', ask, BUTTON, '戻る').addEventListener('click', () => show(shown));
      return;
    }
    make('p', ask, 'font-size:16px;font-weight:700;margin:8px 0;', `${icon} ${name} へ移動しますか？`);
    make('p', ask, 'font-size:12px;color:#ddd;margin-bottom:8px;', '現在地から目的地へファストトラベルします。');
    make('button', ask, BUTTON, '移動する').addEventListener('click', () => {
      const level = ({ town:0, beach:0.2, island:0, farm:60, forest:80, city:100, mall:120, cave:20, museum:40, park:170, tower:160 })[shown] ?? 0;
      goal = null; path = [];
      teleport({ x:gx, y:level, z:gz, angle:0 });
      close();
    });
    make('button', ask, BUTTON, 'キャンセル').addEventListener('click', () => show(shown));
  });
  hud.addEventListener('click', () => { goal = null; path = []; });

  function update(delta, cat, height, playing) {
    me = cat;
    here = stageOf(cat.position, height);
    button.style.display = playing ? 'block' : 'none';
    hud.style.display = playing && goal && here !== 'cave' ? 'block' : 'none';
    if (!goal || !playing) return;
    const p = cat.position;
    let name = goal.name, x = goal.x, z = goal.z;
    if (here !== goal.stage) {
      const via = VIA[here]?.[goal.stage];
      if (!via) { hud.textContent = `まず外に出よう → ${goal.name}　✕`; path = []; return; }
      [, name, x, z] = find(here, via);
    }
    if (here === goal.stage && Math.hypot(p.x - x, p.z - z) < 1.6) {
      hud.textContent = `🎉 ${name}に到着！`;
      goal = null; path = [];
      setTimeout(() => { if (!goal) hud.style.display = 'none'; }, 2500);
      return;
    }
    timer -= delta;
    if (timer <= 0) {
      timer = 1.5;
      path = here === 'sewer' ? [[x, z]] : route(p, [x, z], height);
    }
    while (path.length > 1 && Math.hypot(p.x - path[0][0], p.z - path[0][1]) < 1.1) path.shift();
    const [nx, nz] = path[Math.min(2, path.length - 1)] || [x, z];
    const forward = camera.getWorldDirection(camera.position.clone());
    const dx = nx - p.x, dz = nz - p.z;
    const angle = Math.atan2(forward.x * dz - forward.z * dx, forward.x * dx + forward.z * dz);
    const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(Math.round(angle / (Math.PI / 4)) + 8) % 8];
    hud.textContent = `${arrow} ${name} まで ${Math.round(Math.hypot(x - p.x, z - p.z))}m　✕`;
  }
  return { update, isOpen: () => open };
}
