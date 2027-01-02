// 実績と図鑑（家の本棚で見られる）
import { FISH } from './fishing.js';

const LIST = [
  ['city', '都会デビュー', '電車で都市へ行く'],
  ['firstFish', 'はじめての1匹', '池で魚を釣る'],
  ['goldFish', 'まぼろしの魚', '金のコイを釣る'],
  ['allFish', 'おさかな博士', '図鑑をすべてうめる'],
  ['sewer', '地下の冒険家', '地下ステージをクリア'],
  ['swing', 'ブランコ名人', 'ブランコで600点以上'],
  ['dash', 'おさかなダッシュ', 'パソコンのゲームで10匹集める'],
  ['meal', 'ごちそうさま', 'ごはんを食べ終える'],
  ['claw', 'つめの手入れ', '爪とぎをする'],
  ['shop', 'おしゃれさん', 'アクセサリーを買う'],
  ['crown', 'ねこの王さま', '金の王冠を着る'],
  ['firstPrize', 'はじめての景品', 'クレーンゲームで景品を取る'],
  ['goldPrize', '金のねこゲット', '金のねこのぬいぐるみを取る'],
  ['allPrize', 'ぬいぐるみ博士', '8種類すべて集める'],
  ['beach', '海だ！', '電車で海辺へ行く'],
  ['island', '無人島の冒険', '船で島へ行く'],
  ['treasure', 'トレジャーハンター', '島の宝箱を開ける'],
  ['seaFish', '海釣りデビュー', '桟橋で海の魚を釣る'],
  ['firstFigure', 'はじめてのフィギュア', 'ガチャを回す'],
  ['allFigure', 'フィギュアコレクター', 'フィギュアを16種類集める'],
  ['farmTrip', '田舎へようこそ', '電車で田舎へ行く'],
  ['harvest', 'はじめての収穫', '畑の野菜を収穫する'],
  ['cook', '手料理', '収穫した野菜で料理を作って食べる'],
  ['vegSale', '八百屋と取引', '野菜を八百屋で売る'],
  ['allCrop', '農家のねこ', '7種類すべて収穫する'],
    ['maze', '洞窟の探検家', '島の洞窟の宝箱を開ける'],
  ['mine', '鉱山の探検家', '島の鉱山で鉱石を見つける'],
  ['survive', '森からの生還', '森を脱出する'],
];

const SHELF = { x: -7.85, z: -10.8, height: 2.7 };
const KEY = 'sochan-achievements';

const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
};

export function createAchievements({ game, onOpen }) {
  const done = read(KEY);

  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };

  const BUTTON = 'border:none;border-radius:12px;padding:12px 18px;margin:4px;font-size:15px;';

  // ===== 達成したときの表示 =====
  const toast = make(
    'div',
    game,
    'position:absolute;left:50%;top:70px;transform:translateX(-50%);z-index:12;display:none;width:min(84%,320px);padding:12px;background:rgba(0,0,0,.7);color:#fff;text-align:center;white-space:pre-line;pointer-events:none;'
  );

  const queue = [];
  let timer = 0;

  function unlock(id) {
    if (done[id]) return;

    const item = LIST.find((a) => a[0] === id);
    if (!item) return;

    done[id] = true;

    try {
      localStorage.setItem(KEY, JSON.stringify(done));
    } catch {
      /* 保存できない */
    }

    queue.push(`🏆 実績を達成！\n${item[1]}`);
  }

  // ===== 本棚 =====
  const start = make(
    'button',
    game,
    BUTTON + 'position:absolute;left:50%;bottom:235px;transform:translateX(-50%);z-index:5;display:none;white-space:nowrap;',
    '📚 本棚を見る'
  );

  const overlay = make(
    'div',
    game,
    'position:absolute;inset:0;z-index:9;display:none;overflow-y:auto;background:rgba(16,24,40,.94);color:#fff;text-align:center;padding:70px 16px 24px;touch-action:pan-y;'
  );

  let open = false;
  let near = false;

  function page(tab) {
    overlay.replaceChildren();

    const tabs = make('div', overlay, '');

    for (const [name, label] of [
      ['list', '🏆 実績'],
      ['book', '🐟 図鑑']
    ]) {
      make('button', tabs, BUTTON, label)
        .addEventListener('click', () => page(name));
    }

    const record = read('sochan-fish');

    const rows = tab === 'list'
      ? LIST.map(([id, name, how]) =>
          `${done[id] ? '🏆' : '🔒'} ${name}\n${how}`
        )
      : FISH.map((f) =>
          record[f.id]
            ? `🐟 ${f.name}　×${record[f.id]}`
            : '❔ ？？？'
        );

    const count = tab === 'list'
      ? LIST.filter((a) => done[a[0]]).length
      : FISH.filter((f) => record[f.id]).length;

    make(
      'h2',
      overlay,
      'margin:10px;',
      `${tab === 'list' ? '実績' : '図鑑'} ${count} / ${rows.length}`
    );

    for (const row of rows) {
      make(
        'p',
        overlay,
        'margin:6px auto;max-width:340px;padding:8px;border:1px solid #d9b98c;border-radius:10px;white-space:pre-line;',
        row
      );
    }

    make('button', overlay, BUTTON, 'とじる')
      .addEventListener('click', () => {
        open = false;
        overlay.style.display = 'none';
      });
  }

  function show() {
    if (!near || open) return;

    open = true;
    onOpen();
    overlay.style.display = 'block';
    page('list');
  }

  start.addEventListener('click', show);

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyB' && !e.repeat) show();
  });

  function update(delta, p, height, enabled) {
    near =
      enabled &&
      !open &&
      Math.abs(height - SHELF.height) < 0.3 &&
      Math.hypot(p.x - SHELF.x, p.z - SHELF.z) < 0.8;

    start.style.display = near ? 'block' : 'none';

    timer -= delta;

    if (timer > 0) return;

    const next = queue.shift();

    toast.style.display = next ? 'block' : 'none';

    if (next) {
      toast.textContent = next;
      timer = 3;
    }
  }

  return {
    unlock,
    update,
    isOpen: () => open
  };
}
