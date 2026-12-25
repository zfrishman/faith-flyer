// The 3-D bonus flights. This module (and the 3-D library it needs) is loaded only when
// a player opens one, so the rest of the game starts without it.
import * as THREE from '../../vendor/three.module.js';
import { SFX } from '../core/audio.js';
import { show } from '../ui/hud.js';
import { gardenUps, wildFinish } from './wild-bridge.js';
const GOAL = 1000;
const canvas = document.getElementById('wildc');
const hud = document.getElementById('wildhud');
const distEl = document.getElementById('wilddist');
const subEl = document.getElementById('wildsub');
const hintEl = document.getElementById('wildhint');
const blessEl = document.getElementById('wildbless');
const THEMES = {
  eden: {
    id: 'eden',
    title: '3-D Garden of Eden',
    sky: 0x9fd4f0,
    fog: 0xe7dcc0,
    ground: 0x6aaa4a,
    lane: 0x9dce78,
    end: 0x8fce6a,
    bless: 'Gold fruit adds blessings',
  },
  noah: {
    id: 'noah',
    title: "3-D Noah's Ark",
    sky: 0x7eb6d8,
    fog: 0xc5d8e4,
    ground: 0x2f7ea8,
    lane: 0x3a90b8,
    end: 0x8a5a32,
    bless: 'Gold raindrops add blessings',
  },
  abr: {
    id: 'abr',
    title: '3-D Abraham',
    sky: 0x3a4e86,
    fog: 0xd4b48a,
    ground: 0xd2b07a,
    lane: 0xe0c090,
    end: 0xc4a574,
    bless: 'Gold stars add blessings',
  },
  joseph: {
    id: 'joseph',
    title: '3-D Joseph',
    sky: 0x7ec8ea,
    fog: 0xe8d2a0,
    ground: 0xe0b86a,
    lane: 0xf0d090,
    end: 0xd4a24a,
    bless: 'Gold grain adds blessings',
  },
  redsea: {
    id: 'redsea',
    title: '3-D Red Sea',
    sky: 0x4aa0d0,
    fog: 0xd7c4a0,
    ground: 0x1a6a9a,
    lane: 0xe6c98a,
    end: 0xd7b07a,
    bless: 'Gold shells add blessings',
  },
};
let renderer, scene, camera, sky, fog;
let plane,
  sling,
  pillar,
  fireMat,
  cloudMats,
  blob,
  warmLight,
  streaks = [],
  puffs = [],
  skyDome;
let items = [];
let built = false;
let builtKey = '';
let running = false;
let paused = false;
let phase = 'off';
let pull = 0;
let aimX = 0;
let finger = null;
let aimOrigin = null;
const _ndc = new THREE.Vector3();
const _dir = new THREE.Vector3();
let vx = 0,
  vy = 0,
  vz = 0;
let blessings = 0;
let hitCd = 0;
let glideT = 0;
let landT = 0;
let clockT = 0;
let justT = 0;
let puffN = 0;
let theme = THEMES.eden;
let planeSrc = 'art/plane-eden-1.webp';
const camT = new THREE.Vector3();
const look = new THREE.Vector3();
const texLoader = new THREE.TextureLoader();
function rnd(seed) {
  let a = seed | 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function resize() {
  if (!renderer) return;
  const w = window.innerWidth,
    h = window.innerHeight;
  const cap = Math.min(w, h) < 700 ? 1.25 : 1.5;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
  renderer.setSize(w, h, false);
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
}
function stripeTex() {
  if (stripeTex.t) return stripeTex.t;
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = '#f6e7b8';
  g.fillRect(0, 0, 4, 32);
  g.fillStyle = '#d9892a';
  for (let y = 0; y < 32; y += 8) g.fillRect(0, y, 4, 4);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 5);
  stripeTex.t = t;
  return t;
}
function bandMesh() {
  return new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 1, 5),
    new THREE.MeshLambertMaterial({
      map: stripeTex(),
    }),
  );
}
function placeBand(mesh, a, b) {
  mesh.position.copy(a).add(b).multiplyScalar(0.5);
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = Math.max(0.05, dir.length());
  mesh.scale.y = len;
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
}
function lambert(color, extra) {
  return new THREE.MeshLambertMaterial(
    Object.assign(
      {
        color,
      },
      extra || {},
    ),
  );
}
function makeFallbackPlane() {
  const g = new THREE.Group();
  const cream = lambert(0xf4e2c0);
  const wingTop = lambert(0xfff6dc);
  const gold = lambert(0xf0c14a, {
    emissive: 0xc4842c,
    emissiveIntensity: 0.3,
  });
  const wood = lambert(0x8a5a32);
  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 0.92, 12), cream);
  fuse.rotation.x = Math.PI / 2;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 10), gold);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 0.56;
  const prop = new THREE.Group();
  prop.position.z = 0.7;
  prop.add(new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), gold));
  const blade = new THREE.BoxGeometry(0.03, 0.28, 0.015);
  const b1 = new THREE.Mesh(blade, wood);
  const b2 = new THREE.Mesh(blade, wood);
  b2.rotation.z = Math.PI / 2;
  prop.add(b1, b2);
  function wing(sign) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.055, 0.28), wingTop);
    w.position.set(sign * 0.52, 0.03, 0.02);
    return w;
  }
  g.add(fuse, nose, prop, wing(-1), wing(1));
  g.userData.nose = prop;
  g.userData.fallback = true;
  return g;
}
function makePlane() {
  const g = new THREE.Group();
  const body = makeFallbackPlane();
  g.add(body);
  g.userData.nose = body.userData.nose;
  g.userData.body = body;
  const mat = new THREE.MeshBasicMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const sprite = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.35), mat);
  sprite.rotation.y = Math.PI;
  sprite.visible = false;
  g.add(sprite);
  g.userData.sprite = sprite;
  texLoader.load(planeSrc || 'art/plane-eden-1.webp', (tex) => {
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    mat.map = tex;
    mat.needsUpdate = true;
    sprite.visible = true;
    body.visible = false;
    const img = tex.image;
    if (img && img.width && img.height) {
      // Keep the picture's own shape, but never wider than 3.6: a long thin plane is
      // drawn shorter instead of being stretched across the screen.
      const w = Math.min((1.35 * img.width) / img.height, 3.6);
      const h = (w * img.height) / img.width;
      sprite.scale.set(w / 2.7, h / 1.35, 1);
    }
  });
  return g;
}
function addGoldTrail(count) {
  const goldGeo = new THREE.SphereGeometry(0.28, 6, 5);
  const goldMat = lambert(0xf0c14a, {
    emissive: 0xe0a030,
    emissiveIntensity: 0.5,
  });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(goldGeo, goldMat);
    const z = 48 + i * (900 / Math.max(1, count - 1));
    const x = Math.sin(i * 0.72) * 3.6;
    const y = 3.5 + Math.sin(i * 1.15) * 0.85;
    m.position.set(x, y, z);
    scene.add(m);
    items.push({
      kind: 'fruit',
      mesh: m,
      x,
      y,
      z,
      got: 0,
    });
  }
}
function addHills(cols) {
  const hillGeo = new THREE.SphereGeometry(1, 8, 6);
  cols.forEach(([x, z, w, h, col]) => {
    const hill = new THREE.Mesh(hillGeo, lambert(col));
    hill.scale.set(w, h, w * 0.55);
    hill.position.set(x, h * 0.25, z);
    scene.add(hill);
  });
}
function addSky(top, mid, bot) {
  const skyPaint = document.createElement('canvas');
  skyPaint.width = 32;
  skyPaint.height = 256;
  const sg = skyPaint.getContext('2d');
  const skyGrad = sg.createLinearGradient(0, 0, 0, 256);
  skyGrad.addColorStop(0, top);
  skyGrad.addColorStop(0.42, mid);
  skyGrad.addColorStop(1, bot);
  sg.fillStyle = skyGrad;
  sg.fillRect(0, 0, 32, 256);
  sg.fillStyle = 'rgba(255,250,242,0.55)';
  for (let i = 0; i < 7; i++) {
    sg.beginPath();
    sg.ellipse(6 + (i % 4) * 7, 36 + i * 14, 12, 5, 0, 0, 7);
    sg.fill();
  }
  const skyMap = new THREE.CanvasTexture(skyPaint);
  skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(160, 14, 10),
    new THREE.MeshBasicMaterial({
      map: skyMap,
      side: THREE.BackSide,
      depthWrite: false,
    }),
  );
  scene.add(skyDome);
}
function addClouds() {
  for (let i = 0; i < 5; i++) {
    const c = new THREE.Mesh(
      new THREE.SphereGeometry(3 + i, 6, 5),
      lambert(0xfffaf4, {
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      }),
    );
    c.position.set((i - 2) * 14, 14 + (i % 2) * 3, 80 + i * 120);
    scene.add(c);
    items.push({
      kind: 'cloud',
      mesh: c,
    });
  }
}
function fruitTree() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 4.4, 5), lambert(0x8a5a32));
  trunk.position.y = 2.2;
  g.add(trunk);
  [0x2f7a3a, 0x3f9a4a, 0x7dae5a].forEach((col, n) => {
    const canopy = new THREE.Mesh(new THREE.SphereGeometry(1.35, 6, 5), lambert(col));
    canopy.position.set((n - 1) * 0.4, 4.15 + n * 0.38, (n % 2) * 0.2);
    canopy.scale.setScalar(1.08 - n * 0.12);
    g.add(canopy);
  });
  const fruitMat = lambert(0xf0c14a, {
    emissive: 0xe09020,
    emissiveIntensity: 0.35,
  });
  for (let n = 0; n < 6; n++) {
    const bit = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), fruitMat);
    const a = (n * Math.PI) / 3;
    bit.position.set(Math.cos(a) * 0.85, 4.3 + (n % 2) * 0.35, Math.sin(a) * 0.85);
    g.add(bit);
  }
  return g;
}
function lambMesh(scale) {
  const wool = lambert(0xf7f4ee);
  const lamb = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 5), wool);
  body.scale.set(1.15, 0.75, 0.9);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 5, 4), wool);
  head.position.set(0, 0.28, 0.42);
  lamb.add(body, head);
  if (scale) lamb.scale.setScalar(scale);
  return lamb;
}
function camelMesh() {
  const fur = lambert(0xc4a06a);
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 5), fur);
  body.scale.set(1.4, 0.7, 0.8);
  body.position.y = 0.7;
  const hump = new THREE.Mesh(new THREE.SphereGeometry(0.28, 5, 4), fur);
  hump.position.set(0, 1.05, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.7, 5), fur);
  neck.position.set(0, 1.15, 0.38);
  neck.rotation.x = 0.5;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), fur);
  head.position.set(0, 1.42, 0.62);
  g.add(body, hump, neck, head);
  return g;
}
function birdMesh(col) {
  const flock = new THREE.Group();
  const wingMat = lambert(col || 0xf7f4ee);
  const bodyMat = lambert(0x5a3b16);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 5, 4), bodyMat);
  const L = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.22), wingMat);
  const R = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.22), wingMat);
  L.position.x = -0.22;
  R.position.x = 0.22;
  flock.add(body, L, R);
  flock.userData.wings = [L, R];
  return flock;
}
function disposeScene() {
  if (!scene) return;
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => {
        if (m.map && m.map !== stripeTex.t) m.map.dispose();
        m.dispose();
      });
    }
  });
  scene = null;
  items = [];
  streaks = [];
  puffs = [];
  cloudMats = [];
  pillar = null;
  fireMat = null;
  warmLight = null;
  skyDome = null;
  plane = null;
  sling = null;
  blob = null;
}
function ensureRenderer() {
  if (renderer) return;
  camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  if (renderer.outputColorSpace && THREE.SRGBColorSpace) renderer.outputColorSpace = THREE.SRGBColorSpace;
}
function addCommonFlightBits() {
  plane = makePlane();
  scene.add(plane);
  blob = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 8),
    new THREE.MeshBasicMaterial({
      color: 0x2d6a34,
      transparent: true,
      opacity: 0.28,
    }),
  );
  blob.rotation.x = -Math.PI / 2;
  scene.add(blob);
  sling = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.12, 0.16, 2.6, 5);
  const postMat = lambert(0x8a5a2a);
  const left = new THREE.Mesh(postGeo, postMat);
  const right = new THREE.Mesh(postGeo, postMat);
  left.position.set(-2.3, 1.3, 1.2);
  right.position.set(2.3, 1.3, 1.2);
  sling.userData.leftTop = new THREE.Vector3(-2.3, 2.55, 1.2);
  sling.userData.rightTop = new THREE.Vector3(2.3, 2.55, 1.2);
  sling.userData.bandL = bandMesh();
  sling.userData.bandR = bandMesh();
  sling.add(left, right, sling.userData.bandL, sling.userData.bandR);
  scene.add(sling);
  streaks = [];
  const streakGeo = new THREE.BoxGeometry(0.18, 0.04, 2.4);
  const streakMat = new THREE.MeshBasicMaterial({
    color: 0xf3e2a0,
    transparent: true,
    opacity: 0.4,
  });
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Mesh(streakGeo, streakMat);
    s.position.set((i % 2 ? 1 : -1) * (1.2 + (i % 3) * 0.7), 0.2, i * 8);
    s.visible = false;
    scene.add(s);
    streaks.push(s);
  }
  puffs = [];
  const puffGeo = new THREE.BoxGeometry(0.16, 0.05, 1.5);
  for (let i = 0; i < 12; i++) {
    const p = new THREE.Mesh(
      puffGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffe7a8,
        transparent: true,
        opacity: 0.75,
      }),
    );
    p.visible = false;
    p.userData.life = 0;
    scene.add(p);
    puffs.push(p);
  }
}
function buildEden() {
  const ground = new THREE.PlaneGeometry(86, 1320, 16, 60);
  ground.rotateX(-Math.PI / 2);
  const pos = ground.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    const h = Math.sin(x * 0.15) * 0.28 + Math.sin(z * 0.04) * 0.22;
    const river = Math.abs(x - Math.sin(z * 0.018) * 8);
    const brook = Math.abs(x + 11 - Math.sin(z * 0.027 + 1) * 2.2);
    if (river < 3.4 || brook < 1.6) {
      pos.setY(i, -0.35);
      cols[i * 3] = 0.32;
      cols[i * 3 + 1] = 0.68;
      cols[i * 3 + 2] = 0.88;
    } else {
      pos.setY(i, h);
      const t = Math.max(0, Math.min(1, (h + 0.3) / 0.8));
      cols[i * 3] = 0.35 + t * 0.2;
      cols[i * 3 + 1] = 0.62 + t * 0.22;
      cols[i * 3 + 2] = 0.28 + t * 0.08;
    }
  }
  ground.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  ground.computeVertexNormals();
  const paint = document.createElement('canvas');
  paint.width = paint.height = 256;
  const pg = paint.getContext('2d');
  pg.fillStyle = '#6aaa4a';
  pg.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    pg.strokeStyle = i % 2 ? 'rgba(70,120,42,0.4)' : 'rgba(214,228,130,0.45)';
    pg.lineWidth = 2 + (i % 3);
    pg.beginPath();
    const x0 = (i * 19) % 256,
      y0 = (i * 23) % 256;
    pg.moveTo(x0, y0);
    pg.quadraticCurveTo(x0 + 18, y0 - 6, x0 + 34, y0 + 3);
    pg.stroke();
  }
  const sand = new THREE.CanvasTexture(paint);
  sand.wrapS = sand.wrapT = THREE.RepeatWrapping;
  sand.repeat.set(5, 22);
  const dunes = new THREE.Mesh(
    ground,
    new THREE.MeshLambertMaterial({
      map: sand,
      vertexColors: true,
    }),
  );
  dunes.position.z = 620;
  scene.add(dunes);
  const oasis = new THREE.Mesh(new THREE.CircleGeometry(16, 8), lambert(0x8fce6a));
  oasis.rotation.x = -Math.PI / 2;
  oasis.position.set(0, 0.2, GOAL);
  scene.add(oasis);
  const rand = rnd(21);
  for (let i = 0; i < 18; i++) {
    const tree = fruitTree();
    const side = i % 2 ? 1 : -1;
    const close = i % 4 === 1;
    tree.position.set(side * (close ? 3.6 : 7 + rand() * 3.5), 0, 80 + i * 50);
    scene.add(tree);
    items.push({
      kind: 'tree',
      mesh: tree,
      x: tree.position.x,
      z: tree.position.z,
      r: close ? 1.8 : 1.5,
      h: 6.2,
    });
  }
  const rockGeo = new THREE.BoxGeometry(1, 1, 1);
  const rockMat = lambert(0xb7a48a);
  for (let i = 0; i < 9; i++) {
    const rock = new THREE.Mesh(rockGeo, rockMat);
    const side = i % 2 ? 1 : -1;
    const s = 1.6 + rand() * 1.2;
    rock.scale.set(s, 0.7 + rand() * 0.5, s * 0.8);
    rock.position.set(side * (9 + rand() * 2), rock.scale.y * 0.4, 160 + i * 90);
    scene.add(rock);
    items.push({
      kind: 'rock',
      mesh: rock,
      x: rock.position.x,
      z: rock.position.z,
      r: s * 0.7,
      h: rock.scale.y + 0.4,
    });
  }
  for (let i = 0; i < 10; i++) {
    const flock = birdMesh([0xf4a0c0, 0xf0c14a, 0x7eb6e0, 0xe24b40][i % 4]);
    const side = i % 2 ? -1 : 1;
    flock.position.set(side * 3.2, 5.2, 120 + i * 85);
    scene.add(flock);
    items.push({
      kind: 'flock',
      mesh: flock,
      x: flock.position.x,
      z: flock.position.z,
      dir: side,
      r: 2.5,
    });
  }
  for (let i = 0; i < 8; i++) {
    const lamb = lambMesh();
    lamb.position.set((i % 2 ? 1 : -1) * (3.4 + (i % 3) * 0.7), 0.35, 70 + i * 110);
    scene.add(lamb);
  }
  const fur = lambert(0xc4843a);
  for (let i = 0; i < 6; i++) {
    const deer = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 5), fur);
    body.scale.set(1.35, 0.7, 0.85);
    body.position.y = 0.72;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 5, 4), fur);
    head.position.set(0, 1.28, 0.48);
    deer.add(body, head);
    deer.position.set((i % 2 ? 1 : -1) * (4.2 + (i % 3) * 0.6), 0, 140 + i * 140);
    scene.add(deer);
  }
  addHills([
    [-30, 40, 18, 5, 0x7dae5a],
    [32, 90, 16, 4.2, 0x8fce78],
    [-36, 180, 22, 6, 0x6a9a58],
    [34, 260, 20, 5, 0x9ec8c0],
    [-28, 420, 24, 6.5, 0x8fb8a0],
    [30, 560, 18, 4.5, 0xb7d0c8],
    [-34, 760, 22, 5.5, 0x7dae6a],
    [32, 960, 20, 5, 0xa8c8b0],
  ]);
  addSky('#8ec8ea', '#f3d7a4', '#f6e2b8');
  pillar = new THREE.Group();
  cloudMats = [];
  const lifeTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 5.2, 6), lambert(0x8a5a32));
  lifeTrunk.position.y = 2.6;
  pillar.add(lifeTrunk);
  for (let i = 0; i < 3; i++) {
    const mat = lambert(0x3aaa4a);
    cloudMats.push(mat);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(1.3 + i * 0.25, 6, 5), mat);
    puff.position.set((i - 1) * 0.7, 5.4 + (i % 2) * 0.3, 0);
    pillar.add(puff);
  }
  fireMat = lambert(0xf0c14a, {
    emissive: 0xe0a030,
    emissiveIntensity: 0.4,
  });
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 5), fireMat);
  glow.position.y = 5.6;
  pillar.add(glow);
  warmLight = new THREE.PointLight(0xffe08a, 0.35, 28);
  warmLight.position.y = 5;
  pillar.add(warmLight);
  pillar.position.set(0, 0, 110);
  scene.add(pillar);
}
function buildNoah() {
  const water = new THREE.Mesh(new THREE.PlaneGeometry(90, 1320, 8, 20), lambert(0x2f7ea8));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.15, 620);
  scene.add(water);
  const foam = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 1240),
    lambert(0x7ec8ea, {
      transparent: true,
      opacity: 0.35,
    }),
  );
  foam.rotation.x = -Math.PI / 2;
  foam.position.set(0, 0.02, 600);
  scene.add(foam);
  for (let i = 0; i < 16; i++) {
    const pair = new THREE.Group();
    const a = lambMesh(0.7);
    const b = lambMesh(0.7);
    b.position.x = 1.1;
    pair.add(a, b);
    pair.position.set((i % 2 ? 1 : -1) * 6.2, 0.2, 70 + i * 55);
    scene.add(pair);
  }
  for (let i = 0; i < 8; i++) {
    const bird = birdMesh(0xf7f4ee);
    bird.position.set((i % 2 ? 1 : -1) * 3.4, 5.4, 100 + i * 100);
    scene.add(bird);
    items.push({
      kind: 'flock',
      mesh: bird,
      z: bird.position.z,
    });
  }
  const ark = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(8, 2.2, 16), lambert(0x8a5a32));
  hull.position.y = 1.1;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(5, 2, 8), lambert(0xc4843a));
  cabin.position.y = 3.1;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 1.6, 4), lambert(0x6b3e1a));
  roof.position.y = 4.8;
  roof.rotation.y = Math.PI / 4;
  ark.add(hull, cabin, roof);
  ark.position.set(0, 0, GOAL);
  scene.add(ark);
  addHills([
    [-34, 80, 16, 3.2, 0x5a8aaa],
    [34, 160, 18, 3.6, 0x4a7a9a],
    [-32, 420, 20, 4, 0x6a9aba],
    [32, 760, 18, 3.4, 0x5a88a8],
  ]);
  addSky('#6aa8cc', '#d7e8f0', '#f0e2c0');
  pillar = ark;
}
function buildAbraham() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 1320), lambert(0xd2b07a));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, 620);
  scene.add(ground);
  for (let i = 0; i < 10; i++) {
    const tent = new THREE.Group();
    const cloth = new THREE.Mesh(new THREE.ConeGeometry(2.2, 2.6, 4), lambert(i % 2 ? 0xc4a574 : 0xe6d2a8));
    cloth.position.y = 1.3;
    cloth.rotation.y = Math.PI / 4;
    tent.add(cloth);
    tent.position.set((i % 2 ? 1 : -1) * 7.4, 0, 90 + i * 90);
    scene.add(tent);
    items.push({
      kind: 'rock',
      mesh: tent,
      x: tent.position.x,
      z: tent.position.z,
      r: 2.1,
      h: 2.6,
    });
  }
  for (let i = 0; i < 8; i++) {
    const camel = camelMesh();
    camel.position.set((i % 2 ? 1 : -1) * 4.6, 0, 120 + i * 100);
    scene.add(camel);
  }
  for (let i = 0; i < 8; i++) {
    const lamb = lambMesh(0.85);
    lamb.position.set((i % 2 ? 1 : -1) * 3.3, 0.3, 80 + i * 110);
    scene.add(lamb);
  }
  const starMat = new THREE.MeshBasicMaterial({
    color: 0xfff6c8,
  });
  for (let i = 0; i < 40; i++) {
    const star = new THREE.Mesh(new THREE.SphereGeometry(0.12, 4, 3), starMat);
    star.position.set(((i * 17) % 50) - 25, 10 + (i % 7) * 1.4, 40 + i * 24);
    scene.add(star);
    items.push({
      kind: 'spark',
      mesh: star,
    });
  }
  addHills([
    [-32, 60, 20, 3.4, 0xc4a06a],
    [34, 200, 18, 3.8, 0xb89058],
    [-30, 520, 22, 4.2, 0xd2b07a],
    [32, 860, 18, 3.5, 0xc4a574],
  ]);
  addSky('#1a2748', '#6a4e86', '#d4894a');
  const fire = new THREE.Group();
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 6, 5),
    lambert(0xf0c14a, {
      emissive: 0xe0a030,
      emissiveIntensity: 0.6,
    }),
  );
  glow.position.y = 1.2;
  fire.add(glow);
  fire.position.set(0, 0, GOAL);
  scene.add(fire);
  pillar = fire;
  fireMat = glow.material;
}
function buildJoseph() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 1320), lambert(0xe0b86a));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, 0, 620);
  scene.add(ground);
  const nile = new THREE.Mesh(new THREE.PlaneGeometry(8, 1240), lambert(0x3a90b8));
  nile.rotation.x = -Math.PI / 2;
  nile.position.set(-10, 0.04, 600);
  scene.add(nile);
  for (let i = 0; i < 7; i++) {
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(5.5, 7.5, 4), lambert(0xd4b06a));
    pyr.position.set((i % 2 ? 1 : -1) * 12, 3.6, 140 + i * 120);
    pyr.rotation.y = Math.PI / 4;
    scene.add(pyr);
    items.push({
      kind: 'rock',
      mesh: pyr,
      x: pyr.position.x,
      z: pyr.position.z,
      r: 3.2,
      h: 7,
    });
  }
  for (let i = 0; i < 12; i++) {
    const pile = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 5), lambert(0xf0c14a));
    pile.scale.set(1.3, 0.7, 1.1);
    pile.position.set((i % 2 ? 1 : -1) * 4.4, 0.4, 80 + i * 75);
    scene.add(pile);
  }
  for (let i = 0; i < 6; i++) {
    const palm = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 4.2, 5), lambert(0x8a5a32));
    trunk.position.y = 2.1;
    palm.add(trunk);
    for (let n = 0; n < 5; n++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.7, 5, 4), lambert(0x3f9a4a));
      leaf.scale.set(1.4, 0.25, 0.5);
      leaf.position.set(Math.cos(n) * 0.8, 4.2, Math.sin(n) * 0.8);
      palm.add(leaf);
    }
    palm.position.set((i % 2 ? 1 : -1) * 6.5, 0, 100 + i * 140);
    scene.add(palm);
    items.push({
      kind: 'tree',
      mesh: palm,
      x: palm.position.x,
      z: palm.position.z,
      r: 1.4,
      h: 4.6,
    });
  }
  addHills([
    [-34, 90, 18, 3, 0xd2b07a],
    [34, 240, 16, 3.4, 0xc4a574],
    [-30, 600, 20, 3.6, 0xe0c090],
  ]);
  addSky('#49b0ea', '#f0c14a', '#e0a060');
  const store = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(6, 3.2, 5), lambert(0xc4843a));
  box.position.y = 1.6;
  store.add(box);
  store.position.set(0, 0, GOAL);
  scene.add(store);
  pillar = store;
}
function buildRedSea() {
  const seaL = new THREE.Mesh(
    new THREE.BoxGeometry(18, 8, 1240),
    lambert(0x1a6a9a, {
      transparent: true,
      opacity: 0.82,
    }),
  );
  seaL.position.set(-16, 3.6, 620);
  const seaR = seaL.clone();
  seaR.position.x = 16;
  scene.add(seaL, seaR);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(12, 1240), lambert(0xe6c98a));
  path.rotation.x = -Math.PI / 2;
  path.position.set(0, 0.05, 600);
  scene.add(path);
  for (let i = 0; i < 14; i++) {
    const fish = new THREE.Mesh(new THREE.SphereGeometry(0.28, 5, 4), lambert(i % 2 ? 0xf0c14a : 0x7ec8ea));
    fish.scale.set(1.6, 0.7, 0.8);
    fish.position.set((i % 2 ? 1 : -1) * 14, 2.2 + (i % 3) * 0.8, 80 + i * 65);
    scene.add(fish);
    items.push({
      kind: 'flutter',
      mesh: fish,
      z: fish.position.z,
    });
  }
  for (let i = 0; i < 8; i++) {
    const person = lambMesh(0.55);
    person.position.set((i % 2 ? 1 : -1) * 2.4, 0.25, 90 + i * 110);
    scene.add(person);
  }
  addSky('#2f7ec4', '#7ec8ea', '#d7b07a');
  const shore = new THREE.Mesh(new THREE.CircleGeometry(14, 8), lambert(0xd7b07a));
  shore.rotation.x = -Math.PI / 2;
  shore.position.set(0, 0.08, GOAL);
  scene.add(shore);
  pillar = shore;
}
function build() {
  ensureRenderer();
  disposeScene();
  scene = new THREE.Scene();
  sky = new THREE.Color(theme.sky);
  scene.background = sky;
  fog = new THREE.Fog(theme.fog, 32, 190);
  scene.fog = fog;
  scene.add(new THREE.HemisphereLight(0xfff1d2, 0x6a9a48, 1.05));
  const sun = new THREE.DirectionalLight(0xffd7a0, 1.05);
  sun.position.set(-46, 24, -12);
  scene.add(sun);
  if (theme.id === 'eden') buildEden();
  else if (theme.id === 'noah') buildNoah();
  else if (theme.id === 'abr') buildAbraham();
  else if (theme.id === 'joseph') buildJoseph();
  else buildRedSea();
  addClouds();
  addGoldTrail(42);
  const lane = new THREE.Mesh(
    new THREE.PlaneGeometry(theme.id === 'redsea' ? 8 : 5.2, 1240),
    lambert(theme.lane, {
      transparent: true,
      opacity: 0.55,
    }),
  );
  lane.rotation.x = -Math.PI / 2;
  lane.position.set(0, 0.12, 600);
  scene.add(lane);
  addCommonFlightBits();
  built = true;
  builtKey = theme.id + '|' + planeSrc;
  resize();
}
function reset() {
  phase = 'aim';
  paused = false;
  pull = 0;
  aimX = 0;
  finger = null;
  aimOrigin = null;
  vx = 0;
  vy = 0;
  vz = 0;
  blessings = 0;
  hitCd = 0;
  glideT = 0;
  landT = 0;
  plane.position.set(0, 1.7, 0);
  plane.rotation.set(0, 0, 0);
  sling.visible = true;
  items.forEach((it) => {
    if (it.kind === 'fruit') {
      it.got = 0;
      it.mesh.visible = true;
    }
  });
  if (hintEl) hintEl.textContent = 'Pull back and let go';
  if (hintEl) hintEl.hidden = false;
  paintHud();
}
function paintHud() {
  const meters = Math.max(0, Math.floor(plane ? plane.position.z : 0));
  if (distEl) distEl.textContent = meters.toLocaleString('en-US') + ' m';
  if (blessEl) blessEl.textContent = blessings + ' ✨';
  if (subEl) subEl.textContent = theme.title;
  const chips = document.getElementById('wildchips');
  if (chips) chips.hidden = phase !== 'aim';
  const just = document.getElementById('wildjust');
  if (just) just.hidden = justT <= 0;
}
function launch() {
  phase = 'glide';
  const sweet = pull >= 0.62 && pull <= 0.9;
  const up = gardenUps() || {
    wings: 0,
    engine: 0,
    fuel: 0,
    launch: 0,
  };
  plane.userData.up = up;
  vz = 20 + pull * 7 + (sweet ? 4 : 0) + up.launch * 1.3 + up.engine * 1.8;
  vy = 2.2 + pull * 2.4;
  vx = aimX * 7;
  plane.position.y = 2.4 + pull * 0.6;
  sling.visible = false;
  justT = sweet ? 1.35 : 0;
  if (hintEl) hintEl.textContent = 'Drag — the plane follows your finger';
  SFX.launch();
  if (sweet) SFX.chime();
}
function bump(side) {
  if (hitCd > 0) return;
  hitCd = 0.7;
  vx += (side || 1) * 9;
  vy = Math.max(vy, 1.2);
  SFX.bump();
}
function finish(won) {
  if (phase === 'done') return;
  phase = 'done';
  const meters = Math.max(0, Math.floor(plane.position.z));
  wildFinish(!!won, meters, blessings, theme.id);
}
function step(dt) {
  if (!running || !built) return;
  clockT += dt;
  if (paused || phase === 'done' || phase === 'off') {
    renderer.render(scene, camera);
    return;
  }
  hitCd = Math.max(0, hitCd - dt);
  if (justT > 0) justT -= dt;
  const u = Math.max(0, Math.min(1, plane.position.z / GOAL));
  if (theme.id === 'eden') {
    sky.set(0xf0d7a8);
    scene.background = sky;
    fog.color.set(0xe8d7b4);
    if (cloudMats)
      cloudMats.forEach((m, i) => {
        m.color.set(0x3aaa4a).lerp(new THREE.Color(0xf0c14a), u * (0.15 + i * 0.08));
      });
    if (fireMat) fireMat.emissiveIntensity = 0.35 + u * 0.8;
    if (warmLight) warmLight.intensity = 0.3 + u * 0.7;
  }
  if (phase === 'aim') {
    plane.position.set(aimX * 1.5, 1.65, -pull * 3.4);
    plane.rotation.set(-pull * 0.25, aimX * 0.2, aimX * -0.15);
    const tail = new THREE.Vector3(plane.position.x, plane.position.y + 0.04, plane.position.z - 0.42);
    placeBand(sling.userData.bandL, sling.userData.leftTop, tail);
    placeBand(sling.userData.bandR, sling.userData.rightTop, tail);
  } else if (phase === 'glide' || phase === 'land') {
    glideT += dt;
    if (phase === 'glide' && glideT > 2.4 && hintEl) hintEl.hidden = true;
    let slideX = 0,
      slideY;
    if (phase === 'land') {
      landT += dt;
      vz = Math.max(8, vz - dt * 10);
      const sink = 1.7;
      slideY = sink - plane.position.y;
      plane.position.y += slideY * Math.min(1, dt * 1.5);
      if (landT > 1.7 || plane.position.z >= GOAL + 4) finish(true);
    } else {
      const follow = fingerWorld();
      if (follow) {
        const tx = Math.max(-12, Math.min(12, follow.x));
        const ty = Math.max(1.7, Math.min(7.6, follow.y));
        const ease = 1 - Math.exp(-4.2 * dt);
        slideX = tx - plane.position.x;
        slideY = ty - plane.position.y;
        plane.position.x += slideX * ease;
        plane.position.y += slideY * ease;
      } else {
        const up = plane.userData.up || {
          wings: 0,
          fuel: 0,
        };
        const sink = Math.max(0.08, 0.2 - (up.wings || 0) * 0.025 - (up.fuel || 0) * 0.01);
        const drop = Math.min(sink * dt, Math.max(0, plane.position.y - 1.5));
        plane.position.y -= drop;
        slideY = -drop;
      }
      if (plane.position.y > 6.2) {
        const up = plane.userData.up || {
          engine: 0,
        };
        vz = Math.max(16 + (up.engine || 0) * 1.2, vz - dt * 1.6);
      }
    }
    plane.position.x = Math.max(-12, Math.min(12, plane.position.x + vx * dt));
    plane.position.y = Math.max(1.5, Math.min(7.8, plane.position.y));
    vx *= Math.max(0, 1 - dt * 2.2);
    plane.position.z += vz * dt;
    const rollT = phase === 'land' ? 0 : Math.max(-0.6, Math.min(0.6, -slideX * 0.42));
    const pitchT = phase === 'land' ? 0.18 : Math.max(-0.32, Math.min(0.32, -slideY * 0.18));
    plane.rotation.z += (rollT - plane.rotation.z) * Math.min(1, dt * 5);
    plane.rotation.x += (pitchT - plane.rotation.x) * Math.min(1, dt * 5);
    plane.rotation.y +=
      ((phase === 'land' ? 0 : Math.max(-0.35, Math.min(0.35, -slideX * 0.12))) - plane.rotation.y) *
      Math.min(1, dt * 4);
    if (plane.userData.nose && plane.userData.body && plane.userData.body.visible)
      plane.userData.nose.rotation.y += dt * 2;
    if (phase === 'glide' && glideT > 1.1 && plane.position.y <= 1.5 && plane.position.z < GOAL - 40)
      finish(false);
    if (phase === 'glide' && plane.position.z >= GOAL) {
      phase = 'land';
      landT = 0;
      SFX.win();
    }
  }
  if (pillar && theme.id === 'eden') {
    pillar.position.z = Math.min(GOAL, plane.position.z + 120);
    pillar.position.y = 0;
  }
  items.forEach((it) => {
    if (it.kind === 'flock') {
      it.mesh.position.y = 4.6 + Math.sin(clockT * 2 + (it.z || 0)) * 0.45;
      if (it.mesh.userData && it.mesh.userData.wings) {
        const flap = Math.sin(clockT * 12 + (it.z || 0)) * 0.6;
        it.mesh.userData.wings[0].rotation.z = flap;
        it.mesh.userData.wings[1].rotation.z = -flap;
      }
    } else if (it.kind === 'flutter') {
      it.mesh.position.y = 2.4 + Math.sin(clockT * 2.4 + (it.z || 0)) * 0.35;
    } else if (it.kind === 'spark') {
      if (it.mesh.material)
        it.mesh.material.opacity = 0.45 + Math.abs(Math.sin(clockT * 3 + it.mesh.position.z)) * 0.5;
    } else if (it.kind === 'cloud') {
      it.mesh.position.x += Math.sin(clockT * 0.2 + it.mesh.position.z) * dt * 0.4;
    } else if (it.kind === 'fruit' && !it.got) {
      it.mesh.rotation.y += dt * 1.4;
      it.mesh.position.y = it.y + Math.sin(clockT * 2 + it.z) * 0.25;
      if (phase === 'glide' || phase === 'land') {
        const near =
          Math.abs(it.z - plane.position.z) < 2.1 &&
          Math.abs(it.x - plane.position.x) < 2.3 &&
          Math.abs(it.mesh.position.y - plane.position.y) < 2.0;
        if (near) {
          it.got = 1;
          it.mesh.visible = false;
          blessings += 1;
          SFX.coin();
        }
      }
    } else if ((it.kind === 'tree' || it.kind === 'rock') && phase === 'glide' && hitCd <= 0) {
      if (
        Math.abs(it.z - plane.position.z) < it.r &&
        Math.abs(it.x - plane.position.x) < it.r &&
        plane.position.y < it.h + 0.4
      ) {
        const side = Math.sign(plane.position.x - it.x) || 1;
        bump(side);
      }
    }
  });
  const behind = phase === 'aim' ? 5.4 : 6.2;
  const above = phase === 'aim' ? 1.85 : 2.15;
  camT.set(plane.position.x * 0.62, plane.position.y + above, plane.position.z - behind);
  const k = 1 - Math.exp(-3.5 * dt);
  camera.position.lerp(camT, phase === 'aim' ? 1 : k);
  look.set(plane.position.x, plane.position.y + 0.2, plane.position.z + 8);
  if (blob) {
    blob.scale.set(1.5, 1, 2.5);
    blob.position.set(plane.position.x - 0.35, 0.2, plane.position.z - 0.7);
  }
  const flying = phase === 'glide' || phase === 'land';
  if (streaks)
    streaks.forEach((s, i) => {
      s.visible = flying;
      if (!flying) return;
      s.position.z -= vz * dt;
      if (s.position.z < plane.position.z - 6) s.position.z = plane.position.z + 10 + (i % 4) * 3;
      s.position.x = (i % 2 ? 1 : -1) * (1.1 + (i % 3) * 0.55);
    });
  if (flying && puffs && puffs.length && clockT % 0.09 < dt) {
    const p = puffs[puffN % puffs.length];
    puffN++;
    p.visible = true;
    p.userData.life = 0.7;
    p.position.set(
      plane.position.x + ((puffN % 3) - 1) * 0.15,
      plane.position.y + 0.05,
      plane.position.z - 1.3,
    );
    p.scale.set(1, 1, 1);
    if (p.material) p.material.opacity = 0.7;
  }
  if (puffs)
    puffs.forEach((p) => {
      if (!p.visible) return;
      p.userData.life -= dt;
      p.position.z -= dt * 2;
      const stretch = 1 + (0.7 - Math.max(0, p.userData.life)) * 2.2;
      p.scale.set(1, 1, stretch);
      if (p.material) p.material.opacity = Math.max(0, p.userData.life);
      if (p.userData.life <= 0) p.visible = false;
    });
  camera.lookAt(look);
  if (skyDome) skyDome.position.copy(camera.position);
  paintHud();
  renderer.render(scene, camera);
}
function point(e) {
  return {
    x: e.clientX,
    y: e.clientY,
  };
}
function fingerWorld() {
  if (!finger || !camera || !plane) return null;
  const w = window.innerWidth || 1,
    h = window.innerHeight || 1;
  _ndc.set((finger.x / w) * 2 - 1, -(finger.y / h) * 2 + 1, 0.5);
  _ndc.unproject(camera);
  _dir.copy(_ndc).sub(camera.position);
  if (Math.abs(_dir.z) < 1e-4) return null;
  const t = (plane.position.z - camera.position.z) / _dir.z;
  if (t <= 0) return null;
  return {
    x: camera.position.x + _dir.x * t,
    y: camera.position.y + _dir.y * t,
  };
}
function onDown(e) {
  if (!running || paused || phase === 'done') return;
  if (e.cancelable) e.preventDefault();
  if (e.target && e.target.closest && e.target.closest('button,.ui')) return;
  finger = point(e);
  if (phase === 'aim')
    aimOrigin = {
      x: finger.x,
      y: finger.y,
    };
  try {
    canvas.setPointerCapture(e.pointerId);
  } catch (err) {}
}
function onMove(e) {
  if (!finger || !running || paused) return;
  if (e.cancelable) e.preventDefault();
  finger = point(e);
  if (phase === 'aim' && aimOrigin) {
    const dy = (finger.y - aimOrigin.y) / window.innerHeight;
    const dx = (finger.x - aimOrigin.x) / window.innerWidth;
    pull = Math.max(0, Math.min(1, dy / 0.42));
    aimX = Math.max(-1, Math.min(1, dx / 0.34));
  }
}
function onUp() {
  if (!finger && !aimOrigin) return;
  if (phase === 'aim' && pull > 0.18) launch();
  finger = null;
  aimOrigin = null;
}
function start(opts) {
  opts = opts || {};
  theme = THEMES[opts.theme] || THEMES.eden;
  if (opts.planeSrc) planeSrc = opts.planeSrc;
  const key = theme.id + '|' + planeSrc;
  if (!built || builtKey !== key) build();
  reset();
  running = true;
  canvas.style.display = 'block';
  if (hud) hud.hidden = false;
  resize();
}
function stop() {
  running = false;
  paused = false;
  phase = 'off';
  finger = null;
  aimOrigin = null;
  if (canvas) canvas.style.display = 'none';
  if (hud) hud.hidden = true;
}
function pause() {
  if (!running || phase === 'done') return;
  paused = true;
  finger = null;
  aimOrigin = null;
  show('wildpause');
}
function resume() {
  paused = false;
  show(null);
}
canvas.addEventListener('pointerdown', onDown, {
  passive: false,
});
canvas.addEventListener('pointermove', onMove, {
  passive: false,
});
canvas.addEventListener('pointerup', onUp, {
  passive: false,
});
canvas.addEventListener('pointercancel', onUp, {
  passive: false,
});
canvas.style.touchAction = 'none';
window.addEventListener('resize', resize);
const Wild = {
  start,
  stop,
  frame: step,
  pause,
  resume,
  themes: THEMES,
  state() {
    return {
      phase,
      theme: theme.id,
      z: plane ? Math.round(plane.position.z) : 0,
      x: plane ? Math.round(plane.position.x * 10) / 10 : 0,
      y: plane ? Math.round(plane.position.y * 10) / 10 : 0,
      blessings,
      running,
    };
  },
};
// The pause buttons in the page markup call Wild.resume() and friends by name.
window.Wild = Wild;
