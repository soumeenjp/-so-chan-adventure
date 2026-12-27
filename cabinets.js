// アーケードゲーム機のミニゲーム（1回1コイン）
const COST = 1;
const W = 360, H = 400;
const rand = (n) => Math.floor(Math.random() * n);

export function createCabinets({ game, spend, addCoins, onOpen }) {
  let c;
  const text = (s, x, y, size = 20, color = '#fff') => {
    c.font = `bold ${size}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = color; c.fillText(s, x, y);
  };
  // each: init() で状態を作り、step(dt) で描く。unit 点ごとに1コイン
  const GAMES = [
    { name: 'もぐらたたき', help: '出てきたねずみをタップ！', time: 20, unit: 4,
      init(s) { s.hole = 4; s.wait = 0.9; },
      step(s, dt) {
        s.wait -= dt;
        if (s.wait <= 0) { s.hole = rand(9); s.wait = 0.55 + Math.random() * 0.4; }
        for (let i = 0; i < 9; i++) {
          const x = 70 + (i % 3) * 110, y = 110 + Math.floor(i / 3) * 110;
          c.fillStyle = '#3a2a20'; c.beginPath(); c.ellipse(x, y + 22, 42, 16, 0, 0, 7); c.fill();
          if (i === s.hole) text('🐭', x, y, 54);
        }
      },
      tap(s, x, y) {
        const i = Math.floor((x - 15) / 110) + Math.floor((y - 55) / 110) * 3;
        if (i === s.hole) { s.score++; s.hole = -1; s.wait = 0.25; }
      } },
    { name: 'おさかなキャッチ', help: '指を左右に動かして魚を取ろう（長ぐつはダメ）', time: 25, unit: 5,
      init(s) { s.x = W / 2; s.things = []; s.wait = 0; },
      step(s, dt) {
        s.wait -= dt;
        if (s.wait <= 0) { s.things.push({ x: 30 + rand(W - 60), y: 30, bad: Math.random() < 0.25 }); s.wait = 0.55; }
        for (const t of s.things) {
          t.y += (160 + s.score * 6) * dt;
          if (t.y > 345 && t.y < 385 && Math.abs(t.x - s.x) < 40) { s.score = Math.max(0, s.score + (t.bad ? -3 : 1)); t.y = 999; }
          text(t.bad ? '👢' : '🐟', t.x, t.y, 32);
        }
        s.things = s.things.filter((t) => t.y < H);
        text('🐱', s.x, 366, 54);
      },
      move(s, x) { s.x = x; }, tap(s, x) { s.x = x; } },
    { name: 'ブロックくずし', help: '指で板を動かして、玉を打ち返そう', time: 60, unit: 8,
      init(s) {
        Object.assign(s, { x: W / 2, lives: 3, ball: { x: W / 2, y: 300, vx: 130, vy: -220 } });
        s.bricks = [...Array(30).keys()].map((i) => ({ x: 15 + (i % 6) * 55, y: 50 + Math.floor(i / 6) * 24 }));
      },
      step(s, dt) {
        const b = s.ball;
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < 8 || b.x > W - 8) b.vx = (b.x < 8 ? 1 : -1) * Math.abs(b.vx);
        if (b.y < 30) b.vy = Math.abs(b.vy);
        if (b.vy > 0 && b.y > 362 && b.y < 378 && Math.abs(b.x - s.x) < 48) { b.vy = -Math.abs(b.vy); b.vx = (b.x - s.x) * 6; }
        if (b.y > H) { s.lives--; Object.assign(b, { x: s.x, y: 300, vx: 130, vy: -220 }); if (!s.lives) s.left = 0; }
        const hit = s.bricks.findIndex((k) => b.x > k.x && b.x < k.x + 50 && b.y > k.y && b.y < k.y + 18);
        if (hit >= 0) { s.bricks.splice(hit, 1); b.vy *= -1; s.score++; if (!s.bricks.length) s.left = 0; }
        for (const k of s.bricks) { c.fillStyle = `hsl(${k.y * 3},75%,60%)`; c.fillRect(k.x, k.y, 50, 18); }
        c.fillStyle = '#fff'; c.fillRect(s.x - 42, 370, 84, 12);
        c.beginPath(); c.arc(b.x, b.y, 8, 0, 7); c.fill();
        text('♥'.repeat(s.lives), 320, 20, 18, '#ff7fbf');
      },
      move(s, x) { s.x = x; }, tap(s, x) { s.x = x; } },
    { name: 'しんけいすいじゃく', help: '同じ絵を2枚めくろう', time: 40, unit: 2,
      init(s) {
        s.cards = [...'🐟🐱🧶🐭🍙🌸', ...'🐟🐱🧶🐭🍙🌸'].sort(() => Math.random() - 0.5);
        Object.assign(s, { up: [], done: [], wait: 0 });
      },
      step(s, dt) {
        if (s.up.length === 2 && (s.wait -= dt) <= 0) s.up = [];
        s.cards.forEach((icon, i) => {
          const x = 15 + (i % 3) * 115, y = 40 + Math.floor(i / 3) * 90;
          const face = s.up.includes(i) || s.done.includes(i);
          c.fillStyle = face ? '#fff6e0' : '#d9668a'; c.fillRect(x, y, 100, 80);
          text(face ? icon : '🐾', x + 50, y + 42, 38, '#fff');
        });
      },
      tap(s, x, y) {
        const i = Math.floor((x - 15) / 115) + Math.floor((y - 40) / 90) * 3;
        if (i < 0 || i >= 12 || s.up.length === 2 || s.up.includes(i) || s.done.includes(i)) return;
        s.up.push(i);
        if (s.up.length < 2) return;
        if (s.cards[s.up[0]] === s.cards[i]) { s.done.push(...s.up); s.up = []; s.score++; if (s.done.length === 12) s.left = 0; }
        else s.wait = 0.7;
      } },
  ];
  // 左の壁の4台の前
  const SPOTS = GAMES.map((g, i) => ({ g, x: -19.8, z: 26 + i * 1.4 }));

  const make = (tag, parent, style, label = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = label;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;padding:12px 18px;margin:4px;font-size:15px;';
  const start = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;');
  const overlay = make('div', game, 'position:absolute;inset:0;z-index:9;display:none;overflow-y:auto;background:rgba(16,24,40,.96);color:#fff;text-align:center;padding:64px 12px 20px;touch-action:none;user-select:none;');
  const info = make('p', overlay, 'margin-bottom:8px;white-space:pre-line;');
  const view = make('canvas', overlay, 'position:static;display:block;width:100%;max-width:360px;height:auto;margin:0 auto 8px;border-radius:12px;pointer-events:auto;touch-action:none;');
  view.width = W; view.height = H;
  c = view.getContext('2d');
  const again = make('button', overlay, BUTTON, `もう一回（${COST}コイン）`);
  const quit = make('button', overlay, BUTTON, 'やめる');

  let open = false, near = null, current = null, s = null;
  function play() {
    if (!spend(COST)) { info.textContent = 'コインが足りないよ'; return; }
    s = { score: 0, left: current.time, running: true };
    current.init(s);
    again.style.display = 'none';
    info.textContent = `${current.name}\n${current.help}`;
  }
  function use() {
    if (!near || open) return;
    open = true;
    current = near.g;
    s = null;
    c.clearRect(0, 0, W, H);
    onOpen();
    overlay.style.display = 'block';
    start.style.display = 'none';
    play();
  }
  const point = (e) => {
    const r = view.getBoundingClientRect();
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
  };
  view.addEventListener('pointerdown', (e) => { e.preventDefault(); if (s?.running) current.tap(s, ...point(e)); });
  view.addEventListener('pointermove', (e) => { if (s?.running) current.move?.(s, ...point(e)); });
  start.addEventListener('click', use);
  again.addEventListener('click', play);
  quit.addEventListener('click', () => { open = false; s = null; overlay.style.display = 'none'; });
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) use(); });

  function update(delta, p, height, playing) {
    near = playing && !open && height < 0.3
      ? SPOTS.find((m) => Math.abs(p.x - m.x) < 0.55 && Math.abs(p.z - m.z) < 0.55) || null
      : null;
    start.style.display = near ? 'block' : 'none';
    if (near) start.textContent = `🕹 ${near.g.name}（${COST}コイン）`;
    if (!open) { again.style.display = ''; return; }
    if (!s?.running) return;
    s.left -= delta;
    c.fillStyle = '#1d1440'; c.fillRect(0, 0, W, H);
    current.step(s, delta);
    text(`点 ${s.score}　のこり ${Math.max(0, Math.ceil(s.left))}秒`, 130, 20, 17);
    if (s.left > 0) return;
    s.running = false;
    const coins = Math.min(4, Math.floor(s.score / current.unit));
    addCoins(coins);
    c.fillStyle = 'rgba(0,0,0,.65)'; c.fillRect(0, 0, W, H);
    text('おしまい！', W / 2, 170, 40, '#ffe36e');
    text(`${s.score}点　${coins}コインもらった`, W / 2, 230, 22);
    again.style.display = '';
  }
  return { update, isOpen: () => open };
}
