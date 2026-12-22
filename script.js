
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';

// ==============================
// 3Dゲームの基本設定
// ==============================

const game = document.getElementById('game');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fc8df);

// カメラ
const camera = new THREE.PerspectiveCamera(
  60,
  window.innerWidth / window.innerHeight,
  0.1,
  1000
);

camera.position.set(8, 8, 10);
camera.lookAt(-2, 0, 0);

// レンダラー
const renderer = new THREE.WebGLRenderer({
  antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

renderer.outputColorSpace = THREE.SRGBColorSpace;

game.appendChild(renderer.domElement);

// ==============================
// ライティング
// ==============================

const sunlight = new THREE.DirectionalLight(0xffffff, 2);

sunlight.position.set(5, 10, 5);
sunlight.castShadow = true;

scene.add(sunlight);

scene.add(new THREE.AmbientLight(0xffffff, 1));

// ==============================
// 地面
// ==============================

const groundGeometry = new THREE.PlaneGeometry(100, 100);

const groundMaterial = new THREE.MeshStandardMaterial({
  color: 0x668b59
});

const ground = new THREE.Mesh(
  groundGeometry,
  groundMaterial
);

ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;

scene.add(ground);

// ==============================
// テスト用の建物
// ==============================

const building = new THREE.Mesh(
  new THREE.BoxGeometry(4, 3, 4),
  new THREE.MeshStandardMaterial({
    color: 0xd5b99a
  })
);

building.position.set(0, 1.5, 0);
building.castShadow = true;
building.receiveShadow = true;

scene.add(building);

// ==============================
// そうちゃんの読み込み
// ==============================

const loader = new GLTFLoader();

let soChan = null;
let mixer = null;

const clock = new THREE.Clock();

loader.load(
  './models/so_chan.glb',

  (gltf) => {

    soChan = gltf.scene;

    // 大きさ
    soChan.scale.set(0.7, 0.7, 0.7);

    // 配置
    soChan.position.set(-4, 0, 0);

    // 影の設定
    soChan.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    // 地面に接地させる
    const box = new THREE.Box3().setFromObject(soChan);

    soChan.position.y -= box.min.y;

    // シーンに追加
    scene.add(soChan);

    // ==========================
    // アニメーション
    // ==========================

    if (gltf.animations.length > 0) {

      mixer = new THREE.AnimationMixer(soChan);

      // Idleを優先して再生
      const idleClip = gltf.animations.find(
        (clip) => clip.name.toLowerCase().includes('idle')
      );

      const animationClip = idleClip || gltf.animations[0];

      const action = mixer.clipAction(animationClip);

      action.play();

      console.log('アニメーション再生:', animationClip.name);

    } else {

      console.log('アニメーションは見つかりませんでした。');

    }

    console.log('そうちゃんの読み込み成功！');

    document.getElementById('loading').style.display = 'none';
  },

  undefined,

  (error) => {

    console.error('そうちゃんの読み込みに失敗しました:', error);

    document.getElementById('loading').style.display = 'none';

  }
);

// ==============================
// タイトル画面の操作
// ==============================

const titleScreen = document.getElementById('title-screen');
const settingsScreen = document.getElementById('settings-screen');

const newGameButton = document.getElementById('new-game');
const continueButton = document.getElementById('continue-game');
const settingsButton = document.getElementById('settings-button');
const backButton = document.getElementById('back-title');

// NEW GAME
newGameButton.addEventListener('click', () => {
  titleScreen.classList.add('hidden');
  settingsScreen.classList.add('hidden');
});

// CONTINUE
continueButton.addEventListener('click', () => {
  alert('セーブ機能は現在準備中です！');
});

// SETTINGS
settingsButton.addEventListener('click', () => {
  titleScreen.classList.add('hidden');
  settingsScreen.classList.remove('hidden');
});

// BACK
backButton.addEventListener('click', () => {
  settingsScreen.classList.add('hidden');
  titleScreen.classList.remove('hidden');
});

// ==============================
// アニメーション
// ==============================

function animate() {

  requestAnimationFrame(animate);

  const delta = clock.getDelta();

  if (mixer) {
    mixer.update(delta);
  }

  renderer.render(scene, camera);
}

animate();

// ==============================
// 画面サイズ変更
// ==============================

window.addEventListener('resize', () => {

  camera.aspect = window.innerWidth / window.innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    window.innerWidth,
    window.innerHeight
  );

});

// ==============================
// 読み込み完了
// ==============================

