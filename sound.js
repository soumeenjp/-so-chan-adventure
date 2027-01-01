// BGMと効果音（音声ファイルなし。Web Audio でその場で作る）
const KEY = 'sochan-sound';
// notes: 0 は休み、数字は MIDI の音の高さ。step: 1音の秒数
const SONGS = {
  town: { step: 0.3, wave: 'triangle', notes: [72,0,76,79,0,76,74,0, 69,0,72,76,0,74,72,0, 65,0,69,72,0,76,74,72, 67,0,71,74,79,0,0,0], bass: [48,45,41,43] },
  sea: { step: 0.36, wave: 'sine', notes: [76,0,79,0,83,81,79,0, 74,0,78,0,81,0,0,0, 72,0,76,79,0,76,74,0, 71,74,0,79,0,0,0,0], bass: [40,38,45,43] },
  arcade: { step: 0.16, wave: 'square', notes: [72,76,79,84,79,76,72,0, 74,77,81,86,81,77,74,0, 76,79,83,88,83,79,76,0, 79,77,76,74,72,0,84,0], bass: [48,50,52,43] },
  sewer: { step: 0.5, wave: 'sine', notes: [57,0,0,60,0,0,59,0, 0,52,0,0,0,0,0,0, 57,0,0,64,0,0,62,0, 0,0,56,0,0,0,0,0], bass: [33,28,33,32] },
  farm: { step: 0.34, wave: 'triangle', notes: [74,0,76,79,81,0,79,0, 76,74,0,69,0,0,0,0, 69,0,74,76,79,0,76,74, 76,0,74,69,74,0,0,0], bass: [50,45,43,50] },
  island: { step: 0.2, wave: 'triangle', notes: [67,72,0,76,0,74,72,0, 69,74,0,77,0,76,74,0, 71,74,0,79,0,77,76,74, 72,0,76,0,72,0,0,0], bass: [48,50,43,48] },
};
// 8音ごとの和音
const CHORDS = {
  town: [[60,64,67], [57,60,64], [53,57,60], [55,59,62]], sea: [[64,67,71], [62,66,69], [60,64,67], [59,62,67]],
  arcade: [[60,64,67], [62,65,69], [64,67,71], [55,59,62]], sewer: [[57,60,64], [52,55,59], [57,60,65], [56,59,64]],
  island: [[60,64,67], [62,65,69], [55,59,62], [60,64,67]],
  farm: [[62,66,69], [57,61,64], [55,59,62], [62,66,69]],
};

export function createSound({ game }) {
  let muted = false, volume = 0.7;
  try {
    const savedVolume = localStorage.getItem(KEY + '-volume');
    if (savedVolume !== null) volume = Math.max(0, Math.min(1, Number(savedVolume)));
    else if (localStorage.getItem(KEY) === 'off') volume = 0;
    muted = volume === 0;
  } catch { /* 保存なし */ }
  let ctx = null, master, noiseBuffer, song = 'town', step = 0, nextTime = 0;

  function start() {
    if (!ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      ctx = new Audio();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      setInterval(schedule, 100);
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume();
  }
  function envelope(at, length, volume) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(volume, at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    g.connect(master);
    return g;
  }
  function tone(freq, length, { wave = 'sine', volume = 0.15, delay = 0, to = freq, at = ctx.currentTime + delay } = {}) {
    const o = ctx.createOscillator();
    o.type = wave;
    o.frequency.setValueAtTime(freq, at);
    o.frequency.exponentialRampToValueAtTime(to, at + length);
    o.connect(envelope(at, length, volume));
    o.start(at);
    o.stop(at + length);
  }
  function noise(length, freq, volume, delay = 0) {
    const at = ctx.currentTime + delay;
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    s.buffer = noiseBuffer;
    f.type = 'lowpass';
    f.frequency.value = freq;
    s.connect(f).connect(envelope(at, length, volume));
    s.start(at);
    s.stop(at + length);
  }
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  function schedule() {
    if (ctx.state !== 'running') return;
    nextTime = Math.max(nextTime, ctx.currentTime + 0.05);
    while (nextTime < ctx.currentTime + 0.3) {
      const s = SONGS[song], i = step % s.notes.length, bar = Math.floor(i / 8);
      const volume = s.wave === 'square' ? 0.025 : 0.065;
      const second = Math.floor(step / s.notes.length) % 2 === 1;     // 2周目は変化をつける
      const note = s.notes[i];
      if (note) {
        tone(hz(note), s.step * 1.8, { wave: s.wave, volume, at: nextTime });
        tone(hz(note), s.step * 1.4, { wave: 'sine', volume: volume * 0.35, at: nextTime + s.step * 1.5 });       // こだま
        if (second) tone(hz(note + 12), s.step, { wave: 'sine', volume: volume * 0.3, at: nextTime });
      }
      if (i % 8 === 0) for (const n of CHORDS[song][bar]) tone(hz(n), s.step * 8, { wave: 'sine', volume: 0.025, at: nextTime });
      if (i % 4 === 0) tone(hz(s.bass[bar]), s.step * 3, { wave: 'triangle', volume: 0.09, at: nextTime });
      else if (i % 4 === 2) tone(hz(s.bass[bar] + 7), s.step * 1.5, { wave: 'triangle', volume: 0.05, at: nextTime });
      if (song !== 'sewer') {                                         // 軽いリズム
        const delay = nextTime - ctx.currentTime;
        if (i % 4 === 0) tone(110, 0.14, { to: 45, volume: 0.12, at: nextTime });
        if (i % 2 === 1) noise(0.03, 7000, 0.035, delay);
      }
      if ((song === 'sea' || song === 'island') && i % 16 === 0) noise(4, 600, 0.12, nextTime - ctx.currentTime);  // 波の音
      if (song === 'farm' && i % 12 === 6) for (let k = 0; k < 3; k++) tone(2600, 0.07, { to: 3400, volume: 0.03, at: nextTime + k * 0.11 });   // 鳥の声
      nextTime += s.step;
      step++;
    }
  }

  // ===== 効果音 =====
  const notes = (list, gap, options) => list.forEach((n, i) => tone(hz(n), gap * 2, { ...options, delay: i * gap }));
  const SFX = {
    dig: () => { noise(0.12, 900, 0.3); noise(0.12, 700, 0.25, 0.14); },
    click: () => tone(660, 0.07, { to: 880, volume: 0.1 }),
    jump: () => tone(300, 0.18, { to: 700, wave: 'triangle', volume: 0.14 }),
    step: () => noise(0.05, 500, 0.09),
    coin: () => notes([83, 88], 0.08, { wave: 'square', volume: 0.06 }),
    fanfare: () => notes([72, 76, 79, 84], 0.11, { wave: 'triangle', volume: 0.18 }),
    fail: () => notes([64, 60, 55], 0.14, { wave: 'triangle', volume: 0.15 }),
    bite: () => { noise(0.2, 1500, 0.25); notes([88, 88], 0.12, { volume: 0.18 }); },
    meow: () => { tone(650, 0.18, { to: 900, wave: 'sawtooth', volume: 0.05 }); tone(900, 0.35, { to: 500, wave: 'sawtooth', volume: 0.05, delay: 0.17 }); },
    train: () => { for (let i = 0; i < 8; i++) noise(0.12, 350, 0.4, i * 0.24 + (i % 2) * 0.05); notes([79, 76], 0.3, { wave: 'square', volume: 0.05 }); },
  };
  const play = (name) => { if (ctx && ctx.state === 'running' && !muted) SFX[name](); };

  // ===== 画面の操作と文字の変化に合わせて鳴らす =====
  window.addEventListener('keydown', start);
  window.addEventListener('pointerup', start);
  game.addEventListener('pointerdown', (e) => {
    start();
    const b = e.target.closest?.('button');
    if (b) play(/丸まる|耳かき|ごはん/.test(b.textContent) ? 'meow' : 'click');
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (ctx) ctx[document.hidden ? 'suspend' : 'resume']();
  });
  const seen = new WeakMap();
  let money = null;
  new MutationObserver((list) => {
    for (const { target } of list) {
      const e = target.nodeType === 3 ? target.parentElement : target;
      if (!e || e === game || e.tagName === 'BUTTON') continue;
      const text = e.textContent;
      if (seen.get(e) === text) continue;
      seen.set(e, text);
      if (text.startsWith('🪙')) {
        if (money !== null && money !== text) play('coin');
        money = text;
      } else if (text.includes('ガタンゴトン')) play('train');
      else if (text.includes('種をまいた')) play('dig');
      else if (text.includes('いただきます')) play('meow');
      else if (text.includes('買い取った')) play('coin');
      else if (text.includes('❗')) play('bite');
      else if (/実績を達成|釣れた|ゲット！|クリア！|収穫した/.test(text) && text.length < 80) play('fanfare');
      else if (/にげられた|切れちゃった|落ちちゃった|おしい|からぶり/.test(text) && text.length < 80) play('fail');
    }
  }).observe(game, { subtree: true, childList: true, characterData: true });

  // ===== 音のオン・オフ =====
  const button = document.createElement('button');
  button.style.cssText = 'position:absolute;right:16px;top:204px;z-index:10;width:48px;height:48px;border-radius:50%;font-size:20px;';
  button.textContent = muted ? '🔇' : '🔊';
  button.addEventListener('click', () => setVolume(muted ? 0.7 : 0));
  function setVolume(value) {
    volume = Math.max(0, Math.min(1, Number(value) || 0));
    muted = volume === 0;
    button.textContent = muted ? '🔇' : '🔊';
    if (master) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.02);
    try {
      localStorage.setItem(KEY + '-volume', String(volume));
      localStorage.setItem(KEY, muted ? 'off' : 'on');
    } catch { /* 保存できない */ }
  }
  const getVolume = () => volume;
  game.appendChild(button);
  button.style.display = 'none';
  const setButtonVisible = (visible) => { button.style.display = visible ? 'block' : 'none'; };

  // ===== 毎フレーム: 場所でBGMを変え、足音とジャンプ音を鳴らす =====
  let last = null, walked = 0, rising = false;
  function update(delta, p, height, playing) {
    const next = height > 95 ? 'town' : height > 50 ? 'farm' : p.z > 90 ? (p.x > 6 ? 'sea' : p.x < -8 ? 'island' : 'sewer')
      : Math.abs(p.x + 15.5) < 5.5 && Math.abs(p.z - 12) < 4.5 ? 'arcade' : 'town';
    if (next !== song) { song = next; step = 0; }
    if (last && playing) {
      const moved = Math.hypot(p.x - last.x, p.z - last.z), up = height - last.h;
      if (moved < 1) {                                        // ワープは除く
        const jumping = up > delta * 1.8;
        if (jumping && !rising) play('jump');
        rising = jumping;
        if (Math.abs(up) < 0.01) walked += moved;
        if (walked > 0.28) { walked = 0; play('step'); }
      }
    }
    last = { x: p.x, z: p.z, h: height };
  }
  return { update, setButtonVisible, setVolume, getVolume };
}
