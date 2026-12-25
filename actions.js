// 釣り・ごはん・爪とぎ・魚をくわえる（道具とボタン）
import * as THREE from 'three';
import { block } from './map.js';

export const EXTRA_POSES = ['fish', 'eat', 'claw', 'pickup'];

const POST = { x: -15.6, y: 2.7, z: -11.6 };       // そうちゃんの部屋の爪とぎ柱

export function createExtras({ scene, game, onSelect, onClaw, takeFood }) {
  const mat = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
  const mesh = (parent, geometry, color, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometry, mat(color));
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const box = (parent, w, h, d, color, x, y, z) => mesh(parent, new THREE.BoxGeometry(w, h, d), color, x, y, z);
  const group = (parent) => {
    const g = new THREE.Group();
    g.visible = false;
    parent.add(g);
    return g;
  };
  function fishModel(parent, size) {          // 横向きの魚
    const g = new THREE.Group();
    parent.add(g);
    mesh(g, new THREE.SphereGeometry(size, 16, 10).scale(1.8, 0.75, 0.45), 0x6fa8c8);
    mesh(g, new THREE.ConeGeometry(size * 0.75, size, 3).rotateZ(-Math.PI / 2).scale(1, 1, 0.3), 0x4f86a8, -size * 2.1, 0, 0);
    mesh(g, new THREE.SphereGeometry(size * 0.14, 8, 6), 0x111111, size * 1.25, size * 0.2, size * 0.36);
    return g;
  }

  // ===== 道具（単位は約1m） =====
  const chair = group(scene);                 // 椅子と水おけ
  const float = mesh(chair, new THREE.SphereGeometry(0.022, 12, 8), 0xe0433a, 0, 0.035, 0.62);
  let biting = false;

  const stick = (color, r) => {               // 2点を結ぶ棒
    const m = mesh(scene, new THREE.CylinderGeometry(r, r, 1, 8), color);
    m.visible = false;
    return m;
  };
  const rod = stick(0x7a4a28, 0.007);
  const line = stick(0xf2f2f2, 0.0015);
  const UP = new THREE.Vector3(0, 1, 0);
  const connect = (m, a, b) => {
    const d = b.clone().sub(a);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.scale.y = d.length();
    m.quaternion.setFromUnitVectors(UP, d.normalize());
  };

  const bowl = group(scene);
  mesh(bowl, new THREE.CylinderGeometry(0.09, 0.07, 0.04, 20), 0x4a78c0, 0, 0.02, 0);
  const kibble = [];
  for (let i = 0; i < 9; i++) {
    kibble[i] = mesh(bowl, new THREE.SphereGeometry(0.018, 8, 6), 0x9a6232,
      Math.cos(i * 2.4) * 0.05 * (i / 9), 0.045, Math.sin(i * 2.4) * 0.05 * (i / 9));
  }

  const post = group(scene);                  // 爪とぎの柱（いつも置いてある）
  post.visible = true;
  post.position.set(POST.x - 0.235, POST.y, POST.z);
  post.rotation.y = Math.PI / 2;
  block(POST.x, POST.z, 0.08, 0.11, false, POST.y, POST.y + 0.6);
  box(post, 0.26, 0.03, 0.2, 0x8a6240, 0, 0.015, 0.25);
  box(post, 0.11, 0.56, 0.08, 0xc9a873, 0, 0.3, 0.235);
  for (let y = 0.08; y < 0.55; y += 0.035) box(post, 0.115, 0.006, 0.085, 0x9a7a4c, 0, y, 0.235);

  const floorFish = fishModel(scene, 0.03);
  floorFish.visible = false;

  let mouthFish = null;
  function dressUp(cat) {                     // モデル読み込み直後（大きさを変える前）に呼ぶ
    mouthFish = fishModel(cat, 0.13);
    mouthFish.position.set(0, 1.39, 1.23);
    mouthFish.visible = false;
    cat.updateMatrixWorld(true);
    (cat.getObjectByName('head') || cat).attach(mouthFish);
  }

  // ===== ボタン =====
  const STYLE = 'position:absolute;left:16px;z-index:4;width:90px;height:44px;border-radius:12px;font-size:13px;display:none;touch-action:none;';
  const button = (label, top, action) => {
    const b = document.createElement('button');
    b.style.cssText = `${STYLE}top:${top}px;`;
    b.textContent = label;
    b.addEventListener('click', action);
    game.appendChild(b);
    return b;
  };
  let opened = false;
  let carrying = false;
  let pickTime = 0;
  let kind = null;                             // くわえる魚の種類
  function setFish(f) {
    kind = f;
    for (const model of [mouthFish, floorFish]) {
      if (!model) continue;
      model.children[0].material.color.set(f.color);
      model.children[1].material.color.set(f.color).multiplyScalar(0.7);
      model.userData.base ||= model.scale.clone();
      model.userData.size = [f.size * f.long / 1.8, f.size * f.fat / 0.75, f.size];
      model.scale.copy(model.userData.base).multiply(new THREE.Vector3(...model.userData.size));
    }
  }
  const note = document.createElement('div');
  note.style.cssText = 'position:absolute;left:50%;top:230px;transform:translateX(-50%);z-index:5;display:none;width:min(80%,300px);padding:10px;background:rgba(0,0,0,.7);color:#fff;text-align:center;border-radius:14px;';
  game.appendChild(note);
  let noteTime = 0;
  const say = (text) => { note.textContent = text; note.style.display = 'block'; noteTime = 3; };

  const clawButton = document.createElement('button');
  clawButton.style.cssText = 'position:absolute;left:50%;bottom:170px;transform:translateX(-50%);z-index:4;display:none;padding:12px 18px;border-radius:12px;font-size:15px;white-space:nowrap;';
  clawButton.textContent = '🐾 爪とぎする';
  game.appendChild(clawButton);
  let nearPost = false;
  const useClaw = () => { if (nearPost) onClaw({ x: POST.x - 0.235, z: POST.z, height: POST.y, angle: Math.PI / 2 }); };
  clawButton.addEventListener('click', useClaw);
  window.addEventListener('keydown', (e) => { if (e.code === 'KeyG' && !e.repeat) useClaw(); });

  const list = [['ごはん', 'eat'], ['魚くわえ', 'pickup']].map(
    ([label, name], i) => button(label, 242 + i * 52, () => {
      opened = false;
      if (name === 'pickup' && carrying) { carrying = false; return; }   // もう一度押すと放す
      pickTime = 0;
      if (name === 'pickup') {
        if (!kind) { say('まだ魚がないよ。釣り堀で釣ってね'); return; }
        onSelect(name);
      } else {
        onSelect(name, () => {                 // 食べ始める時だけ1つ使う
          const food = takeFood();
          if (!food) { say('ごはんがないよ。そうちゃんマートのレジで買ってね'); return false; }
          for (const piece of kibble) piece.material.color.set(food.color);
          say(`${food.name} を食べるよ`);
          return true;
        });
      }
    }));
  const menu = button('しぐさ ＋', 190, () => { opened = !opened; });

  // ===== 毎フレーム =====
  const left = new THREE.Vector3();
  const right = new THREE.Vector3();
  const forward = new THREE.Vector3();
  let time = 0;

  function update(delta, cat, height, pose, playing) {
    menu.style.display = playing ? 'block' : 'none';
    for (const b of list) b.style.display = playing && opened ? 'block' : 'none';
    time += delta;
    noteTime -= delta;
    if (noteTime <= 0) note.style.display = 'none';
    nearPost = playing && pose !== 'claw' && Math.abs(height - POST.y) < 0.3 &&
      Math.hypot(cat.position.x - POST.x, cat.position.z - POST.z) < 0.7;
    clawButton.style.display = nearPost ? 'block' : 'none';
    for (const [g, name] of [[chair, 'fish'], [bowl, 'eat']]) g.visible = playing && pose === name;
    for (const g of [chair, bowl]) {
      g.position.set(cat.position.x, height, cat.position.z);
      g.rotation.y = cat.rotation.y;
    }
    forward.set(Math.sin(cat.rotation.y), 0, Math.cos(cat.rotation.y));
    bowl.position.addScaledVector(forward, 0.24);

    // 釣り: 椅子の高さに座らせて、前足の位置から竿を出す
    const fishing = playing && pose === 'fish';
    rod.visible = line.visible = fishing;
    if (fishing) {
      cat.position.y += 0.17;
      cat.updateMatrixWorld(true);
      const a = cat.getObjectByName('front_paw_L');
      const b = cat.getObjectByName('front_paw_R');
      if (a && b) {
        a.getWorldPosition(left).add(b.getWorldPosition(right)).multiplyScalar(0.5);
        const tip = left.clone().addScaledVector(forward, 0.45).add(new THREE.Vector3(0, 0.22, 0));
        float.position.y = biting ? 0.01 + Math.sin(time * 25) * 0.012 : 0.035 + Math.sin(time * 3) * 0.006;
        chair.updateMatrixWorld(true);
        connect(rod, left, tip);
        connect(line, tip, float.getWorldPosition(right));
      }
    }

    // 魚をくわえる
    const picking = playing && pose === 'pickup';
    if (picking) {
      pickTime += delta;
      if (pickTime > 0.8) carrying = true;
    }
    if (mouthFish) mouthFish.visible = carrying;
    floorFish.visible = picking && !carrying;
    floorFish.position.set(cat.position.x, height + 0.015, cat.position.z).addScaledVector(forward, 0.24);
    floorFish.rotation.y = cat.rotation.y;
  }

  const carry = (f) => { setFish(f); carrying = true; };

  return { dressUp, update, carry, setFish, say, bite: (on) => { biting = on; } };
}
