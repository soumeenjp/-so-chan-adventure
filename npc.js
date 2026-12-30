// NPCの猫と、魚が釣れたときの演出
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { block } from './map.js';
import { FISH } from './fishing.js';
import { makeFish, decorateFish } from './fish.js';

const NPCS = [
  { name: 'とらじい', coat: 'gray', x: 11, y: 0.73, z: 9, angle: Math.PI / 2, pose: 'sleep', talk: [
    'ふぁ〜…おや、そうちゃんか。\nこの街でできることを教えてやろう。',
    '池で「釣り」ができるぞ。\n釣った魚は魚屋で売れるんじゃ。',
    'ゲームセンターではUFOキャッチャー、\nゲーム機、ガチャが楽しめる。',
    'そうちゃんマートやパソコンで\n買い物。ブランコやマンホールの地下も面白いぞ。',
    '駅から電車で海辺と田舎へ行ける。\n海辺の桟橋からは船で島へ渡れるぞ。',
    '迷ったら「🗺地図」を見るんじゃ。\nでは、わしはもうひと眠り…zzz',
  ] },
  { name: 'ちゃたろう', coat: 'orange', x: -20.7, y: 0.17, z: 26, angle: Math.PI / 2, pose: 'fish', talk: [
    'やあ！ ぼくは釣りが大好きなんだ。',
    '池のまわりの切り株で「椅子に座って釣る」を押してね。',
    'うきがしずんで❗が出たら、すぐ「あわせる！」だよ。\n早すぎても遅すぎてもダメ。',
    '次は長押しで巻くんだ。白い線が緑の中にあると\n黄色いゲージがたまるよ。赤は糸が切れる！',
    '「金のコイ」は、めったに出ない幻の魚さ。\n引きもすごく強いから、こまめに押したり離したりしてね。',
    '何度も釣るのがいちばんの近道だよ。がんばって！',
  ] },
];

// 毛の色を塗りかえる（しま模様はそのまま）
function recolor(map, coat) {
  const { width, height } = map.image;
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const c = canvas.getContext('2d');
  c.drawImage(map.image, 0, 0);
  const pixels = c.getImageData(0, 0, width, height), d = pixels.data;
  for (let i = 0; i < d.length; i += 4) {
    const light = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
    if (light > 0.82) continue;                               // 白い毛は残す
    const rgb = coat === 'gray'
      ? [110 + light * 140, 112 + light * 140, 120 + light * 140]
      : [120 + light * 190, 55 + light * 160, 15 + light * 90];
    d.set(rgb, i);
  }
  c.putImageData(pixels, 0, 0);
  const texture = map.clone();
  texture.source = new THREE.Source(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function createNPC({ scene, game, onOpen }) {
  const cats = [];
  new GLTFLoader().load('./models/so_chan5.glb', (gltf) => {
    for (const npc of NPCS) {
      const root = clone(gltf.scene);
      root.traverse((o) => {
        if (!o.isMesh) return;
        o.material = o.material.clone();
        if (o.material.map) {
          try { o.material.map = recolor(o.material.map, npc.coat); }
          catch { o.material.color.set(npc.coat === 'gray' ? 0xaaaabb : 0xffb066); }
        }
        o.castShadow = true;
        o.frustumCulled = false;
      });
      root.scale.setScalar(0.22);
      const ground = -new THREE.Box3().setFromObject(root).min.y;
      root.position.set(npc.x, npc.y + ground, npc.z);
      root.rotation.y = npc.angle;
      scene.add(root);
      const mixer = new THREE.AnimationMixer(root);
      const clip = gltf.animations.find((a) => a.name.toLowerCase() === npc.pose) || gltf.animations.find((a) => a.name.toLowerCase() === 'idle');
      if (clip) mixer.clipAction(clip).play();
      cats.push({ npc, mixer });
    }
  });
  const mat = (color) => new THREE.MeshStandardMaterial({ color });
  const add = (geometry, color, x, y, z) => {
    const m = new THREE.Mesh(geometry, mat(color));
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };
  // 釣り猫の椅子、竿、うき
  add(new THREE.CylinderGeometry(0.15, 0.18, 0.18, 14), 0x6e4a2c, -20.82, 0.09, 26);
  add(new THREE.CylinderGeometry(0.007, 0.007, 0.65, 8), 0x7a4a28, -20.27, 0.4, 26).rotation.z = -1.15;
  add(new THREE.CylinderGeometry(0.0015, 0.0015, 0.5, 4), 0xf2f2f2, -19.97, 0.27, 26);
  const float = add(new THREE.SphereGeometry(0.03, 10, 8), 0xe0433a, -19.97, 0.04, 26);
  block(-20.75, 26, 0.35, 0.35);

  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;padding:11px 18px;margin:5px;font-size:15px;';
  const talk = make('button', game, BUTTON + 'position:absolute;left:50%;bottom:225px;transform:translateX(-50%);z-index:7;display:none;white-space:nowrap;');
  const dialog = make('div', game, 'position:absolute;left:4%;right:4%;bottom:20px;z-index:11;display:none;padding:14px;border-radius:16px;background:rgba(0,0,0,.85);color:#fff;text-align:center;');
  const who = make('p', dialog, 'font-weight:700;color:#ffd84f;margin-bottom:6px;');
  const words = make('p', dialog, 'white-space:pre-line;line-height:1.8;min-height:76px;');
  const next = make('button', dialog, BUTTON);
  let near = null, speaker = null, page = 0, time = 0;
  function show() {
    who.textContent = speaker.name;
    words.textContent = speaker.talk[page];
    next.textContent = page < speaker.talk.length - 1 ? 'つぎへ ▶' : 'またね';
  }
  function start() {
    if (!near || speaker) return;
    speaker = near;
    page = 0;
    onOpen();
    dialog.style.display = 'block';
    show();
  }
  talk.addEventListener('click', start);
  next.addEventListener('click', () => {
    if (++page < speaker.talk.length) { show(); return; }
    speaker = null;
    dialog.style.display = 'none';
  });
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) start(); });

  // ===== 魚が釣れたときの演出 =====
  const fx = make('canvas', game, 'position:absolute;inset:0;width:100%;height:100%;z-index:13;display:none;pointer-events:auto;');
  fx.width = 360; fx.height = 640;
  const c = fx.getContext('2d');
  let catchData = null;
  function photo(fish) {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(512, 384);
    const studio = new THREE.Scene();
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(1, 2, 3);
    studio.add(sun, new THREE.AmbientLight(0xffffff, 1.3));
    const model = makeFish(1, fish.color);
    decorateFish(model, fish.id);
    model.scale.set(fish.long / 1.8, fish.fat / 0.75, 1);
    model.rotation.y = 0.25;
    studio.add(model);
    const half = Math.max(2.8, fish.long * 1.5);
    const eye = new THREE.OrthographicCamera(-half, half, half * 0.75, -half * 0.75, 0.1, 20);
    eye.position.z = 8;
    renderer.render(studio, eye);
    const image = new Image();
    image.src = renderer.domElement.toDataURL();
    renderer.dispose();
    renderer.forceContextLoss();
    return image;
  }
  function celebrate(fish) {
    let record = {};
    try { record = JSON.parse(localStorage.getItem('sochan-fish')) || {}; } catch { /* 記録なし */ }
    const stars = fish.weight <= 1 ? 5 : fish.weight <= 3 ? 4 : fish.weight <= 6 ? 3 : fish.weight <= 9 ? 2 : 1;
    const cm = Math.round(fish.size * fish.long * 14 * (0.8 + Math.random() * 0.4));
    catchData = { fish, stars, cm, isNew: record[fish.id] === 1, image: photo(fish), t: 0 };
    fx.style.display = 'block';
    navigator.vibrate?.(stars >= 4 ? [100, 50, 100, 50, 300] : 120);
  }
  fx.addEventListener('click', () => { if (catchData?.t > 0.8) catchData.t = 99; });
  const seen = new WeakMap();
  new MutationObserver((list) => {
    for (const { target } of list) {
      const e = target.nodeType === 3 ? target.parentElement : target;
      const text = e?.textContent || '';
      if (!text.startsWith('🎉') || !text.includes('が釣れた') || seen.get(e) === text && catchData) continue;
      seen.set(e, text);
      const fish = FISH.find((f) => text.startsWith(`🎉 ${f.name} が`));
      if (fish && !catchData) celebrate(fish);
    }
  }).observe(game, { subtree: true, childList: true });

  function draw(delta) {
    const d = catchData;
    d.t += delta;
    if (d.t > 5) { catchData = null; fx.style.display = 'none'; return; }
    const rare = d.stars >= 4;
    c.clearRect(0, 0, 360, 640);
    c.fillStyle = rare ? 'rgba(60,35,0,.88)' : 'rgba(10,40,70,.86)'; c.fillRect(0, 0, 360, 640);
    c.save();
    c.translate(180, 290);
    c.rotate(d.t * 0.6);
    c.fillStyle = rare ? 'rgba(255,215,70,.4)' : 'rgba(140,220,255,.22)';
    for (let k = 0; k < 14; k++) { c.rotate(Math.PI / 7); c.beginPath(); c.moveTo(0, 0); c.lineTo(520, -50); c.lineTo(520, 50); c.fill(); }
    c.restore();
    for (let k = 0; k < 70; k++) {                              // しぶきと紙ふぶき
      c.fillStyle = ['#fff', '#7fd8ff', '#ffd84f', '#ff7fbf'][k % (rare ? 4 : 2)];
      c.beginPath();
      c.arc((k * 67) % 360 + Math.sin(d.t * 3 + k) * 10, ((k * 43) % 640 + d.t * (50 + (k % 5) * 35)) % 640, 2 + (k % 3), 0, 7);
      c.fill();
    }
    const pop = Math.min(1, d.t * 2.2), w = 340 * pop * (1 + Math.sin(d.t * 6) * 0.03);
    c.save();
    c.translate(180, 290 - Math.sin(Math.min(1, d.t * 1.6) * Math.PI) * 90);
    c.rotate(Math.sin(d.t * 9) * 0.12 * Math.max(0, 1 - d.t / 3));
    if (d.image.complete) c.drawImage(d.image, -w / 2, -w * 0.375, w, w * 0.75);
    c.restore();
    c.textAlign = 'center';
    const text = (s, y, size, color) => {
      c.font = `bold ${size}px sans-serif`; c.lineWidth = 6; c.strokeStyle = '#12233a'; c.fillStyle = color;
      c.strokeText(s, 180, y); c.fillText(s, 180, y);
    };
    text(rare ? '★大物GET!!★' : 'GET!!', 100, 46, '#ffe36e');
    text(d.fish.name, 450, 38, '#fff');
    text('★'.repeat(d.stars) + '☆'.repeat(5 - d.stars), 492, 30, '#ffd84f');
    text(`${d.cm} cm`, 532, 26, '#bfe6ff');
    if (d.isNew) text('✨ 図鑑に新しく登録！', 575, 22, '#ff9ad0');
    text('タップでとじる', 618, 15, '#fff');
  }

  function update(delta, p, height, playing) {
    time += delta;
    for (const cat of cats) cat.mixer.update(delta);
    float.position.y = 0.04 + Math.sin(time * 3) * 0.008;
    if (catchData) draw(delta);
    near = playing && !speaker ? NPCS.find((n) => height < 1.3 && Math.hypot(p.x - n.x, p.z - n.z) < 1.3) || null : null;
    talk.style.display = near ? 'block' : 'none';
    if (near) talk.textContent = `💬 ${near.name}と話す`;
  }
  return { update, isOpen: () => speaker !== null };
}
