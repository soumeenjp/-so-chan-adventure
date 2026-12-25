// ブランコのミニゲーム: ゲージの中心でタップすると大きくゆれる
import { seats, SWING } from './map.js';

const TURNS = 10;                                // こげる回数

export function createSwing({ game, ride, getOff, onReward }) {
  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;background:#f0e6d2;color:#222;font-size:16px;padding:14px 20px;margin:4px;touch-action:none;';

  const start = make('button', game,
    BUTTON + 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;', '🎠 ブランコであそぶ');
  const overlay = make('div', game, 'position:absolute;inset:0;z-index:9;display:none;touch-action:none;user-select:none;');
  const panel = make('div', overlay,
    'position:absolute;left:5%;right:5%;bottom:20px;padding:14px;border-radius:14px;background:rgba(0,0,0,.7);color:#fff;text-align:center;');
  const info = make('p', panel, 'margin-bottom:10px;font-size:15px;');
  // ゲージ: まん中ほど高得点
  const bar = make('div', panel,
    'position:relative;height:26px;border-radius:13px;margin-bottom:10px;background:linear-gradient(90deg,#667 0 18%,#4a90d9 18% 32%,#5cb85c 32% 44%,#f2c230 44% 56%,#5cb85c 56% 68%,#4a90d9 68% 82%,#667 82%);');
  const marker = make('div', bar, 'position:absolute;top:-4px;width:6px;height:34px;margin-left:-3px;background:#fff;border-radius:3px;');
  const push = make('button', panel, BUTTON + 'width:100%;font-size:20px;', 'こぐ！');
  const again = make('button', panel, BUTTON, 'もう一回');
  const quit = make('button', panel, BUTTON, 'おりる');

  let seat = null;
  let near = null;
  let time = 0, position = 0, score = 0, turns = 0, wait = 0;
  let playing = false;

  function begin() {
    score = 0;
    turns = TURNS;
    time = 0;
    wait = 0;
    playing = true;
    seat.target = 0.12;
    push.style.display = 'block';
    again.style.display = 'none';
    info.textContent = `黄色のまん中でタップ！ のこり ${turns}回`;
  }
  function open() {
    if (!near || seat) return;
    seat = near;
    seat.locked = true;
    start.style.display = 'none';
    overlay.style.display = 'block';
    ride(seat, true);
    begin();
  }
  function close() {
    if (!seat) return;
    seat.locked = false;
    overlay.style.display = 'none';
    getOff(seat);
    seat = null;
  }
  function tap() {
    if (!playing || wait > 0) return;
    const miss = Math.abs(position - 0.5);
    const [word, point, power] =
      miss < 0.06 ? ['ぴったり！', 100, 0.14] :
      miss < 0.18 ? ['いいね！', 60, 0.09] :
      miss < 0.32 ? ['まあまあ', 30, 0.04] : ['ミス…', 0, -0.1];
    score += point;
    turns -= 1;
    wait = 0.45;
    seat.target = Math.max(0.1, Math.min(0.95, seat.target + power));
    info.textContent = `${word} +${point}　合計 ${score}　のこり ${turns}回`;
    if (turns > 0) return;
    playing = false;
    const reward = Math.floor(score / 200);      // 最大5コイン
    onReward(reward, score);
    let best = score;
    try {
      best = Math.max(score, Number(localStorage.getItem('sochan-swing')) || 0);
      localStorage.setItem('sochan-swing', best);
    } catch { /* 保存できない */ }
    info.textContent = `スコア ${score}（最高 ${best}）　${reward}コインもらった！`;
    push.style.display = 'none';
    again.style.display = 'inline-block';
  }

  start.addEventListener('click', open);
  push.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
  again.addEventListener('click', begin);
  quit.addEventListener('click', close);
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'KeyG') { if (seat) tap(); else open(); }
    if (e.code === 'Space' && seat) { e.preventDefault(); tap(); }
  });

  // 毎フレーム
  function update(delta, p, height, enabled) {
    near = enabled && !seat && height < 1
      ? seats.find((s) => Math.hypot(p.x - s.x, p.z - SWING.z) < 1.1) || null
      : null;
    start.style.display = near ? 'block' : 'none';
    if (!seat) return;
    wait -= delta;
    if (playing && wait <= 0) {
      time += delta * (2.6 + (TURNS - turns) * 0.15);        // だんだん速くなる
      position = (Math.sin(time) + 1) / 2;
      marker.style.left = `${position * 100}%`;
    }
    ride(seat, false);
  }

  return { update, isActive: () => seat !== null };
}
