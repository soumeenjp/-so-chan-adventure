// マルチプレイ（最大4人）。PeerJS で端末どうしをつなぎ、最初に入った人がまとめ役になる
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

const PEERJS = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/+esm';
const PREFIX = 'sochan-adventure-v1-';
const MAX = 4;
const COLORS = [0xe0323c, 0x2f78e0, 0x2fae5a, 0xf2c230];     // 1人目から順の首輪の色
const POSES = ['curl', 'scratch', 'crawl', 'fish', 'eat', 'claw', 'pickup'];
const clean = (name) => String(name || '').slice(0, 8) || 'ねこ';

function collar(cat) {                                        // 大きさを変える前に呼ぶ
  cat.updateMatrixWorld(true);
  const axis = new THREE.Vector3(0, 0.32, 0.27).normalize();
  const ring = new THREE.TorusGeometry(0.3, 0.05, 10, 32)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis));
  const mesh = new THREE.Mesh(ring, new THREE.MeshStandardMaterial({ color: COLORS[0], roughness: 0.4 }));
  mesh.name = 'multiCollar';
  mesh.position.set(0, 1.25, 0.6);
  cat.add(mesh);
  cat.updateMatrixWorld(true);
  (cat.getObjectByName('neck') || cat).attach(mesh);
  return mesh;
}

export function createMulti({ scene, game, start, wardrobe }) {
  let peer = null, host = false, mySlot = 0, started = false, sendTimer = 0, session = 0;
  let myCollar = null, model = null, members = [];
  const links = new Map();                                    // slot → 接続（まとめ役は全員、他はまとめ役だけ）
  const cats = new Map();                                     // slot → 相手のねこ
  let listener = () => {};
  const send = (d) => {
    if (!peer) return;
    if (host) broadcast({ t: 'x', slot: 0, d });
    else if (links.get(0)?.conn.open) links.get(0).conn.send({ t: 'x', d });
  };

  new GLTFLoader().load('./models/so_chan5.glb', (gltf) => { model = gltf; });

  const make = (tag, parent, style, text = '') => {
    const e = document.createElement(tag);
    e.style.cssText = style;
    e.textContent = text;
    parent.appendChild(e);
    return e;
  };
  const BUTTON = 'border:none;border-radius:12px;padding:12px 18px;margin:6px;font-size:16px;';
  const INPUT = 'display:block;width:100%;margin:6px 0 14px;padding:12px;border-radius:10px;border:2px solid #d9b98c;font-size:20px;text-align:center;';
  const screen = make('div', game, 'position:absolute;inset:0;z-index:20;display:none;overflow-y:auto;background:rgba(24,40,34,.97);color:#fff4e0;text-align:center;padding:40px 20px;touch-action:pan-y;');
  const form = make('div', screen, 'max-width:300px;margin:0 auto;');
  make('h2', form, 'margin-bottom:18px;', 'MULTI PLAY');
  make('p', form, '', 'ニックネーム（8文字まで）');
  const nameInput = make('input', form, INPUT);
  nameInput.maxLength = 8;
  try { nameInput.value = localStorage.getItem('sochan-nickname') || ''; } catch { /* 保存なし */ }
  make('p', form, '', '4けたの合言葉（友だちと同じ数字）');
  const codeInput = make('input', form, INPUT);
  codeInput.maxLength = 4;
  codeInput.inputMode = 'numeric';
  const error = make('p', form, 'min-height:22px;color:#ffb3a0;');
  const join = make('button', form, BUTTON, '参加する');
  const back = make('button', form, BUTTON, 'もどる');
  const wait = make('div', screen, 'display:none;max-width:300px;margin:0 auto;');
  const title = make('h2', wait, 'margin-bottom:14px;white-space:pre-line;');
  const list = make('div', wait, 'margin-bottom:18px;');
  const cancel = make('button', wait, BUTTON, 'やめる');

  const toast = make('div', game, 'position:absolute;left:50%;top:120px;transform:translateX(-50%);z-index:12;display:none;padding:8px 14px;border-radius:14px;background:rgba(0,0,0,.75);color:#fff;font-size:14px;white-space:nowrap;pointer-events:none;');
  let toastTimer = 0;
  const say = (text) => { toast.textContent = text; toast.style.display = 'block'; toastTimer = 3; };
  const leave = make('button', game, 'position:absolute;right:16px;top:262px;z-index:10;display:none;width:48px;height:48px;border-radius:50%;font-size:12px;', '退出');

  function showForm(message = '') {
    screen.style.display = 'block';
    form.style.display = 'block';
    wait.style.display = 'none';
    error.textContent = message;
    join.disabled = false;
  }
  function reset() {
    session++;
    peer?.destroy();
    peer = null;
    links.clear();
    members = [];
    started = false;
    for (const slot of [...cats.keys()]) removeCat(slot);
    if (myCollar) myCollar.visible = false;
    leave.style.display = 'none';
  }
  function fail(message) {
    const playing = started;
    reset();
    if (playing) say(message); else showForm(message);
  }

  function showMembers() {
    list.replaceChildren();
    for (const m of members) {
      make('p', list, `margin:6px;padding:8px;border-radius:10px;border:3px solid #${COLORS[m.slot].toString(16).padStart(6, '0')};`,
        m.slot === mySlot ? `${m.name}（あなた）` : m.name);
    }
  }
  function setMembers(next) {
    if (started) {
      for (const m of next) if (m.slot !== mySlot && !members.some((o) => o.slot === m.slot)) say(`${m.name} がやってきた！`);
      for (const m of members) if (!next.some((o) => o.slot === m.slot)) say(`${m.name} が帰った`);
    }
    members = next;
    for (const slot of [...cats.keys()]) if (!members.some((m) => m.slot === slot)) removeCat(slot);
    if (myCollar) { myCollar.material.color.set(COLORS[mySlot]); myCollar.visible = true; }
    if (started) return;
    showMembers();
    if (members.length < 2) { title.textContent = `合言葉 ${codeInput.value}\nマッチするまで待っています…`; return; }
    title.textContent = `マッチしました！\n${members.filter((m) => m.slot !== mySlot).map((m) => m.name).join('、')} さん`;
    const current = session;
    setTimeout(() => {
      if (current !== session || started || members.length < 2) return;
      started = true;
      screen.style.display = 'none';
      leave.style.display = 'block';
      start();
    }, 2500);
  }

  const broadcast = (data, except) => {
    for (const [slot, link] of links) if (slot !== except && link.conn.open) link.conn.send(data);
  };
  const sendMembers = () => {
    for (const [slot, link] of links) if (link.conn.open) link.conn.send({ t: 'members', list: members, you: slot });
  };
  function drop(slot) {                                       // まとめ役: 抜けた人を消す
    const link = links.get(slot);
    if (!link) return;
    links.delete(slot);
    link.conn.close();
    setMembers(members.filter((m) => m.slot !== slot));
    sendMembers();
  }

  function accept(conn) {                                     // まとめ役: 参加を受けつける
    let slot = null;
    conn.on('data', (data) => {
      if (data?.t === 'join' && slot === null) {
        slot = [1, 2, 3].find((s) => !links.has(s)) ?? null;
        if (slot === null || links.size >= MAX - 1) { conn.send({ t: 'full' }); return; }
        links.set(slot, { conn, seen: Date.now() });
        setMembers([...members, { slot, name: clean(data.name) }]);
        sendMembers();
      } else if (data?.t === 'x' && links.get(slot)?.conn === conn) {
        listener(slot, data.d);
        broadcast({ t: 'x', slot, d: data.d }, slot);
      } else if (data?.t === 's' && links.get(slot)?.conn === conn) {
        links.get(slot).seen = Date.now();
        receive(slot, data.d);
        broadcast({ t: 's', slot, d: data.d }, slot);
      }
    });
    conn.on('close', () => { if (links.get(slot)?.conn === conn) drop(slot); });
  }

  async function connect() {
    const name = clean(nameInput.value.trim()), code = codeInput.value.trim();
    if (!nameInput.value.trim()) { error.textContent = 'ニックネームを入れてね'; return; }
    if (!/^\d{4}$/.test(code)) { error.textContent = '合言葉は4けたの数字だよ'; return; }
    try { localStorage.setItem('sochan-nickname', name); } catch { /* 保存できない */ }
    reset();
    const current = session;
    join.disabled = true;
    error.textContent = 'つないでいます…';
    let Peer;
    try { ({ Peer } = await import(PEERJS)); } catch { fail('通信の部品を読み込めませんでした'); return; }
    if (current !== session) return;
    const waiting = () => { form.style.display = 'none'; wait.style.display = 'block'; };

    function asHost() {
      peer = new Peer(PREFIX + code);                          // 同じ合言葉の部屋がなければ自分が作る
      peer.on('open', () => {
        if (current !== session) return;
        host = true;
        mySlot = 0;
        waiting();
        setMembers([{ slot: 0, name }]);
      });
      peer.on('connection', accept);
      peer.on('error', (e) => {
        if (current !== session) return;
        if (e.type === 'unavailable-id') { peer.destroy(); asGuest(); }
        else if (!started && !links.size) fail('つながりませんでした。もう一度ためしてね');
      });
    }
    function asGuest() {
      host = false;
      peer = new Peer();
      const timeout = setTimeout(() => { if (current === session && !links.size) fail('部屋につながりませんでした'); }, 15000);
      peer.on('error', () => { if (current === session) fail('つながりませんでした。もう一度ためしてね'); });
      peer.on('open', () => {
        const conn = peer.connect(PREFIX + code);
        conn.on('open', () => conn.send({ t: 'join', name }));
        conn.on('data', (data) => {
          if (current !== session) return;
          if (data?.t === 'full') { fail('この部屋は4人でいっぱいです'); return; }
          if (!links.size) { clearTimeout(timeout); waiting(); }
          links.set(0, { conn, seen: Date.now() });
          if (data?.t === 'members') {
            mySlot = data.you;
            setMembers(data.list.map((m) => ({ slot: m.slot, name: clean(m.name) })));
          } else if (data?.t === 's') receive(data.slot, data.d);
          else if (data?.t === 'x') listener(data.slot, data.d);
        });
        conn.on('close', () => { if (current === session) fail('部屋が解散しました'); });
      });
    }
    asHost();
  }

  // ===== 相手のねこ =====
  function addCat(member) {
    const root = clone(model.scene);
    const ring = collar(root);
    const parts = wardrobe.dress(root);
    for (const list of Object.values(parts)) list.forEach((m) => { m.visible = false; });
    ring.material.color.set(COLORS[member.slot]);
    root.scale.setScalar(0.22);
    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const t = c.getContext('2d');
    t.fillStyle = 'rgba(0,0,0,.65)'; t.fillRect(0, 0, 256, 64);
    t.fillStyle = '#fff'; t.font = 'bold 34px sans-serif'; t.textAlign = 'center'; t.textBaseline = 'middle';
    t.fillText(member.name, 128, 34, 240);
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
    tag.scale.set(0.5, 0.125, 1);
    scene.add(root, tag);
    const mixer = new THREE.AnimationMixer(root);
    const actions = {};
    for (const clip of model.animations) actions[clip.name.toLowerCase()] = mixer.clipAction(clip);
    const cat = { root, tag, mixer, actions, parts, action: null, goal: null };
    cats.set(member.slot, cat);
    return cat;
  }
  function removeCat(slot) {
    const cat = cats.get(slot);
    if (cat) scene.remove(cat.root, cat.tag);
    cats.delete(slot);
  }
  function receive(slot, d) {
    const member = members.find((m) => m.slot === slot);
    if (!member || slot === mySlot || !model || !Array.isArray(d) || !d.slice(0, 4).every(Number.isFinite)) return;
    const cat = cats.get(slot) || addCat(member);
    const far = !cat.goal || cat.root.position.distanceTo(new THREE.Vector3(d[0], d[1], d[2])) > 3;
    cat.goal = d;
    const worn = Array.isArray(d[5]) ? d[5] : [];
    for (const [id, list] of Object.entries(cat.parts)) list.forEach((m) => { m.visible = worn.includes(id); });
    if (far) cat.root.position.set(d[0], d[1], d[2]);          // ワープした時
  }

  function update(delta, me, height, pose) {
    toastTimer -= delta;
    if (toastTimer <= 0) toast.style.display = 'none';
    if (!peer || !me) return;
    sendTimer -= delta;
    if (sendTimer <= 0) {
      sendTimer = 0.1;
      const d = [me.position.x, me.position.y, me.position.z, me.rotation.y, pose, wardrobe.worn()];
      if (host) broadcast({ t: 's', slot: 0, d });
      else if (links.get(0)?.conn.open) links.get(0).conn.send({ t: 's', d });
    }
    if (host) for (const [slot, link] of links) if (Date.now() - link.seen > 30000) drop(slot);
    const ease = Math.min(1, delta * 10);
    for (const cat of cats.values()) {
      const [x, y, z, angle, p] = cat.goal || [0, 0, 0, 0];
      const pos = cat.root.position;
      const moved = Math.hypot(x - pos.x, z - pos.z), up = Math.abs(y - pos.y);
      pos.x += (x - pos.x) * ease;
      pos.y += (y - pos.y) * ease;
      pos.z += (z - pos.z) * ease;
      const turn = angle - cat.root.rotation.y;
      cat.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * ease;
      cat.tag.position.set(pos.x, pos.y + 0.55, pos.z);
      const name = up > 0.08 ? 'jump' : moved > 0.14 ? 'run' : moved > 0.015 ? (p === 'crawl' ? 'crawl' : 'walk') : POSES.includes(p) ? p : 'idle';
      const next = cat.actions[name] || cat.actions.idle;
      if (next && next !== cat.action) {
        next.reset().fadeIn(0.2).play();
        cat.action?.fadeOut(0.2);
        cat.action = next;
      }
      cat.mixer.update(delta);
    }
  }

  join.addEventListener('click', connect);
  back.addEventListener('click', () => { reset(); screen.style.display = 'none'; });
  cancel.addEventListener('click', () => { reset(); showForm(); });
  leave.addEventListener('click', () => { reset(); say('マルチプレイを終了しました'); });
  // 文字入力中はゲームのキー操作にしない
  for (const input of [nameInput, codeInput]) input.addEventListener('keydown', (e) => e.stopPropagation());

  return {
    open: () => { reset(); showForm(); },
    dressUp: (cat) => { myCollar = collar(cat); myCollar.visible = false; },
    leave: reset,
    send,
    on: (f) => { listener = f; },
    isOn: () => started && !!peer,
    slot: () => mySlot,
    members: () => members,
    update,
  };
}
