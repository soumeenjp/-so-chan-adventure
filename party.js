// マルチプレイ限定: 釣り大会と、協力もぐらたたき
const COLORS = ['#e0323c', '#2f78e0', '#2fae5a', '#f2c230'];
const FISH_SEC = 180, MOLE_SEC = 30, MOLE_STEP = 1.2, GOAL = 18;

export function createParty({ game, multi, museum, addCoins, onOpen }) {
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BTN = 'border:none;border-radius:12px;padding:12px 16px;margin:5px;font-size:15px;';
  const FULL = 'position:absolute;inset:0;z-index:14;display:none;overflow-y:auto;background:rgba(16,24,40,.96);color:#fff;text-align:center;padding:70px 14px 20px;';
  const open = make('button', game, 'position:absolute;right:16px;top:320px;z-index:10;display:none;width:48px;height:48px;border-radius:50%;font-size:20px;', '🎉');
  const menu = make('div', game, FULL);
  const board = make('div', game, 'position:absolute;left:50%;top:120px;transform:translateX(-50%);z-index:6;display:none;padding:8px 14px;border-radius:12px;background:rgba(0,0,0,.72);color:#fff;font-size:13px;white-space:pre;text-align:center;pointer-events:none;');
  const play = make('div', game, FULL + 'touch-action:none;user-select:none;');
  const info = make('p', play, 'white-space:pre-line;margin-bottom:10px;');
  const grid = make('div', play, 'display:grid;grid-template-columns:repeat(3,90px);gap:10px;justify-content:center;');
  const done = make('button', play, BTN, 'とじる');
  const holes = [...Array(9).keys()].map((i) => {
    const b = make('button', grid, 'height:90px;border-radius:50%;font-size:40px;border-width:6px;');
    b.addEventListener('pointerdown', () => hit(i));
    return b;
  });

  let fish = null, mole = null, artKey = '', artVersion = 0, inArcade = false, shown = 0;
  const art = new Map();
  const nameOf = (slot) => multi.members().find((m) => m.slot === slot)?.name || 'ねこ';

  function startFish() {
    fish = { end: Date.now() + FISH_SEC * 1000, scores: new Map(multi.members().map((m) => [m.slot, 0])), over: false };
  }
  function startMole(seed, list) {
    mole = { seed, list, start: Date.now() + 2000, hits: new Set(), over: false };
    menu.style.display = 'none';
    play.style.display = 'block';
    done.style.display = 'none';
    onOpen();
  }
  function current() {
    const k = Math.floor((Date.now() - mole.start) / 1000 / MOLE_STEP);
    const h = Math.imul(mole.seed + k, 2654435761) >>> 0;
    return { k, hole: (h >>> 8) % 9, owner: mole.list[(h >>> 20) % mole.list.length] };
  }
  function hit(i) {
    if (!mole || mole.over || Date.now() < mole.start) return;
    const m = current();
    const ownerHere = multi.members().some((p) => p.slot === m.owner);
    if (i !== m.hole || mole.hits.has(m.k) || (ownerHere && m.owner !== multi.slot())) return;
    mole.hits.add(m.k);
    multi.send({ k: 'hit', n: m.k });
  }
  done.addEventListener('click', () => { mole = null; play.style.display = 'none'; });

  multi.on((slot, d) => {
    if (d?.k === 'fish' && !(fish && !fish.over)) startFish();
    else if (d?.k === 'score' && fish) fish.scores.set(slot, d.n);
    else if (d?.k === 'mole' && Array.isArray(d.list) && d.list.includes(multi.slot())) startMole(d.seed, d.list);
    else if (d?.k === 'hit' && mole) mole.hits.add(d.n);
    else if (d?.k === 'art' && Array.isArray(d.list)) { art.set(slot, d.list); shown = -1; }
  });

  open.addEventListener('click', () => {
    menu.replaceChildren();
    make('h2', menu, 'margin-bottom:12px;', 'みんなで遊ぶ');
    const add = (label, run, disabled) => {
      const b = make('button', make('div', menu, ''), BTN, label);
      b.disabled = disabled;
      b.addEventListener('click', () => { menu.style.display = 'none'; run(); });
    };
    add('🎣 釣り大会（3分）', () => { startFish(); multi.send({ k: 'fish' }); }, !!fish && !fish.over);
    add(inArcade ? '🔨 協力もぐらたたき' : '🔨 協力もぐらたたき（ゲームセンターで遊べます）', () => {
      const data = { k: 'mole', seed: Math.floor(Math.random() * 1e6), list: multi.members().map((m) => m.slot) };
      multi.send(data);
      startMole(data.seed, data.list);
    }, !inArcade || multi.members().length < 2);
    add('とじる', () => {}, false);
    menu.style.display = 'block';
  });

  function caught() {
    if (!fish || fish.over || !multi.isOn()) return;
    const n = (fish.scores.get(multi.slot()) || 0) + 1;
    fish.scores.set(multi.slot(), n);
    multi.send({ k: 'score', n });
  }

  function update(p) {
    const on = multi.isOn();
    open.style.display = on ? 'block' : 'none';
    inArcade = Math.abs(p.x + 15.5) < 5.5 && Math.abs(p.z - 12) < 4.5 && p.y < 2;
    if (!on) {
      fish = mole = null;
      art.clear();
      artKey = '';
      shown = -1;
      menu.style.display = play.style.display = board.style.display = 'none';
    } else {
      const key = multi.members().map((m) => m.slot).join();
      if (key !== artKey || museum.version() !== artVersion) {
        artKey = key;
        artVersion = museum.version();
        shown = -1;
        multi.send({ k: 'art', list: museum.paintings() });
      }
    }
    if (shown === -1) {
      shown = 0;
      const others = multi.members().filter((m) => m.slot !== multi.slot());
      museum.showFriends(on ? others.map((m) => art.get(m.slot) || []) : []);
    }
    if (fish) {
      const left = Math.ceil((fish.end - Date.now()) / 1000);
      const rank = [...fish.scores].sort((a, b) => b[1] - a[1]);
      if (left <= 0 && !fish.over) {
        fish.over = true;
        if (rank[0][1] > 0 && fish.scores.get(multi.slot()) === rank[0][1]) addCoins(20);
        setTimeout(() => { if (fish?.over) fish = null; }, 10000);
      }
      if (fish) {
        board.textContent = `${fish.over ? '🏆 結果発表（優勝は20コイン）' : `🎣 釣り大会 のこり${left}秒`}\n`
          + rank.map(([s, n], i) => `${i + 1}位 ${nameOf(s)} ${n}匹`).join('\n');
      }
    }
    board.style.display = fish ? 'block' : 'none';
    if (!mole || mole.over) return;
    const wait = mole.start - Date.now();
    const m = wait > 0 ? null : current();
    const left = Math.ceil(MOLE_SEC - (Date.now() - mole.start) / 1000);
    holes.forEach((b, i) => {
      const up = m && i === m.hole && !mole.hits.has(m.k);
      b.textContent = up ? '🐭' : '';
      b.style.setProperty('border-color', up ? COLORS[m.owner] : '#665', 'important');
    });
    info.textContent = wait > 0 ? '自分の色のねずみだけをたたこう！'
      : `あなたの色: ${['赤', '青', '緑', '黄'][multi.slot()]}\nみんなで ${mole.hits.size}/${GOAL}　のこり${Math.max(0, left)}秒`;
    if (left > 0) return;
    mole.over = true;
    const win = mole.hits.size >= GOAL;
    if (win) addCoins(10);
    info.textContent = win ? `成功！ ${mole.hits.size}匹　全員に10コイン` : `あと${GOAL - mole.hits.size}匹！ もう一度挑戦しよう`;
    done.style.display = '';
  }

  return { update, caught, isOpen: () => menu.style.display === 'block' || play.style.display === 'block' };
}
